from typing import TypeVar

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models as m

Model = TypeVar("Model", bound=m.Base)


def find(db: Session, model: type[Model], key: int) -> Model:
    record = db.get(model, key)
    if record is None:
        raise HTTPException(404, "No se encontró el registro.")
    return record


def pet_scope(account: m.Account):
    query = select(m.Pet)
    if account.role == "owner":
        query = query.where(m.Pet.owner_id == account.owner_id)
    return query


def accessible_pet(db: Session, account: m.Account, pet_id: int) -> m.Pet:
    pet = db.scalar(pet_scope(account).where(m.Pet.id == pet_id))
    if pet is None:
        raise HTTPException(404, "No se encontró la mascota.")
    return pet


def save(db: Session, record: Model, conflict: str = "El registro entra en conflicto con otro."):
    db.add(record)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, conflict) from exc
    db.refresh(record)
    return record


def apply_fields(record: Model, values: dict) -> Model:
    for name, value in values.items():
        setattr(record, name, value)
    return record
