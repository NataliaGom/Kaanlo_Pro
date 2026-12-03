import { useState } from "react";
import { api, dateLabel, errorMessage, refreshData, today, type Appointment, type Owner, type Pet, type Status } from "./api";
import { appointmentTypes, canReschedule } from "./forms";
import { DataError, Empty, Icon, PetPhoto, type IconName } from "./ui";

export const allDates = "todas";
const transitions: Partial<Record<Status, [Status, string]>> = {
  "Por confirmar": ["Confirmada", "Confirmar cita"],
  Confirmada: ["Ya llegó", "Marcar llegada"],
  "Ya llegó": ["Completada", "Completar cita"],
};

export function Agenda({ appointments, pets, owners, date, onDate, selectedId, onSelect, onPet, onSchedule, onSaved }: {
  appointments: Appointment[]; pets: Pet[]; owners: Owner[]; date: string; onDate: (date: string) => void;
  selectedId?: number; onSelect: (id: number) => void; onPet: (id: number) => void;
  onSchedule: (appointment: Appointment) => void; onSaved: (message: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState("Todas");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ status: Status; message: string; id: number }>();
  const todayAppointments = appointments.filter((item) => item.date === today());
  const pending = appointments.filter((item) => item.status === "Por confirmar");
  const shown = appointments.filter((item) =>
    (date === allDates || item.date === date) && (typeFilter === "Todas" || item.type === typeFilter)
    && (!pendingOnly || item.status === "Por confirmar"),
  );
  const selected = shown.find((item) => item.id === selectedId) ?? shown[0];
  const patient = pets.find((pet) => pet.id === selected?.pet_id);
  const ownerName = (pet?: Pet) => owners.find((owner) => owner.id === pet?.owner_id)?.name ?? "—";
  const transition = selected && transitions[selected.status];
  const metrics: { label: string; value: number; supporting: string; color: string; icon: IconName }[] = [
    { label: "Citas de hoy", value: todayAppointments.length, supporting: "Programadas", color: "purple", icon: "calendar" },
    { label: "Confirmadas", value: todayAppointments.filter((item) => item.status === "Confirmada").length,
      supporting: "Hoy", color: "blue", icon: "check" },
    { label: "En espera", value: todayAppointments.filter((item) => item.status === "Ya llegó").length,
      supporting: "En clínica", color: "pink", icon: "clock" },
  ];

  async function updateStatus(status: Status) {
    if (!selected || busy) return;
    setBusy(true);
    setFailure(undefined);
    try {
      await api("/appointments/" + selected.id + "/status", { method: "PATCH", body: { status } });
      refreshData();
      onSaved("Cita actualizada.");
    } catch (error) {
      setFailure({ status, message: errorMessage(error), id: selected.id });
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="metrics" aria-label="Resumen del día">
      {metrics.map((metric) => <article className={"metric " + metric.color} key={metric.label}>
        <span className="metric-icon"><Icon name={metric.icon} /></span>
        <div><small>{metric.label}</small><strong>{metric.value}</strong><span>{metric.supporting}</span></div>
      </article>)}
    </div>
    <div className="work-grid">
      <section className="schedule-card">
        <div className="card-head"><div><span className="eyebrow">Agenda veterinaria</span><h2>{date === today() ? "Citas de hoy" : "Agenda de citas"}</h2></div>
          <button className="text-button" onClick={() => { setPendingOnly(false); onDate(date === allDates ? today() : allDates); }}>
            {date === allDates ? "Ver día de hoy" : "Ver agenda completa"} <Icon name="arrow" size={17} />
          </button>
        </div>
        <div className="schedule-tools">
          <label className="form-field compact"><span>Fecha de agenda</span><input type="date" value={date === allDates ? "" : date}
            onChange={(event) => { setPendingOnly(false); onDate(event.target.value || allDates); }} /></label>
          <button className={"filter" + (pendingOnly ? " active" : "")} aria-pressed={pendingOnly} onClick={() => {
            if (!pendingOnly) { onDate(allDates); setTypeFilter("Todas"); }
            setPendingOnly(!pendingOnly);
          }}>Solicitudes pendientes ({pending.length})</button>
        </div>
        <div className="filter-row" aria-label="Filtrar por tipo de cita">
          {["Todas", ...appointmentTypes].map((type) => <button key={type} aria-pressed={type === typeFilter}
            className={"filter" + (type === typeFilter ? " active" : "")} onClick={() => setTypeFilter(type)}>{type}</button>)}
        </div>
        <div className="appointment-list">{shown.map((item) => {
          const pet = pets.find((candidate) => candidate.id === item.pet_id);
          return <button key={item.id} className={"appointment-row" + (selected?.id === item.id ? " selected" : "")}
            aria-pressed={item.id === selected?.id} onClick={() => onSelect(item.id)}>
            <span className="time"><strong>{item.time.slice(0, 5)}</strong><small>{date === allDates ? dateLabel(item.date, { day: "2-digit", month: "short" }) : item.duration_minutes + " min"}</small></span>
            {pet ? <PetPhoto pet={pet} /> : <span className="pet-placeholder"><Icon name="heart" /></span>}
            <span className="patient-copy"><strong>{pet?.name ?? "Paciente"}</strong><small>{ownerName(pet)}</small></span>
            <span className={"type-badge " + item.type.toLowerCase()}>{item.type}</span>
            <span className={"status-dot" + (item.status === "Ya llegó" ? " arrived" : "")}><i />{item.status}</span>
            <Icon name="arrow" size={17} />
          </button>;
        })}</div>
        {!shown.length && <Empty>No hay citas con los filtros seleccionados.</Empty>}
      </section>
      {selected && patient && <aside className="patient-panel">
        <div className="patient-cover"><PetPhoto pet={patient} /><span className={"type-badge " + selected.type.toLowerCase()}>{selected.type}</span></div>
        <div className="patient-detail">
          <span className="eyebrow">{dateLabel(selected.date)} · {selected.time.slice(0, 5)}</span>
          <h2>{patient.name}</h2><p className="species">{patient.breed || patient.species}</p>
          <div className="owner-line"><span><Icon name="user" size={18} /></span><div><small>Propietario</small><strong>{ownerName(patient)}</strong></div></div>
          <div className="clinical-note"><strong>Motivo de cita</strong><p>{selected.reason}</p></div>
          <p className="agenda-status"><span className="tag">{selected.status}</span><span>{selected.duration_minutes} min</span></p>
          {failure?.id === selected.id && <DataError message={failure.message} onRetry={() => updateStatus(failure.status)} />}
          <div className="panel-actions">
            {transition && <button className="primary-button" disabled={busy} onClick={() => updateStatus(transition[0])}>
              <Icon name="check" size={18} />{transition[1]}
            </button>}
            <button className="secondary-button" onClick={() => onPet(patient.id)}>Ver expediente</button>
          </div>
          <div className="inline-actions agenda-extra">
            {canReschedule(selected) && <button className="text-button" onClick={() => onSchedule(selected)}>Reprogramar</button>}
            {transition && <button className="text-button" disabled={busy} onClick={() => updateStatus("Cancelada")}>Cancelar cita</button>}
          </div>
        </div>
      </aside>}
    </div>
  </>;
}
