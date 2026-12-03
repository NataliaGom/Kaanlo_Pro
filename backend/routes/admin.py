from datetime import timedelta

from fastapi import APIRouter
from sqlalchemy import func, select

from .. import models as m, schemas as s
from ..auth import ClinicAccount, Db
from ..services import clinic_now, latest_vaccinations
from .common import apply_fields, find, save

router = APIRouter(tags=["Operación de clínica"])


@router.get("/services", response_model=list[s.Service])
def list_services(db: Db, account: ClinicAccount):
    return db.scalars(select(m.Service).order_by(m.Service.name)).all()


@router.post("/services", response_model=s.Service, status_code=201)
def create_service(payload: s.ServiceInput, db: Db, account: ClinicAccount):
    return save(db, m.Service(**payload.model_dump()), "Ya existe un servicio con ese nombre.")


@router.put("/services/{service_id}", response_model=s.Service)
def update_service(service_id: int, payload: s.ServiceInput, db: Db, account: ClinicAccount):
    service = apply_fields(find(db, m.Service, service_id), payload.model_dump())
    return save(db, service, "Ya existe un servicio con ese nombre.")


@router.get("/payments", response_model=list[s.Payment])
def list_payments(db: Db, account: ClinicAccount):
    return db.scalars(select(m.Payment).order_by(m.Payment.date.desc(), m.Payment.id.desc())).all()


@router.get("/inventory", response_model=list[s.Product])
def list_products(db: Db, account: ClinicAccount):
    return db.scalars(select(m.Product).order_by(m.Product.name)).all()


@router.post("/inventory", response_model=s.Product, status_code=201)
def create_product(payload: s.ProductInput, db: Db, account: ClinicAccount):
    return save(db, m.Product(**payload.model_dump()), "Ya existe un producto con ese SKU.")


@router.put("/inventory/{product_id}", response_model=s.Product)
def update_product(product_id: int, payload: s.ProductInput, db: Db, account: ClinicAccount):
    product = apply_fields(find(db, m.Product, product_id), payload.model_dump())
    return save(db, product, "Ya existe un producto con ese SKU.")


@router.get("/reports", response_model=s.Report)
def read_report(db: Db, account: ClinicAccount):
    payments, total = db.execute(select(func.count(m.Payment.id), func.sum(m.Payment.amount_cents))).one()
    return s.Report(
        appointments=db.scalar(select(func.count()).select_from(m.Appointment)),
        consultations=db.scalar(select(func.count()).select_from(m.Consultation)),
        payments=payments, revenue_cents=total or 0,
    )


@router.get("/reports/vaccine-reminders", response_model=list[s.Reminder])
def vaccine_reminders(db: Db, account: ClinicAccount):
    cutoff = clinic_now().date() + timedelta(days=30)
    records = db.scalars(select(m.Vaccination).order_by(m.Vaccination.date.desc(), m.Vaccination.id.desc()))
    reminders = [
        s.Reminder(date=dose.next_dose, type="Vacunación", title=dose.name,
                   pet_id=dose.pet_id, record_id=dose.id)
        for dose in latest_vaccinations(records) if dose.next_dose and dose.next_dose <= cutoff
    ]
    return sorted(reminders, key=lambda item: item.date)
