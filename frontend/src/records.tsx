import type { ReactNode } from "react";
import { dateLabel, money, today, type Consultation, type Payment, type Pet, type Reminder, type Treatment, type Vaccination } from "./api";
import { Dialog, Empty, Icon, Panel, PetPhoto, Table } from "./ui";

export function PetProfile({ pet, onEdit, onRecord, accent = "" }: {
  pet: Pet; onEdit: () => void; onRecord?: () => void; accent?: string;
}) {
  let age: number | undefined;
  if (pet.birth_date) {
    const now = today();
    age = Number(now.slice(0, 4)) - Number(pet.birth_date.slice(0, 4));
    if (now.slice(5) < pet.birth_date.slice(5)) age--;
  }
  const items = [
    ["Peso", pet.weight_kg ? pet.weight_kg + " kg" : "—"],
    ["Edad", age === undefined ? "—" : age === 0 ? "Menos de 1 año" : age + (age === 1 ? " año" : " años")],
    ["Sexo", pet.sex],
    ["Nacimiento", pet.birth_date ? dateLabel(pet.birth_date) : "—"],
    ["Color", pet.color || "—"],
    ["Microchip", pet.microchip || "—"],
  ];
  return <article className="profile-card">
    <div className={"pet-hero " + accent}><PetPhoto pet={pet} /></div>
    <div className="profile-content">
      <div className="profile-heading"><div><span className="eyebrow">Perfil de mascota</span>
        <h2 className="pet-profile-name">{pet.name}</h2><p className="pet-profile-kind">{pet.breed || pet.species}</p></div>
        <button className="edit-button secondary-button" onClick={onEdit}>Editar</button>
      </div>
      <dl className="pet-stats">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {onRecord && <button className="record-link" onClick={onRecord}>Ver expediente completo <Icon name="arrow" size={17} /></button>}
    </div>
  </article>;
}

export function Consultations({ records, action }: { records: Consultation[]; action?: ReactNode }) {
  return <Panel title="Historial clínico" action={action}>
    <Table columns={["Fecha", "Motivo", "Diagnóstico", "Notas", "Próxima revisión"]} empty="Aún no hay consultas registradas."
      rows={records.map((item) => ({ id: item.id, cells: [dateLabel(item.date), item.reason, item.diagnosis,
        item.notes || "—", item.follow_up ? dateLabel(item.follow_up) : "—"] }))} />
  </Panel>;
}

export function Vaccinations({ records, action }: { records: Vaccination[]; action?: ReactNode }) {
  return <Panel title="Cartilla de vacunación" action={action}>
    <Table columns={["Vacuna", "Aplicación", "Lote", "Próxima dosis"]} empty="Aún no hay vacunas registradas."
      rows={records.map((item) => ({ id: item.id, cells: [item.name, dateLabel(item.date), item.lot || "—",
        item.next_dose ? dateLabel(item.next_dose) : "—"] }))} />
  </Panel>;
}

export function Treatments({ records, action }: { records: Treatment[]; action?: ReactNode }) {
  return <Panel title="Tratamientos" action={action}>
    <Table columns={["Tratamiento", "Indicaciones", "Inicio", "Fin", "Próxima revisión"]} empty="Aún no hay tratamientos registrados."
      rows={records.map((item) => ({ id: item.id, cells: [item.name, item.instructions, dateLabel(item.date),
        item.end_date ? dateLabel(item.end_date) : "—", item.follow_up ? dateLabel(item.follow_up) : "—"] }))} />
  </Panel>;
}

export function Reminders({ records, petName, onPet }: {
  records: Reminder[]; petName?: (id: number) => string; onPet?: (id: number) => void;
}) {
  if (!records.length) return <Empty>No hay recordatorios registrados.</Empty>;
  const now = today();
  return <ul className="reminder-list">{records.map((item) => <li key={item.type + "/" + item.record_id}>
    <span className="quick-icon vaccine"><Icon name={item.type === "Vacunación" ? "shield" : "calendar"} /></span>
    <span><strong>{item.title}</strong><small>{item.type}{petName && " · " + petName(item.pet_id)}</small></span>
    <span className={"tag" + (item.date < now ? " warning" : "")}>{item.date < now && "Vencida · "}{dateLabel(item.date)}</span>
    {onPet && <button className="secondary-button" onClick={() => onPet(item.pet_id)}>Ver expediente</button>}
  </li>)}</ul>;
}

export function Payments({ records, petName, onReceipt }: {
  records: Payment[]; petName?: (id: number) => string; onReceipt?: (payment: Payment) => void;
}) {
  const columns = ["Fecha", ...(petName ? ["Mascota"] : []), "Servicio", "Método", "Importe", ...(onReceipt ? ["Comprobante"] : [])];
  return <Table columns={columns} empty="Aún no hay pagos registrados."
    rows={records.map((item) => ({ id: item.id, cells: [
      dateLabel(item.date), ...(petName ? [petName(item.pet_id)] : []), item.service_name, item.method, money(item.amount_cents),
      ...(onReceipt ? [<button className="secondary-button" onClick={() => onReceipt(item)}>Ver comprobante</button>] : []),
    ] }))} />;
}

export function Receipt({ payment, petName, clinic, onClose }: { payment: Payment; petName: string; clinic: string; onClose: () => void }) {
  return <Dialog title="Comprobante interno" onClose={onClose}>
    <dl className="details-list">
      <div><dt>Referencia</dt><dd>{payment.id}</dd></div>
      <div><dt>Clínica</dt><dd>{clinic}</dd></div>
      <div><dt>Mascota</dt><dd>{petName}</dd></div>
      <div><dt>Servicio</dt><dd>{payment.service_name}</dd></div>
      <div><dt>Fecha de pago</dt><dd>{dateLabel(payment.date)}</dd></div>
      <div><dt>Método</dt><dd>{payment.method}</dd></div>
      <div><dt>Importe</dt><dd>{money(payment.amount_cents)} MXN</dd></div>
    </dl>
  </Dialog>;
}
