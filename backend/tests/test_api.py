from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.seed import DEMO_PASSWORD
from backend.services import clinic_now

ANA = "ana@kaanlo.test"
DANIELA = "daniela@kaanlo.test"
CLINIC = "clinica@kaanlo.test"


def login(client, email):
    response = client.post("/api/auth/login", json={"email": email, "password": DEMO_PASSWORD})
    assert response.status_code == 200, response.text
    return response.json()


def created(client, path, data):
    response = client.post("/api/" + path, json=data)
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def portals(tmp_path):
    app = create_app(tmp_path / "test.sqlite3")
    with TestClient(app) as owner, TestClient(app) as clinic:
        login(owner, ANA)
        login(clinic, CLINIC)
        yield owner, clinic


def test_login_roles_logout_and_swagger(tmp_path):
    with TestClient(create_app(tmp_path / "access.sqlite3")) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/api/pets").status_code == 401
        assert client.post("/api/auth/login", json={"email": ANA, "password": "incorrecta"}).status_code == 401
        assert login(client, ANA)["role"] == "owner"
        owner_token = client.cookies["kaanlo_session"]
        assert client.get("/api/auth/me").json()["name"] == "Ana Martínez"
        assert login(client, CLINIC)["role"] == "clinic"
        assert client.cookies["kaanlo_session"] != owner_token
        assert client.get("/api/auth/me", headers={"Cookie": f"kaanlo_session={owner_token}"}).status_code == 401
        clinic_token = client.cookies["kaanlo_session"]
        assert client.post("/api/auth/logout").status_code == 204
        assert client.get("/api/auth/me", headers={"Cookie": f"kaanlo_session={clinic_token}"}).status_code == 401
        assert client.get("/docs").status_code == 200
        assert "/api/pets/{pet_id}/vaccinations" in client.get("/openapi.json").json()["paths"]


def test_pet_registration_update_and_isolation(portals):
    owner, clinic = portals
    pet = created(owner, "pets", {"name": "Nala", "species": "Perro", "microchip": "QA-814"})
    pet_id = pet["id"]
    assert owner.get(f"/api/pets/{pet_id}").json()["name"] == "Nala"
    assert clinic.get(f"/api/pets/{pet_id}").json() == pet
    assert owner.put(f"/api/pets/{pet_id}", json={"name": "Nala", "species": "Perro", "weight_kg": 12}).json()["weight_kg"] == 12
    assert owner.post("/api/pets", json={"name": "Vacío", "species": " "}).status_code == 422
    assert owner.get("/api/owners").status_code == 403

    login(owner, DANIELA)
    assert {item["name"] for item in owner.get("/api/pets").json()} == {"Coco"}
    for path in ("", "/vaccinations", "/consultations", "/payments", "/treatments", "/reminders"):
        assert owner.get(f"/api/pets/{pet_id}{path}").status_code == 404
    assert owner.put(f"/api/pets/{pet_id}", json={"name": "Nala", "species": "Perro"}).status_code == 404
    assert owner.post("/api/pets", json={"owner_id": pet["owner_id"], "name": "Nala", "species": "Perro"}).status_code == 404


def test_shared_appointments_and_rescheduling(portals):
    owner, clinic = portals
    pet_id = owner.get("/api/pets").json()[0]["id"]
    tomorrow = (clinic_now().date() + timedelta(days=1)).isoformat()
    later = (clinic_now().date() + timedelta(days=2)).isoformat()
    appointment = created(owner, "appointments", {
        "pet_id": pet_id, "date": tomorrow, "time": "14:00", "type": "Consulta", "reason": "Control QA",
    })
    base = "/api/appointments/" + str(appointment["id"])
    status = base + "/status"
    assert appointment["status"] == "Por confirmar"
    assert clinic.get("/api/appointments", params={"date": tomorrow}).json() == [appointment]
    assert owner.patch(status, json={"status": "Confirmada"}).status_code == 403
    assert clinic.patch(status, json={"status": "Completada"}).status_code == 409
    assert clinic.patch(status, json={"status": "Confirmada"}).json()["status"] == "Confirmada"
    rescheduled = owner.patch(base + "/schedule", json={"date": later, "time": "15:30"}).json()
    assert (rescheduled["date"], rescheduled["time"], rescheduled["status"]) == (later, "15:30:00", "Por confirmar")
    for state in ("Confirmada", "Ya llegó", "Completada"):
        assert clinic.patch(status, json={"status": state}).json()["status"] == state
    appointments = {item["id"]: item for item in owner.get("/api/appointments").json()}
    assert appointments[appointment["id"]]["status"] == "Completada"
    assert owner.patch(base + "/schedule", json={"date": later, "time": "16:00"}).status_code == 409

    login(owner, DANIELA)
    assert owner.get("/api/appointments", params={"pet_id": pet_id}).status_code == 404
    assert owner.patch(base + "/schedule", json={"date": later, "time": "16:00"}).status_code == 404
    assert all(item["id"] != appointment["id"] for item in owner.get("/api/appointments").json())


