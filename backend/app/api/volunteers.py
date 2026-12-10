from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import get_current_user, require_roles
from app.db.mongodb import get_db
from app.models.schemas import UpdateVolunteerTaskRequest

router = APIRouter(prefix="/volunteers", tags=["volunteers"])


@router.get("/tasks")
def list_tasks(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> List[Dict[str, Any]]:
    return list(db["volunteer_tasks"].find({}, {"_id": 0}).sort("scheduledPickupAt", DESCENDING))


@router.get("/tasks/{task_id}")
def get_task_by_id(
    task_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    task = db["volunteer_tasks"].find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pickup task not found.")
    return task


@router.patch("/tasks/{task_id}")
def update_task_status(
    task_id: str,
    payload: UpdateVolunteerTaskRequest,
    current_user: Dict[str, Any] = Depends(require_roles({"volunteer", "admin"})),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    task = db["volunteer_tasks"].find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pickup task not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updates: Dict[str, Any] = {"status": payload.status}
    if payload.status == "collected":
        updates["collectedAt"] = now_iso
    if payload.status == "delivered":
        updates["deliveredAt"] = now_iso

    for field in ("collectionNotes", "deliveryNotes", "recipientSignOff", "proofImageUrl"):
        val = getattr(payload, field)
        if val is not None:
            updates[field] = val

    db["volunteer_tasks"].update_one({"id": task_id}, {"$set": updates})
    updated_task = db["volunteer_tasks"].find_one({"id": task_id}, {"_id": 0}) or task

    if payload.status in {"collected", "en_route_to_ngo"}:
        donation_status = "in_transit"
    elif payload.status == "delivered":
        donation_status = "delivered"
    else:
        donation_status = "pickup_scheduled"

    db["donations"].update_one(
        {"id": task["donationId"]},
        {"$set": {"status": donation_status, "updatedAt": now_iso}},
    )

    claim_updates: Dict[str, Any] = {"donationStatus": donation_status}
    if payload.status == "delivered":
        claim_updates["status"] = "completed"
    db["claims"].update_many({"donationId": task["donationId"]}, {"$set": claim_updates})

    if payload.status == "delivered":
        existing_dist = db["distributions"].find_one({"donationId": task["donationId"]})
        if not existing_dist:
            db["distributions"].insert_one(
                {
                    "id": f"dist-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
                    "donationId": task["donationId"],
                    "foodName": task["foodName"],
                    "quantityKg": task["quantityKg"],
                    "servingsDistributed": task["servings"],
                    "beneficiaryGroup": task["ngoName"],
                    "distributedAt": now_iso,
                    "notes": payload.deliveryNotes or "Delivered and signed off via RePlate Rescue Fleet.",
                }
            )

    return updated_task
