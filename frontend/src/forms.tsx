import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { api, isUpcoming, refreshData, today, type Appointment, type Owner, type Payment, type Pet, type Product, type Service } from "./api";
import { FormDialog } from "./ui";

type Close = { onClose: () => void };
export const appointmentTypes = ["Consulta", "Seguimiento", "Urgente", "Baño"];

function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  return <div className="form-field"><label htmlFor={id}>{label}</label><input {...props} id={id} /></div>;
}

function Textarea({ label, name, required }: { label: string; name: string; required?: boolean }) {
  const id = useId();
  return <div className="form-field"><label htmlFor={id}>{label}</label>
    <textarea id={id} name={name} rows={3} maxLength={2000} required={required} /></div>;
}

function Select({ label, children, ...props }: ComponentProps<"select"> & { label: string; children: ReactNode }) {
  const id = useId();
  return <div className="form-field"><label htmlFor={id}>{label}</label><select {...props} id={id}>{children}</select></div>;
}

function text(form: FormData, key: string) { return String(form.get(key) ?? "").trim(); }
function optional(form: FormData, key: string) { return text(form, key) || null; }
function numeric(form: FormData, key: string) { return Number(text(form, key)); }
function toCents(form: FormData, key: string) { return Math.round(numeric(form, key) * 100); }

async function write<T>(path: string, method: string, body: object): Promise<T> {
  const record = await api<T>(path, { method, body });
  refreshData();
  return record;
}

export function PetForm({ pet, owners, onClose, onSaved }: Close & {
  pet?: Pet; owners?: Owner[]; onSaved: (record: Pet) => void;
}) {
  return <FormDialog title={pet ? "Editar mascota" : "Registrar mascota"} onClose={onClose} onSubmit={async (form) => {
    const payload = {
      name: text(form, "name"), species: text(form, "species"), breed: text(form, "breed"),
      birth_date: optional(form, "birth_date"), weight_kg: optional(form, "weight_kg") === null ? null : numeric(form, "weight_kg"),
      sex: text(form, "sex"), color: text(form, "color"), microchip: optional(form, "microchip"),
      ...(!pet && owners && { owner_id: numeric(form, "owner_id") }),
    };
    onSaved(await write<Pet>(pet ? "/pets/" + pet.id : "/pets", pet ? "PUT" : "POST", payload));
  }}>
    {!pet && owners && <Select label="Propietario" name="owner_id" defaultValue="" required>
      <option value="" disabled>Selecciona un propietario</option>
      {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.name} · {owner.email}</option>)}
    </Select>}
    <Field label="Nombre" name="name" defaultValue={pet?.name} maxLength={120} required />
    <div className="form-row">
      <Field label="Especie" name="species" defaultValue={pet?.species} placeholder="Perro, gato…" maxLength={120} required />
      <Field label="Raza" name="breed" defaultValue={pet?.breed} maxLength={120} />
      <Field label="Nacimiento" name="birth_date" type="date" max={today()} defaultValue={pet?.birth_date ?? undefined} />
      <Field label="Peso (kg)" name="weight_kg" type="number" step="0.01" min="0.01" max="2000" defaultValue={pet?.weight_kg ?? undefined} />
      <Select label="Sexo" name="sex" defaultValue={pet?.sex ?? "Sin especificar"}>
        {["Sin especificar", "Hembra", "Macho"].map((sex) => <option key={sex}>{sex}</option>)}
      </Select>
      <Field label="Color" name="color" defaultValue={pet?.color} maxLength={120} />
    </div>
    <Field label="Microchip" name="microchip" defaultValue={pet?.microchip ?? undefined} maxLength={120} />
  </FormDialog>;
}

