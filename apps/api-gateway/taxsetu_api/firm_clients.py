"""Two-party client links. Only accepted, unrevoked invitations grant access."""
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from threading import Lock
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel

from .login import DEMO_CLIENT_TENANT, DEMO_TENANT, DEMO_TENANTS

PREFIX = "/api/v1/firm-clients"
FIELDS = "invitation_id, firm_id, client_tenant_id, invited_by, added_at, accepted_at, revoked_at"
EVENTS = {"invite": "FIRM_CLIENT_INVITED", "accept": "FIRM_CLIENT_ACCEPTED", "revoke": "FIRM_CLIENT_REVOKED"}


def demo_pair_allowed(firm_id, client_id):
    return (str(firm_id).lower() in DEMO_TENANTS) == (str(client_id).lower() in DEMO_TENANTS)


class InviteIn(BaseModel):
    counterpart_id: uuid.UUID


class MemoryFirmClients:
    mode = "memory"

    def __init__(self, tenants, audit):
        self.tenants, self.audit = tenants, audit
        self.lock = Lock()
        now = datetime.now(timezone.utc)
        seed = "00000000-0000-4000-8000-000000000086"
        self.links = {seed: dict(zip(FIELDS.split(", "), (seed, DEMO_TENANT, DEMO_CLIENT_TENANT, "CA", now, now, None)))}

    def active(self, firm_id, client_id):
        with self.lock:
            return any(row["firm_id"] == firm_id and row["client_tenant_id"] == client_id
                       and row["accepted_at"] is not None and row["revoked_at"] is None for row in self.links.values())

    def listing(self, tenant, role):
        key = "firm_id" if role == "CA" else "client_tenant_id"
        with self.lock:
            return [
                {**row, "legal_name": self.tenants[row["client_tenant_id"]]["legal_name"]}
                if role == "CA" and row["accepted_at"] else dict(row)
                for row in self.links.values() if row[key] == tenant and not row["revoked_at"]
            ]

    def change(self, tenant, role, action, *, pair=None, invitation_id=None):
        now = datetime.now(timezone.utc)
        with self.lock:
            if action == "invite":
                firm_id, client_id = pair
                if firm_id not in self.tenants or client_id not in self.tenants:
                    raise HTTPException(404, "Unknown counterpart")
                if any(row["firm_id"] == firm_id and row["client_tenant_id"] == client_id and not row["revoked_at"]
                       for row in self.links.values()):
                    return None
                invitation_id = str(uuid.uuid4())
                row = dict(zip(FIELDS.split(", "), (invitation_id, firm_id, client_id, role, now, None, None)))
            else:
                row = self.links.get(invitation_id)
                key = "firm_id" if role == "CA" else "client_tenant_id"
                if not row or row[key] != tenant or row["revoked_at"]:
                    return None
                if action == "accept" and (row["invited_by"] == role or row["accepted_at"]):
                    return None
                row = {**row, ("accepted_at" if action == "accept" else "revoked_at"): now}
            self.audit.append(tenant, role, EVENTS[action], invitation_id=invitation_id,
                              firm_id=row["firm_id"], client_tenant_id=row["client_tenant_id"])
            self.links[invitation_id] = row
            return row

    def profile(self, tenant):
        return {"client": self.tenants.get(tenant), "registrations": [], "invoices": []}


