import { canOpen, roleOf } from "./access.ts";

export const SIDEBAR_KEY = "kosh-sidebar";
export const GROUPS_KEY = "kosh-nav-groups";

export type NavId =
  | "clients" | "importData" | "gstr2bMatch" | "deadlines" | "notices" | "msmePayments" | "vendorRisk" | "cashForecast" | "discounting" | "loanReadiness" | "schemes" | "filingGuide" | "gstCredit" | "gstTrade" | "ewb"
  | "notebook" | "summary" | "statements" | "ledgers" | "journal" | "checks" | "myBooks"
  | "tallyEntry" | "bankImport" | "approvals" | "tallySetup" | "connection"
  | "owner" | "impact" | "auditTrail" | "gstRuleUpdates";
export type GroupId = "groupOverview" | "groupCompliance" | "groupCash" | "groupAccounting" | "groupTally" | "groupInsights";
export type NavItem = { href: string; id: NavId };
export const NAV_GROUPS: { id: GroupId; items: NavItem[] }[] = [
  { id: "groupOverview", items: [{ href: "/clients", id: "clients" }, { href: "/owner", id: "owner" }, { href: "/import", id: "importData" }, { href: "/reconcile", id: "gstr2bMatch" }] },
  { id: "groupCompliance", items: [{ href: "/compliance/calendar", id: "deadlines" }, { href: "/compliance/notices", id: "notices" }, { href: "/compliance/rules", id: "gstRuleUpdates" }, { href: "/compliance/msme", id: "msmePayments" }, { href: "/vendors", id: "vendorRisk" }, { href: "/schemes", id: "schemes" }, { href: "/filing", id: "filingGuide" }, { href: "/gst", id: "gstCredit" }, { href: "/gst/trade", id: "gstTrade" }, { href: "/ewb", id: "ewb" }] },
  { id: "groupCash", items: [{ href: "/cash/forecast", id: "cashForecast" }, { href: "/cash/discounting", id: "discounting" }, { href: "/cash/loan-readiness", id: "loanReadiness" }] },
  { id: "groupAccounting", items: [{ href: "/books", id: "notebook" }, { href: "/books/summary", id: "summary" }, { href: "/books/statements", id: "statements" }, { href: "/books/ledgers", id: "ledgers" }, { href: "/books/journal", id: "journal" }, { href: "/books/checks", id: "checks" }, { href: "/books/saved", id: "myBooks" }] },
  { id: "groupTally", items: [{ href: "/tally", id: "tallyEntry" }, { href: "/tally/bank", id: "bankImport" }, { href: "/tally/approvals", id: "approvals" }, { href: "/tally/setup", id: "tallySetup" }, { href: "/tally/connection", id: "connection" }] },
  { id: "groupInsights", items: [{ href: "/impact", id: "impact" }, { href: "/audit", id: "auditTrail" }] },
];

/** The groups and pages this role may open; empty groups drop out. */
export function navFor(role: string | undefined) {
  const r = roleOf(role);
  return NAV_GROUPS.map(group => ({ ...group, items: group.items.filter(item => canOpen(r, item.href)) })).filter(group => group.items.length);
}

/** Exactly one destination is current. A client record keeps "Clients" lit; "/books" and "/tally" match only themselves so each sub-page lights its own entry. */
export function isNavActive(path: string, href: string): boolean {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return clean === href || (href === "/clients" && clean.startsWith("/clients/")) || (href === "/owner" && clean.startsWith("/owner/"));
}

/** The group that holds the current page, so it can open itself. */
export function groupOf(path: string): GroupId | undefined {
  return NAV_GROUPS.find(group => group.items.some(item => isNavActive(path, item.href)))?.id;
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

/** A group with one page has no fold button, so a fold saved earlier (often by another role on this browser, where the group had more pages) must not hide it. */
export function isFolded(group: { id: GroupId; items: readonly unknown[] }, closed: readonly GroupId[]): boolean {
  return group.items.length > 1 && closed.includes(group.id);
}

/** Which groups the user has folded away. Default: none; the current page's group is always shown open. */
export function readClosedGroups(storage: Pick<Storage, "getItem"> | undefined): GroupId[] {
  try {
    const parsed = JSON.parse(storage?.getItem(GROUPS_KEY) ?? "[]");
    const known = new Set<string>(NAV_GROUPS.map(group => group.id));
    return Array.isArray(parsed) ? parsed.filter((id): id is GroupId => typeof id === "string" && known.has(id)) : [];
  } catch { return []; }
}
export function writeClosedGroups(storage: Pick<Storage, "setItem"> | undefined, closed: GroupId[]): void {
  try { storage?.setItem(GROUPS_KEY, JSON.stringify(closed)); } catch {}
}
