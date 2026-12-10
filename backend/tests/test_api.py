from datetime import datetime, timedelta, timezone

import mongomock
import pytest
from fastapi.testclient import TestClient

from app.db.mongodb import get_db
from app.db.seed import seed_database
from app.main import create_app


@pytest.fixture()
def client():
    mock_client = mongomock.MongoClient()
    mock_db = mock_client["replate_ai_test"]
    seed_database(mock_db, force=True)

    app = create_app()
    app.dependency_overrides[get_db] = lambda: mock_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    mock_client.close()


def _auth_header(client: TestClient, email: str, password: str = "ReplateDemo2026!"):
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["tokens"]["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def test_register_login_profile_and_password_change(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Jordan Patel",
            "email": "jordan@example.org",
            "password": "Password123",
            "role": "donor",
            "organizationName": "Jordan Kitchen",
            "phone": "+1 415 555 0199",
            "address": "123 Howard St",
            "city": "San Francisco",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["tokens"]["accessToken"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "jordan@example.org"

    patched = client.patch("/api/v1/users/me", json={"city": "Oakland"}, headers=headers)
    assert patched.status_code == 200
    assert patched.json()["city"] == "Oakland"

    pwd_change = client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "Password123", "newPassword": "NewPassword123"},
        headers=headers,
    )
    assert pwd_change.status_code == 200

    new_login = client.post(
        "/api/v1/auth/login",
        json={"email": "jordan@example.org", "password": "NewPassword123"},
    )
    assert new_login.status_code == 200


def test_end_to_end_donation_safety_claim_and_delivery(client: TestClient):
    donor_headers = _auth_header(client, "donor@replate.ai")
    ngo_headers = _auth_header(client, "ngo@replate.ai")
    vol_headers = _auth_header(client, "volunteer@replate.ai")

    now = datetime.now(timezone.utc)
    created = client.post(
        "/api/v1/donations",
        json={
            "foodName": "Roasted Pumpkin Soup Pans",
            "category": "cooked_meals",
            "quantityKg": 24,
            "servings": 60,
            "preparedAt": (now - timedelta(hours=1)).isoformat(),
            "expiryDeadline": (now + timedelta(hours=5)).isoformat(),
            "storageCondition": "hot_held",
            "storageTempC": 64,
            "allergens": ["Dairy"],
            "pickupAddress": "420 Market St",
            "city": "San Francisco",
            "notes": "Hot holding pan ready at dock",
        },
        headers=donor_headers,
    )
    assert created.status_code == 201, created.text
    donation_id = created.json()["id"]

    # Safety verification
    safety_list = client.get("/api/v1/safety/records", headers=ngo_headers).json()
    target_safety = next(r for r in safety_list if r["donationId"] == donation_id)
    checklist = [{**item, "passed": True} for item in target_safety["checklist"]]

    verified = client.post(
        f"/api/v1/safety/{donation_id}/verify",
        json={
            "checklist": checklist,
            "recordedTempC": 64,
            "inspectorNotes": "Verified safe.",
            "status": "verified_safe",
            "verifierName": "Aarav Mehta",
        },
        headers=donor_headers,
    )
    assert verified.status_code == 200
    assert verified.json()["status"] == "verified_safe"

    # Matching and claim
    matches = client.get(f"/api/v1/matching/donations/{donation_id}", headers=ngo_headers)
    assert matches.status_code == 200
    assert len(matches.json()) >= 1

    claim = client.post(
        f"/api/v1/donations/{donation_id}/claim",
        json={"ngoId": "ngo-1"},
        headers=ngo_headers,
    )
    assert claim.status_code == 201, claim.text

    # Volunteer pickup progression
    tasks = client.get("/api/v1/volunteers/tasks", headers=vol_headers).json()
    task = next(t for t in tasks if t["donationId"] == donation_id)

    delivered = client.patch(
        f"/api/v1/volunteers/tasks/{task['id']}",
        json={"status": "delivered", "recipientSignOff": "Maya Lin"},
        headers=vol_headers,
    )
    assert delivered.status_code == 200
    assert delivered.json()["status"] == "delivered"

    updated_donation = client.get(f"/api/v1/donations/{donation_id}", headers=donor_headers).json()
    assert updated_donation["status"] == "delivered"


def test_claim_blocks_expired_food(client: TestClient):
    ngo_headers = _auth_header(client, "ngo@replate.ai")
    res = client.post(
        "/api/v1/donations/don-105/claim",
        json={"ngoId": "ngo-1"},
        headers=ngo_headers,
    )
    assert res.status_code == 400
    assert "expired or unsafe" in res.json()["detail"].lower()


def test_admin_rbac_and_platform_endpoints(client: TestClient):
    donor_headers = _auth_header(client, "donor@replate.ai")
    admin_headers = _auth_header(client, "admin@replate.ai")

    forbidden = client.get("/api/v1/admin/overview", headers=donor_headers)
    assert forbidden.status_code == 403

    overview = client.get("/api/v1/admin/overview", headers=admin_headers)
    assert overview.status_code == 200
    assert len(overview.json()["users"]) >= 6

    pred = client.post(
        "/api/v1/predictions/surplus",
        json={
            "donorCategory": "catering",
            "dayOfWeek": "Friday",
            "expectedCovers": 300,
            "historicalAvgSurplusKg": 32,
            "isWeekendOrHoliday": False,
            "weatherCondition": "rainy",
            "specialEventActive": True,
        },
        headers=donor_headers,
    )
    assert pred.status_code == 200
    assert pred.json()["sourceLabel"] == "live_api"

    analytics = client.get("/api/v1/analytics/overview?range=30d&category=all", headers=admin_headers)
    assert analytics.status_code == 200
    assert analytics.json()["kpis"]["totalRescuedKg"] > 0
