import { useState } from "react";
import {
  dateLabel, money, today, useQuery, useRecords, type Appointment, type Owner, type Payment, type Pet,
  type Product, type Reminder, type Report, type Service, type User,
} from "./api";
import { Agenda, allDates } from "./agenda";
import {
  AppointmentForm, ClinicalForm, OwnerForm, PaymentForm, PetForm, ProductForm, ServiceForm, type ClinicalFormKind,
} from "./forms";
import { Consultations, Payments, PetProfile, Receipt, Reminders, Treatments, Vaccinations } from "./records";
import { DataError, Dialog, Empty, Icon, Panel, PortalHeader, Table, Toast, useNotice, type IconName } from "./ui";

const tabs = ["Agenda", "Clientes y pacientes", "Facturación", "Inventario", "Reportes"] as const;
type Tab = (typeof tabs)[number];
type Modal =
  | { kind: "appointment"; urgent?: boolean; appointment?: Appointment }
  | { kind: "pet"; pet?: Pet }
  | { kind: "owner"; owner?: Owner }
  | { kind: "record"; form: ClinicalFormKind; pet: Pet }
  | { kind: "product"; product?: Product }
  | { kind: "service"; service?: Service }
  | { kind: "receipt"; payment: Payment }
  | { kind: "reminders" | "payment" };

function addButton(label: string, action: () => void, disabled = false) {
  return <button className="primary-button" onClick={action} disabled={disabled}><Icon name="plus" size={18} />{label}</button>;
}

function ModuleIntro({ title, description, icon }: { title: string; description: string; icon: IconName }) {
  return <div className="module-hero"><span><Icon name={icon} size={28} /></span><div>
    <h2>{title}</h2><p>{description}</p>
  </div></div>;
}

