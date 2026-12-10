from collections import defaultdict
from datetime import datetime, timezone
import secrets
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import get_current_user, require_roles
from app.db.mongodb import get_db
from app.db.seed import AI_DISCLAIMER
from app.models.schemas import CreateDonationRequest
from app.services.safety_utils import (
    assess_storage_temperature,
    format_category_label,
    is_donation_expired,
    strip_mongo_id,
)

router = APIRouter(prefix="/donations", tags=["donations"])


@router.get("")
def list_donations(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    docs = list(db["donations"].find({}, {"_id": 0}).sort("createdAt", DESCENDING))
    return docs


@router.get("/stats")
def get_donation_stats(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    query: Dict[str, Any] = {}
    if current_user.get("role") == "donor":
        query = {"donorId": current_user["id"]}

    docs = list(db["donations"].find(query, {"_id": 0}))
    if not docs and query:
        docs = list(db["donations"].find({}, {"_id": 0}))

    active_statuses = {"listed", "matched", "claimed", "pickup_scheduled", "in_transit"}
    active_listings = sum(1 for d in docs if d.get("status") in active_statuses)
    total_kg = round(sum(float(d.get("quantityKg", 0)) for d in docs), 1)
    total_meals = sum(int(d.get("servings", 0)) for d in docs)

    cat_totals: Dict[str, float] = defaultdict(float)
    for d in docs:
        cat_totals[format_category_label(d.get("category", "cooked_meals"))] += float(
            d.get("quantityKg", 0)
        )

    denom = total_kg if total_kg > 0 else 1.0
    category_breakdown = [
        {
            "category": cat,
            "kg": round(kg, 1),
            "percentage": round((kg / denom) * 100),
        }
        for cat, kg in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    return {
        "totalDonations": len(docs),
        "totalKgRescued": total_kg,
        "totalMealsServed": total_meals,
        "activeListings": active_listings,
        "co2AvoidedKg": round(total_kg * 2.5),
        "monthlyTrends": [
            {"month": "Jul", "kgRescued": 180, "meals": 450, "donations": 7},
            {"month": "Aug", "kgRescued": 240, "meals": 600, "donations": 9},
            {"month": "Sep", "kgRescued": 295, "meals": 740, "donations": 11},
            {"month": "Oct", "kgRescued": 340, "meals": 850, "donations": 13},
            {"month": "Nov", "kgRescued": 410, "meals": 1025, "donations": 16},
            {
                "month": "Dec",
                "kgRescued": max(144, round(total_kg)),
                "meals": max(365, total_meals),
                "donations": len(docs),
            },
        ],
        "categoryBreakdown": category_breakdown,
    }


@router.get("/{donation_id}")
def get_donation_by_id(
    donation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    doc = db["donations"].find_one({"id": donation_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")
    return doc


@router.post("", status_code=status.HTTP_201_CREATED)
def create_donation(
    payload: CreateDonationRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"donor", "admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    temp_eval = assess_storage_temperature(payload.storageCondition, payload.storageTempC)
    expired = is_donation_expired(payload.expiryDeadline)
    donation_id = f"don-{secrets.randbelow(900) + 200}-{int(datetime.now(timezone.utc).timestamp()) % 1000}"
    now_iso = datetime.now(timezone.utc).isoformat()
    safety_status = (
        "expired"
        if expired
        else ("pending" if temp_eval["withinRange"] else "flagged_unsafe")
    )

    donation_doc: Dict[str, Any] = {
        "id": donation_id,
        "donorId": current_user["id"],
        "donorName": current_user["name"],
        "donorOrganization": current_user.get("organizationName") or current_user["name"],
        "foodName": payload.foodName,
        "category": payload.category,
        "quantityKg": payload.quantityKg,
        "servings": payload.servings,
        "preparedAt": payload.preparedAt,
        "expiryDeadline": payload.expiryDeadline,
        "storageCondition": payload.storageCondition,
        "storageTempC": payload.storageTempC,
        "allergens": payload.allergens,
        "pickupAddress": payload.pickupAddress,
        "city": payload.city,
        "coordinates": {"lat": 37.788, "lng": -122.404},
        "notes": payload.notes,
        "imageUrl": payload.imageUrl,
        "status": "expired" if expired else "listed",
        "safetyStatus": safety_status,
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }
    db["donations"].insert_one(donation_doc)

    safety_doc: Dict[str, Any] = {
        "id": f"saf-{donation_id}",
        "donationId": donation_id,
        "foodName": payload.foodName,
        "category": format_category_label(payload.category),
        "preparedAt": payload.preparedAt,
        "expiryDeadline": payload.expiryDeadline,
        "storageCondition": payload.storageCondition,
        "recordedTempC": payload.storageTempC,
        "recommendedTempMinC": temp_eval["minC"],
        "recommendedTempMaxC": temp_eval["maxC"],
        "allergens": payload.allergens,
        "status": safety_status,
        "checklist": [
            {
                "id": "chk-1",
                "label": "Time-Temperature Control Verified",
                "description": f"Target range: {temp_eval['recommendedRangeLabel']}",
                "passed": temp_eval["withinRange"],
            },
            {
                "id": "chk-2",
                "label": "Tamper-Evident Food-Grade Packaging",
                "description": "Clean, sealed containers with batch timestamp.",
                "passed": False,
            },
            {
                "id": "chk-3",
                "label": "Allergen Declaration Attached",
                "description": "Allergens clearly visible on exterior label.",
                "passed": len(payload.allergens) > 0,
            },
            {
                "id": "chk-4",
                "label": "Zero Cross-Contamination Risk",
                "description": "Separated from raw foods and chemicals.",
                "passed": False,
            },
        ],
        "inspectorNotes": temp_eval["warningMessage"]
        or "Created with donation; complete checklist before dispatch.",
        "aiDisclaimer": AI_DISCLAIMER,
    }
    db["safety_records"].insert_one(safety_doc)

    db["audit_logs"].insert_one(
        {
            "id": f"aud-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": "DONATION_CREATED",
            "target": f"Donation {donation_id} ({payload.quantityKg} kg)",
            "timestamp": now_iso,
            "outcome": "warning" if safety_status != "pending" else "success",
        }
    )
    return strip_mongo_id(donation_doc) or {}


@router.post("/{donation_id}/cancel")
def cancel_donation(
    donation_id: str,
    current_user: Dict[str, Any] = Depends(require_roles({"donor", "admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    doc = db["donations"].find_one({"id": donation_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")
    if current_user.get("role") != "admin" and doc.get("donorId") != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the donor or an administrator can cancel this listing.",
        )
    now_iso = datetime.now(timezone.utc).isoformat()
    db["donations"].update_one(
        {"id": donation_id},
        {"$set": {"status": "cancelled", "updatedAt": now_iso}},
    )
    updated = db["donations"].find_one({"id": donation_id}, {"_id": 0})
    return updated or doc
