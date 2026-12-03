import { useState } from "react";
import {
  dateLabel, money, today, useQuery, useRecords,
  type Appointment, type Payment, type Pet, type Reminder, type User,
} from "./api";
import { AppointmentForm, canReschedule, PetForm } from "./forms";
import { Consultations, Payments, PetProfile, Receipt, Reminders, Treatments, Vaccinations } from "./records";
import { DataError, Dialog, Empty, Icon, Panel, PetPhoto, PortalHeader, Table, Toast, useNotice, type IconName } from "./ui";

const tabs = ["Citas", "Vacunación", "Expediente", "Costos", "Facturación", "Indicaciones"] as const;
type Tab = (typeof tabs)[number];
type Modal = { kind: "new-pet" | "edit-pet" | "new-appointment" }
  | { kind: "appointment" | "reschedule"; appointment: Appointment }
  | { kind: "receipt"; payment: Payment };

const accents = ["lilac", "pink", "blue"];

function AppointmentCard({ appointment, pet, clinic, onDetails, onReschedule, onNew }: {
  appointment?: Appointment; pet: Pet; clinic: string; onDetails: () => void; onReschedule: () => void; onNew: () => void;
}) {
  return <article className="appointment-card">
    <div className="appointment-decor decor-one" /><div className="appointment-decor decor-two" />
    <div className="appointment-topline"><span className="status-pill"><span /> Próxima cita</span></div>
    {appointment ? <>
      <div className="appointment-content">
        <div className="date-block">
          <span className="month">{dateLabel(appointment.date, { month: "short" })}</span>
          <span className="day">{appointment.date.slice(-2)}</span>
          <span className="weekday">{dateLabel(appointment.date, { weekday: "long" })}</span>
        </div>
        <div className="appointment-info"><h2 className="appointment-title">{appointment.type}</h2>
          <div className="appointment-meta">
            <span><Icon name="clock" size={16} />{appointment.time.slice(0, 5)} · {appointment.duration_minutes} min</span>
            <span><Icon name="stethoscope" size={16} />{clinic}</span>
          </div>
          <div className="appointment-for"><PetPhoto pet={pet} />Cita para <strong>{pet.name}</strong> · {appointment.status}</div>
        </div>
      </div>
      <div className="appointment-actions">
        {canReschedule(appointment) && <button className="ghost-button" onClick={onReschedule}>Reprogramar</button>}
        <button className="light-button" onClick={onDetails}>Ver detalles <Icon name="arrow" size={16} /></button>
      </div>
    </> : <>
      <div className="appointment-content"><div>
        <h2 className="appointment-title">Sin citas próximas</h2><p>Solicita una cita para {pet.name}.</p>
      </div></div>
      <div className="appointment-actions"><button className="light-button" onClick={onNew}>Solicitar cita</button></div>
    </>}
  </article>;
}

function HealthCard({ reminders, vaccineCount, onOpen }: { reminders: Reminder[]; vaccineCount: number; onOpen: () => void }) {
  const vaccine = reminders.find((item) => item.type === "Vacunación");
  return <article className="health-card">
    <div className="card-heading"><div><span className="eyebrow">Salud de tu mascota</span>
      <h2 className="card-title">Controles y vacunas</h2></div><span className="health-icon"><Icon name="heart" size={22} /></span></div>
    <div className="health-score">
      <div className="score-ring"><span>{vaccineCount}</span></div>
      <div><strong className="score-label">Aplicaciones registradas</strong>
        <p className="score-copy">{reminders.length} {reminders.length === 1 ? "recordatorio" : "recordatorios"}</p></div>
    </div>
    <button className="health-item" onClick={onOpen}><span className="health-check"><Icon name="shield" size={17} /></span>
      <span><strong>{vaccine?.title ?? "Próxima dosis"}</strong>
        <small>{vaccine ? (vaccine.date < today() ? "Vencida · " : "") + dateLabel(vaccine.date) : "Sin fecha programada"}</small></span>
    </button>
  </article>;
}

function QuickCard({ onTab }: { onTab: (tab: Tab) => void }) {
  const links: { tab: Tab; icon: IconName; color: string; description: string }[] = [
    { tab: "Vacunación", icon: "shield", color: "vaccine", description: "Calendario y dosis" },
    { tab: "Facturación", icon: "invoice", color: "invoice", description: "Comprobantes de pago" },
    { tab: "Costos", icon: "card", color: "costs", description: "Consulta tus gastos" },
  ];
  return <article className="quick-card"><div className="card-heading"><div>
    <span className="eyebrow">Accesos rápidos</span><h2 className="card-title">Servicios de tu clínica</h2>
  </div></div><div className="quick-links">
    {links.map(({ tab, icon, color, description }) => <button key={tab} onClick={() => onTab(tab)}>
      <span className={"quick-icon " + color}><Icon name={icon} /></span><span><strong>{tab}</strong><small>{description}</small></span><Icon name="arrow" size={17} />
    </button>)}
  </div></article>;
}