def test_clinical_records_reminders_and_payments(portals):
    owner, clinic = portals
    pet_id = owner.get("/api/pets").json()[0]["id"]
    base = f"pets/{pet_id}/"
    today = clinic_now().date()
    upcoming = (today + timedelta(days=5)).isoformat()
    visit = {"date": today.isoformat(), "reason": "Control QA", "diagnosis": "Sano", "follow_up": upcoming}
    vaccine = {"date": today.isoformat(), "name": "Vacuna QA", "lot": "QA-1", "next_dose": upcoming}
    treatment = {"date": today.isoformat(), "name": "Seguimiento QA", "instructions": "Acudir a control", "follow_up": upcoming}
    service = clinic.get("/api/services").json()[0]
    payment = {"date": today.isoformat(), "service_id": service["id"], "amount_cents": 45990, "method": "Tarjeta"}
    for resource, payload in (("consultations", visit), ("vaccinations", vaccine), ("treatments", treatment), ("payments", payment)):
        path = base + resource
        assert owner.post("/api/" + path, json=payload).status_code == 403
        record = created(clinic, path, payload)
        assert record in owner.get("/api/" + path).json()
    assert {r["title"] for r in owner.get("/api/" + base + "reminders").json()} >= {"Control QA", "Vacuna QA", "Seguimiento QA"}
    assert any(item["title"] == "Vacuna QA" for item in clinic.get("/api/reports/vaccine-reminders").json())
    assert clinic.get("/api/reports").json()["revenue_cents"] == 128990

    assert clinic.post("/api/" + base + "vaccinations", json={**vaccine, "next_dose": today.isoformat()}).status_code == 422
    created(clinic, base + "vaccinations", {**vaccine, "next_dose": None})
    assert all(item["title"] != "Vacuna QA" for item in owner.get("/api/" + base + "reminders").json())


def test_admin_owner_inventory_and_service_management(portals):
    owner, clinic = portals
    person = created(clinic, "owners", {"name": "Cliente QA", "email": "cliente@example.test"})
    pet = created(clinic, "pets", {"name": "Max QA", "species": "Perro", "owner_id": person["id"]})
    assert owner.get("/api/pets/" + str(pet["id"])).status_code == 404
    assert clinic.put("/api/owners/" + str(person["id"]), json={
        "name": "Cliente QA editado", "email": "cliente@example.test", "phone": "100",
    }).json()["phone"] == "100"
    product = {"sku": "QA-1", "name": "Insumo QA", "stock": 4, "minimum_stock": 6}
    item = created(clinic, "inventory", product)
    assert clinic.post("/api/inventory", json={**product, "sku": "qa-1"}).status_code == 409
    assert clinic.put("/api/inventory/" + str(item["id"]), json={**product, "stock": 10}).json()["stock"] == 10
    service = created(clinic, "services", {"name": "Servicio QA", "price_cents": 12345})
    assert clinic.put("/api/services/" + str(service["id"]), json={"name": "Servicio QA", "price_cents": 15000}).json()["price_cents"] == 15000
    for route in ("inventory", "services", "reports", "payments"):
        assert owner.get("/api/" + route).status_code == 403


def test_file_persistence_and_idempotent_seed(tmp_path):
    path = tmp_path / "persistent.sqlite3"
    with TestClient(create_app(path)) as client:
        login(client, ANA)
        record = created(client, "pets", {"name": "Persistente", "species": "Gato"})
        before = client.get("/api/pets").json()
        login(client, CLINIC)
        report_before = client.get("/api/reports").json()
        clinic_token = client.cookies["kaanlo_session"]
    assert path.is_file()
    with TestClient(create_app(path)) as client:
        client.cookies.set("kaanlo_session", clinic_token)
        assert client.get("/api/reports").json() == report_before
        assert len(client.get("/api/owners").json()) == 2
        login(client, ANA)
        assert client.get("/api/pets").json() == before
        assert client.get("/api/pets/" + str(record["id"])).json() == record