export function AppointmentForm({ pets, petId, initialDate, appointment, clinic = false, urgent = false, onClose, onSaved }: Close & {
  pets: Pet[]; petId?: number; initialDate?: string; appointment?: Appointment;
  clinic?: boolean; urgent?: boolean; onSaved: (record: Appointment) => void;
}) {
  const min = clinic && !appointment ? undefined : today();
  return <FormDialog title={appointment ? "Reprogramar cita" : urgent ? "Registrar urgencia" : clinic ? "Nueva cita" : "Solicitar cita"}
    onClose={onClose} submitLabel={clinic ? "Guardar cita" : "Enviar solicitud"} onSubmit={async (form) => {
      const schedule = { date: text(form, "date"), time: text(form, "time") };
      const payload = appointment ? schedule : {
        ...schedule, pet_id: numeric(form, "pet_id"), type: text(form, "type"),
        reason: text(form, "reason"), duration_minutes: clinic ? numeric(form, "duration_minutes") : 30,
      };
      const path = appointment ? "/appointments/" + appointment.id + "/schedule" : "/appointments";
      onSaved(await write<Appointment>(path, appointment ? "PATCH" : "POST", payload));
    }}>
    {!appointment && <Select label="Mascota" name="pet_id" defaultValue={petId ?? ""} required>
      <option value="" disabled>Selecciona una mascota</option>
      {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name} · {pet.species}</option>)}
    </Select>}
    <div className="form-row">
      <Field label="Fecha" name="date" type="date" min={min} defaultValue={appointment?.date ?? initialDate ?? ""} required />
      <Field label="Hora" name="time" type="time" defaultValue={appointment?.time.slice(0, 5) ?? ""} required />
    </div>
    {!appointment && <>
      <Select label="Tipo de cita" name="type" defaultValue={urgent ? "Urgente" : "Consulta"}>
        {appointmentTypes.map((type) => <option key={type}>{type}</option>)}
      </Select>
      {clinic && <Field label="Duración (minutos)" name="duration_minutes" type="number" min="5" max="180" defaultValue="30" required />}
      <Textarea label="Motivo" name="reason" required />
    </>}
    <p className="form-note">Hora de Ciudad de México.{!clinic && " La clínica revisará tu solicitud."}</p>
  </FormDialog>;
}

export function canReschedule(appointment: Appointment) {
  return ["Por confirmar", "Confirmada"].includes(appointment.status) && isUpcoming(appointment);
}

export function OwnerForm({ owner, onClose, onSaved }: Close & { owner?: Owner; onSaved: (owner: Owner) => void }) {
  return <FormDialog title={owner ? "Editar propietario" : "Registrar propietario"} onClose={onClose}
    onSubmit={async (form) => onSaved(await write<Owner>(owner ? "/owners/" + owner.id : "/owners", owner ? "PUT" : "POST", {
      name: text(form, "name"), email: text(form, "email"), phone: text(form, "phone"),
    }))}>
    <Field label="Nombre" name="name" defaultValue={owner?.name} maxLength={120} required />
    <Field label="Correo de contacto" name="email" type="email" defaultValue={owner?.email} maxLength={254} required />
    <Field label="Teléfono" name="phone" type="tel" defaultValue={owner?.phone} maxLength={120} />
  </FormDialog>;
}

export type ClinicalFormKind = "consultations" | "vaccinations" | "treatments";

const clinicalLabels = { consultations: "Registrar consulta", vaccinations: "Registrar vacuna", treatments: "Registrar tratamiento" };

export function ClinicalForm({ kind, pet, onClose, onSaved }: Close & {
  kind: ClinicalFormKind; pet: Pet; onSaved: () => void;
}) {
  return <FormDialog title={clinicalLabels[kind]} onClose={onClose} onSubmit={async (form) => {
    const date = text(form, "date");
    const payload = {
      consultations: () => ({ date, reason: text(form, "reason"), diagnosis: text(form, "diagnosis"),
        notes: text(form, "notes"), follow_up: optional(form, "follow_up") }),
      vaccinations: () => ({ date, name: text(form, "name"), lot: text(form, "lot"), next_dose: optional(form, "next_dose") }),
      treatments: () => ({ date, name: text(form, "name"), instructions: text(form, "instructions"),
        end_date: optional(form, "end_date"), follow_up: optional(form, "follow_up") }),
    };
    await write("/pets/" + pet.id + "/" + kind, "POST", payload[kind]());
    onSaved();
  }}>
    <p className="form-note">Paciente <strong>{pet.name}</strong></p>
    <Field label={kind === "vaccinations" ? "Fecha de aplicación" : kind === "treatments" ? "Fecha de inicio" : "Fecha de consulta"}
      name="date" type="date" max={kind === "treatments" ? undefined : today()} defaultValue={today()} required />
    {kind === "consultations" && <>
      <Field label="Motivo de consulta" name="reason" maxLength={120} required />
      <Textarea label="Diagnóstico" name="diagnosis" required />
      <Textarea label="Notas" name="notes" />
      <Field label="Próxima revisión" name="follow_up" type="date" />
    </>}
    {kind === "vaccinations" && <>
      <Field label="Nombre de vacuna" name="name" maxLength={120} required />
      <Field label="Lote" name="lot" maxLength={120} />
      <Field label="Próxima dosis" name="next_dose" type="date" />
    </>}
    {kind === "treatments" && <>
      <Field label="Nombre del tratamiento" name="name" maxLength={120} required />
      <Textarea label="Indicaciones" name="instructions" required />
      <div className="form-row">
        <Field label="Fecha de fin" name="end_date" type="date" />
        <Field label="Próxima revisión" name="follow_up" type="date" />
      </div>
    </>}
  </FormDialog>;
}

