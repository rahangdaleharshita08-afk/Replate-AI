from datetime import datetime, timedelta, timezone
import time
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import get_current_user, require_roles
from app.db.mongodb import get_db
from app.models.schemas import ClaimDonationRequest, UpdateNgoCapacityRequest
from app.services.safety_utils import (
    haversine_km,
    is_donation_expired,
    required_temp_range_label,
    strip_mongo_id,
)

router = APIRouter(tags=["ngos"])


@router.get("/ngos")
def list_ngos(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["ngos"].find({}, {"_id": 0}))


@router.get("/ngos/claims")
def list_claims(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["claims"].find({}, {"_id": 0}).sort("requestedAt", DESCENDING))


@router.get("/ngos/distributions")
def list_distributions(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["distributions"].find({}, {"_id": 0}).sort("distributedAt", DESCENDING))


@router.patch("/ngos/{ngo_id}/capacity")
def update_ngo_capacity(
    ngo_id: str,
    payload: UpdateNgoCapacityRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"ngo", "admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    ngo = db["ngos"].find_one({"id": ngo_id}, {"_id": 0})
    if not ngo:
        ngo = db["ngos"].find_one({}, {"_id": 0})
    if not ngo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="NGO profile not found.")

    updates = payload.model_dump()
    db["ngos"].update_one({"id": ngo["id"]}, {"$set": updates})
    updated = db["ngos"].find_one({"id": ngo["id"]}, {"_id": 0})
    return updated or ngo


