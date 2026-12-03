from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import models as m, schemas as s
from ..auth import Account, ClinicAccount, Db, clinic_for_account
from ..services import APPOINTMENT_TRANSITIONS, is_future_schedule
from .common import accessible_pet, save

router = APIRouter(prefix="/appointments", tags=["Citas"])

def appointment_scope(db: Session, account: m.Account):
    clinic = clinic_for_account(db, account)
    query = select(m.Appointment).where(m.Appointment.clinic_id == clinic.id)
    if account.role == "owner":
        query = query.join(m.Pet).where(m.Pet.owner_id == account.owner_id)
    return query


def find_appointment(db: Session, account: m.Account, appointment_id: int) -> m.Appointment:
    appointment = db.scalar(appointment_scope(db, account).where(m.Appointment.id == appointment_id))
    if appointment is None:
        raise HTTPException(404, "No se encontró la cita.")
    return appointment


def require_future(schedule: s.Schedule):
    if not is_future_schedule(schedule.date, schedule.time):
        raise HTTPException(422, "Elige una fecha y hora futuras.")


def change_appointment(db: Session, current: m.Appointment, **values):
    result = db.execute(update(m.Appointment)
                        .where(m.Appointment.id == current.id, m.Appointment.status == current.status,
                               m.Appointment.date == current.date, m.Appointment.time == current.time)
                        .values(**values))
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "La cita cambió. Actualiza la agenda e inténtalo de nuevo.")
    db.commit()
    db.refresh(current)
    return current


@router.get("", response_model=list[s.Appointment])
def list_appointments(db: Db, account: Account, date_: Annotated[date | None, Query(alias="date")] = None,
                      pet_id: int | None = None):
    query = appointment_scope(db, account)
    if date_:
        query = query.where(m.Appointment.date == date_)
    if pet_id is not None:
        accessible_pet(db, account, pet_id)
        query = query.where(m.Appointment.pet_id == pet_id)
    return db.scalars(query.order_by(m.Appointment.date, m.Appointment.time, m.Appointment.id)).all()


@router.post("", response_model=s.Appointment, status_code=201)
def create_appointment(payload: s.AppointmentInput, db: Db, account: Account):
    accessible_pet(db, account, payload.pet_id)
    if account.role == "owner":
        require_future(payload)
    status = "Por confirmar" if account.role == "owner" else "Confirmada"
    clinic = clinic_for_account(db, account)
    return save(db, m.Appointment(clinic_id=clinic.id, status=status, **payload.model_dump()))


@router.patch("/{appointment_id}/schedule", response_model=s.Appointment)
def reschedule(appointment_id: int, payload: s.Schedule, db: Db, account: Account):
    appointment = find_appointment(db, account, appointment_id)
    if appointment.status not in {"Por confirmar", "Confirmada"}:
        raise HTTPException(409, "Solo se pueden reprogramar citas pendientes o confirmadas.")
    require_future(s.Schedule(date=appointment.date, time=appointment.time))
    require_future(payload)
    status = "Por confirmar" if account.role == "owner" else appointment.status
    return change_appointment(db, appointment, **payload.model_dump(), status=status)


@router.patch("/{appointment_id}/status", response_model=s.Appointment)
def update_status(appointment_id: int, payload: s.StatusUpdate, db: Db, account: ClinicAccount):
    appointment = find_appointment(db, account, appointment_id)
    if payload.status == appointment.status:
        return appointment
    if payload.status not in APPOINTMENT_TRANSITIONS[appointment.status]:
        raise HTTPException(409, "Ese cambio de estado no está disponible para esta cita.")
    return change_appointment(db, appointment, status=payload.status)
