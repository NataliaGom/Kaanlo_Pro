from datetime import date, time
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from .services import clinic_now

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
OptionalText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)]
Notes = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
RequiredNotes = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
Reference = Annotated[int, Field(gt=0)]
Quantity = Annotated[int, Field(ge=0, le=1_000_000)]
Cents = Annotated[int, Field(ge=0, le=100_000_000)]
Duration = Annotated[int, Field(ge=5, le=180)]
Role = Literal["owner", "clinic"]
AppointmentType = Literal["Consulta", "Seguimiento", "Urgente", "Baño"]
AppointmentStatus = Literal["Por confirmar", "Confirmada", "Ya llegó", "Completada", "Cancelada"]
PaymentMethod = Literal["Efectivo", "Tarjeta", "Transferencia"]


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Record(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int


class Credentials(Payload):
    email: Email
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class User(Record):
    name: str
    email: str
    role: Role
    clinic_name: str


class OwnerInput(Payload):
    name: Short
    email: Email
    phone: OptionalText = ""


class Owner(OwnerInput, Record):
    pass


class PetInput(Payload):
    name: Short
    species: Short
    breed: OptionalText = ""
    birth_date: date | None = None
    weight_kg: Annotated[float, Field(gt=0, le=2000, allow_inf_nan=False)] | None = None
    sex: Literal["Macho", "Hembra", "Sin especificar"] = "Sin especificar"
    color: OptionalText = ""
    microchip: Short | None = None

    @field_validator("birth_date")
    @classmethod
    def birth_in_past(cls, value):
        if value and value > clinic_now().date():
            raise ValueError("La fecha de nacimiento debe ser hoy o anterior.")
        return value


class PetCreate(PetInput):
    owner_id: Reference | None = None


class Pet(PetInput, Record):
    owner_id: int
    photo: str | None


class Schedule(Payload):
    date: date
    time: time

    @field_validator("time")
    @classmethod
    def local_minutes(cls, value):
        if value.tzinfo is not None or value.second or value.microsecond:
            raise ValueError("Usa hora local en formato HH:MM.")
        return value


class AppointmentInput(Schedule):
    pet_id: Reference
    type: AppointmentType
    reason: RequiredNotes
    duration_minutes: Duration = 30


class Appointment(AppointmentInput, Record):
    status: AppointmentStatus


class StatusUpdate(Payload):
    status: AppointmentStatus


class ConsultationInput(Payload):
    date: date
    reason: Short
    diagnosis: RequiredNotes
    notes: Notes = ""
    follow_up: date | None = None

    @model_validator(mode="after")
    def check_dates(self):
        if self.follow_up and self.follow_up < self.date:
            raise ValueError("La revisión debe ser posterior o igual a la consulta.")
        return self


class Consultation(ConsultationInput, Record):
    pet_id: int


class VaccinationInput(Payload):
    date: date
    name: Short
    lot: OptionalText = ""
    next_dose: date | None = None

    @model_validator(mode="after")
    def check_dates(self):
        if self.next_dose and self.next_dose <= self.date:
            raise ValueError("La siguiente dosis debe ser posterior a la aplicación.")
        return self


class Vaccination(VaccinationInput, Record):
    pet_id: int


class TreatmentInput(Payload):
    date: date
    name: Short
    instructions: RequiredNotes
    end_date: date | None = None
    follow_up: date | None = None

    @model_validator(mode="after")
    def check_dates(self):
        if any(day and day < self.date for day in (self.end_date, self.follow_up)):
            raise ValueError("El fin y la revisión deben ser posteriores o iguales al inicio.")
        return self


class Treatment(TreatmentInput, Record):
    pet_id: int


class ServiceInput(Payload):
    name: Short
    price_cents: Cents


class Service(ServiceInput, Record):
    pass


class PaymentInput(Payload):
    date: date
    service_id: Reference
    amount_cents: Annotated[int, Field(gt=0, le=100_000_000)]
    method: PaymentMethod


class Payment(PaymentInput, Record):
    pet_id: int
    service_name: str


class ProductInput(Payload):
    sku: Short
    name: Short
    stock: Quantity
    minimum_stock: Quantity


class Product(ProductInput, Record):
    pass


class Reminder(BaseModel):
    date: date
    type: Literal["Vacunación", "Consulta", "Tratamiento"]
    title: str
    pet_id: int
    record_id: int


class Report(BaseModel):
    appointments: int
    consultations: int
    payments: int
    revenue_cents: int