@router.get("/matching/donations/{donation_id}")
def get_ngo_matches_for_donation(
    donation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    donation = db["donations"].find_one({"id": donation_id}, {"_id": 0})
    if not donation:
        donation = db["donations"].find_one({}, {"_id": 0})
    if not donation:
        return []

    ngos = list(db["ngos"].find({}, {"_id": 0}))
    existing_claims = list(db["claims"].find({"donationId": donation["id"]}, {"_id": 0}))

    recommendations: List[Dict[str, Any]] = []
    for ngo in ngos:
        distance_km = haversine_km(donation["coordinates"], ngo["coordinates"])
        available_capacity_kg = max(
            0.0, float(ngo["dailyCapacityKg"]) - float(ngo["currentLoadKg"])
        )
        category_compatible = donation["category"] in ngo.get("acceptedCategories", [])
        deadline_compatible = not is_donation_expired(donation["expiryDeadline"])
        capacity_ok = available_capacity_kg >= float(donation["quantityKg"])

        score = 45
        if category_compatible:
            score += 25
        if capacity_ok:
            score += 18
        if deadline_compatible:
            score += 12
        score = max(15, min(98, round(score - distance_km * 3)))

        claim = next((c for c in existing_claims if c["ngoId"] == ngo["id"]), None)
        if claim and claim.get("status") in {"confirmed", "completed"}:
            match_status = "confirmed_claim"
        elif claim and claim.get("status") == "requested":
            match_status = "claim_requested"
        else:
            match_status = "estimated_recommendation"

        cat_label = donation["category"].replace("_", " ")
        rationale = [
            f"Accepts {cat_label}"
            if category_compatible
            else f"Does not typically list {cat_label}",
            f"{round(available_capacity_kg, 1)} kg remaining capacity fits {donation['quantityKg']} kg load"
            if capacity_ok
            else f"Capacity tight ({round(available_capacity_kg, 1)} kg free vs {donation['quantityKg']} kg)",
            f"{distance_km} km from donor pickup location",
        ]

        recommendations.append(
            {
                "ngo": ngo,
                "donationId": donation["id"],
                "distanceKm": distance_km,
                "availableCapacityKg": round(available_capacity_kg, 1),
                "categoryCompatible": category_compatible,
                "deadlineCompatible": deadline_compatible,
                "estimatedMatchScore": score,
                "matchStatus": match_status,
                "rationale": rationale,
            }
        )

    recommendations.sort(key=lambda item: item["estimatedMatchScore"], reverse=True)
    return recommendations


@router.post("/donations/{donation_id}/claim", status_code=status.HTTP_201_CREATED)
def claim_donation(
    donation_id: str,
    payload: ClaimDonationRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"ngo", "admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    donation = db["donations"].find_one({"id": donation_id}, {"_id": 0})
    if not donation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Donation not found.")
    if donation.get("safetyStatus") in {"expired", "flagged_unsafe"} or is_donation_expired(
        donation["expiryDeadline"]
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot claim expired or unsafe food. Safety clearance is required.",
        )
    if donation.get("status") not in {"listed", "matched"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Donation is already '{donation.get('status')}' and cannot be claimed.",
        )

    ngo = db["ngos"].find_one({"id": payload.ngoId}, {"_id": 0}) or db["ngos"].find_one({}, {"_id": 0})
    if not ngo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="NGO profile not found.")

    volunteer = db["users"].find_one({"role": "volunteer", "isActive": True}, {"_id": 0})
    vol_id = volunteer["id"] if volunteer else "usr-vol-1"
    vol_name = volunteer["name"] if volunteer else "Devon Brooks"

    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()
    ts = int(time.time() * 1000)

    db["donations"].update_one(
        {"id": donation_id},
        {
            "$set": {
                "status": "claimed",
                "matchedNgoId": ngo["id"],
                "matchedNgoName": ngo["name"],
                "assignedVolunteerId": vol_id,
                "assignedVolunteerName": vol_name,
                "updatedAt": now_iso,
            }
        },
    )

    claim_doc: Dict[str, Any] = {
        "id": f"clm-{ts}",
        "donationId": donation["id"],
        "foodName": donation["foodName"],
        "donorName": donation["donorOrganization"],
        "ngoId": ngo["id"],
        "ngoName": ngo["name"],
        "quantityKg": donation["quantityKg"],
        "servings": donation["servings"],
        "status": "confirmed",
        "requestedAt": now_iso,
        "pickupWindow": "Within 90 mins",
        "donationStatus": "claimed",
        "safetyStatus": donation["safetyStatus"],
    }
    db["claims"].insert_one(claim_doc)

    task_doc: Dict[str, Any] = {
        "id": f"tsk-{ts}",
        "donationId": donation["id"],
        "foodName": donation["foodName"],
        "quantityKg": donation["quantityKg"],
        "servings": donation["servings"],
        "donorName": donation["donorOrganization"],
        "donorAddress": f"{donation['pickupAddress']}, {donation['city']}",
        "donorPhone": "+1 (415) 555-0142",
        "ngoName": ngo["name"],
        "ngoAddress": ngo["address"],
        "ngoPhone": ngo["contactPhone"],
        "distanceKm": haversine_km(donation["coordinates"], ngo["coordinates"]),
        "scheduledPickupAt": (now_dt + timedelta(minutes=30)).isoformat(),
        "expiryDeadline": donation["expiryDeadline"],
        "storageCondition": donation["storageCondition"],
        "requiredTempRangeC": required_temp_range_label(donation["storageCondition"]),
        "status": "assigned",
    }
    db["volunteer_tasks"].insert_one(task_doc)

    db["notifications"].insert_one(
        {
            "id": f"notif-{ts}",
            "title": "NGO Claim Confirmed",
            "message": f"{ngo['name']} claimed {donation['foodName']} ({donation['quantityKg']} kg).",
            "category": "claims",
            "isRead": False,
            "createdAt": now_iso,
            "actionUrl": f"/donations/{donation['id']}",
        }
    )
    db["audit_logs"].insert_one(
        {
            "id": f"aud-{ts}",
            "actorName": current_user["name"],
            "actorRole": current_user["role"],
            "action": "CLAIM_CONFIRMED",
            "target": f"Donation {donation['id']} ({donation['quantityKg']} kg)",
            "timestamp": now_iso,
            "outcome": "success",
        }
    )

    return strip_mongo_id(claim_doc) or {}
