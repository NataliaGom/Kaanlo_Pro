import { StrictMode, useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { ApiError, api, errorMessage, type Role, type User } from "./api";
import { ClinicPortal } from "./clinic";
import { OwnerPortal } from "./owner";
import { Brand, DataError, Icon } from "./ui";
import "./styles/base.css";
import "./styles/owner.css";
import "./styles/clinic.css";
import "./styles/components.css";

const PORTALS: Record<Role, string> = { owner: "/propietario", clinic: "/clinica" };
const demos = [
  { label: "Propietario", email: "ana@kaanlo.test", icon: "heart" },
  { label: "Clínica veterinaria", email: "clinica@kaanlo.test", icon: "stethoscope" },
  { label: "Segundo propietario", email: "daniela@kaanlo.test", icon: "user" },
] as const;

function Login({ onLogin, sessionMessage }: { onLogin: (user: User) => void; sessionMessage: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      onLogin(await api<User>("/auth/login", { method: "POST", body: { email, password }, silentAuth: true }));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <main className="login-layout">
    <div className="login-card"><Brand /><h1>Inicia sesión</h1><p>Accede a tu portal veterinario.</p>
      {sessionMessage && <p role="status" className="form-note">{sessionMessage}</p>}
      <form onSubmit={submit} className="login-form">
        <label className="form-field"><span>Correo</span><input autoComplete="username" type="email" value={email}
          onChange={(event) => setEmail(event.target.value)} required /></label>
        <label className="form-field"><span>Contraseña</span><input autoComplete="current-password" type="password" value={password}
          onChange={(event) => setPassword(event.target.value)} required /></label>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="primary-button" disabled={busy}>{busy ? "Ingresando…" : "Ingresar"}</button>
      </form>
      <div className="demo-access"><h2>Cuentas de demostración</h2>
        {demos.map((demo) => <button type="button" className="demo-account" key={demo.email} disabled={busy}
          onClick={() => { setEmail(demo.email); setPassword("KaanloDemo2026!"); setError(""); }}>
          <Icon name={demo.icon} size={18} /><span>{demo.label}<small>{demo.email}</small></span><Icon name="arrow" size={16} />
        </button>)}
      </div>
    </div>
    <aside className="login-art" aria-hidden="true"><img src="/pets/milo.jpg" alt="" /></aside>
  </main>;
}

function App() {
  const [session, setSession] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [sessionMessage, setSessionMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  function enter(user: User) {
    if (location.pathname !== PORTALS[user.role]) history.replaceState(null, "", PORTALS[user.role]);
    setSession(user);
  }
  function exit(message = "") {
    history.replaceState(null, "", "/");
    setSessionMessage(message);
    setSession(null);
  }

  useEffect(() => {
    const controller = new AbortController();
    api<User>("/auth/me", { silentAuth: true, signal: controller.signal }).then(enter, (failure) => {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) exit();
      else setError(errorMessage(failure));
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const expired = () => exit("La sesión terminó. Ingresa de nuevo.");
    window.addEventListener("kaanlo:session-expired", expired);
    return () => window.removeEventListener("kaanlo:session-expired", expired);
  }, []);

  async function logout() {
    setError("");
    try {
      await api("/auth/logout", { method: "POST", silentAuth: true });
      exit();
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  if (session === undefined) return <main className="boot-panel">
    <Brand />{error
      ? <DataError message={error} onRetry={() => { setError(""); setAttempt((value) => value + 1); }} />
      : <p role="status">Comprobando sesión…</p>}
  </main>;
  if (!session) return <Login onLogin={enter} sessionMessage={sessionMessage} />;
  return <>
    {error && <div className="session-error"><DataError message={error} onRetry={logout} /></div>}
    {session.role === "owner" ? <OwnerPortal user={session} onLogout={logout} /> : <ClinicPortal user={session} onLogout={logout} />}
  </>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
