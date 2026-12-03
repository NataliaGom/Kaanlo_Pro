import { useEffect, useState } from "react";

export type Role = "owner" | "clinic";
export type User = { id: number; name: string; email: string; role: Role; clinic_name: string };
export type Owner = { id: number; name: string; email: string; phone: string };
export type Pet = {
  id: number; owner_id: number; name: string; species: string; breed: string;
  birth_date: string | null; weight_kg: number | null; sex: string; color: string;
  microchip: string | null; photo: string | null;
};
export type Status = "Por confirmar" | "Confirmada" | "Ya llegó" | "Completada" | "Cancelada";
export type Appointment = {
  id: number; pet_id: number; date: string; time: string;
  type: string; reason: string; duration_minutes: number; status: Status;
};
export type Consultation = {
  id: number; date: string; reason: string; diagnosis: string; notes: string; follow_up: string | null;
};
export type Vaccination = { id: number; date: string; name: string; lot: string; next_dose: string | null };
export type Treatment = {
  id: number; date: string; name: string; instructions: string; end_date: string | null; follow_up: string | null;
};
export type Reminder = { date: string; type: string; title: string; pet_id: number; record_id: number };
export type Payment = {
  id: number; pet_id: number; date: string; service_id: number; service_name: string; amount_cents: number; method: string;
};
export type Service = { id: number; name: string; price_cents: number };
export type Product = { id: number; sku: string; name: string; stock: number; minimum_stock: number };
export type Report = { appointments: number; consultations: number; payments: number; revenue_cents: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const fieldLabels: Record<string, string> = {
  name: "nombre", birth_date: "nacimiento", date: "fecha", time: "hora",
  email: "correo", password: "contraseña", weight_kg: "peso", price_cents: "precio",
  amount_cents: "importe", stock: "existencias", minimum_stock: "mínimo", pet_id: "mascota",
};

export async function api<T>(
  path: string,
  options: { method?: string; body?: object; signal?: AbortSignal; silentAuth?: boolean } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      method: options.method,
      signal: options.signal,
      credentials: "same-origin",
      ...(options.body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(options.body) }),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("No se pudo conectar con el servidor. Comprueba que el backend esté en ejecución.");
  }
  if (!response.ok) {
    if (response.status === 401 && !options.silentAuth) window.dispatchEvent(new Event("kaanlo:session-expired"));
    const payload = await response.json().catch(() => null);
    const detail = payload?.detail;
    let message = "No se pudo completar la operación.";
    if (typeof detail === "string") message = detail;
    else if (Array.isArray(detail)) {
      message = detail.map((item) => {
        if (String(item.msg).startsWith("Value error, ")) return item.msg.slice(13);
        const field = item.loc?.at(-1);
        return "Revisa el campo " + (fieldLabels[field] ?? field ?? "indicado") + ".";
      }).join(" ");
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function refreshData() { window.dispatchEvent(new Event("kaanlo:refresh")); }
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Ocurrió un error."; }

export function useQuery<T>(path: string | null) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!path) return;
    let controller: AbortController | undefined;
    function load() {
      if (!path) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      api<T>(path, { signal: request.signal }).then(
        (data) => { if (!request.signal.aborted) setResult({ path, data }); },
        (error) => {
          if (!request.signal.aborted) setResult((old) => ({
            path, data: old?.path === path ? old.data : undefined, error: errorMessage(error),
          }));
        },
      );
    }
    load();
    window.addEventListener("focus", load);
    window.addEventListener("kaanlo:refresh", load);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", load);
      window.removeEventListener("kaanlo:refresh", load);
    };
  }, [path]);
  const current = result?.path === path ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !!path && !current };
}

export function useRecords(petId: number | undefined) {
  const base = petId ? "/pets/" + petId : null;
  return {
    consultations: useQuery<Consultation[]>(base && base + "/consultations"),
    vaccinations: useQuery<Vaccination[]>(base && base + "/vaccinations"),
    treatments: useQuery<Treatment[]>(base && base + "/treatments"),
    reminders: useQuery<Reminder[]>(base && base + "/reminders"),
    payments: useQuery<Payment[]>(base && base + "/payments"),
  };
}

const zone = "America/Mexico_City";
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format();
}

export function localTime() {
  return new Intl.DateTimeFormat("es-MX", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format();
}

export function isUpcoming(appointment: Appointment) {
  return appointment.date + "T" + appointment.time.slice(0, 5) > today() + "T" + localTime();
}

export function dateLabel(value: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", ...options }).format(new Date(value + "T12:00:00Z"));
}

export function money(cents: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(cents / 100);
}
