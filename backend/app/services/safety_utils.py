from datetime import datetime, timezone
from math import atan2, cos, radians, sin, sqrt
from typing import Any, Dict, Optional


def assess_storage_temperature(condition: str, temp_c: float) -> Dict[str, Any]:
    """Evaluate storage temperature compliance using the same thresholds as the frontend."""
    if condition == "refrigerated":
        within = 0 <= temp_c <= 5
        return {
            "withinRange": within,
            "recommendedRangeLabel": "0°C to 5°C",
            "minC": 0,
            "maxC": 5,
            "warningMessage": None
            if within
            else f"Recorded temperature ({temp_c}°C) is outside safe chilled limits (0°C–5°C). Risk of bacterial growth.",
        }
    if condition == "frozen":
        within = temp_c <= -15
        return {
            "withinRange": within,
            "recommendedRangeLabel": "-18°C or lower",
            "minC": -25,
            "maxC": -15,
            "warningMessage": None
            if within
            else f"Recorded temperature ({temp_c}°C) exceeds frozen threshold (-15°C max). Inspect for thawing.",
        }
    if condition == "hot_held":
        within = temp_c >= 60
        return {
            "withinRange": within,
            "recommendedRangeLabel": "60°C or higher",
            "minC": 60,
            "maxC": 85,
            "warningMessage": None
            if within
            else f"Recorded temperature ({temp_c}°C) is below hot-holding safety threshold (60°C). Do not distribute without verified reheating/clearance.",
        }
    within = 10 <= temp_c <= 26
    return {
        "withinRange": within,
        "recommendedRangeLabel": "10°C to 26°C",
        "minC": 10,
        "maxC": 26,
        "warningMessage": None
        if within
        else f"Ambient storage ({temp_c}°C) is outside recommended 10°C–26°C range.",
    }


def is_donation_expired(expiry_iso: str) -> bool:
    """Return True when an ISO timestamp is in the past."""
    try:
        parsed = datetime.fromisoformat(expiry_iso.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed <= datetime.now(timezone.utc)
    except ValueError:
        return False


def haversine_km(a: Dict[str, float], b: Dict[str, float]) -> float:
    """Compute great-circle distance in kilometers rounded to one decimal."""
    r = 6371.0
    d_lat = radians(b["lat"] - a["lat"])
    d_lng = radians(b["lng"] - a["lng"])
    sin_lat = sin(d_lat / 2)
    sin_lng = sin(d_lng / 2)
    x = sin_lat * sin_lat + cos(radians(a["lat"])) * cos(radians(b["lat"])) * sin_lng * sin_lng
    return round(r * 2 * atan2(sqrt(x), sqrt(1 - x)) * 10) / 10


def required_temp_range_label(condition: str) -> str:
    if condition == "refrigerated":
        return "0°C – 5°C"
    if condition == "hot_held":
        return "60°C+"
    if condition == "frozen":
        return "-18°C or lower"
    return "10°C – 26°C"


def format_category_label(category: str) -> str:
    labels = {
        "cooked_meals": "Cooked Meals",
        "bakery_pastry": "Bakery & Pastry",
        "fresh_produce": "Fresh Produce",
        "dairy_chilled": "Dairy & Chilled",
        "packaged_dry": "Packaged & Dry",
        "beverages": "Beverages",
    }
    return labels.get(category, category.replace("_", " ").title())


def strip_mongo_id(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if doc is None:
        return None
    return {k: v for k, v in doc.items() if k != "_id"}
