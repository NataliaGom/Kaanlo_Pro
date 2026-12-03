from datetime import date, time, timedelta

from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session

from . import models as m
from .services import clinic_now, hash_password

DEMO_PASSWORD = "KaanloDemo2026!"


def seed_demo(db: Session) -> None:
    marker = insert(m.SeedMarker).values(name="demo-v1").on_conflict_do_nothing()
    if db.execute(marker).rowcount == 0:
        return

    today = clinic_now().date()
    clinic = m.Clinic(name="Kaanlo Condesa")
    ana = m.Owner(name="Ana Martínez", email="ana@kaanlo.test", phone="55 0100 0001")
    daniela = m.Owner(name="Daniela Ruiz", email="daniela@kaanlo.test", phone="55 0100 0002")
    visit = m.Service(name="Consulta veterinaria", price_cents=48000)
    vaccine = m.Service(name="Aplicación de vacuna", price_cents=35000)
    db.add_all([clinic, ana, daniela, visit, vaccine])
    db.flush()

    milo = m.Pet(owner_id=ana.id, name="Milo", species="Perro", breed="Golden retriever",
                 birth_date=date(2021, 3, 12), weight_kg=29.4, sex="Macho", color="Dorado",
                 microchip="MX-8204", photo="/pets/milo.jpg")
    luna = m.Pet(owner_id=ana.id, name="Luna", species="Gato", breed="Gato doméstico",
                 birth_date=date(2023, 8, 8), weight_kg=4.2, sex="Hembra", color="Gris y blanco",
                 photo="/pets/luna.jpg")
    coco = m.Pet(owner_id=daniela.id, name="Coco", species="Perro", breed="Border collie",
                 birth_date=date(2019, 1, 24), weight_kg=20.8, sex="Macho", color="Negro y blanco",
                 photo="/pets/coco.jpg")
    db.add_all([milo, luna, coco])
    db.add_all([
        m.Account(name=ana.name, email=ana.email, password_hash=hash_password(DEMO_PASSWORD),
                  role="owner", owner_id=ana.id),
        m.Account(name=daniela.name, email=daniela.email, password_hash=hash_password(DEMO_PASSWORD),
                  role="owner", owner_id=daniela.id),
        m.Account(name="Dra. Sofía Herrera", email="clinica@kaanlo.test",
                  password_hash=hash_password(DEMO_PASSWORD), role="clinic", clinic_id=clinic.id),
        m.Product(sku="INS-001", name="Jeringa de 3 mL", stock=35, minimum_stock=10),
        m.Product(sku="INS-002", name="Guantes de exploración", stock=6, minimum_stock=12),
        m.Product(sku="INS-003", name="Gasas estériles", stock=24, minimum_stock=8),
    ])
    db.flush()

    db.add_all([
        m.Appointment(pet_id=milo.id, clinic_id=clinic.id, date=today, time=time(9),
                      type="Seguimiento", reason="Revisión posterior a una consulta dermatológica.",
                      duration_minutes=40, status="Confirmada"),
        m.Appointment(pet_id=luna.id, clinic_id=clinic.id, date=today, time=time(10),
                      type="Urgente", reason="Baja actividad y pérdida de apetito.",
                      duration_minutes=30, status="Ya llegó"),
        m.Appointment(pet_id=coco.id, clinic_id=clinic.id, date=today, time=time(11, 15),
                      type="Consulta", reason="Valoración general y revisión de cartilla.",
                      duration_minutes=45, status="Por confirmar"),
        m.Appointment(pet_id=milo.id, clinic_id=clinic.id, date=today + timedelta(days=3),
                      time=time(10, 30), type="Seguimiento", reason="Control programado de Milo.",
                      duration_minutes=40, status="Confirmada"),
        m.Consultation(pet_id=milo.id, date=today - timedelta(days=8), reason="Revisión de piel",
                       diagnosis="Dermatitis leve", notes="Evolución favorable en la revisión.",
                       follow_up=today + timedelta(days=3)),
        m.Vaccination(pet_id=milo.id, date=today - timedelta(days=350), name="Antirrábica",
                      lot="DEMO-001", next_dose=today + timedelta(days=15)),
        m.Vaccination(pet_id=luna.id, date=today - timedelta(days=358), name="Triple felina",
                      lot="DEMO-002", next_dose=today + timedelta(days=7)),
        m.Treatment(pet_id=milo.id, date=today - timedelta(days=8), name="Cuidado de la piel",
                    instructions="Seguir las indicaciones de la consulta y acudir a revisión.",
                    end_date=today + timedelta(days=6), follow_up=today + timedelta(days=3)),
        m.Payment(pet_id=milo.id, date=today - timedelta(days=8), service_id=visit.id,
                  service_name=visit.name, amount_cents=visit.price_cents, method="Tarjeta"),
        m.Payment(pet_id=luna.id, date=today - timedelta(days=358), service_id=vaccine.id,
                  service_name=vaccine.name, amount_cents=vaccine.price_cents, method="Efectivo"),
    ])