export function OwnerPortal({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("Citas");
  const [selected, setSelected] = useState<number>();
  const [modal, setModal] = useState<Modal | null>(null);
  const { notice, show } = useNotice();
  const petsQuery = useQuery<Pet[]>("/pets");
  const pets = petsQuery.data ?? [];
  const pet = pets.find((candidate) => candidate.id === selected) ?? pets[0];
  const accent = pet ? accents[pets.indexOf(pet) % accents.length] : "";
  const appointmentsQuery = useQuery<Appointment[]>(pet ? "/appointments?pet_id=" + pet.id : null);
  const appointments = appointmentsQuery.data ?? [];
  const records = useRecords(pet?.id);
  const reminders = records.reminders.data ?? [];
  const payments = records.payments.data ?? [];
  const next = appointments.find((item) => canReschedule(item));
  const newAppointment = () => setModal({ kind: "new-appointment" });
  const editPet = () => setModal({ kind: "edit-pet" });
  const close = () => setModal(null);
  const selectedAppointment = modal && "appointment" in modal
    ? appointments.find((item) => item.id === modal.appointment.id) ?? modal.appointment : undefined;
  const currentQueries = {
    Citas: [appointmentsQuery, records.vaccinations, records.reminders],
    Vacunación: [records.vaccinations], Expediente: [records.consultations],
    Costos: [records.payments], Facturación: [records.payments],
    Indicaciones: [records.treatments, records.reminders],
  }[tab];
  const hasLoadingData = currentQueries.some((item) => item.loading);

  return <main className="app-shell owner-portal">
    <PortalHeader user={user} tabs={tabs} active={tab} onTab={setTab} alertCount={reminders.length}
      onAlerts={() => setTab("Indicaciones")} onLogout={onLogout} />
    <Toast message={notice} />
    <div className="page-grid">
      <aside className="pet-sidebar" aria-label="Mis mascotas">
        <div className="sidebar-heading"><div><span className="eyebrow">Mi familia</span><h2 className="section-title">Mis mascotas</h2></div>
          <span className="pet-count">{pets.length}</span></div>
        <div className="pet-list">{pets.map((item, index) => <button type="button" key={item.id}
          className={pet?.id === item.id ? "pet-item selected " + accents[index % accents.length] : "pet-item"}
          aria-pressed={pet?.id === item.id} onClick={() => setSelected(item.id)}>
          <PetPhoto pet={item} /><span className="pet-copy"><span className="pet-name">{item.name}</span>
            <span className="pet-kind">{item.breed || item.species}</span></span>
          <span className="item-arrow"><Icon name="arrow" size={17} /></span>
        </button>)}</div>
        <button className="add-pet" onClick={() => setModal({ kind: "new-pet" })}>
          <span><Icon name="plus" size={18} /></span>Registrar mascota
        </button>
        <div className="support-card"><span className="support-icon"><Icon name="stethoscope" size={23} /></span>
          <p className="support-title">{user.clinic_name}</p>
          <button onClick={pet ? newAppointment : () => setModal({ kind: "new-pet" })}>{pet ? "Solicitar cita" : "Registrar mi primera mascota"}</button>
        </div>
      </aside>

      <section className="content">
        <div className="welcome-row"><div>
          <span className="eyebrow">{dateLabel(today(), { weekday: "long", day: "numeric", month: "long" })}</span>
          <h1 className="page-title">{tab === "Citas" ? <>Hola, {user.name.split(" ")[0]}. <span>Qué gusto verte.</span></> : tab}</h1>
          {pet && <p className="page-subtitle">{tab === "Citas" ? "Resumen de salud de " + pet.name : pet.name + " · " + (pet.breed || pet.species)}</p>}
        </div>{pet && <button className="primary-button" aria-label="Agendar cita" onClick={newAppointment}><Icon name="plus" size={18} />Agendar cita</button>}</div>
        <DataError message={petsQuery.error ?? currentQueries.find((item) => item.error)?.error} />
        {petsQuery.loading || hasLoadingData ? <p role="status">Cargando información…</p> : !pet && !petsQuery.error
          ? <Empty>Registra una mascota para consultar su información y solicitar citas.</Empty> : null}
        {pet && !hasLoadingData && tab === "Citas" && <>
          <div className="dashboard-grid">
            <AppointmentCard appointment={next} pet={pet} clinic={user.clinic_name}
              onNew={newAppointment} onDetails={() => next && setModal({ kind: "appointment", appointment: next })}
              onReschedule={() => next && setModal({ kind: "reschedule", appointment: next })} />
            <HealthCard reminders={reminders} vaccineCount={records.vaccinations.data?.length ?? 0} onOpen={() => setTab("Vacunación")} />
            <PetProfile pet={pet} accent={accent} onEdit={editPet} onRecord={() => setTab("Expediente")} />
            <QuickCard onTab={setTab} />
          </div>
          <Panel title="Citas de la mascota">
            <Table columns={["Fecha y hora", "Tipo", "Estado", "Acciones"]} empty="Esta mascota aún no tiene citas."
              rows={appointments.map((item) => ({ id: item.id, cells: [dateLabel(item.date) + " · " + item.time.slice(0, 5),
                item.type, <span className="tag">{item.status}</span>, <div className="inline-actions">
                  <button className="secondary-button" aria-label={"Ver cita: " + item.reason} onClick={() => setModal({ kind: "appointment", appointment: item })}>Ver detalles</button>
                  {canReschedule(item) && <button className="text-button" onClick={() => setModal({ kind: "reschedule", appointment: item })}>Reprogramar</button>}
                </div>] }))} />
          </Panel>
        </>}
        {pet && !hasLoadingData && tab === "Vacunación" && <Vaccinations records={records.vaccinations.data ?? []} />}
        {pet && !hasLoadingData && tab === "Expediente" && <>
          <PetProfile pet={pet} accent={accent} onEdit={editPet} /><Consultations records={records.consultations.data ?? []} />
        </>}
        {pet && !hasLoadingData && tab === "Indicaciones" && <>
          <Treatments records={records.treatments.data ?? []} />
          <Panel title="Recordatorios"><Reminders records={reminders} /></Panel>
        </>}
        {pet && !hasLoadingData && tab === "Costos" && <Panel title="Gastos veterinarios">
          <p className="summary-total"><span>Total pagado</span><strong>{money(payments.reduce((sum, item) => sum + item.amount_cents, 0))} MXN</strong></p>
          <Payments records={payments} />
        </Panel>}
        {pet && !hasLoadingData && tab === "Facturación" && <Panel title="Comprobantes internos">
          <Payments records={payments} onReceipt={(payment) => setModal({ kind: "receipt", payment })} />
        </Panel>}
      </section>
    </div>
    {(modal?.kind === "new-pet" || (modal?.kind === "edit-pet" && pet)) &&
      <PetForm pet={modal.kind === "edit-pet" ? pet : undefined} onClose={close}
        onSaved={(record) => { setSelected(record.id); show(modal.kind === "edit-pet" ? "Mascota actualizada." : "Mascota registrada."); }} />}
    {pet && (modal?.kind === "new-appointment" || (modal?.kind === "reschedule" && selectedAppointment)) &&
      <AppointmentForm pets={pets} petId={pet.id} appointment={modal.kind === "reschedule" ? selectedAppointment : undefined}
        onClose={close} onSaved={(record) => { setSelected(record.pet_id); setTab("Citas"); show("Solicitud enviada a la clínica."); }} />}
    {pet && modal?.kind === "appointment" && selectedAppointment && <Dialog title="Detalles de la cita" onClose={close}>
      <dl className="details-list">
        <div><dt>Mascota</dt><dd>{pet.name}</dd></div><div><dt>Clínica</dt><dd>{user.clinic_name}</dd></div>
        <div><dt>Fecha y hora</dt><dd>{dateLabel(selectedAppointment.date)} · {selectedAppointment.time.slice(0, 5)}</dd></div>
        <div><dt>Tipo y duración</dt><dd>{selectedAppointment.type} · {selectedAppointment.duration_minutes} min</dd></div>
        <div><dt>Estado</dt><dd>{selectedAppointment.status}</dd></div><div><dt>Motivo</dt><dd>{selectedAppointment.reason}</dd></div>
      </dl>
      {canReschedule(selectedAppointment) && <div className="dialog-actions">
        <button className="primary-button" onClick={() => setModal({ kind: "reschedule", appointment: selectedAppointment })}>Reprogramar</button>
      </div>}
    </Dialog>}
    {pet && modal?.kind === "receipt" && <Receipt payment={modal.payment} petName={pet.name} clinic={user.clinic_name} onClose={close} />}
  </main>;
}
