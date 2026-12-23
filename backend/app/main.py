import os
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .database import Base, SessionLocal, engine, get_db
from .matching import REQUIREMENTS, rank_hospitals, haversine_km
from .models import Ambulance, Emergency, Hospital, PreAlert
from .seed import seed_database


app = FastAPI(
    title="PulseRoute API",
    description="Simulated emergency coordination and hospital readiness prototype.",
    version="0.1.0",
)
DEFAULT_ORIGINS = [
    "https://pulse-route-ten.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
extra_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("PULSEROUTE_CORS_ORIGINS", "").split(",")
    if origin.strip()
]
allow_origins = list(dict.fromkeys([*DEFAULT_ORIGINS, *extra_origins]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)


class MatchRequest(BaseModel):
    ambulance_id: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    speciality: str
    condition: str = Field(default="", max_length=240)
    severity: str = "Unknown"


class ConfirmRequest(BaseModel):
    hospital_id: str


class AcknowledgeRequest(BaseModel):
    status: str
    message: str = Field(default="", max_length=240)


def hospital_payload(hospital: Hospital) -> dict:
    age_hours = (
        datetime.now(timezone.utc)
        - (hospital.updated_at.replace(tzinfo=timezone.utc) if hospital.updated_at.tzinfo is None else hospital.updated_at)
    ).total_seconds() / 3600
    return {
        "id": hospital.id,
        "name": hospital.name,
        "address": hospital.address,
        "ward": hospital.ward,
        "latitude": hospital.latitude,
        "longitude": hospital.longitude,
        "emergency_department": hospital.emergency_department,
        "general_emergency_verified": hospital.general_emergency_verified,
        "specialities": hospital.specialities.split(","),
        "readiness": hospital.readiness,
        "confidence": hospital.confidence,
        "updated_at": hospital.updated_at.isoformat(),
        "stale": age_hours > 24,
        "resources": {resource.name: resource.available for resource in hospital.resources},
    }


@app.get("/")
def root() -> dict:
    return {
        "service": "PulseRoute API",
        "status": "ok",
        "data_mode": "SIMULATED",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "data_mode": "SIMULATED"}


@app.get("/api/hospitals")
def list_hospitals(db: Session = Depends(get_db)) -> list[dict]:
    hospitals = db.scalars(
        select(Hospital).options(selectinload(Hospital.resources)).order_by(Hospital.name)
    ).all()
    return [hospital_payload(hospital) for hospital in hospitals]


@app.get("/api/ambulances")
def list_ambulances(db: Session = Depends(get_db)) -> list[dict]:
    return [
        {
            "id": item.id,
            "call_sign": item.call_sign,
            "latitude": item.latitude,
            "longitude": item.longitude,
            "status": item.status,
        }
        for item in db.scalars(select(Ambulance).order_by(Ambulance.id)).all()
    ]


@app.post("/api/matching/recommend")
def recommend(request: MatchRequest, db: Session = Depends(get_db)) -> dict:
    ambulance = db.get(Ambulance, request.ambulance_id)
    if ambulance is None:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    emergency_id = f"EM-{uuid4().hex[:6].upper()}"
    emergency = Emergency(
        id=emergency_id,
        ambulance_id=request.ambulance_id,
        latitude=request.latitude,
        longitude=request.longitude,
        speciality=request.speciality,
        condition=request.condition,
        severity=request.severity,
        status="evaluating",
    )
    db.add(emergency)
    db.flush()
    hospitals = db.scalars(
        select(Hospital).options(selectinload(Hospital.resources))
    ).all()
    options = rank_hospitals(
        hospitals, request.latitude, request.longitude, request.speciality
    )
    emergency.status = "hospital_recommended"
    db.commit()
    return {
        "emergency_id": emergency_id,
        "recommendations": options,
        "data_mode": "SIMULATED",
        "route_note": "Travel times are prototype estimates, not live traffic or navigation.",
    }


@app.get("/api/emergencies")
def list_emergencies(db: Session = Depends(get_db)) -> list[dict]:
    rows = db.scalars(select(Emergency).order_by(Emergency.created_at.desc())).all()
    return [
        {
            "id": item.id,
            "ambulance_id": item.ambulance_id,
            "speciality": item.speciality,
            "condition": item.condition,
            "severity": item.severity,
            "status": item.status,
            "destination_id": item.destination_id,
            "created_at": item.created_at.isoformat(),
        }
        for item in rows
    ]


@app.post("/api/emergencies/{emergency_id}/confirm")
def confirm_destination(
    emergency_id: str, request: ConfirmRequest, db: Session = Depends(get_db)
) -> dict:
    emergency = db.get(Emergency, emergency_id)
    hospital = db.get(Hospital, request.hospital_id)
    if emergency is None or hospital is None:
        raise HTTPException(status_code=404, detail="Emergency or hospital not found")
    emergency.destination_id = hospital.id
    emergency.status = "prealert_sent"
    alert = PreAlert(
        id=f"PA-{uuid4().hex[:6].upper()}",
        emergency_id=emergency.id,
        hospital_id=hospital.id,
    )
    db.add(alert)
    db.commit()
    return {
        "id": alert.id,
        "emergency_id": emergency.id,
        "hospital_id": hospital.id,
        "status": alert.status,
    }


@app.get("/api/emergencies/{emergency_id}/alternatives")
def emergency_alternatives(emergency_id: str, db: Session = Depends(get_db)) -> dict:
    emergency = db.get(Emergency, emergency_id)
    if emergency is None:
        raise HTTPException(status_code=404, detail="Emergency not found")
    hospitals = db.scalars(
        select(Hospital).options(selectinload(Hospital.resources))
    ).all()
    declined_ids = set(
        db.scalars(
            select(PreAlert.hospital_id).where(
                PreAlert.emergency_id == emergency_id,
                PreAlert.status == "declined",
            )
        ).all()
    )
    recommendations = rank_hospitals(
        hospitals, emergency.latitude, emergency.longitude, emergency.speciality
    )
    return {
        "emergency_id": emergency_id,
        "recommendations": [
            item for item in recommendations
            if item["hospital_id"] not in declined_ids
        ],
        "dispatcher_review_required": True,
    }


@app.get("/api/alerts")
def list_alerts(db: Session = Depends(get_db)) -> list[dict]:
    rows = db.scalars(select(PreAlert).order_by(PreAlert.created_at.desc())).all()
    results = []
    for alert in rows:
        emergency = db.get(Emergency, alert.emergency_id)
        hospital = db.get(Hospital, alert.hospital_id)
        if emergency is None or hospital is None:
            raise HTTPException(status_code=500, detail="Pre-alert record is missing its linked emergency or hospital")
        distance = haversine_km(
            emergency.latitude, emergency.longitude, hospital.latitude, hospital.longitude
        )
        requirements = REQUIREMENTS.get(
            emergency.speciality, REQUIREMENTS["General Emergency"]
        )
        results.append({
            "id": alert.id,
            "emergency_id": alert.emergency_id,
            "hospital_id": alert.hospital_id,
            "hospital_name": hospital.name,
            "ambulance_id": emergency.ambulance_id,
            "speciality": emergency.speciality,
            "condition": emergency.condition,
            "severity": emergency.severity,
            "eta_minutes": max(4, round(distance / 0.42)),
            "required_resources": list(requirements["resources"]),
            "status": alert.status,
            "message": alert.message,
            "created_at": alert.created_at.isoformat(),
        })
    return results


@app.patch("/api/alerts/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: str,
    request: AcknowledgeRequest,
    db: Session = Depends(get_db),
) -> dict:
    if request.status not in {"accepted", "verification_required", "declined"}:
        raise HTTPException(status_code=422, detail="Unsupported acknowledgement status")
    alert = db.get(PreAlert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Pre-alert not found")
    alert.status = request.status
    alert.message = request.message
    emergency = db.get(Emergency, alert.emergency_id)
    if request.status == "accepted":
        emergency.status = "hospital_acknowledged"
    elif request.status == "declined":
        emergency.status = "dispatcher_review_required"
    db.commit()
    return {"id": alert.id, "status": alert.status, "message": alert.message}


@app.get("/api/overview")
def overview(db: Session = Depends(get_db)) -> dict:
    hospitals = db.scalars(select(Hospital)).all()
    emergencies = db.scalars(select(Emergency)).all()
    alerts = db.scalars(select(PreAlert)).all()
    return {
        "hospital_count": len(hospitals),
        "available_ambulances": len(
            db.scalars(select(Ambulance).where(Ambulance.status == "available")).all()
        ),
        "active_emergencies": sum(
            item.status not in {"patient_arrived", "case_completed"} for item in emergencies
        ),
        "pending_alerts": sum(
            item.status == "awaiting_acknowledgement" for item in alerts
        ),
        "average_readiness": round(
            sum(item.readiness for item in hospitals) / len(hospitals)
        ) if hospitals else 0,
        "data_mode": "SIMULATED",
    }
