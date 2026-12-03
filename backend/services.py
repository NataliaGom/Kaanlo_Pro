import hashlib
import hmac
import secrets
from collections.abc import Iterable
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo

from .models import Vaccination

CLINIC_ZONE = ZoneInfo("America/Mexico_City")
PASSWORD_ROUNDS = 600_000
APPOINTMENT_TRANSITIONS = {
    "Por confirmar": {"Confirmada", "Cancelada"},
    "Confirmada": {"Ya llegó", "Cancelada"},
    "Ya llegó": {"Completada", "Cancelada"},
    "Completada": set(),
    "Cancelada": set(),
}


def clinic_now() -> datetime:
    return datetime.now(CLINIC_ZONE)


def utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def is_future_schedule(day: date, hour: time) -> bool:
    return datetime.combine(day, hour, CLINIC_ZONE) > clinic_now()


def latest_vaccinations(records: Iterable[Vaccination]) -> Iterable[Vaccination]:
    """Keep the newest dose per patient and vaccine from date-descending records."""
    doses = {}
    for vaccine in records:
        doses.setdefault((vaccine.pet_id, vaccine.name.casefold()), vaccine)
    return doses.values()


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ROUNDS)
    return f"{salt.hex()}:{digest.hex()}"


def check_password(password: str, stored: str) -> bool:
    salt, _ = stored.split(":", 1)
    return hmac.compare_digest(hash_password(password, bytes.fromhex(salt)), stored)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
