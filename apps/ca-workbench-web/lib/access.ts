/** Who may open which page. The API enforces roles on every route; this decides what each person is shown (sidebar, page guard, command palette). */
export type Role = "CA" | "CLERK" | "OWNER";

export const PUBLIC_PATHS = ["/", "/signin", "/signup", "/privacy", "/terms"];
/** Pages under these prefixes are public too: a supplier answers a signed link without an account (the API checks the link). */
export const PUBLIC_PREFIXES = ["/reply/"];

const CA: Role[] = ["CA", "CLERK"], OWNER: Role[] = ["OWNER"], BOTH: Role[] = [...CA, ...OWNER];
const FIRM_LINKS: Role[] = ["CA", "OWNER"];

/** Path prefix to roles; the longest matching prefix wins. Add a line here for every new page (lib/access.test.ts fails otherwise). */
export const ACCESS: Record<string, Role[]> = {
  "/clients": CA, "/import": CA, "/reconcile": CA, "/vendors": CA, "/filing": CA, "/books": CA, "/tally": CA, "/impact": CA,
  "/compliance/rules": CA,
  "/owner": OWNER, "/compliance/msme": OWNER, "/cash": OWNER,
  "/account/client-links": FIRM_LINKS,
  "/tally/approvals": BOTH, "/tally/setup": BOTH, "/tally/connection": BOTH, "/compliance/calendar": BOTH, "/compliance/notices": BOTH, "/audit": BOTH, "/schemes": BOTH, "/gst": BOTH, "/ewb": BOTH, "/account/security": BOTH,
};

const clean = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

export function isPublic(path: string): boolean { return PUBLIC_PATHS.includes(clean(path)) || PUBLIC_PREFIXES.some(p => path.startsWith(p)); }

/** The role a session's role string stands for here, or null when it is missing or unknown (the person signs in again). */
export function roleOf(role: string | undefined): Role | null {
  if (role === "CA" || role === "CLERK" || role === "OWNER") return role;
  return role === "EMPLOYEE" ? "OWNER" : null;
}

export function canOpen(role: Role | null, path: string): boolean {
  if (isPublic(path)) return true;
  const p = clean(path);
  const prefix = Object.keys(ACCESS).filter(k => p === k || p.startsWith(k + "/")).sort((a, b) => b.length - a.length)[0];
  return !!role && !!prefix && ACCESS[prefix].includes(role);
}

export function homeFor(role: Role): string { return role === "OWNER" ? "/owner" : "/clients"; }
