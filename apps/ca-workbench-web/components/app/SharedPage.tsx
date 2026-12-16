"use client";

import type { ReactNode } from "react";
import { currentSession } from "../../lib/session";
import { sharedView } from "../../lib/sharedPages";

// AuthGate mounts protected pages after it reads the session on the client.
export function SharedPage({ owner, staff }: {
  owner: (token: string, role: "OWNER" | "EMPLOYEE") => ReactNode;
  staff: (token: string, role: "CA" | "CLERK") => ReactNode;
}) {
  const session = currentSession();
  if (!session) return null;
  const role = session.user?.role;
  switch (sharedView(role)) {
    case "owner": return owner(session.token, role === "EMPLOYEE" ? "EMPLOYEE" : "OWNER");
    case "clerk": return staff(session.token, "CLERK");
    case "ca": return staff(session.token, "CA");
    default: return null;
  }
}
