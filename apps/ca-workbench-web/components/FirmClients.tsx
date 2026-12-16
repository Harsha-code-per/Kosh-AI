"use client";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clients } from "../lib/mock";
import { currentSession } from "../lib/session";
import { ApiError, call } from "../lib/tallyApi";
import { tallySignOutEvent } from "../lib/tallyFlow";
import { clientQueue, clientScope, clientScopeEvent, setClientScope, workLine, type ClientScope, type ClientWork } from "../lib/clientScope";
import { ClientDetail } from "./ClientDetail";
import { ReceivedBills } from "./ReceivedBills";
import { MonthHome } from "./home/MonthHome";

type LinkRow = {
  invitation_id: string; firm_id: string; client_tenant_id: string;
  invited_by: "CA" | "OWNER"; accepted_at: string | null; legal_name?: string;
  work?: ClientWork;
};
type Directory = { store: "postgres" | "memory"; tenant_id: string; links: LinkRow[] };
type Profile = {
  client: { legal_name: string; entity_type: string } | null;
  registrations: { gstin: string; filing_frequency: string }[];
  invoices: { id: string; direction: string; number: string; date: string; taxable: string; tax: string; match_status: string | null }[];
};

const DirectoryContext = createContext<{
  role?: string; token?: string; directory?: Directory | null; demo: boolean; refresh: () => void;
}>({ demo: false, refresh: () => {} });

export function FirmClientsProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [session, setSession] = useState<ReturnType<typeof currentSession>>(null);
  const [result, setResult] = useState<{ token: string; directory: Directory | null }>();
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);
  const token = session?.token, role = session?.user?.role;
  const directory = result?.token === token ? result?.directory : undefined;
  // The demo always shows the sample queue, even when the demo firm has a real link on Postgres.
  const demo = session?.user?.demo === true || role === "CLERK" || directory?.store === "memory";

  useEffect(() => {
    const sync = () => setSession(currentSession());
    const focus = () => { sync(); setRevision(n => n + 1); };
    const leave = () => { setSession(null); setResult(undefined); };
    sync();
    window.addEventListener("focus", focus);
    window.addEventListener(tallySignOutEvent, leave);
    return () => { window.removeEventListener("focus", focus); window.removeEventListener(tallySignOutEvent, leave); };
  }, [path]);

  useEffect(() => {
    if (!token || (role !== "CA" && role !== "OWNER") || session?.user?.mfa_setup) return;
    const controller = new AbortController();
    call<Directory>("firm-clients", { token, signal: controller.signal }).then(
      data => { if (!controller.signal.aborted && currentSession()?.token === token) setResult({ token, directory: data }); },
      () => { if (!controller.signal.aborted && currentSession()?.token === token) setResult({ token, directory: null }); },
    );
    return () => controller.abort();
  }, [token, role, session?.user?.mfa_setup, revision]);

  return <DirectoryContext.Provider value={{ role, token, directory, demo, refresh }}>{children}</DirectoryContext.Provider>;
}

const activeClients = (directory: Directory) => directory.links.filter(link => link.accepted_at);

