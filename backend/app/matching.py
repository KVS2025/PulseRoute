from datetime import datetime, timezone
from math import asin, cos, radians, sin, sqrt

from .models import Hospital


REQUIREMENTS = {
    "Cardiology": {"specialities": ("Cardiology",), "resources": ("Cardiac unit", "ICU bed")},
    "Neurology": {"specialities": ("Neurology",), "resources": ("ICU bed",)},
    "Gastroenterology": {"specialities": ("Gastroenterology", "Hepatology"), "resources": ()},
    "Trauma": {"specialities": ("Trauma",), "resources": ("ICU bed",)},
    "Orthopedics": {"specialities": ("Orthopedics",), "resources": ()},
    "Pulmonology": {"specialities": ("Pulmonology",), "resources": ("Ventilator",)},
    "Nephrology": {"specialities": ("Nephrology",), "resources": ()},
    "Obstetrics": {"specialities": ("Obstetrics",), "resources": ()},
    "Pediatrics": {"specialities": ("Pediatrics",), "resources": ()},
    "Burns": {"specialities": ("Burns",), "resources": ("ICU bed",)},
    "General Emergency": {"specialities": ("General Emergency",), "resources": ()},
}
UNKNOWN_LABELS = {"Unknown", "Not Sure / Unknown", "unknown"}
MAX_DATA_AGE_HOURS = 24


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius_km = 6371.0
    delta_lat = radians(lat2 - lat1)
    delta_lon = radians(lon2 - lon1)
    value = (
        sin(delta_lat / 2) ** 2
        + cos(radians(lat1)) * cos(radians(lat2)) * sin(delta_lon / 2) ** 2
    )
    return earth_radius_km * 2 * asin(sqrt(value))


def rank_hospitals(
    hospitals: list[Hospital], latitude: float, longitude: float, speciality: str
) -> list[dict]:
    is_unknown = speciality in UNKNOWN_LABELS
    requirements = REQUIREMENTS.get(
        speciality, REQUIREMENTS["General Emergency"]
    )
    recommendations = []

    for hospital in hospitals:
        distance = haversine_km(
            latitude, longitude, hospital.latitude, hospital.longitude
        )
        travel_minutes = max(4, round(distance / 0.42))
        age_hours = (datetime.now(timezone.utc) - _as_utc(hospital.updated_at)).total_seconds() / 3600
        stale = age_hours > MAX_DATA_AGE_HOURS
        names = {resource.name: resource for resource in hospital.resources}
        warnings = []
        reasons = []
        eligible = True
        status = "verified"

        if hospital.operating_status != "operational" or not hospital.emergency_department:
            eligible = False
            warnings.append("Emergency department unavailable")

        if is_unknown:
            eligible = bool(
                eligible
                and hospital.general_emergency_verified
                and "General Emergency" in hospital.specialities.split(",")
            )
            if not hospital.general_emergency_verified:
                status = "verification_required"
                warnings.append("General emergency capability is not verified")
            reasons.append("Nearest hospital with verified general emergency capability")
        else:
            if not any(item in hospital.specialities.split(",") for item in requirements["specialities"]):
                eligible = False
                warnings.append(f"{speciality} capability not listed")
            for required_resource in requirements["resources"]:
                resource = names.get(required_resource)
                if resource is None:
                    eligible = False
                    status = "verification_required"
                    warnings.append(f"{required_resource} availability not reported")
                elif not resource.operational or resource.available <= 0:
                    eligible = False
                    warnings.append(f"No {required_resource.lower()} currently reported")
                elif (datetime.now(timezone.utc) - _as_utc(resource.updated_at)).total_seconds() / 3600 > MAX_DATA_AGE_HOURS:
                    status = "verification_required"
                    warnings.append(f"{required_resource} data is stale")
            if stale:
                status = "verification_required"
                warnings.append("Hospital readiness data is older than 24 hours")
            if eligible:
                reasons.append(f"Reported {speciality.lower()} capability")
                reasons.append("Required resources reported available")

        if stale or hospital.confidence < 60:
            status = "verification_required"
            if not stale:
                warnings.append("Low-confidence readiness information")

        readiness = max(0, min(100, hospital.readiness))
        travel_score = max(0, 100 - travel_minutes * 1.6)
        score = round(readiness * 0.4 + travel_score * 0.35 + 80 * 0.15 + hospital.confidence * 0.1)
        recommendations.append(
            {
                "hospital_id": hospital.id,
                "name": hospital.name,
                "ward": hospital.ward,
                "address": hospital.address,
                "latitude": hospital.latitude,
                "longitude": hospital.longitude,
                "eligible": eligible,
                "status": status,
                "score": score if eligible else None,
                "readiness": readiness,
                "confidence": hospital.confidence,
                "distance_km": round(distance, 1),
                "eta_minutes": travel_minutes,
                "resources": {name: resource.available for name, resource in names.items()},
                "required_resources": list(requirements["resources"]),
                "updated_at": _as_utc(hospital.updated_at).isoformat(),
                "warnings": list(dict.fromkeys(warnings)),
                "reasons": reasons,
            }
        )

    if is_unknown:
        recommendations.sort(key=lambda item: (not item["eligible"], item["eta_minutes"]))
    else:
        recommendations.sort(
            key=lambda item: (
                not item["eligible"],
                item["status"] != "verified",
                -(item["score"] or 0),
                item["eta_minutes"],
            )
        )
    return recommendations


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)