export function ProductForm({ product, onClose, onSaved }: Close & { product?: Product; onSaved: () => void }) {
  return <FormDialog title={product ? "Editar producto" : "Registrar producto"} onClose={onClose}
    onSubmit={async (form) => {
      await write(product ? "/inventory/" + product.id : "/inventory", product ? "PUT" : "POST", {
        sku: text(form, "sku"), name: text(form, "name"), stock: numeric(form, "stock"), minimum_stock: numeric(form, "minimum_stock"),
      });
      onSaved();
    }}>
    <Field label="SKU" name="sku" defaultValue={product?.sku} maxLength={120} required />
    <Field label="Nombre del producto" name="name" defaultValue={product?.name} maxLength={120} required />
    <div className="form-row">
      <Field label="Existencias" name="stock" type="number" min="0" max="1000000" defaultValue={product?.stock ?? 0} required />
      <Field label="Stock mínimo" name="minimum_stock" type="number" min="0" max="1000000" defaultValue={product?.minimum_stock ?? 0} required />
    </div>
  </FormDialog>;
}

export function ServiceForm({ service, onClose, onSaved }: Close & { service?: Service; onSaved: () => void }) {
  return <FormDialog title={service ? "Editar servicio" : "Registrar servicio"} onClose={onClose}
    onSubmit={async (form) => {
      await write(service ? "/services/" + service.id : "/services", service ? "PUT" : "POST",
        { name: text(form, "name"), price_cents: toCents(form, "price") });
      onSaved();
    }}>
    <Field label="Nombre del servicio" name="name" defaultValue={service?.name} maxLength={120} required />
    <Field label="Precio (MXN)" name="price" type="number" step="0.01" min="0" max="1000000"
      defaultValue={service ? service.price_cents / 100 : undefined} required />
  </FormDialog>;
}

export function PaymentForm({ pets, services, onClose, onSaved }: Close & {
  pets: Pet[]; services: Service[]; onSaved: (payment: Payment) => void;
}) {
  const [amount, setAmount] = useState("");
  return <FormDialog title="Registrar pago" onClose={onClose} onSubmit={async (form) => {
    onSaved(await write<Payment>("/pets/" + numeric(form, "pet_id") + "/payments", "POST", {
      date: text(form, "date"), service_id: numeric(form, "service_id"),
      amount_cents: toCents(form, "amount"), method: text(form, "method"),
    }));
  }}>
    <Select label="Mascota" name="pet_id" defaultValue="" required>
      <option value="" disabled>Selecciona una mascota</option>
      {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name} · {pet.species}</option>)}
    </Select>
    <Select label="Servicio" name="service_id" defaultValue="" required onChange={(event) => {
      const service = services.find((item) => item.id === Number(event.target.value));
      setAmount(service?.price_cents ? (service.price_cents / 100).toFixed(2) : "");
    }}>
      <option value="" disabled>Selecciona un servicio</option>
      {services.map((service) => <option value={service.id} key={service.id}>{service.name}</option>)}
    </Select>
    <div className="form-row">
      <Field label="Fecha de pago" name="date" type="date" max={today()} defaultValue={today()} required />
      <Field label="Importe (MXN)" name="amount" type="number" min="0.01" max="1000000" step="0.01"
        value={amount} onChange={(event) => setAmount(event.target.value)} required />
    </div>
    <Select label="Método de pago" name="method">
      {["Efectivo", "Tarjeta", "Transferencia"].map((method) => <option key={method}>{method}</option>)}
    </Select>
  </FormDialog>;
}
