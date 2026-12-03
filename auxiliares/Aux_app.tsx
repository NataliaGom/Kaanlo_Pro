import { useMemo, useState, type ReactNode } from "react";

type IconName =
  | "arrow" | "bell" | "calendar" | "chart" | "check" | "chevron" | "clock"
  | "close" | "heart" | "invoice" | "menu" | "people" | "plus" | "search"
  | "stethoscope" | "user";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="m9 18 6-6-6-6" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z" />,
    invoice: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    stethoscope: <><path d="M6 3v6a4 4 0 0 0 8 0V3M4 3h4M12 3h4" /><path d="M10 17a4 4 0 0 0 8 0v-1" /><circle cx="19" cy="13" r="2" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  };
  return <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size}><g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">{paths[name]}</g></svg>;
}

const patientImages = {
  milo: "https://images.unsplash.com/photo-1693615775129-f2004d6e3e0b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb2xkZW4lMjByZXRyaWV2ZXIlMjBkb2clMjBwb3J0cmFpdCUyMHZldGVyaW5hcnklMjBwYXRpZW50fGVufDF8fHx8MTc5NTA2MzY0Nnww&ixlib=rb-4.1.0&q=80&w=1080",
  luna: "https://images.unsplash.com/photo-1478098711619-5ab0b478d6e6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYXQlMjBwb3J0cmFpdCUyMHZldGVyaW5hcnklMjBwYXRpZW50fGVufDF8fHx8MTc5NTA2MzY0N3ww&ixlib=rb-4.1.0&q=80&w=1080",
  coco: "https://images.unsplash.com/photo-1658337922280-ba1d00c741cb?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=700&h=700",
};

type Appointment = {
  id: number; time: string; name: string; pet: string; species: string; image: string;
  type: "Seguimiento" | "Urgente" | "Consulta" | "Baño"; duration: string; status: "Confirmada" | "En espera" | "Por confirmar";
  note: string;
};

const appointments: Appointment[] = [
  { id: 1, time: "09:00", name: "Ana Martínez", pet: "Milo", species: "Golden retriever · 4 años", image: patientImages.milo, type: "Seguimiento", duration: "40 min", status: "Confirmada", note: "Revisión posterior al tratamiento de dermatitis. Evolución favorable." },
  { id: 2, time: "10:00", name: "Daniela Ruiz", pet: "Luna", species: "Gato doméstico · 2 años", image: patientImages.luna, type: "Urgente", duration: "30 min", status: "En espera", note: "Pérdida de apetito desde ayer y baja actividad. Prioridad alta." },
  { id: 3, time: "11:15", name: "Carlos Mora", pet: "Coco", species: "Border collie · 6 años", image: patientImages.coco, type: "Consulta", duration: "45 min", status: "Confirmada", note: "Valoración general y revisión de cartilla de vacunación." },
  { id: 4, time: "12:30", name: "Sofía Reyes", pet: "Nala", species: "Poodle · 3 años", image: patientImages.milo, type: "Baño", duration: "60 min", status: "Por confirmar", note: "Baño medicado para piel sensible. Usar champú del paciente." },
  { id: 5, time: "15:00", name: "Mateo Silva", pet: "Bruno", species: "Bulldog francés · 5 años", image: patientImages.coco, type: "Seguimiento", duration: "30 min", status: "Confirmada", note: "Control de peso y ajuste de dieta." },
];

function PatientImage({ src, name, className = "" }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={`image-fallback ${className}`} role="img" aria-label={`Sin fotografía de ${name}`}><Icon name="heart" /></span>;
  return <img className={className} src={src} alt={`${name}, paciente de Kaanlo`} onError={() => setFailed(true)} />;
}

const navItems = ["Agenda", "Clientes y pacientes", "Facturación", "Reportes"];
const filters = ["Todas", "Urgentes", "Consultas", "Seguimientos", "Baños"];