class PgFirmClients:
    mode = "postgres"

    def __init__(self, pg, audit):
        self.pg, self.audit = pg, audit

    @contextmanager
    def participant(self, tenant, role):
        with self.pg.tx(tenant) as c:
            c.execute("SELECT set_config('app.actor_role', %s, true)", (role,))
            yield c

    def active(self, firm_id, client_id):
        with self.participant(firm_id, "CA") as c:
            return c.execute("SELECT 1 FROM public.firm_clients"
                             " WHERE firm_id=%s AND client_tenant_id=%s AND accepted_at IS NOT NULL AND revoked_at IS NULL",
                             (firm_id, client_id)).fetchone() is not None

    def listing(self, tenant, role):
        key = "firm_id" if role == "CA" else "client_tenant_id"
        with self.participant(tenant, role) as c:
            rows = c.execute(f"SELECT {FIELDS} FROM public.firm_clients WHERE {key}=%s AND revoked_at IS NULL ORDER BY added_at DESC",
                             (tenant,)).fetchall()
            links = [dict(zip(FIELDS.split(", "), row)) for row in rows]
            if role == "CA":
                for link in links:
                    if link["accepted_at"]:
                        # Keep the existing tenants policy and read each authorized name in its tenant context.
                        client_id = str(link["client_tenant_id"])
                        c.execute("SELECT set_config('app.tenant_id', %s, true)", (client_id,))
                        name, = c.execute("SELECT legal_name FROM tenants WHERE tenant_id=%s", (client_id,)).fetchone()
                        link["legal_name"] = name
                        link["work"] = _work(c, client_id)
        return links

    def change(self, tenant, role, action, *, pair=None, invitation_id=None):
        key = "firm_id" if role == "CA" else "client_tenant_id"
        with self.participant(tenant, role) as c:
            if action == "invite":
                row = c.execute(f"INSERT INTO public.firm_clients (firm_id, client_tenant_id, invited_by) VALUES (%s,%s,%s)"
                                f" ON CONFLICT DO NOTHING RETURNING {FIELDS}", (*pair, role)).fetchone()
            elif action == "accept":
                row = c.execute(f"UPDATE public.firm_clients SET accepted_at=now()"
                                f" WHERE {key}=%s AND invitation_id=%s AND revoked_at IS NULL AND accepted_at IS NULL AND invited_by<>%s"
                                f" RETURNING {FIELDS}", (tenant, invitation_id, role)).fetchone()
            else:
                row = c.execute(f"UPDATE public.firm_clients SET revoked_at=now()"
                                f" WHERE {key}=%s AND invitation_id=%s AND revoked_at IS NULL RETURNING {FIELDS}",
                                (tenant, invitation_id)).fetchone()
            if row is None:
                return None
            link = dict(zip(FIELDS.split(", "), row))
            self.audit.append(tenant, role, EVENTS[action], conn=c, invitation_id=link["invitation_id"],
                              firm_id=link["firm_id"], client_tenant_id=link["client_tenant_id"])
            return link

    def profile(self, tenant):
        with self.pg.tx(tenant) as c:
            client = c.execute("SELECT legal_name, entity_type FROM tenants WHERE tenant_id=%s", (tenant,)).fetchone()
            registrations = c.execute("SELECT gstin, filing_frequency FROM gst_registrations WHERE tenant_id=%s ORDER BY gstin",
                                      (tenant,)).fetchall()
            invoices = c.execute("SELECT invoice_id, direction, invoice_no, invoice_date, taxable_value,"
                                 " cgst_amt + sgst_amt + igst_amt, gstr2b_match_status FROM invoices_inward_outward"
                                 " WHERE tenant_id=%s ORDER BY invoice_date DESC, invoice_id LIMIT 50", (tenant,)).fetchall()
        return {
            "client": client and dict(zip(("legal_name", "entity_type"), client)),
            "registrations": [dict(zip(("gstin", "filing_frequency"), row)) for row in registrations],
            "invoices": [dict(zip(("id", "direction", "number", "date", "taxable", "tax", "match_status"), row)) for row in invoices],
        }


WORK_SQL = (
    "SELECT count(*) FILTER (WHERE direction='INWARD'),"
    " count(*) FILTER (WHERE direction='INWARD' AND review_flags <> '[]'::jsonb),"
    " count(*) FILTER (WHERE direction='INWARD' AND gstr2b_match_status IN ('MISSING_2B','MISMATCH')),"
    " (SELECT count(*) FROM tally_outbox WHERE tenant_id=%s AND status='PENDING_APPROVAL'),"
    " max(received_at) FROM invoices_inward_outward WHERE tenant_id=%s")


def _work(c, client_id):
    """What waits for the CA in one client: bills received, bills to check, 2B problems, Tally batches to approve."""
    bills, to_check, not_in_2b, to_approve, last = c.execute(WORK_SQL, (client_id, client_id)).fetchone()
    return {"bills": bills, "to_check": to_check, "not_in_2b": not_in_2b, "to_approve": to_approve,
            "last_bill": last.isoformat() if last else None}


def mount(app, need, links):
    participant = Depends(need("CA", "OWNER"))

    @contextmanager
    def available():
        try:
            yield
        except Exception as exc:
            if getattr(exc, "sqlstate", None) == "42P01":   # migration 0016 is applied separately
                raise HTTPException(503, "Client links are unavailable") from exc
            if getattr(exc, "sqlstate", None) == "23503":   # no such tenant
                raise HTTPException(404, "Unknown counterpart") from exc
            raise

    def home(c):
        if c.get("client_scope") or (c["role"] == "CA" and c.get("firm_id") != c["tenant_id"]):
            raise HTTPException(403, "Use your firm or business session to manage client links")
        return c["tenant_id"], c["role"]

    @app.get(PREFIX)
    def listing(c: dict = participant):
        tenant, role = home(c)
        with available():
            rows = links.listing(tenant, role)
        return {"store": links.mode, "tenant_id": tenant, "links": [
            row for row in rows if demo_pair_allowed(row["firm_id"], row["client_tenant_id"])
        ]}

    @app.get(PREFIX + "/current")
    def current(c: dict = Depends(need("CA"))):
        if not c.get("client_scope"):
            raise HTTPException(403, "Select a linked client")
        return links.profile(c["tenant_id"])

    @app.post(PREFIX, status_code=201)
    def invite(body: InviteIn, c: dict = participant):
        tenant, role = home(c)
        counterpart = str(body.counterpart_id)
        pair = (tenant, counterpart) if role == "CA" else (counterpart, tenant)
        if not demo_pair_allowed(*pair):
            raise HTTPException(403, "Demo tenants can only link to other demo tenants")
        with available():
            link = links.change(tenant, role, "invite", pair=pair)
        if link is None:
            raise HTTPException(409, "An open invitation or link already exists")
        return link

    @app.post(PREFIX + "/{invitation_id}/{action}")
    def transition(invitation_id: uuid.UUID, action: Literal["accept", "revoke"], c: dict = participant):
        tenant, role = home(c)
        with available():
            link = links.change(tenant, role, action, invitation_id=str(invitation_id))
        if link is None:
            raise HTTPException(404, "No eligible invitation or link")
        return link
