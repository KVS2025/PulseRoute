from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Hospital(Base):
    __tablename__ = "hospitals"

    id: Mapped[str] = mapped_column(String(12), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    address: Mapped[str] = mapped_column(String(180), nullable=False)
    ward: Mapped[str] = mapped_column(String(60), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    emergency_department: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    operating_status: Mapped[str] = mapped_column(String(24), default="operational")
    specialities: Mapped[str] = mapped_column(Text, default="")
    general_emergency_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    readiness: Mapped[int] = mapped_column(Integer, default=0)
    confidence: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    resources: Mapped[list["HospitalResource"]] = relationship(
        back_populates="hospital", cascade="all, delete-orphan"
    )


class HospitalResource(Base):
    __tablename__ = "hospital_resources"

    id: Mapped[int] = mapped_column(primary_key=True)
    hospital_id: Mapped[str] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(70), nullable=False)
    available: Mapped[int] = mapped_column(Integer, default=0)
    operational: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    hospital: Mapped[Hospital] = relationship(back_populates="resources")


class Ambulance(Base):
    __tablename__ = "ambulances"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    call_sign: Mapped[str] = mapped_column(String(80), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="available")


class Emergency(Base):
    __tablename__ = "emergencies"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    ambulance_id: Mapped[str] = mapped_column(ForeignKey("ambulances.id"), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    speciality: Mapped[str] = mapped_column(String(40), nullable=False)
    condition: Mapped[str] = mapped_column(String(240), default="")
    severity: Mapped[str] = mapped_column(String(24), default="Unknown")
    status: Mapped[str] = mapped_column(String(32), default="evaluating")
    destination_id: Mapped[str | None] = mapped_column(ForeignKey("hospitals.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PreAlert(Base):
    __tablename__ = "prealerts"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    emergency_id: Mapped[str] = mapped_column(ForeignKey("emergencies.id"), nullable=False)
    hospital_id: Mapped[str] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="awaiting_acknowledgement")
    message: Mapped[str] = mapped_column(String(240), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
