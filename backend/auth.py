import secrets
from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import models as m, schemas as s
from .database import get_db
from .services import check_password, token_hash, utc_now

router = APIRouter(prefix="/auth", tags=["Acceso"])
Db = Annotated[Session, Depends(get_db)]
COOKIE = "kaanlo_session"
SESSION_SECONDS = 12 * 60 * 60
SessionCookie = Annotated[str | None, Cookie(alias=COOKIE)]


def current_account(db: Db, session: SessionCookie = None) -> m.Account:
    if session:
        account = db.scalar(
            select(m.Account).join(m.LoginSession)
            .where(m.LoginSession.token_hash == token_hash(session),
                   m.LoginSession.expires_at > utc_now())
        )
        if account:
            return account
    raise HTTPException(401, "Inicia sesión para continuar.")


Account = Annotated[m.Account, Depends(current_account)]


def clinic_account(account: Account) -> m.Account:
    if account.role != "clinic":
        raise HTTPException(403, "Esta acción corresponde a la clínica.")
    return account


ClinicAccount = Annotated[m.Account, Depends(clinic_account)]


def clinic_for_account(db: Session, account: m.Account) -> m.Clinic:
    clinic = db.get(m.Clinic, account.clinic_id) if account.clinic_id else db.scalar(select(m.Clinic))
    if clinic is None:
        raise HTTPException(503, "La clínica no está configurada.")
    return clinic


def user_profile(db: Session, account: m.Account) -> s.User:
    owner = db.get(m.Owner, account.owner_id) if account.owner_id else None
    return s.User(id=account.id, name=owner.name if owner else account.name, email=account.email,
                  role=account.role, clinic_name=clinic_for_account(db, account).name)


@router.post("/login", response_model=s.User)
def login(payload: s.Credentials, response: Response, db: Db, session: SessionCookie = None):
    account = db.scalar(select(m.Account).where(m.Account.email == payload.email.lower()))
    if not account or not check_password(payload.password, account.password_hash):
        raise HTTPException(401, "El correo o la contraseña no son correctos.")
    profile = user_profile(db, account)
    now = utc_now()
    db.execute(delete(m.LoginSession).where(m.LoginSession.expires_at <= now))
    if session:
        db.execute(delete(m.LoginSession).where(m.LoginSession.token_hash == token_hash(session)))
    token = secrets.token_urlsafe(32)
    db.add(m.LoginSession(token_hash=token_hash(token), account_id=account.id,
                          expires_at=now + timedelta(seconds=SESSION_SECONDS)))
    db.commit()
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="lax")
    return profile


@router.get("/me", response_model=s.User)
def me(db: Db, account: Account):
    return user_profile(db, account)


@router.post("/logout", status_code=204)
def logout(db: Db, session: SessionCookie = None):
    if session:
        db.execute(delete(m.LoginSession).where(m.LoginSession.token_hash == token_hash(session)))
        db.commit()
    response = Response(status_code=204)
    response.delete_cookie(COOKIE)
    return response
