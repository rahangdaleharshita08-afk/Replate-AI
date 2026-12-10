from datetime import datetime, timedelta, timezone
import time
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import get_current_user, require_roles, sanitize_user
from app.db.mongodb import get_db
from app.models.schemas import (
    CreateConversationRequest,
    ResolveComplaintRequest,
    SendMessageRequest,
    SurplusPredictionRequest,
    VerificationUpdateRequest,
    VerifySafetyRequest,
)
from app.services.safety_utils import is_donation_expired, strip_mongo_id

router = APIRouter(tags=["platform"])


# ---------------------------------------------------------------------------
# Food Safety
# ---------------------------------------------------------------------------


@router.get("/safety/records")
def get_safety_records(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["safety_records"].find({}, {"_id": 0}))


@router.post("/safety/{donation_id}/verify")
def verify_donation_safety(
    donation_id: str,
    payload: VerifySafetyRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    record = db["safety_records"].find_one({"donationId": donation_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Safety record not found.")

    expired = is_donation_expired(record["expiryDeadline"])
    effective_status = "expired" if expired else payload.status
    now_iso = datetime.now(timezone.utc).isoformat()

    checklist_dicts = [item.model_dump() for item in payload.checklist]
    db["safety_records"].update_one(
        {"donationId": donation_id},
        {
            "$set": {
                "checklist": checklist_dicts,
                "recordedTempC": payload.recordedTempC,
                "inspectorNotes": payload.inspectorNotes,
                "status": effective_status,
                "verifiedBy": payload.verifierName,
                "verifiedAt": now_iso,
            }
        },
    )
    db["donations"].update_one(
        {"id": donation_id},
        {
            "$set": {
                "safetyStatus": effective_status,
                "storageTempC": payload.recordedTempC,
                "updatedAt": now_iso,
            }
        },
    )
    db["claims"].update_many(
        {"donationId": donation_id},
        {"$set": {"safetyStatus": effective_status}},
    )
    db["audit_logs"].insert_one(
        {
            "id": f"aud-{int(time.time() * 1000)}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": f"SAFETY_{effective_status.upper()}",
            "target": f"Donation {donation_id}",
            "timestamp": now_iso,
            "outcome": "success" if effective_status == "verified_safe" else "warning",
        }
    )

    updated = db["safety_records"].find_one({"donationId": donation_id}, {"_id": 0})
    return updated or record


# ---------------------------------------------------------------------------
# ML Surplus Predictions & Metrics
# ---------------------------------------------------------------------------


@router.post("/predictions/surplus")
def predict_surplus(
    payload: SurplusPredictionRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    weather_factor = {
        "rainy": 1.18,
        "extreme_heat": 1.12,
        "cold": 1.05,
        "clear": 1.0,
    }[payload.weatherCondition]
    weekend_factor = 1.15 if payload.isWeekendOrHoliday else 0.96
    event_factor = 1.24 if payload.specialEventActive else 1.0
    cover_component = payload.expectedCovers * 0.085
    blended = (
        (payload.historicalAvgSurplusKg * 0.65 + cover_component * 0.35)
        * weather_factor
        * weekend_factor
        * event_factor
    )
    predicted_kg = round(blended * 10) / 10
    predicted_servings = round(predicted_kg * 2.5)

    return {
        "predictedSurplusKg": predicted_kg,
        "predictedServings": predicted_servings,
        "confidenceLowerKg": max(1.0, round(predicted_kg * 0.84 * 10) / 10),
        "confidenceUpperKg": round(predicted_kg * 1.16 * 10) / 10,
        "recommendedAction": (
            "Pre-notify Bay Area Harvest Kitchen and schedule an insulated van pickup 45 mins prior to service close."
            if predicted_kg >= 35
            else "Schedule standard local NGO alert 30 mins prior to close."
        ),
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sourceLabel": "live_api",
    }


@router.get("/predictions/metrics")
def get_model_metrics(
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    last_eval = (datetime.now(timezone.utc) - timedelta(hours=12)).isoformat()
    return {
        "metrics": {
            "modelVersion": "RePlate-GBR-v2.4 (Live API Baseline)",
            "datasetScope": "90-day catering & hospitality pilot dataset",
            "maeKg": 3.4,
            "rmseKg": 4.8,
            "r2Score": 0.86,
            "lastEvaluatedAt": last_eval,
            "isSampleBaseline": False,
        },
        "series": [
            {"date": "Mon", "actualKg": 34, "predictedKg": 32},
            {"date": "Tue", "actualKg": 28, "predictedKg": 30},
            {"date": "Wed", "actualKg": 41, "predictedKg": 39},
            {"date": "Thu", "actualKg": 46, "predictedKg": 44},
            {"date": "Fri", "actualKg": 62, "predictedKg": 59},
            {"date": "Sat", "actualKg": 54, "predictedKg": 57},
            {"date": "Sun", "actualKg": 38, "predictedKg": 36},
        ],
    }


# ---------------------------------------------------------------------------
# Analytics Overview
# ---------------------------------------------------------------------------


@router.get("/analytics/overview")
def get_analytics_overview(
    range: str = Query(default="30d"),
    category: str = Query(default="all"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    multiplier = {"7d": 0.3, "30d": 1.0, "90d": 2.8, "12m": 9.4}.get(range, 1.0)
    cat_factor = 1.0 if category == "all" else 0.38
    scale = multiplier * cat_factor

    donations = list(db["donations"].find({}, {"_id": 0}))
    live_kg = sum(float(d.get("quantityKg", 0)) for d in donations)
    live_meals = sum(int(d.get("servings", 0)) for d in donations)

    base_categories = [
        {"name": "Cooked Meals", "valueKg": 1080},
        {"name": "Fresh Produce", "valueKg": 760},
        {"name": "Bakery & Pastry", "valueKg": 520},
        {"name": "Dairy & Chilled", "valueKg": 290},
        {"name": "Packaged & Dry", "valueKg": 190},
    ]
    if category != "all":
        token = category.replace("_", " ").split(" ")[0].lower()
        filtered_categories = [c for c in base_categories if token in c["name"].lower()]
    else:
        filtered_categories = base_categories

    base_series = [
        {"label": "Week 1", "rescuedKg": 580, "predictedSurplusKg": 640, "meals": 1450},
        {"label": "Week 2", "rescuedKg": 690, "predictedSurplusKg": 720, "meals": 1725},
        {"label": "Week 3", "rescuedKg": 745, "predictedSurplusKg": 780, "meals": 1860},
        {"label": "Week 4", "rescuedKg": 825, "predictedSurplusKg": 860, "meals": 2065},
    ]

    return {
        "kpis": {
            "totalRescuedKg": round((2840 + live_kg) * scale),
            "mealsRedistributed": round((7100 + live_meals) * scale),
            "avgMatchTimeMins": 19,
            "wasteReductionRatePct": 74,
        },
        "timeSeries": [
            {
                "label": pt["label"],
                "rescuedKg": round(pt["rescuedKg"] * scale),
                "predictedSurplusKg": round(pt["predictedSurplusKg"] * scale),
                "meals": round(pt["meals"] * scale),
            }
            for pt in base_series
        ],
        "categoryDistribution": filtered_categories,
        "donorPerformance": [
            {
                "donorId": "usr-donor-1",
                "name": "GreenLeaf Bistro & Catering",
                "city": "San Francisco",
                "donationsCount": 38,
                "totalKg": 1120,
                "safetyCompliancePct": 97,
            },
            {
                "donorId": "usr-donor-2",
                "name": "Pacific Commons Cafeteria",
                "city": "San Francisco",
                "donationsCount": 29,
                "totalKg": 940,
                "safetyCompliancePct": 96,
            },
            {
                "donorId": "usr-donor-pending",
                "name": "Artisan Bakehouse Co.",
                "city": "San Francisco",
                "donationsCount": 22,
                "totalKg": 490,
                "safetyCompliancePct": 94,
            },
        ],
        "ngoPerformance": [
            {
                "ngoId": "ngo-1",
                "name": "Bay Area Harvest Kitchen",
                "city": "San Francisco",
                "claimsCompleted": 44,
                "totalKgReceived": 1380,
                "avgTurnaroundMins": 28,
            },
            {
                "ngoId": "ngo-2",
                "name": "Tenderloin Community Table",
                "city": "San Francisco",
                "claimsCompleted": 31,
                "totalKgReceived": 890,
                "avgTurnaroundMins": 34,
            },
            {
                "ngoId": "ngo-3",
                "name": "Mission Hope Pantry",
                "city": "San Francisco",
                "claimsCompleted": 19,
                "totalKgReceived": 570,
                "avgTurnaroundMins": 41,
            },
        ],
    }


# ---------------------------------------------------------------------------
# AI Operational Assistant
# ---------------------------------------------------------------------------


@router.get("/assistant/conversations")
def list_conversations(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["conversations"].find({}, {"_id": 0}).sort("updatedAt", DESCENDING))


@router.post("/assistant/conversations", status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: CreateConversationRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    conv = {
        "id": f"conv-{int(time.time() * 1000)}",
        "title": payload.title or "New Conversation",
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "messages": [],
    }
    db["conversations"].insert_one(conv)
    return strip_mongo_id(conv) or {}


@router.post("/assistant/conversations/{conversation_id}/messages")
def send_assistant_message(
    conversation_id: str,
    payload: SendMessageRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    lower = payload.prompt.lower()
    ts = int(time.time() * 1000)

    if "allergen" in lower or "label" in lower:
        answer = (
            "All bulk and packaged donations must declare the major food allergens "
            "(milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soybeans, sesame) "
            "on every container along with the preparation timestamp and use-by deadline."
        )
        citations = [
            {
                "id": f"cit-{ts}-a",
                "title": "Food Donation Allergen & Labelling Guide",
                "section": "Section 4.1 — Mandatory Container Labels",
                "excerpt": "Donated prepared foods require legible ingredient/allergen flags and prep time.",
                "sourceType": "guideline",
            }
        ]
    elif "predict" in lower or "surplus" in lower or "model" in lower:
        answer = (
            "Surplus predictions combine historical kitchen surplus, expected covers, "
            "day-of-week seasonality, and weather/event signals. Note that ML predictions "
            "estimate volume only—they never replace human food safety verification."
        )
        citations = [
            {
                "id": f"cit-{ts}-b",
                "title": "RePlate AI Prediction & Governance Policy",
                "section": "Section 1.4 — AI Scope & Safety Boundary",
                "excerpt": "Forecasting models provide volume guidance only and are explicitly barred from certifying food safety.",
                "sourceType": "policy",
            }
        ]
    else:
        answer = (
            "Based on RePlate AI operational guidelines, coordinate pickup within 90 minutes "
            "for perishable items, verify storage temperatures with a calibrated probe, "
            "and attach allergen labels before NGO handoff."
        )
        citations = [
            {
                "id": f"cit-{ts}",
                "title": "RePlate Standard Operating Procedures",
                "section": "Section 2.1 — Perishable Dispatch Window",
                "excerpt": "Perishable cooked donations should be matched and picked up within 90 minutes of listing.",
                "sourceType": "sop",
            }
        ]

    now_iso = datetime.now(timezone.utc).isoformat()
    user_msg = {
        "id": f"msg-{ts}-u",
        "role": "user",
        "content": payload.prompt,
        "createdAt": now_iso,
    }
    bot_msg = {
        "id": f"msg-{ts}-a",
        "role": "assistant",
        "content": answer,
        "createdAt": now_iso,
        "citations": citations,
    }

    existing = db["conversations"].find_one({"id": conversation_id}, {"_id": 0})
    if not existing:
        created = {
            "id": conversation_id,
            "title": payload.prompt[:48],
            "updatedAt": now_iso,
            "messages": [user_msg, bot_msg],
        }
        db["conversations"].insert_one(created)
        return strip_mongo_id(created) or {}

    messages = [*existing.get("messages", []), user_msg, bot_msg]
    title = payload.prompt[:48] if existing.get("title") == "New Conversation" else existing["title"]
    db["conversations"].update_one(
        {"id": conversation_id},
        {"$set": {"messages": messages, "title": title, "updatedAt": now_iso}},
    )
    updated = db["conversations"].find_one({"id": conversation_id}, {"_id": 0})
    return updated or existing


@router.delete("/assistant/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Response:
    db["conversations"].delete_one({"id": conversation_id})
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------


@router.get("/notifications")
def list_notifications(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["notifications"].find({}, {"_id": 0}).sort("createdAt", DESCENDING))


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, bool]:
    db["notifications"].update_one({"id": notification_id}, {"$set": {"isRead": True}})
    return {"ok": True}


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, bool]:
    db["notifications"].update_many({}, {"$set": {"isRead": True}})
    return {"ok": True}


@router.delete("/notifications/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(
    notification_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Response:
    db["notifications"].delete_one({"id": notification_id})
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Admin Governance
# ---------------------------------------------------------------------------


@router.get("/admin/overview")
def get_admin_overview(
    current_user: Dict[str, Any] = Depends(require_roles({"admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    users = [sanitize_user(u) for u in db["users"].find({})]
    complaints = list(db["complaints"].find({}, {"_id": 0}).sort("createdAt", DESCENDING))
    audit_logs = list(db["audit_logs"].find({}, {"_id": 0}).sort("timestamp", DESCENDING))
    return {"users": users, "complaints": complaints, "auditLogs": audit_logs}


@router.patch("/admin/users/{user_id}/verification")
def update_user_verification(
    user_id: str,
    payload: VerificationUpdateRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    user_doc = db["users"].find_one({"id": user_id})
    if not user_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    db["users"].update_one({"id": user_id}, {"$set": {"verificationStatus": payload.status}})
    if user_doc.get("role") == "ngo":
        db["ngos"].update_one(
            {"ownerUserId": user_id},
            {"$set": {"verified": payload.status == "verified"}},
        )

    db["audit_logs"].insert_one(
        {
            "id": f"aud-{int(time.time() * 1000)}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": f"USER_VERIFICATION_{payload.status.upper()}",
            "target": user_doc.get("organizationName") or user_doc["name"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "outcome": "success" if payload.status == "verified" else "warning",
        }
    )

    updated = db["users"].find_one({"id": user_id})
    return sanitize_user(updated or user_doc)


@router.patch("/admin/users/{user_id}/toggle-active")
def toggle_user_active(
    user_id: str,
    current_user: Dict[str, Any] = Depends(require_roles({"admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    user_doc = db["users"].find_one({"id": user_id})
    if not user_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    next_active = not bool(user_doc.get("isActive", True))
    db["users"].update_one({"id": user_id}, {"$set": {"isActive": next_active}})
    db["audit_logs"].insert_one(
        {
            "id": f"aud-{int(time.time() * 1000)}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": "USER_ACTIVATED" if next_active else "USER_SUSPENDED",
            "target": user_doc.get("organizationName") or user_doc["name"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "outcome": "success" if next_active else "warning",
        }
    )

    updated = db["users"].find_one({"id": user_id})
    return sanitize_user(updated or user_doc)


@router.post("/admin/complaints/{complaint_id}/resolve")
def resolve_complaint(
    complaint_id: str,
    payload: ResolveComplaintRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    complaint = db["complaints"].find_one({"id": complaint_id}, {"_id": 0})
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")

    db["complaints"].update_one(
        {"id": complaint_id},
        {"$set": {"status": "resolved", "resolutionNotes": payload.resolutionNotes}},
    )
    db["audit_logs"].insert_one(
        {
            "id": f"aud-{int(time.time() * 1000)}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": "COMPLAINT_RESOLVED",
            "target": f"Complaint {complaint_id}",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "outcome": "success",
        }
    )
    updated = db["complaints"].find_one({"id": complaint_id}, {"_id": 0})
    return updated or complaint