export function FirmClientHeader() {
  const { role, directory, demo } = useContext(DirectoryContext);
  const path = usePathname(), router = useRouter();
  const [scope, setScope] = useState<ClientScope | null>(null);
  useEffect(() => {
    const sync = () => setScope(clientScope());
    sync();
    window.addEventListener(clientScopeEvent, sync);
    return () => window.removeEventListener(clientScopeEvent, sync);
  }, []);
  if (role !== "CA" && role !== "OWNER") return null;
  const linked = directory ? activeClients(directory).map(link => ({ id: link.client_tenant_id, name: link.legal_name ?? link.client_tenant_id })) : [];
  // The demo keeps its sample queue and also lists any client link the demo firm has accepted.
  const options = demo ? [...clients.map(client => ({ id: client.id, name: client.businessName })), ...linked] : linked;
  const id = path.split("/")[2];
  return <header className="firm-client-header no-print">
    {role === "CA" && options.length > 0 && <label>Switch client
      <select value={path.startsWith("/clients/") && options.some(option => option.id === id) ? id : ""}
        onChange={event => { if (!event.target.value) setClientScope(null); router.push(event.target.value ? `/clients/${event.target.value}` : "/clients"); }}>
        <option value="">All clients</option>
        {options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
    </label>}
    {role === "CA" && scope && <p className="client-scope" role="status">Working in <Link href={`/clients/${scope.id}`}>{scope.name}</Link>
      <button type="button" onClick={() => { setClientScope(null); router.push("/clients"); }}>Leave client</button></p>}
    <Link href="/account/client-links">Client links</Link>
  </header>;
}

export function FirmClientsHome() {
  const { demo, directory } = useContext(DirectoryContext);
  useEffect(() => { if (clientScope()) setClientScope(null); }, []);
  if (demo) return <MonthHome initialClients={clients} />;
  if (directory === undefined) return <p role="status">Loading clients…</p>;
  if (directory === null) return <p role="status">Client links are unavailable.</p>;
  const active = clientQueue(activeClients(directory));
  return <><div className="page-heading"><h1>Clients</h1><Link href="/account/client-links">Manage client links</Link></div>
    <section className="panel tally-step"><h2>Who needs you today</h2>{active.length ? <ul className="tally-list">{active.map(link =>
      <li key={link.invitation_id}><Link href={`/clients/${link.client_tenant_id}`}>{link.legal_name ?? link.client_tenant_id}</Link>
        <br /><small>{workLine(link.work)}</small></li>)}</ul>
      : <p>No linked clients yet. Invite a client from Manage client links.</p>}</section></>;
}

export function FirmClientRecord({ id }: { id: string }) {
  const { token, role, directory, demo } = useContext(DirectoryContext);
  const [result, setResult] = useState<{ token: string; profile?: Profile; error?: string }>();
  const { profile, error } = result?.token === token ? result ?? {} : {};
  // Demo users open sample clients from the sample queue and accepted links from the server.
  const sample = demo ? clients.find(item => item.id === id) : undefined;

  useEffect(() => {
    if (!token || role !== "CA" || sample || directory?.store !== "postgres") return;
    let controller: AbortController;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const signal = controller.signal;
      setResult(undefined);
      call<Profile>("firm-clients/current", { token, headers: { "X-Client-Tenant": id }, signal }).then(
        data => {
          if (signal.aborted || currentSession()?.token !== token) return;
          setResult({ token, profile: data });
          if (data.client) setClientScope({ id, name: data.client.legal_name });
        },
        err => { if (clientScope()?.id === id) setClientScope(null); if (!signal.aborted && currentSession()?.token === token) setResult({ token,
          error: err instanceof ApiError && err.status === 403 ? "You do not have access to this client." : "Client data is unavailable." }); },
      );
    };
    load();
    window.addEventListener("focus", load);
    return () => { controller.abort(); window.removeEventListener("focus", load); };
  }, [id, token, role, directory?.store, sample]);

  if (sample) return <ClientDetail client={sample} />;
  if (demo && directory?.store !== "postgres") return <p role="status">Client unavailable.</p>;
  if (directory === null || error) return <p role="status">{error || "Client links are unavailable."} <Link href="/clients">Back to clients</Link></p>;
  if (!profile) return <p role="status">Loading client…</p>;
  if (!profile.client) return <p role="status">Client unavailable.</p>;
  return <><Link className="back" href="/clients">← Clients</Link>
    <div className="page-heading"><div><h1>{profile.client.legal_name}</h1><p className="muted">{profile.client.entity_type.replaceAll("_", " ")}</p></div></div>
    <section className="panel tally-step"><h2>GST registrations</h2>{profile.registrations.length
      ? <ul>{profile.registrations.map(reg => <li key={reg.gstin}>{reg.gstin} · {reg.filing_frequency === "QRMP" ? "QRMP" : "Monthly"}</li>)}</ul>
      : <p>No GST registrations on record.</p>}</section>
    <nav className="tally-actions" aria-label={`Work on ${profile.client.legal_name}`}>
      <Link className="button-link primary" href="/tally/approvals">Tally approvals</Link>
      <Link className="button-link" href="/import">Match with GSTR-2B</Link>
      <Link className="button-link" href="/compliance/calendar">Deadlines</Link>
      <Link className="button-link" href="/audit">Audit trail</Link>
    </nav>
    <ReceivedBills clientId={id} /></>;
}

export function FirmLinkSettings() {
  const { token, role, directory, refresh } = useContext(DirectoryContext);
  const [counterpart, setCounterpart] = useState(""), [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const firm = role === "CA";

  async function change(message: string, path: string, body?: unknown) {
    setBusy(true); setStatus("");
    try {
      await call(path, { token, method: "POST", body });
      setStatus(message);
      if (body) setCounterpart("");
      refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Client link update failed.");
    } finally {
      setBusy(false);
    }
  }
  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void change("Invitation sent.", "firm-clients", { counterpart_id: counterpart.trim() });
  }
  return <><h1>Client links</h1>{directory ? <>
    <section className="panel tally-step"><h2>Invite {firm ? "a business" : "a CA firm"}</h2>
      <p>Your {firm ? "firm" : "business"} ID <code>{directory.tenant_id}</code></p>
      <form onSubmit={invite}>
        <label htmlFor="counterpart-id">{firm ? "Business" : "Firm"} ID</label>
        <input id="counterpart-id" value={counterpart} required onChange={event => setCounterpart(event.target.value)} />
        <div className="tally-actions"><button className="primary" disabled={busy || !counterpart.trim()}>Send invitation</button></div>
      </form>
    </section>
    <section className="panel tally-step"><h2>Invitations and links</h2>
      {directory.links.length ? <ul className="tally-list">{directory.links.map(link => {
        const received = link.invited_by !== role;
        const label = firm ? (link.legal_name ?? link.client_tenant_id) : link.firm_id;
        return <li key={link.invitation_id}><strong>{label}</strong><p>{link.accepted_at ? "Linked" : received ? "Invitation received" : "Invitation sent"}</p>
          <div className="tally-actions">{received && !link.accepted_at && <button type="button" disabled={busy}
            onClick={() => void change("Invitation accepted.", `firm-clients/${link.invitation_id}/accept`)}>Accept</button>}
            <button type="button" disabled={busy} onClick={() => void change("Link revoked.", `firm-clients/${link.invitation_id}/revoke`)}>
              {link.accepted_at ? "Revoke link" : received ? "Decline invitation" : "Cancel invitation"}
            </button></div></li>;
      })}</ul> : <p>No invitations or links.</p>}
    </section>
  </> : <p role="status">{directory === null ? "Client links are unavailable." : "Loading client links…"}</p>}
    <p className="live-status" role="status">{status}</p></>;
}
