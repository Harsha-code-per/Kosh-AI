"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fraunces, Instrument_Sans, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";
import { currentSession, endSession, type SessionUser } from "../lib/session";
import { NAV_GROUPS, initials, isNavActive, readCollapsed, writeCollapsed, type NavId } from "../lib/sidebar";
import { useWorkbenchLanguage } from "../lib/assistantContext";
import { WORKBENCH } from "../lib/workbenchText";
import { CommandPalette } from "./app/CommandPalette";
import { BooksIcon, ClientsIcon, CloseIcon, ImpactIcon, MenuIcon, MoonIcon, OwnerIcon, SidebarIcon, SignOutIcon, SunIcon, TallyIcon } from "./app/icons";
import { finishViewNavigation, transitionLink } from "./app/navigation";

const display = Fraunces({ subsets: ["latin"], variable: "--f-display", axes: ["opsz", "SOFT"], display: "swap" });
const text = Instrument_Sans({ subsets: ["latin"], variable: "--f-text", display: "swap" });
const hi = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--f-hi", display: "swap" });
const kn = Noto_Sans_Kannada({ subsets: ["kannada"], variable: "--f-kn", display: "swap" });

const ICONS: Record<NavId, () => ReactNode> = { clients: ClientsIcon, books: BooksIcon, tally: TallyIcon, owner: OwnerIcon, impact: ImpactIcon };
const PHONE = "(max-width: 900px)";

/** App chrome: collapsible left sidebar on desktop, a top bar with a slide-in drawer on phones. */
export function AppSidebar({ collapsed, onCollapsed }: { collapsed: boolean; onCollapsed: (value: boolean) => void }) {
  const path = usePathname(), router = useRouter(), { lang } = useWorkbenchLanguage(), t = WORKBENCH[lang];
  const [user, setUser] = useState<SessionUser | null>(null);
  const [dark, setDark] = useState(false);
  const [phone, setPhone] = useState(false), [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null), panel = useRef<HTMLElement>(null);

  useEffect(() => { finishViewNavigation(); return finishViewNavigation; }, [path]);
  useEffect(() => {
    let saved = false;
    try { saved = localStorage.getItem("kosh-theme") === "dark"; } catch {}
    setDark(saved); document.documentElement.dataset.theme = saved ? "dark" : "light";
    onCollapsed(readCollapsed(typeof localStorage === "undefined" ? undefined : localStorage));
    const query = window.matchMedia(PHONE), sync = () => setPhone(query.matches);
    sync(); query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => { const s = currentSession(); setUser(s ? (s.user ?? { name: "Signed in", role: "", demo: false }) : null); }, [path]);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const away = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); menuButton.current?.focus(); } };
    document.addEventListener("keydown", away);
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => document.removeEventListener("keydown", away);
  }, [open]);

  function toggleTheme() {
    const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? "dark" : "light";
    try { localStorage.setItem("kosh-theme", next ? "dark" : "light"); } catch {}
  }
  function toggleCollapsed() { onCollapsed(!collapsed); writeCollapsed(typeof localStorage === "undefined" ? undefined : localStorage, !collapsed); }
  function signOut() { endSession(); setUser(null); router.replace("/signin"); }

  const slim = collapsed && !phone;          // the drawer on a phone always shows labels
  const hidden = phone && !open;             // an off-screen drawer must not be reachable by keyboard or screen reader
  const themeLabel = dark ? t.lightTheme : t.darkTheme;
  const tip = (label: string) => (slim ? label : undefined);

  return <>
    <style>{`:root{--f-display:${display.style.fontFamily};--f-text:${text.style.fontFamily};--f-hi:${hi.style.fontFamily};--f-kn:${kn.style.fontFamily}}`}</style>
    <div className="mobilebar">
      <button ref={menuButton} type="button" className="mobilebar-menu" aria-label={t.menuOpen} aria-expanded={open} aria-controls="app-sidebar" onClick={() => setOpen(true)}><MenuIcon /></button>
      <Link className="brand" href="/" onClick={event => transitionLink(event, () => router.push("/"))}><span className="brand-mark" aria-hidden="true">K</span><span className="brand-name">Kosh AI</span></Link>
    </div>
    {open && <button type="button" className="side-scrim" aria-label={t.menuClose} tabIndex={-1} onClick={() => setOpen(false)} />}
    <aside id="app-sidebar" ref={panel} className="sidebar" data-open={open} data-slim={slim} inert={hidden} aria-label={`Kosh AI · ${t.brandNote}`}>
      <div className="side-top">
        <Link className="brand" href="/" onClick={event => transitionLink(event, () => router.push("/"))} aria-label="Kosh AI">
          <span className="brand-mark" aria-hidden="true">K</span>
          <span className="side-label brand-stack"><span className="brand-name">Kosh AI</span><span className="brand-note">{t.brandNote}</span></span>
        </Link>
        {phone
          ? <button type="button" className="side-iconbtn" aria-label={t.menuClose} onClick={() => { setOpen(false); menuButton.current?.focus(); }}><CloseIcon /></button>
          : <button type="button" className="side-iconbtn side-collapse" aria-label={collapsed ? t.expandNav : t.collapseNav} aria-expanded={!collapsed} aria-controls="app-sidebar" data-tip={tip(t.expandNav)} onClick={toggleCollapsed}><SidebarIcon collapsed={collapsed} /></button>}
      </div>
      {user && <nav className="side-nav" aria-label={t.navigation}>{NAV_GROUPS.map(group => <div className="side-group" key={group.id} role="group" aria-labelledby={`side-${group.id}`}>
        <p className="side-heading" id={`side-${group.id}`}>{t[group.id]}</p>
        {group.items.map(({ href, id }) => { const Glyph = ICONS[id], label = t[id]; return <Link key={href} href={href} className="side-link" data-tip={tip(label)} aria-current={isNavActive(path, href) ? "page" : undefined}
          onClick={event => transitionLink(event, () => router.push(href))}><Glyph /><span className="side-label">{label}</span></Link>; })}
      </div>)}</nav>}
      <div className="side-foot">
        <CommandPalette lang={lang} variant="side" />
        <button type="button" className="side-link side-action" aria-label={`${t.theme}: ${themeLabel}`} aria-pressed={dark} data-tip={tip(themeLabel)} onClick={toggleTheme}>{dark ? <SunIcon /> : <MoonIcon />}<span className="side-label">{themeLabel}</span></button>
        {user && <div className="side-user">
          <span className="side-avatar" aria-hidden="true">{initials(user.name)}</span>
          <span className="side-label side-who"><strong>{user.name}</strong><small>{[user.role, user.demo ? t.demoTag : ""].filter(Boolean).join(" · ")}</small></span>
          <button type="button" className="side-iconbtn" aria-label={t.signOut} data-tip={tip(t.signOut)} onClick={signOut}><SignOutIcon /></button>
        </div>}
      </div>
    </aside>
  </>;
}
