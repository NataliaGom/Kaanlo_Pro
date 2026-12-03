from datetime import date as Date, datetime, time as Time

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Identity:
    id: Mapped[int] = mapped_column(primary_key=True)


class Clinic(Identity, Base):
    __tablename__ = "clinics"
    name: Mapped[str]


class Owner(Identity, Base):
    __tablename__ = "owners"
    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    phone: Mapped[str]


class Account(Identity, Base):
    __tablename__ = "accounts"
    __table_args__ = (CheckConstraint(
        "(role = 'owner' AND owner_id IS NOT NULL AND clinic_id IS NULL) OR "
        "(role = 'clinic' AND clinic_id IS NOT NULL AND owner_id IS NULL)"
    ),)

    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[str]
    owner_id: Mapped[int | None] = mapped_column(ForeignKey("owners.id"), unique=True)
    clinic_id: Mapped[int | None] = mapped_column(ForeignKey("clinics.id"))


class LoginSession(Base):
    __tablename__ = "login_sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    expires_at: Mapped[datetime]  # UTC


class Pet(Identity, Base):
    __tablename__ = "pets"
    owner_id: Mapped[int] = mapped_column(ForeignKey("owners.id"), index=True)
    name: Mapped[str]
    species: Mapped[str]
    breed: Mapped[str]
    birth_date: Mapped[Date | None]
    weight_kg: Mapped[float | None]
    sex: Mapped[str]
    color: Mapped[str]
    microchip: Mapped[str | None] = mapped_column(unique=True)
    photo: Mapped[str | None]


class PetRecord(Identity):
    pet_id: Mapped[int] = mapped_column(ForeignKey("pets.id"), index=True)


class Appointment(PetRecord, Base):
    __tablename__ = "appointments"
    clinic_id: Mapped[int] = mapped_column(ForeignKey("clinics.id"))
    date: Mapped[Date] = mapped_column(index=True)  # Local clinic date and time
    time: Mapped[Time]
    type: Mapped[str]
    reason: Mapped[str]
    duration_minutes: Mapped[int]
    status: Mapped[str]


class Consultation(PetRecord, Base):
    __tablename__ = "consultations"
    date: Mapped[Date]
    reason: Mapped[str]
    diagnosis: Mapped[str]
    notes: Mapped[str]
    follow_up: Mapped[Date | None]


class Vaccination(PetRecord, Base):
    __tablename__ = "vaccinations"
    date: Mapped[Date]
    name: Mapped[str]
    lot: Mapped[str]
    next_dose: Mapped[Date | None]


class Treatment(PetRecord, Base):
    __tablename__ = "treatments"
    date: Mapped[Date]
    name: Mapped[str]
    instructions: Mapped[str]
    end_date: Mapped[Date | None]
    follow_up: Mapped[Date | None]


class Service(Identity, Base):
    __tablename__ = "services"
    __table_args__ = (CheckConstraint("price_cents >= 0"),)
    name: Mapped[str] = mapped_column(String(collation="NOCASE"), unique=True)
    price_cents: Mapped[int]


class Payment(PetRecord, Base):
    __tablename__ = "payments"
    __table_args__ = (CheckConstraint("amount_cents > 0"),)
    date: Mapped[Date]
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id"))
    service_name: Mapped[str]  # Preserve the description on the receipt.
    amount_cents: Mapped[int]
    method: Mapped[str]


class Product(Identity, Base):
    __tablename__ = "products"
    __table_args__ = (UniqueConstraint("sku"), CheckConstraint("stock >= 0 AND minimum_stock >= 0"))
    sku: Mapped[str] = mapped_column(String(collation="NOCASE"))
    name: Mapped[str]
    stock: Mapped[int]
    minimum_stock: Mapped[int]


class SeedMarker(Base):
    __tablename__ = "seed_markers"
    name: Mapped[str] = mapped_column(primary_key=True)
