from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m, schemas as s
from ..auth import Account, ClinicAccount, Db
from ..services import clinic_now, latest_vaccinations
from .common import accessible_pet, apply_fields, find, pet_scope, save

router = APIRouter(tags=["Propietarios y expediente"])


@router.get("/owners", response_model=list[s.Owner])
def list_owners(db: Db, account: ClinicAccount):
    return db.scalars(select(m.Owner).order_by(m.Owner.name, m.Owner.id)).all()


@router.post("/owners", response_model=s.Owner, status_code=201)
def create_owner(payload: s.OwnerInput, db: Db, account: ClinicAccount):
    values = payload.model_dump()
    values["email"] = payload.email.lower()
    return save(db, m.Owner(**values), "Ya existe un propietario con ese correo de contacto.")


@router.put("/owners/{owner_id}", response_model=s.Owner)
def update_owner(owner_id: int, payload: s.OwnerInput, db: Db, account: ClinicAccount):
    values = payload.model_dump()
    values["email"] = payload.email.lower()
    owner = apply_fields(find(db, m.Owner, owner_id), values)
    return save(db, owner, "Ya existe un propietario con ese correo de contacto.")


@router.get("/pets", response_model=list[s.Pet])
def list_pets(db: Db, account: Account):
    return db.scalars(pet_scope(account).order_by(m.Pet.id)).all()


@router.post("/pets", response_model=s.Pet, status_code=201)
def create_pet(payload: s.PetCreate, db: Db, account: Account):
    owner_id = payload.owner_id
    if account.role == "owner":
        if owner_id is not None and owner_id != account.owner_id:
            raise HTTPException(404, "No se encontró el propietario.")
        owner_id = account.owner_id
    if owner_id is None:
        raise HTTPException(422, "Selecciona un propietario.")
    find(db, m.Owner, owner_id)
    pet = m.Pet(owner_id=owner_id, **payload.model_dump(exclude={"owner_id"}))
    return save(db, pet, "Ya existe una mascota con ese microchip.")


@router.get("/pets/{pet_id}", response_model=s.Pet)
def read_pet(pet_id: int, db: Db, account: Account):
    return accessible_pet(db, account, pet_id)


@router.put("/pets/{pet_id}", response_model=s.Pet)
def update_pet(pet_id: int, payload: s.PetInput, db: Db, account: Account):
    pet = apply_fields(accessible_pet(db, account, pet_id), payload.model_dump())
    return save(db, pet, "Ya existe una mascota con ese microchip.")


def pet_records(db: Session, model, pet_id: int):
    return db.scalars(select(model).where(model.pet_id == pet_id)
                      .order_by(model.date.desc(), model.id.desc())).all()


@router.get("/pets/{pet_id}/consultations", response_model=list[s.Consultation])
def list_consultations(pet_id: int, db: Db, account: Account):
    accessible_pet(db, account, pet_id)
    return pet_records(db, m.Consultation, pet_id)


@router.post("/pets/{pet_id}/consultations", response_model=s.Consultation, status_code=201)
def add_consultation(pet_id: int, payload: s.ConsultationInput, db: Db, account: ClinicAccount):
    accessible_pet(db, account, pet_id)
    if payload.date > clinic_now().date():
        raise HTTPException(422, "Una consulta registrada debe haber ocurrido.")
    return save(db, m.Consultation(pet_id=pet_id, **payload.model_dump()))


@router.get("/pets/{pet_id}/vaccinations", response_model=list[s.Vaccination])
def list_vaccinations(pet_id: int, db: Db, account: Account):
    accessible_pet(db, account, pet_id)
    return pet_records(db, m.Vaccination, pet_id)


@router.post("/pets/{pet_id}/vaccinations", response_model=s.Vaccination, status_code=201)
def add_vaccination(pet_id: int, payload: s.VaccinationInput, db: Db, account: ClinicAccount):
    accessible_pet(db, account, pet_id)
    if payload.date > clinic_now().date():
        raise HTTPException(422, "La aplicación de la vacuna debe haber ocurrido.")
    return save(db, m.Vaccination(pet_id=pet_id, **payload.model_dump()))


@router.get("/pets/{pet_id}/treatments", response_model=list[s.Treatment])
def list_treatments(pet_id: int, db: Db, account: Account):
    accessible_pet(db, account, pet_id)
    return pet_records(db, m.Treatment, pet_id)


@router.post("/pets/{pet_id}/treatments", response_model=s.Treatment, status_code=201)
def add_treatment(pet_id: int, payload: s.TreatmentInput, db: Db, account: ClinicAccount):
    accessible_pet(db, account, pet_id)
    return save(db, m.Treatment(pet_id=pet_id, **payload.model_dump()))


@router.get("/pets/{pet_id}/reminders", response_model=list[s.Reminder])
def list_reminders(pet_id: int, db: Db, account: Account):
    accessible_pet(db, account, pet_id)
    today = clinic_now().date()
    vaccines = latest_vaccinations(pet_records(db, m.Vaccination, pet_id))
    reminders = [
        s.Reminder(date=record.next_dose, type="Vacunación", title=record.name,
                   pet_id=pet_id, record_id=record.id)
        for record in vaccines if record.next_dose
    ]
    for consultation in pet_records(db, m.Consultation, pet_id):
        if consultation.follow_up and consultation.follow_up >= today:
            reminders.append(s.Reminder(date=consultation.follow_up, type="Consulta",
                                        title=consultation.reason, pet_id=pet_id,
                                        record_id=consultation.id))
    for treatment in pet_records(db, m.Treatment, pet_id):
        if treatment.follow_up and treatment.follow_up >= today:
            reminders.append(s.Reminder(date=treatment.follow_up, type="Tratamiento",
                                        title=treatment.name, pet_id=pet_id,
                                        record_id=treatment.id))
    return sorted(reminders, key=lambda item: item.date)


@router.get("/pets/{pet_id}/payments", response_model=list[s.Payment])
def list_pet_payments(pet_id: int, db: Db, account: Account):
    accessible_pet(db, account, pet_id)
    return pet_records(db, m.Payment, pet_id)


@router.post("/pets/{pet_id}/payments", response_model=s.Payment, status_code=201)
def add_payment(pet_id: int, payload: s.PaymentInput, db: Db, account: ClinicAccount):
    accessible_pet(db, account, pet_id)
    if payload.date > clinic_now().date():
        raise HTTPException(422, "La fecha de pago debe ser hoy o anterior.")
    service = find(db, m.Service, payload.service_id)
    return save(db, m.Payment(pet_id=pet_id, service_name=service.name, **payload.model_dump()))
