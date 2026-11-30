export const SIDEBAR_KEY = "kosh-sidebar";

export type NavId = "clients" | "books" | "tally" | "owner" | "impact";
export type NavItem = { href: string; id: NavId };
export const NAV_GROUPS: { id: "groupWork" | "groupViews"; items: NavItem[] }[] = [
  { id: "groupWork", items: [{ href: "/", id: "clients" }, { href: "/books", id: "books" }, { href: "/tally", id: "tally" }] },
  { id: "groupViews", items: [{ href: "/owner", id: "owner" }, { href: "/impact", id: "impact" }] },
];

/** The client list is the home route, so a client record keeps "Clients" lit. */
export function isNavActive(path: string, href: string): boolean {
  return path === href || (href === "/" && path.startsWith("/clients/"));
}

export function initials(name: string): string {
  const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => [...word][0]);
  return (letters.join("") || "?").toUpperCase();
}

/** Remembered collapse choice; storage can throw or be empty, and the default is open. */
export function readCollapsed(storage: Pick<Storage, "getItem"> | undefined): boolean {
  try { return storage?.getItem(SIDEBAR_KEY) === "collapsed"; } catch { return false; }
}
export function writeCollapsed(storage: Pick<Storage, "setItem"> | undefined, collapsed: boolean): void {
  try { storage?.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "open"); } catch {}
}