function Patients({ owners, pets, activePet, onPet, onModal }: {
  owners: Owner[]; pets: Pet[]; activePet?: Pet; onPet: (pet: Pet | undefined) => void; onModal: (modal: Modal) => void;
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase("es-MX");
  const normalized = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es-MX");
  const includes = (value: string) => normalized(value).includes(normalized(query));
  const ownerFor = (ownerId: number) => owners.find((item) => item.id === ownerId);
  const filteredOwners = owners.filter((owner) => includes([owner.name, owner.email, owner.phone].join(" ")));
  const filteredPets = pets.filter((pet) => includes([pet.name, pet.species, pet.breed, ownerFor(pet.owner_id)?.name].join(" ")));
  const records = useRecords(activePet?.id);

  return <>
    {activePet ? <>
      <div className="patient-toolbar">
        <button className="secondary-button" onClick={() => onPet(undefined)}>Volver al directorio</button>
        <span>Propietario · <strong>{ownerFor(activePet.owner_id)?.name ?? "—"}</strong></span>
      </div>
      <PetProfile pet={activePet} onEdit={() => onModal({ kind: "pet", pet: activePet })} />
      <DataError message={records.consultations.error ?? records.vaccinations.error ?? records.treatments.error} />
      {records.consultations.loading || records.vaccinations.loading || records.treatments.loading
        ? <p role="status">Cargando expediente…</p> : <>
          <Consultations records={records.consultations.data ?? []}
            action={addButton("Registrar consulta", () => onModal({ kind: "record", form: "consultations", pet: activePet }))} />
          <Vaccinations records={records.vaccinations.data ?? []}
            action={addButton("Registrar vacuna", () => onModal({ kind: "record", form: "vaccinations", pet: activePet }))} />
          <Treatments records={records.treatments.data ?? []}
            action={addButton("Registrar tratamiento", () => onModal({ kind: "record", form: "treatments", pet: activePet }))} />
        </>}
    </> : <>
      <ModuleIntro title="Directorio" description="Busca propietarios, pacientes y sus expedientes." icon="user" />
      <label className="form-field directory-search"><span>Buscar propietarios y pacientes</span><input type="search"
        value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, especie, correo…" /></label>
      <Panel title="Pacientes" action={addButton("Registrar mascota", () => onModal({ kind: "pet" }), !owners.length)}>
        <Table columns={["Mascota", "Especie y raza", "Propietario", "Acciones"]} empty="No hay pacientes que coincidan con la búsqueda."
          rows={filteredPets.map((pet) => ({ id: pet.id, cells: [pet.name, [pet.species, pet.breed].filter(Boolean).join(" · "),
            ownerFor(pet.owner_id)?.name ?? "—", <button className="secondary-button" onClick={() => onPet(pet)}>Ver expediente</button>] }))} />
      </Panel>
      <Panel title="Propietarios" action={addButton("Registrar propietario", () => onModal({ kind: "owner" }))}>
        <Table columns={["Nombre", "Correo de contacto", "Teléfono", "Mascotas", "Acciones"]} empty="No hay propietarios que coincidan con la búsqueda."
          rows={filteredOwners.map((owner) => ({ id: owner.id, cells: [owner.name, owner.email, owner.phone || "—",
            pets.filter((pet) => pet.owner_id === owner.id).length,
            <button className="secondary-button" onClick={() => onModal({ kind: "owner", owner })}>Editar</button>] }))} />
      </Panel>
    </>}
  </>;
}

export function ClinicPortal({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("Agenda");
  const [date, setDate] = useState(today);
  const [appointmentId, setAppointmentId] = useState<number>();
  const [petId, setPetId] = useState<number>();
  const [modal, setModal] = useState<Modal | null>(null);
  const { notice, show } = useNotice();
  const petsQuery = useQuery<Pet[]>("/pets");
  const ownersQuery = useQuery<Owner[]>("/owners");
  const appointmentsQuery = useQuery<Appointment[]>("/appointments");
  const remindersQuery = useQuery<Reminder[]>("/reports/vaccine-reminders");
  const servicesQuery = useQuery<Service[]>(tab === "Facturación" ? "/services" : null);
  const paymentsQuery = useQuery<Payment[]>(tab === "Facturación" ? "/payments" : null);
  const productsQuery = useQuery<Product[]>(tab === "Inventario" ? "/inventory" : null);
  const reportQuery = useQuery<Report>(tab === "Reportes" ? "/reports" : null);

  const pets = petsQuery.data ?? [];
  const owners = ownersQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const reminders = remindersQuery.data ?? [];
  const services = servicesQuery.data ?? [];
  const payments = paymentsQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const report = reportQuery.data;
  const activePet = pets.find((pet) => pet.id === petId);
  const currentQueries = [petsQuery, ownersQuery, remindersQuery, ...{
    Agenda: [appointmentsQuery],
    "Clientes y pacientes": [],
    Facturación: [servicesQuery, paymentsQuery],
    Inventario: [productsQuery],
    Reportes: [reportQuery],
  }[tab]];
  const loading = currentQueries.some((item) => item.loading);
  const dateAppointments = appointments.filter((item) => item.date === today());
  const completeCount = dateAppointments.filter((item) => item.status === "Completada").length;
  const percent = dateAppointments.length ? completeCount / dateAppointments.length * 100 : 0;
  const pending = appointments.filter((item) => item.status === "Por confirmar").length;
  const close = () => setModal(null);
  const openPet = (id: number) => { setPetId(id); setTab("Clientes y pacientes"); close(); };
  const petName = (id: number) => pets.find((pet) => pet.id === id)?.name ?? "—";

  return <main className="app-shell clinic-portal">
    <PortalHeader user={user} tabs={tabs} active={tab} onTab={setTab} alertCount={reminders.length}
      onAlerts={() => setModal({ kind: "reminders" })} onLogout={onLogout} />
    <Toast message={notice} />
    <div className="page-grid">
      <aside className="sidebar" aria-label="Resumen de clínica">
        <div className="clinic-card"><span className="clinic-icon"><Icon name="stethoscope" /></span>
          <div><strong>{user.clinic_name}</strong><small>Panel veterinario</small></div>
        </div>
        <div className="side-section"><span className="eyebrow">Hoy en clínica</span>
          <div className="side-stat"><span>Citas</span><strong>{dateAppointments.length}</strong></div>
          <div className="progress" role="progressbar" aria-label="Citas completadas" aria-valuenow={Math.round(percent)}><i style={{ width: percent + "%" }} /></div>
          <small>{completeCount} de {dateAppointments.length} citas completadas</small>
        </div>
        <div className="side-section"><span className="eyebrow">Actividad</span>
          <div className="room"><span>Solicitudes pendientes</span><strong>{pending}</strong></div>
          <div className="room"><span>Pacientes registrados</span><strong>{pets.length}</strong></div>
        </div>
        <div className="emergency-card"><span><Icon name="heart" /></span><strong>¿Nueva urgencia?</strong>
          <p>Registra la cita con prioridad urgente.</p>
          <button disabled={!pets.length} onClick={() => setModal({ kind: "appointment", urgent: true })}>Registrar urgencia</button>
        </div>
        <button className="signout" onClick={onLogout}><Icon name="logout" size={18} /> Cerrar sesión</button>
      </aside>

      <section className="content">
        <div className="welcome-row"><div>
          <span className="eyebrow">{dateLabel(today(), { weekday: "long", day: "numeric", month: "long" })}</span>
          <h1>{tab === "Agenda" ? <>Hola, {user.name.replace(/^Dra\. /, "").split(" ")[0]}. <span>Tu clínica hoy.</span></> : tab}</h1>
          {tab === "Agenda" && <p>Consulta la agenda y las solicitudes de tus pacientes.</p>}
        </div>
          {tab === "Agenda" && addButton("Nueva cita", () => setModal({ kind: "appointment" }), !pets.length)}
        </div>
        <DataError message={currentQueries.find((item) => item.error)?.error} />
        {loading && <p role="status">Cargando información…</p>}
        {!loading && tab === "Agenda" && <>
          <Agenda appointments={appointments} pets={pets} owners={owners} date={date} onDate={setDate} selectedId={appointmentId}
            onSelect={setAppointmentId} onPet={openPet} onSchedule={(appointment) => setModal({ kind: "appointment", appointment })} onSaved={show} />
          <div className="bottom-grid">
            <article className="alert-card"><span className="alert-icon"><Icon name="bell" /></span>
              <div><span className="eyebrow">Vacunación</span><h3>{reminders.length} dosis por revisar</h3>
                <p>Dosis vencidas o programadas dentro de 30 días.</p></div>
              <button aria-label="Revisar vacunas próximas" onClick={() => setModal({ kind: "reminders" })}><Icon name="arrow" /></button>
            </article>
            <article className="team-card"><div><span className="eyebrow">Pacientes</span><h3>{pets.length} en el directorio</h3></div>
              <button className="text-button" onClick={() => { setPetId(undefined); setTab("Clientes y pacientes"); }}>
                Ver directorio <Icon name="arrow" size={17} />
              </button>
            </article>
          </div>
        </>}
        {!loading && tab === "Clientes y pacientes" && <Patients pets={pets} owners={owners} activePet={activePet}
          onPet={(pet) => setPetId(pet?.id)} onModal={setModal} />}
        {!loading && tab === "Facturación" && <>
          <ModuleIntro title="Pagos y servicios" description="Consulta los cobros y el catálogo de la clínica." icon="invoice" />
          <Panel title="Pagos registrados" action={addButton("Registrar pago", () => setModal({ kind: "payment" }), !pets.length || !services.length)}>
            {!services.length && <p className="form-note">Registra un servicio para poder capturar pagos.</p>}
            <Payments records={payments} petName={petName} onReceipt={(payment) => setModal({ kind: "receipt", payment })} />
          </Panel>
          <Panel title="Catálogo de servicios" action={addButton("Registrar servicio", () => setModal({ kind: "service" }))}>
            <Table columns={["Servicio", "Precio", "Acciones"]} empty="Aún no hay servicios en el catálogo."
              rows={services.map((service) => ({ id: service.id, cells: [service.name, money(service.price_cents),
                <button className="secondary-button" onClick={() => setModal({ kind: "service", service })}>Editar</button>] }))} />
          </Panel>
        </>}
        {!loading && tab === "Inventario" && <>
          <ModuleIntro title="Existencias" description="Revisa el stock y el mínimo de cada producto." icon="box" />
          <Panel title="Productos" action={addButton("Registrar producto", () => setModal({ kind: "product" }))}>
            <Table columns={["SKU", "Producto", "Existencias", "Mínimo", "Estado", "Acciones"]} empty="Aún no hay productos registrados."
              rows={products.map((product) => ({ id: product.id, cells: [product.sku, product.name, product.stock, product.minimum_stock,
                product.stock < product.minimum_stock ? <span className="tag warning">Stock bajo</span> : <span className="tag">Disponible</span>,
                <button className="secondary-button" onClick={() => setModal({ kind: "product", product })}>Editar</button>] }))} />
          </Panel>
        </>}
        {!loading && tab === "Reportes" && <>
          <ModuleIntro title="Actividad de la clínica" description="Totales históricos de operación." icon="chart" />
          {report ? <div className="report-grid">
            {[["Citas", report.appointments], ["Consultas", report.consultations], ["Pagos", report.payments],
              ["Ingresos", money(report.revenue_cents) + " MXN"]].map(([label, value]) => <article key={label}>
              <span>{label}</span><strong>{value}</strong>
            </article>)}
          </div> : !reportQuery.error && <Empty>No hay un reporte disponible.</Empty>}
        </>}
      </section>
    </div>
    {modal?.kind === "appointment" && <AppointmentForm clinic pets={pets} petId={modal.appointment?.pet_id ?? activePet?.id}
      initialDate={date === allDates ? today() : date} appointment={modal.appointment} urgent={modal.urgent} onClose={close}
      onSaved={(record) => { setDate(record.date); setAppointmentId(record.id); setTab("Agenda"); show("Cita guardada."); }} />}
    {modal?.kind === "pet" && <PetForm pet={modal.pet} owners={owners} onClose={close}
      onSaved={(record) => { setPetId(record.id); show(modal.pet ? "Paciente actualizado." : "Paciente registrado."); }} />}
    {modal?.kind === "owner" && <OwnerForm owner={modal.owner} onClose={close}
      onSaved={() => show(modal.owner ? "Propietario actualizado." : "Propietario registrado.")} />}
    {modal?.kind === "record" && <ClinicalForm kind={modal.form} pet={modal.pet} onClose={close} onSaved={() => show("Expediente actualizado.")} />}
    {modal?.kind === "product" && <ProductForm product={modal.product} onClose={close} onSaved={() => show("Producto guardado.")} />}
    {modal?.kind === "service" && <ServiceForm service={modal.service} onClose={close} onSaved={() => show("Servicio guardado.")} />}
    {modal?.kind === "payment" && <PaymentForm pets={pets} services={services} onClose={close} onSaved={() => show("Pago registrado.")} />}
    {modal?.kind === "receipt" && <Receipt payment={modal.payment} petName={petName(modal.payment.pet_id)} clinic={user.clinic_name} onClose={close} />}
    {modal?.kind === "reminders" && <Dialog title="Recordatorios de vacunación" onClose={close}>
      <DataError message={remindersQuery.error} />
      {remindersQuery.loading ? <p role="status">Cargando recordatorios…</p>
        : <Reminders records={reminders} petName={petName} onPet={openPet} />}
    </Dialog>}
  </main>;
}
