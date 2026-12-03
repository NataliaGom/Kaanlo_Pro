import { useState, type ReactNode } from "react";

type IconName =
  | "arrow"
  | "bell"
  | "calendar"
  | "card"
  | "chevron"
  | "clock"
  | "close"
  | "heart"
  | "home"
  | "invoice"
  | "menu"
  | "plus"
  | "shield"
  | "stethoscope";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="m9 18 6-6-6-6" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    card: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M2 10h20M6 15h4" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z" />,
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    invoice: (
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    plus: <path d="M12 5v14M5 12h14" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4" />,
    stethoscope: (
      <>
        <path d="M6 3v6a4 4 0 0 0 8 0V3M4 3h4M12 3h4" />
        <path d="M10 17a4 4 0 0 0 8 0v-1" />
        <circle cx="19" cy="13" r="2" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
        {paths[name]}
      </g>
    </svg>
  );
}

const pets = [
  {
    name: "Milo",
    kind: "Golden retriever",
    age: "4 años",
    weight: "29.4 kg",
    birthday: "12 mar 2021",
    sex: "Macho",
    color: "Dorado",
    image:
      "https://images.unsplash.com/photo-1658337921250-10578c1372fa?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=700&h=700",
    accent: "lilac",
  },
  {
    name: "Luna",
    kind: "Gato doméstico",
    age: "2 años",
    weight: "4.2 kg",
    birthday: "8 ago 2023",
    sex: "Hembra",
    color: "Gris y blanco",
    image:
      "https://images.unsplash.com/photo-1743050562379-a5ae976aa048?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=700&h=700",
    accent: "pink",
  },
  {
    name: "Coco",
    kind: "Border collie",
    age: "6 años",
    weight: "20.8 kg",
    birthday: "24 ene 2019",
    sex: "Macho",
    color: "Negro y blanco",
    image:
      "https://images.unsplash.com/photo-1658337922280-ba1d00c741cb?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=700&h=700",
    accent: "blue",
  },
];

const navItems = ["Citas", "Vacunación", "Expediente", "Costos", "Facturación", "Indicaciones"];

