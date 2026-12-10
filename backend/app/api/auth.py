from datetime import datetime, timezone
import time
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.core.security import (
    create_auth_tokens,
    get_current_user,
    hash_password,
    sanitize_user,
    verify_password,
)
from app.db.mongodb import get_db
from app.models.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)

router = APIRouter(tags=["auth"])


@router.post("/auth/login")
def login(payload: LoginRequest, db: Database = Depends(get_db)) -> Dict[str, Any]:
    email = payload.email.strip().lower()
    user_doc = db["users"].find_one({"email": {"$regex": f"^{email}$", "$options": "i"}})
    if not user_doc or not verify_password(payload.password, user_doc.get("passwordHash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user_doc.get("isActive", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been suspended by an administrator.",
        )

    user_out = sanitize_user(user_doc)
    tokens = create_auth_tokens(user_out["id"], user_out["role"], user_out["email"])
    return {"user": user_out, "tokens": tokens}


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Database = Depends(get_db)) -> Dict[str, Any]:
    email = payload.email.strip().lower()
    existing = db["users"].find_one({"email": {"$regex": f"^{email}$", "$options": "i"}})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    user_id = f"usr-{int(time.time() * 1000)}"
    org_name = (payload.organizationName or payload.name).strip()

    user_doc: Dict[str, Any] = {
        "id": user_id,
        "name": payload.name.strip(),
        "email": email,
        "passwordHash": hash_password(payload.password),
        "role": payload.role,
        "organizationName": org_name,
        "phone": payload.phone.strip(),
        "address": payload.address.strip(),
        "city": payload.city.strip(),
        "verificationStatus": "pending",
        "isActive": True,
        "createdAt": now_iso,
    }
    if payload.role == "ngo":
        user_doc["ngoCapacityKg"] = 150
        user_doc["ngoCurrentLoadKg"] = 0
        user_doc["acceptedCategories"] = ["cooked_meals", "bakery_pastry", "fresh_produce"]
    elif payload.role == "volunteer":
        user_doc["volunteerAvailability"] = "available"

    db["users"].insert_one(user_doc)

    if payload.role == "ngo":
        db["ngos"].insert_one(
            {
                "id": f"ngo-{int(time.time() * 1000)}",
                "ownerUserId": user_id,
                "name": org_name,
                "city": payload.city.strip(),
                "address": f"{payload.address.strip()}, {payload.city.strip()}",
                "coordinates": {"lat": 37.781, "lng": -122.408},
                "dailyCapacityKg": 150,
                "currentLoadKg": 0,
                "acceptedCategories": ["cooked_meals", "bakery_pastry", "fresh_produce"],
                "pickupWindowStart": "08:00",
                "pickupWindowEnd": "20:00",
                "hasRefrigeratedTransport": False,
                "verified": False,
                "contactPhone": payload.phone.strip(),
            }
        )

    user_out = sanitize_user(user_doc)
    tokens = create_auth_tokens(user_out["id"], user_out["role"], user_out["email"])
    return {"user": user_out, "tokens": tokens}


@router.get("/auth/me")
def get_me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    return sanitize_user(current_user)


@router.patch("/users/me")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, Any]:
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if updates:
        db["users"].update_one({"id": current_user["id"]}, {"$set": updates})
    updated = db["users"].find_one({"id": current_user["id"]})
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return sanitize_user(updated)


@router.post("/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> Dict[str, str]:
    if not verify_password(payload.currentPassword, current_user.get("passwordHash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"passwordHash": hash_password(payload.newPassword)}},
    )
    return {"message": "Password updated successfully."}
