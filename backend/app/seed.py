from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Ambulance, Hospital, HospitalResource, utc_now


DEMO_HOSPITALS = [
    {
        "id": "H-AND-01",
        "name": "Andheri Response Centre",
        "address": "Andheri East, Mumbai",
        "ward": "Andheri",
        "lat": 19.1197,
        "lng": 72.8468,
        "specialities": ["Cardiology", "Trauma", "Pulmonology", "General Emergency"],
        "verified": True,
        "readiness": 93,
        "confidence": 96,
        "resources": {"ICU bed": 4, "Ventilator": 3, "Cardiac unit": 2},
    },
    {
        "id": "H-BAN-02",
        "name": "Bandra Central Hospital",
        "address": "Bandra West, Mumbai",
        "ward": "Bandra",
        "lat": 19.0544,
        "lng": 72.8402,
        "specialities": ["Cardiology", "Neurology", "Orthopedics", "General Emergency"],
        "verified": True,
        "readiness": 82,
        "confidence": 90,
        "resources": {"ICU bed": 0, "Ventilator": 2, "Cardiac unit": 1},
    },
    {
        "id": "H-DAD-03",
        "name": "Dadar Urgent Care",
        "address": "Dadar East, Mumbai",
        "ward": "Dadar",
        "lat": 19.0178,
        "lng": 72.8478,
        "specialities": ["Trauma", "Orthopedics", "General Emergency"],
        "verified": True,
        "readiness": 76,
        "confidence": 88,
        "resources": {"ICU bed": 2, "Ventilator": 1, "Cardiac unit": 0},
    },
    {
        "id": "H-SIO-04",
        "name": "Sion Medical Pavilion",
        "address": "Sion, Mumbai",
        "ward": "Sion",
        "lat": 19.0434,
        "lng": 72.8618,
        "specialities": ["Cardiology", "Neurology", "Trauma", "General Emergency"],
        "verified": True,
        "readiness": 88,
        "confidence": 91,
        "resources": {"ICU bed": 3, "Ventilator": 2, "Cardiac unit": 1},
    },
    {
        "id": "H-KUR-05",
        "name": "Kurla Emergency Clinic",
        "address": "Kurla West, Mumbai",
        "ward": "Kurla",
        "lat": 19.0726,
        "lng": 72.8826,
        "specialities": ["Orthopedics", "Nephrology", "General Emergency"],
        "verified": True,
        "readiness": 68,
        "confidence": 62,
        "resources": {"ICU bed": 1, "Ventilator": 0, "Cardiac unit": 0},
    },
    {
        "id": "H-POW-06",
        "name": "Powai Advanced Care",
        "address": "Powai, Mumbai",
        "ward": "Powai",
        "lat": 19.1176,
        "lng": 72.9060,
        "specialities": [
            "Cardiology", "Neurology", "Pulmonology", "Nephrology",
            "Obstetrics", "Pediatrics", "Burns", "General Emergency",
        ],
        "verified": True,
        "readiness": 96,
        "confidence": 94,
        "resources": {"ICU bed": 5, "Ventilator": 4, "Cardiac unit": 3},
    },
    {
        "id": "H-THA-07",
        "name": "Thane North Response",
        "address": "Thane West, Thane",
        "ward": "Thane",
        "lat": 19.2183,
        "lng": 72.9781,
        "specialities": ["Trauma", "Cardiology", "General Emergency"],
        "verified": True,
        "readiness": 81,
        "confidence": 90,
        "resources": {"ICU bed": 2, "Ventilator": 2, "Cardiac unit": 1},
    },
    {
        "id": "H-NAV-08",
        "name": "Navi Mumbai Demo Hospital",
        "address": "Vashi, Navi Mumbai",
        "ward": "Navi Mumbai",
        "lat": 19.0760,
        "lng": 73.0037,
        "specialities": ["Neurology", "Obstetrics", "Pediatrics", "General Emergency"],
        "verified": False,
        "readiness": 72,
        "confidence": 38,
        "resources": {"ICU bed": 2, "Ventilator": 1, "Cardiac unit": 0},
        "stale": True,
    },
]

DEMO_AMBULANCES = [
    ("AMB-104", "Unit 104 · Andheri", 19.1150, 72.8540, "available"),
    ("AMB-218", "Unit 218 · Bandra", 19.0601, 72.8365, "en_route"),
    ("AMB-307", "Unit 307 · Sion", 19.0385, 72.8552, "available"),
    ("AMB-412", "Unit 412 · Thane", 19.2111, 72.9732, "available"),
]


def seed_database(db: Session) -> None:
    if db.scalar(select(Hospital.id).limit(1)):
        return

    for data in DEMO_HOSPITALS:
        updated = utc_now() - timedelta(hours=31 if data.get("stale") else 1)
        hospital = Hospital(
            id=data["id"],
            name=data["name"],
            address=data["address"],
            ward=data["ward"],
            latitude=data["lat"],
            longitude=data["lng"],
            specialities=",".join(data["specialities"]),
            general_emergency_verified=data["verified"],
            readiness=data["readiness"],
            confidence=data["confidence"],
            updated_at=updated,
        )
        hospital.resources = [
            HospitalResource(
                name=name,
                available=count,
                operational=count >= 0,
                updated_at=updated,
            )
            for name, count in data["resources"].items()
        ]
        db.add(hospital)

    for ambulance_id, call_sign, lat, lng, status in DEMO_AMBULANCES:
        db.add(
            Ambulance(
                id=ambulance_id,
                call_sign=call_sign,
                latitude=lat,
                longitude=lng,
                status=status,
            )
        )

    db.commit()