function App() {
  const [selectedPet, setSelectedPet] = useState(0);
  const [activeNav, setActiveNav] = useState("Citas");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const pet = pets[selectedPet];

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  }

  return (
    <main className="app-shell">
      {notice && (
        <div className="toast" role="status">
          <span className="toast-mark">
            <Icon name="shield" size={18} />
          </span>
          <span>{notice}</span>
        </div>
      )}

      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Abrir menú">
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>

        <button className="brand" onClick={() => setActiveNav("Citas")} aria-label="Ir al inicio">
          <span className="brand-mark">
            <span className="brand-dot dot-one" />
            <span className="brand-dot dot-two" />
            <Icon name="heart" size={21} />
          </span>
          <span className="brand-name">kaanlo</span>
        </button>

        <nav className={menuOpen ? "nav-links nav-open" : "nav-links"} aria-label="Navegación principal">
          {navItems.map((item) => (
            <button
              className={activeNav === item ? "nav-item active" : "nav-item"}
              key={item}
              onClick={() => {
                setActiveNav(item);
                setMenuOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="account-actions">
          <button className="icon-button notification" aria-label="Notificaciones">
            <Icon name="bell" />
            <span className="notification-dot" />
          </button>
          <button className="profile-button" onClick={() => showNotice("Tu perfil está al día")}>
            <span className="avatar">AM</span>
            <span className="profile-copy">
              <span className="profile-name">Ana Martínez</span>
              <span className="profile-role">Propietaria</span>
            </span>
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </header>

      <div className="page-grid">
        <aside className="pet-sidebar">
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">Mi familia</span>
              <div className="section-title">Mis mascotas</div>
            </div>
            <span className="pet-count">{pets.length}</span>
          </div>

          <div className="pet-list">
            {pets.map((item, index) => (
              <button
                className={selectedPet === index ? `pet-item selected ${item.accent}` : "pet-item"}
                key={item.name}
                onClick={() => setSelectedPet(index)}
              >
                <img src={item.image} alt={`${item.name}, ${item.kind}`} />
                <span className="pet-copy">
                  <span className="pet-name">{item.name}</span>
                  <span className="pet-kind">{item.kind}</span>
                </span>
                <span className="item-arrow">
                  <Icon name="arrow" size={17} />
                </span>
              </button>
            ))}
          </div>

          <button className="add-pet" onClick={() => showNotice("Formulario de registro listo para continuar")}>
            <span><Icon name="plus" size={18} /></span>
            Registrar mascota
          </button>

          <div className="support-card">
            <span className="support-icon"><Icon name="stethoscope" size={23} /></span>
            <div className="support-title">¿Necesitas ayuda?</div>
            <div className="support-text">Nuestro equipo veterinario está para ti.</div>
            <button onClick={() => showNotice("Te conectaremos con nuestro equipo")}>Hablar con soporte</button>
          </div>
        </aside>

        <section className="content">
          <div className="welcome-row">
            <div>
              <span className="eyebrow">Miércoles, 28 de mayo</span>
              <div className="page-title">Hola, Ana <span>Qué gusto verte.</span></div>
              <div className="page-subtitle">Aquí tienes un resumen de la salud de {pet.name}.</div>
            </div>
            <button className="primary-button" onClick={() => showNotice("Abriendo agenda de nuevas citas")}>
              <Icon name="plus" size={18} />
              Agendar cita
            </button>
          </div>

          <div className="dashboard-grid">
            <article className="appointment-card">
              <div className="appointment-decor decor-one" />
              <div className="appointment-decor decor-two" />
              <div className="appointment-topline">
                <span className="status-pill"><span /> Próxima cita</span>
                <button className="more-button" aria-label="Más opciones">•••</button>
              </div>
              <div className="appointment-content">
                <div className="date-block">
                  <span className="month">JUN</span>
                  <span className="day">03</span>
                  <span className="weekday">Martes</span>
                </div>
                <div className="appointment-info">
                  <div className="appointment-title">Consulta de seguimiento</div>
                  <div className="appointment-meta">
                    <span><Icon name="clock" size={16} /> 10:30 AM · 40 min</span>
                    <span><Icon name="stethoscope" size={16} /> Dra. Sofía Herrera</span>
                  </div>
                  <div className="appointment-for">
                    <img src={pet.image} alt="" />
                    Cita para <strong>{pet.name}</strong>
                  </div>
                </div>
              </div>
              <div className="appointment-actions">
                <button className="ghost-button" onClick={() => showNotice("Te mostraremos otros horarios disponibles")}>Reprogramar</button>
                <button className="light-button" onClick={() => showNotice("Ya estás listo para tu cita")}>
                  Ver detalles <Icon name="arrow" size={16} />
                </button>
              </div>
            </article>

            <article className="health-card">
              <div className="card-heading">
                <div>
                  <span className="eyebrow">Estado de salud</span>
                  <div className="card-title">Todo va muy bien</div>
                </div>
                <span className="health-icon"><Icon name="heart" size={22} /></span>
              </div>
              <div className="health-score">
                <div className="score-ring"><span>92</span><small>/100</small></div>
                <div>
                  <div className="score-label">Excelente</div>
                  <div className="score-copy">Sus controles están al día.</div>
                </div>
              </div>
              <div className="health-item">
                <span className="health-check"><Icon name="shield" size={17} /></span>
                <span><strong>Vacunas completas</strong><small>Próxima: 18 sep 2025</small></span>
              </div>
            </article>

            <article className="profile-card">
              <div className={`pet-hero ${pet.accent}`}>
                <img src={pet.image} alt={`Retrato de ${pet.name}`} />
                <div className="photo-badge"><Icon name="heart" size={17} /> Paciente feliz</div>
              </div>
              <div className="profile-content">
                <div className="profile-heading">
                  <div>
                    <span className="eyebrow">Perfil de mascota</span>
                    <div className="pet-profile-name">{pet.name}</div>
                    <div className="pet-profile-kind">{pet.kind}</div>
                  </div>
                  <button className="edit-button" onClick={() => showNotice(`Editando el perfil de ${pet.name}`)}>Editar</button>
                </div>
                <div className="pet-stats">
                  <div><span>Peso</span><strong>{pet.weight}</strong></div>
                  <div><span>Edad</span><strong>{pet.age}</strong></div>
                  <div><span>Sexo</span><strong>{pet.sex}</strong></div>
                  <div><span>Nacimiento</span><strong>{pet.birthday}</strong></div>
                  <div><span>Color</span><strong>{pet.color}</strong></div>
                  <div><span>Microchip</span><strong>MX-8204</strong></div>
                </div>
                <button className="record-link" onClick={() => setActiveNav("Expediente")}>
                  Ver expediente completo <Icon name="arrow" size={17} />
                </button>
              </div>
            </article>

            <article className="quick-card">
              <div className="card-heading">
                <div>
                  <span className="eyebrow">Accesos rápidos</span>
                  <div className="card-title">Todo en un lugar</div>
                </div>
              </div>
              <div className="quick-links">
                <button onClick={() => setActiveNav("Vacunación")}>
                  <span className="quick-icon vaccine"><Icon name="shield" /></span>
                  <span><strong>Vacunación</strong><small>Calendario y dosis</small></span>
                  <Icon name="arrow" size={17} />
                </button>
                <button onClick={() => setActiveNav("Facturación")}>
                  <span className="quick-icon invoice"><Icon name="invoice" /></span>
                  <span><strong>Facturación</strong><small>2 facturas recientes</small></span>
                  <Icon name="arrow" size={17} />
                </button>
                <button onClick={() => setActiveNav("Costos")}>
                  <span className="quick-icon costs"><Icon name="card" /></span>
                  <span><strong>Costos</strong><small>Consulta tus pagos</small></span>
                  <Icon name="arrow" size={17} />
                </button>
              </div>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}

export default App;
