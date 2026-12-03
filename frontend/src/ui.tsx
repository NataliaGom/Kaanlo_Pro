import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { errorMessage, refreshData, type Pet, type User } from "./api";

export type IconName = "heart" | "plus" | "menu" | "close" | "calendar" | "clock" | "stethoscope"
  | "shield" | "invoice" | "card" | "check" | "arrow" | "bell" | "user" | "search" | "chart"
  | "refresh" | "logout" | "box";

const icons: Record<IconName, ReactNode> = {
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  stethoscope: <><path d="M6 3v6a4 4 0 0 0 8 0V3M4 3h4M12 3h4M10 17a4 4 0 0 0 8 0v-1" /><circle cx="19" cy="13" r="2" /></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4" />,
  invoice: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6" />,
  card: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M2 10h20M6 15h4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="m9 18 6-6-6-6" />,
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  refresh: <path d="M20 7v5h-5M4 17v-5h5M5.5 8a7 7 0 0 1 11.6-3L20 8M4 16l2.9 3A7 7 0 0 0 18.5 16" />,
  logout: <path d="M10 4H5v16h5M10 12h11m-4-4 4 4-4 4" />,
  box: <path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10" />,
};

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" fill="none" width={size} height={size} viewBox="0 0 24 24">
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">{icons[name]}</g>
  </svg>;
}

export function Brand({ onClick, clinic }: { onClick?: () => void; clinic?: boolean }) {
  const mark = <><span className="brand-mark"><i className="brand-dot dot-one" /><b className="brand-dot dot-two" /><Icon name="heart" size={21} /></span>
    <span className="brand-name">kaanlo</span>{clinic && <span className="clinic-label">Clínica</span>}</>;
  return onClick
    ? <button className="brand" onClick={onClick} aria-label="Ir al inicio">{mark}</button>
    : <div className="brand">{mark}</div>;
}

export function PortalHeader<T extends string>({ user, tabs, active, onTab, onAlerts, onLogout, alertCount }: {
  user: User; tabs: readonly T[]; active: T; onTab: (tab: T) => void; onAlerts: () => void;
  onLogout: () => void; alertCount: number;
}) {
  const [open, setOpen] = useState(false);
  const firstTwo = user.name.replace(/^Dra\. /, "").split(/\s+/).slice(0, 2);
  const initials = firstTwo.map((word) => word[0]?.toUpperCase()).join("");
  return <header className="topbar">
    <button className="mobile-menu" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open}
      onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} /></button>
    <Brand onClick={() => { onTab(tabs[0]); setOpen(false); }} clinic={user.role === "clinic"} />
    <nav aria-label="Navegación principal" className={"nav-links" + (open ? " nav-open open" : "")}>
      {tabs.map((tab) => <button key={tab} className={"nav-item" + (active === tab ? " active" : "")}
        aria-current={active === tab ? "page" : undefined} onClick={() => { onTab(tab); setOpen(false); }}>{tab}</button>)}
    </nav>
    <div className="account-actions">
      <button className="icon-button" onClick={refreshData} aria-label="Actualizar"><Icon name="refresh" /></button>
      <button className="icon-button notification" onClick={onAlerts} aria-label="Recordatorios"><Icon name="bell" />
        {alertCount > 0 && <span className="notification-dot" />}</button>
      <div className="account-profile"><span className="avatar">{initials}</span><span className="profile-copy">
        <strong className="profile-name">{user.name}</strong><small className="profile-role">{user.role === "clinic" ? "Veterinaria" : "Propietario"}</small>
      </span></div>
      <button className="icon-button" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión"><Icon name="logout" /></button>
    </div>
  </header>;
}

export function PetPhoto({ pet }: { pet: Pet }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  return pet.photo && pet.photo !== failedPhoto
    ? <img src={pet.photo} alt={pet.name} onError={() => setFailedPhoto(pet.photo)} />
    : <span className="pet-placeholder" role="img" aria-label={"Retrato de " + pet.name}><Icon name="heart" size={26} /></span>;
}

export function Empty({ children }: { children: ReactNode }) { return <p className="empty-state">{children}</p>; }

export function DataError({ message, onRetry = refreshData }: { message?: string; onRetry?: () => void }) {
  return message ? <div className="error-message" role="alert">
    <span>{message}</span><button type="button" className="secondary-button" onClick={onRetry}>Reintentar</button>
  </div> : null;
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return <section className="data-panel" aria-labelledby={id}>
    <div className="panel-heading"><h2 id={id}>{title}</h2>{action}</div>{children}
  </section>;
}

export function Table({ columns, rows, empty }: { columns: string[]; rows: { id: number | string; cells: ReactNode[] }[]; empty: string }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return <div className="table-scroll"><table>
    <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>{row.cells.map((cell, index) => <td key={columns[index]}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function Dialog({ title, onClose, children, locked = false }: {
  title: string; onClose: () => void; children: ReactNode; locked?: boolean;
}) {
  const element = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    element.current?.showModal();
  }, []);
  return <dialog className="kaanlo-dialog" ref={element} aria-labelledby="dialog-title"
    onCancel={(event) => { event.preventDefault(); if (!locked) onClose(); }}>
    <header><h2 id="dialog-title">{title}</h2>
      <button type="button" className="icon-button" aria-label="Cerrar ventana" onClick={onClose} disabled={locked}><Icon name="close" /></button>
    </header>
    {children}
  </dialog>;
}

export function FormDialog({ title, onClose, onSubmit, children, submitLabel = "Guardar" }: {
  title: string; onClose: () => void; onSubmit: (values: FormData) => Promise<unknown>; children: ReactNode; submitLabel?: string;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setSaving(true);
    try {
      await onSubmit(new FormData(event.currentTarget));
      onClose();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }
  return <Dialog title={title} onClose={onClose} locked={saving}>
    <form onSubmit={submit}>
      <fieldset disabled={saving} className="form-fields">{children}</fieldset>
      {error && <p role="alert" className="error-message">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="secondary-button" disabled={saving} onClick={onClose}>Cancelar</button>
        <button className="primary-button" disabled={saving}>{saving ? "Guardando…" : submitLabel}</button>
      </div>
    </form>
  </Dialog>;
}

export function useNotice() {
  const [notice, setNotice] = useState("");
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  function show(message: string) {
    setNotice(message);
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setNotice(""), 3600);
  }
  return { notice, show };
}

export function Toast({ message }: { message: string }) {
  return message ? <div className="toast" role="status"><span className="toast-mark"><Icon name="check" size={18} /></span>{message}</div> : null;
}