function AgendaView({ notify }: { notify: (message: string) => void }) {
  const [filter, setFilter] = useState("Todas");
  const [selectedId, setSelectedId] = useState(2);
  const [arrived, setArrived] = useState<number[]>([]);
  const filtered = appointments.filter((item) => filter === "Todas" || `${item.type}s` === filter || (filter === "Consultas" && item.type === "Consulta"));
  const selected = appointments.find((item) => item.id === selectedId) ?? appointments[0];
  const confirmed = appointments.filter((item) => item.status === "Confirmada").length;

  return <>
    <div className="metrics" aria-label="Resumen del día">
      <article className="metric purple"><span className="metric-icon"><Icon name="calendar" /></span><div><small>Citas de hoy</small><strong>{appointments.length}</strong><span>3 por la mañana</span></div></article>
      <article className="metric blue"><span className="metric-icon"><Icon name="check" /></span><div><small>Confirmadas</small><strong>{confirmed}</strong><span>{Math.round(confirmed / appointments.length * 100)}% de la agenda</span></div></article>
      <article className="metric pink"><span className="metric-icon"><Icon name="clock" /></span><div><small>En espera</small><strong>{appointments.filter((a) => a.status === "En espera").length}</strong><span>Atender ahora</span></div></article>
    </div>

    <div className="work-grid">
      <section className="schedule-card">
        <div className="card-head">
          <div><span className="eyebrow">Jornada de hoy</span><h2>Próximas citas</h2></div>
          <button className="text-button" onClick={() => notify("Vista de agenda completa preparada")}>Ver agenda <Icon name="arrow" size={17} /></button>
        </div>
        <div className="filter-row" role="tablist" aria-label="Filtrar citas">
          {filters.map((item) => <button role="tab" aria-selected={filter === item} className={filter === item ? "filter active" : "filter"} key={item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
        <div className="appointment-list">
          {filtered.map((item) => <button key={item.id} className={selected.id === item.id ? "appointment-row selected" : "appointment-row"} onClick={() => setSelectedId(item.id)}>
            <span className="time"><strong>{item.time}</strong><small>{item.duration}</small></span>
            <PatientImage src={item.image} name={item.pet} />
            <span className="patient-copy"><strong>{item.pet}</strong><small>{item.name}</small></span>
            <span className={`type-badge ${item.type.toLowerCase()}`}>{item.type}</span>
            <span className={`status-dot ${arrived.includes(item.id) ? "arrived" : ""}`}><i />{arrived.includes(item.id) ? "Ya llegó" : item.status}</span>
            <Icon name="arrow" size={17} />
          </button>)}
          {!filtered.length && <div className="empty">No hay citas de este tipo para hoy.</div>}
        </div>
      </section>

      <aside className="patient-panel">
        <div className="patient-cover">
          <PatientImage src={selected.image} name={selected.pet} />
          <span className={`type-badge ${selected.type.toLowerCase()}`}>{selected.type}</span>
        </div>
        <div className="patient-detail">
          <span className="eyebrow">Siguiente paciente · {selected.time}</span>
          <h2>{selected.pet}</h2>
          <p className="species">{selected.species}</p>
          <div className="owner-line"><span><Icon name="user" size={18} /></span><div><small>Propietario</small><strong>{selected.name}</strong></div></div>
          <div className="clinical-note"><strong>Motivo y notas</strong><p>{selected.note}</p></div>
          <div className="panel-actions">
            <button className="primary-button" onClick={() => { setArrived((prev) => prev.includes(selected.id) ? prev : [...prev, selected.id]); notify(`${selected.pet} marcado como paciente en clínica`); }}><Icon name="check" size={18} /> Marcar llegada</button>
            <button className="secondary-button" onClick={() => notify(`Abriendo expediente de ${selected.pet}`)}>Ver expediente</button>
          </div>
        </div>
      </aside>
    </div>

    <div className="bottom-grid">
      <article className="alert-card"><span className="alert-icon"><Icon name="bell" /></span><div><span className="eyebrow">Atención requerida</span><h3>2 vacunas por vencer</h3><p>Contacta a los propietarios antes del viernes.</p></div><button aria-label="Revisar vacunas" onClick={() => notify("Mostrando pacientes con vacunas por vencer")}><Icon name="arrow" /></button></article>
      <article className="team-card"><div><span className="eyebrow">Equipo en clínica</span><h3>3 especialistas disponibles</h3></div><div className="avatar-stack"><span>SH</span><span>JR</span><span>LM</span></div><button className="text-button" onClick={() => notify("Abriendo disponibilidad del equipo")}>Ver equipo <Icon name="arrow" size={17} /></button></article>
    </div>
  </>;
}

const moduleData: Record<string, { icon: IconName; title: string; description: string; items: string[] }> = {
  "Clientes y pacientes": { icon: "people", title: "Clientes y pacientes", description: "Consulta expedientes, propietarios y el historial clínico.", items: ["284 pacientes activos", "12 nuevos este mes", "8 seguimientos pendientes"] },
  "Facturación": { icon: "invoice", title: "Facturación", description: "Controla cobros, facturas y movimientos del día.", items: ["$18,450 facturado hoy", "4 pagos pendientes", "23 movimientos registrados"] },
  "Reportes": { icon: "chart", title: "Reportes", description: "Analiza el rendimiento y la actividad de la clínica.", items: ["86% ocupación semanal", "127 consultas este mes", "4.8 satisfacción promedio"] },
};

function ModuleView({ name, notify }: { name: string; notify: (message: string) => void }) {
  const module = moduleData[name];
  return <section className="module-view">
    <div className="module-hero"><span><Icon name={module.icon} size={28} /></span><div><span className="eyebrow">Área clínica</span><h2>{module.title}</h2><p>{module.description}</p></div></div>
    <div className="module-stats">{module.items.map((item, index) => <article key={item}><small>Resumen {index + 1}</small><strong>{item}</strong><button onClick={() => notify(`Abriendo detalle: ${item}`)}>Ver detalle <Icon name="arrow" size={16} /></button></article>)}</div>
  </section>;
}

function App() {
  const [activeNav, setActiveNav] = useState("Agenda");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const dateLabel = useMemo(() => new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" }).format(new Date()), []);
  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 2600); }

  return <main className="app-shell">
    {notice && <div className="toast" role="status"><span><Icon name="check" size={18} /></span>{notice}</div>}
    <header className="topbar">
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"} aria-expanded={menuOpen}><Icon name={menuOpen ? "close" : "menu"} /></button>
      <button className="brand" onClick={() => setActiveNav("Agenda")} aria-label="Ir a Agenda">
        <span className="brand-mark"><i /><b /><Icon name="heart" size={21} /></span><span className="brand-name">kaanlo</span><span className="clinic-label">Clínica</span>
      </button>
      <nav className={menuOpen ? "nav-links open" : "nav-links"} aria-label="Navegación principal">
        {navItems.map((item) => <button className={activeNav === item ? "nav-item active" : "nav-item"} key={item} onClick={() => { setActiveNav(item); setMenuOpen(false); }}>{item}</button>)}
      </nav>
      <div className="account-actions">
        <div className={searchOpen ? "search-box open" : "search-box"}><input aria-label="Buscar pacientes" placeholder="Buscar paciente..." /><button onClick={() => setSearchOpen(!searchOpen)} aria-label="Buscar"><Icon name="search" /></button></div>
        <button className="icon-button notification" aria-label="Notificaciones" onClick={() => notify("Tienes 3 notificaciones nuevas")}><Icon name="bell" /><span /></button>
        <button className="profile-button" onClick={() => notify("Perfil profesional actualizado")}><span className="avatar">SH</span><span className="profile-copy"><strong>Dra. Sofía Herrera</strong><small>Veterinaria</small></span><Icon name="chevron" size={16} /></button>
      </div>
    </header>

    <div className="page-grid">
      <aside className="sidebar">
        <div className="clinic-card"><span className="clinic-icon"><Icon name="stethoscope" /></span><div><strong>Kaanlo Condesa</strong><small>Clínica abierta · 08:00–20:00</small></div></div>
        <div className="side-section"><span className="eyebrow">Hoy en clínica</span>
          <div className="side-stat"><span>Pacientes</span><strong>{appointments.length}</strong></div>
          <div className="progress"><i style={{ width: "60%" }} /></div>
          <small>3 de 5 citas completadas</small>
        </div>
        <div className="side-section"><span className="eyebrow">Estado de salas</span>
          <div className="room"><span><i className="available" /> Consultorio 1</span><strong>Disponible</strong></div>
          <div className="room"><span><i className="busy" /> Consultorio 2</span><strong>Ocupado</strong></div>
          <div className="room"><span><i className="available" /> Estética</span><strong>Disponible</strong></div>
        </div>
        <div className="emergency-card"><span><Icon name="heart" /></span><strong>¿Nueva urgencia?</strong><p>Registra al paciente y asígnale prioridad.</p><button onClick={() => notify("Flujo de urgencias listo para registrar paciente")}>Registrar urgencia</button></div>
        <button className="signout" onClick={() => notify("Tu sesión permanece activa")}><Icon name="user" size={18} /> Cambiar perfil</button>
      </aside>

      <section className="content">
        <div className="welcome-row">
          <div><span className="eyebrow">{dateLabel}</span><h1>{activeNav === "Agenda" ? <>Buen día, Sofía <span>Todo bajo control.</span></> : activeNav}</h1><p>{activeNav === "Agenda" ? "Este es el panorama de tu clínica para hoy." : "Información actualizada de Kaanlo Condesa."}</p></div>
          <button className="primary-button add-appointment" onClick={() => notify("Nueva cita lista para capturar")}><Icon name="plus" size={18} /> Nueva cita</button>
        </div>
        {activeNav === "Agenda" ? <AgendaView notify={notify} /> : <ModuleView name={activeNav} notify={notify} />}
      </section>
    </div>
  </main>;
}

export default App;
