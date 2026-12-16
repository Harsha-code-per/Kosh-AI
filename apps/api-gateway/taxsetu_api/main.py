"""FastAPI edge: REST + WhatsApp webhook over the deterministic engine and the HITL gate (report s3.4)."""
import hmac
import logging
import os
import re
import uuid
from collections import Counter
from dataclasses import asdict, fields
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exception_handlers import http_exception_handler, request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from pydantic import AfterValidator, BaseModel, Field, field_validator, model_validator
from taxsetu_engine import ewb, gst, itr, recon, refund
from taxsetu_engine.money import r2

from fastapi import encoders

from . import assistant, auth, books_routes, received_bills, books_store, demo, firm_clients, gsp_live, login, store, supplier_replies, tally_routes, tally_store, users, workspace_routes, workspace_store
from .hitl import HitlGate
from .portal import PortalError
from .request_budget import RequestBudget
from .security_headers import SecurityHeadersMiddleware

# FastAPI encodes Decimal as a JSON float/int by default (180.00 -> 180.0), which breaks exact-money guarantees.
# Emit every Decimal as a plain-decimal string instead.
encoders.ENCODERS_BY_TYPE[Decimal] = lambda x: format(x, "f")
encoders.encoders_by_class_tuples = encoders.generate_encoders_by_class_tuples(encoders.ENCODERS_BY_TYPE)

RECON_PATH = "/api/v1/gst/{gstin}/reconcile-2b"
CLIENT_WORK = {("POST", RECON_PATH), ("POST", "/api/v1/tally/batches"), ("POST", "/api/v1/whatsapp/supplier-reminders"),
               ("POST", "/api/v1/supplier-replies/links"), ("POST", "/api/v1/bills/received/{invoice_id}/settle"),
               ("POST", "/api/v1/ewb/generate-or-defend")}


def _side(diff) -> str:
    """Which way an amount differs, from the buyer's point of view (purchase register minus GSTR-2B)."""
    return "your register is lower" if diff < 0 else "your register is higher"


HEAD_REASONS = {
    "IGST_CHARGED_WITHIN_STATE": "Supplier charged IGST, but the place of supply is in their own state, so CGST + SGST is due",
    "CGST_SGST_CHARGED_INTERSTATE": "Supplier charged CGST + SGST, but the place of supply is in another state, so IGST is due",
    "HEADS_DIFFER": "Total tax agrees, but the split between IGST, CGST and SGST differs from GSTR-2B",
}


def _recon_row_reason(row: dict) -> str:
    """The amount difference, if any, then the wrong tax head, then what the supplier amended."""
    matched, reason = row["matched"], _recon_base_reason(row)
    if row["invoice"].kind == "C" and matched is None:
        return "The supplier has not reported this credit note yet, so it is not deducted"
    return f"{reason}. The supplier amended {matched.amends}" if matched is not None and matched.amends else reason


def _recon_base_reason(row: dict) -> str:
    invoice, matched, issue = row["invoice"], row["matched"], row["head_issue"]
    if issue is None:
        return _recon_reason(row["status"], invoice, matched)
    same = r2(invoice.taxable) == r2(matched.taxable) and r2(invoice.tax) == r2(matched.tax) and (
        not invoice.pos or not matched.pos or invoice.pos == matched.pos)
    return HEAD_REASONS[issue] if same else f"{_recon_reason('MISMATCH', invoice, matched)}. {HEAD_REASONS[issue]}"


INV_DEFAULTS = {field.name: field.default for field in fields(recon.Inv)}


def _known(invoice: recon.Inv) -> dict:
    return {key: value for key, value in asdict(invoice).items() if key == "pos" or value != INV_DEFAULTS[key]}


def _recon_reason(status: str, invoice: recon.Inv, matched: recon.Inv | None) -> str:
    if matched is None:
        return "Not found in GSTR-2B for this supplier"
    if status == "EXACT":
        return "Matches GSTR-2B"
    if status == "FUZZY":
        if matched.amends and recon.norm_inv(matched.amends) == recon.norm_inv(invoice.inv_no):
            return "The supplier changed the invoice number, but GSTIN and amounts match"
        distance = recon.levenshtein(recon.norm_inv(invoice.inv_no), recon.norm_inv(matched.inv_no))
        return f"Invoice number differs slightly ({distance} character{'' if distance == 1 else 's'}) but GSTIN and amounts match"

    taxable_differs = r2(invoice.taxable) != r2(matched.taxable)
    tax_differs = r2(invoice.tax) != r2(matched.tax)
    if taxable_differs and tax_differs:
        return "Taxable value and tax differ"
    if taxable_differs:
        return f"Taxable value differs by ₹{abs(r2(invoice.taxable - matched.taxable)):.2f} ({_side(invoice.taxable - matched.taxable)})"
    if tax_differs:
        return f"Tax differs by ₹{abs(r2(invoice.tax - matched.tax)):.2f} ({_side(invoice.tax - matched.tax)})"
    return "Place of supply differs"


def create_app(secret: bytes | None = None, wa_secret: bytes | None = None, gsp=None) -> FastAPI:
    secret = secret or os.environ.get("HITL_SIGNING_SECRET", "dev-only-change-me").encode()
    wa_secret = wa_secret or os.environ.get("WHATSAPP_APP_SECRET", "").strip().encode()  # a pasted newline breaks every signature
    drafts, audit = store.from_env()      # Postgres (RLS) when DATABASE_URL_APP is set, else in-memory
    if drafts is not None and secret == b"dev-only-change-me":
        raise RuntimeError("refusing to run on Postgres with the default HITL_SIGNING_SECRET: tokens would be forgeable")
    if gsp is None and (cfg := gsp_live.GspConfig.from_env()) is not None:
        gsp = gsp_live.GspSessions(cfg, store=gsp_live.PgSessionStore(drafts.pg, secret) if drafts is not None else None)                       # live GST portal access only when the GSP credentials are configured
    gate = HitlGate(secret, audit=audit, drafts=drafts, portal=gsp_live.LivePortalProvider(secret, gsp) if gsp else None)
    user_store = users.MemoryUsers(gate.audit) if drafts is None else users.PgUsers(drafts.pg, gate.audit)
    memory_tenants = {
        login.DEMO_TENANT: {"legal_name": "Demo business", "entity_type": "PROPRIETORSHIP"},
        login.DEMO_CLIENT_TENANT: {"legal_name": "Demo client business", "entity_type": "PROPRIETORSHIP"},
    }
    links = (firm_clients.MemoryFirmClients(memory_tenants, gate.audit) if drafts is None
             else firm_clients.PgFirmClients(drafts.pg, gate.audit))
    request_budget = RequestBudget(drafts.pg if drafts is not None else None)

    def who(authorization: str) -> dict:
        try:
            claims = auth.decode(authorization.removeprefix("Bearer ").strip(), secret)
        except ValueError:
            raise HTTPException(401, "invalid or missing token")
        if login.pilot_enabled() and str(claims["tenant_id"]).lower() in login.DEMO_TENANTS:
            raise HTTPException(403, "The shared demo tenant is disabled in the pilot")
        if claims.get("mfa_setup"):                # set-up-only session: the /auth/mfa routes check tokens themselves
            raise HTTPException(403, "Set up two-step sign-in first.")
        return claims

    def client_scope(request: Request, authorization: str = Header(default=""),
                     x_client_tenant: list[str] | None = Header(default=None)) -> dict | None:
        if x_client_tenant is None:
            return None
        claims = who(authorization)
        firm_id = claims.get("firm_id")
        denied = HTTPException(403, "Client access denied")
        if claims["role"] != "CA" or firm_id != claims["tenant_id"] or len(x_client_tenant) != 1:
            raise denied
        try:
            client_id = str(uuid.UUID(x_client_tenant[0]))
        except ValueError:
            raise denied
        if login.pilot_enabled() and client_id in login.DEMO_TENANTS:
            raise denied
        if not firm_clients.demo_pair_allowed(firm_id, client_id):
            raise denied
        try:
            active = links.active(firm_id, client_id)
        except Exception as exc:
            logging.getLogger(__name__).warning("Client link check failed (%s)", type(exc).__name__)
            raise denied from exc
        # Inside a client the CA reads, and does only the work that prepares for the owner: the 2B match, staging
        # Tally entries (the owner still approves them), e-way bill drafts and asking suppliers. Approving, filing and set-up stay the owner's.
        route = getattr(request.scope.get("route"), "path", None)
        if not active or (request.method != "GET" and (request.method, route) not in CLIENT_WORK):
            raise denied
        return {**claims, "tenant_id": client_id, "client_scope": True}

    # The live API does not publish its own route map. Local and preview runs keep /docs.
    hidden = {"docs_url": None, "redoc_url": None, "openapi_url": None} if os.environ.get("VERCEL_ENV") == "production" else {}
    app = FastAPI(title="Kosh AI API", version="0.1.0", dependencies=[Depends(client_scope)], **hidden)
    app.add_middleware(SecurityHeadersMiddleware)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request, exc):
        if getattr(request.scope.get("route"), "path", None) == RECON_PATH:
            return JSONResponse({"detail": "Invalid reconciliation request. Use at most 5,000 records per list, "
                                           "64 characters per invoice number, and 15 characters per GSTIN. "
                                           "If you split the tax, send igst, cgst and sgst together and make them add up to tax."},
                                status_code=422)
        if request.url.path.rstrip("/") in ("/api/v1/auth/login", "/api/v1/auth/users", assistant.ASK_PATH):
            # Validation errors may include submitted text, even for a whole-body error.
            return JSONResponse({"detail": [{k: error[k] for k in ("loc", "msg", "type")} for error in exc.errors()]},
                                status_code=422)
        return await request_validation_exception_handler(request, exc)

    @app.exception_handler(400)
    async def bad_request(request, exc):
        if request.url.path.rstrip("/") == assistant.ASK_PATH:
            return JSONResponse({"detail": [{"loc": ["body"], "msg": "Invalid request body", "type": "value_error"}]},
                                status_code=422)
        return await http_exception_handler(request, exc)

    if drafts is not None:
        from psycopg.errors import ForeignKeyViolation

        @app.exception_handler(ForeignKeyViolation)
        async def unknown_tenant(_request, _exc):      # every tenant-owned table references tenants(tenant_id)
            return JSONResponse({"detail": "this account is not set up yet: ask your administrator to add the tenant"}, status_code=404)
    app.state.gate = gate

    def need(*roles):
        def dep(scoped: dict | None = Depends(client_scope), authorization: str = Header(default="")) -> dict:
            c = scoped if scoped is not None else who(authorization)
            if c["role"] not in roles:
                raise HTTPException(403, f"role {c['role']} not permitted")
            return c
        dep.roles = frozenset(roles)      # read by tests/e2e-demo/test_route_roles.py, which fails for a route that has none
        return dep

    @app.get("/", response_class=HTMLResponse, include_in_schema=False)
    def landing():
        if os.environ.get("VERCEL_ENV") == "production":       # customers land on the product, not the developer sandbox
            return RedirectResponse(os.environ.get("TAXSETU_WEB_URL", "https://kosh-ai-web.vercel.app"), status_code=307)
        return (Path(__file__).parent / "landing.html").read_text(encoding="utf-8")

    @app.get("/api/v1/demo/storyline", tags=["sandbox"])
    def demo_storyline():
        """Runs all five agents + the OTP gate on fake data in one stateless request (fresh in-memory gate per call)."""
        return demo.storyline()

    class DevTokenIn(BaseModel):
        tenant_id: str = Field(pattern=r"^[0-9a-fA-F-]{36}$")
        role: str = Field(default="OWNER", pattern="^(OWNER|CA|CLERK|EMPLOYEE)$")

    def admin_only(x_admin_key: str) -> None:
        key = os.environ.get("TAXSETU_ADMIN_KEY", "")
        if len(key) < 24 or not hmac.compare_digest(x_admin_key.encode(), key.encode()):
            raise HTTPException(401, "admin key required")

    def tenant_exists(tenant_id: str) -> bool:
        if drafts is None:
            return tenant_id in memory_tenants
        with drafts.pg.tx(tenant_id) as c:
            return c.execute("SELECT 1 FROM tenants WHERE tenant_id = %s", (tenant_id,)).fetchone() is not None

    @app.post("/api/v1/auth/dev-token", tags=["auth"])
    def dev_token(b: DevTokenIn, x_admin_key: str = Header(default="")):
        """Admin-key token for development. Disabled when the key is unset."""
        admin_only(x_admin_key)
        if drafts is not None and not tenant_exists(b.tenant_id):
            raise HTTPException(404, "unknown tenant: create it first with POST /api/v1/auth/tenants")
        return {"token": auth.encode(auth.session_claims(b.tenant_id, b.role), secret, ttl_s=12 * 3600), "expires_in_s": 12 * 3600}

    login.mount(app, secret=secret, tenant_exists=tenant_exists, user_store=user_store)

    @app.post("/api/v1/auth/users", status_code=201, tags=["auth"])
    def create_user(b: users.UserIn, x_admin_key: str = Header(default="")):
        admin_only(x_admin_key)
        tid = str(b.tenant_id)
        if not tenant_exists(tid):
            raise HTTPException(404, "unknown tenant: create it first with POST /api/v1/auth/tenants")
        user_id = user_store.create(tid, b.username, b.display_name, b.role, users.hash_password(b.password.get_secret_value()))
        if user_id is None:
            raise HTTPException(409, "username already exists")
        return {"user_id": user_id, "tenant_id": tid, "username": b.username, "display_name": b.display_name, "role": b.role}

    @app.post("/api/v1/auth/users/{username}/mfa/reset", tags=["auth"])
    def reset_user_mfa(username: str, x_admin_key: str = Header(default="")):
        """For a lost phone: turns two-step sign-in off so the person can enrol again. Audited as MFA_RESET."""
        admin_only(x_admin_key)
        if not re.fullmatch(users.USERNAME_PATTERN, username.lower()) or not user_store.mfa_clear(username.lower(), "ADMIN", "MFA_RESET"):
            raise HTTPException(404, "unknown user")
        return {"username": username.lower(), "mfa_enabled": False}

    class TenantIn(BaseModel):
        legal_name: str = Field(min_length=2, max_length=120)
        entity_type: str = Field(default="PROPRIETORSHIP", pattern="^(PROPRIETORSHIP|PARTNERSHIP|LLP|PVT_LTD|OPC)$")

    @app.post("/api/v1/auth/tenants", tags=["auth"])
    def create_tenant(b: TenantIn, x_admin_key: str = Header(default="")):
        """Onboarding stopgap: admin-key-only, audited. Replaces hand-written SQL."""
        admin_only(x_admin_key)
        tid = str(uuid.uuid4())
        if drafts is not None:
            with drafts.pg.tx(tid) as c:      # RLS WITH CHECK: the row is only insertable for the tenant id set on this transaction
                c.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, %s, %s)", (tid, b.legal_name.strip(), b.entity_type))
        gate.audit.append(tid, "ADMIN", "TENANT_CREATED", legal_name=b.legal_name.strip(), entity_type=b.entity_type)
        if drafts is None:
            memory_tenants[tid] = {"legal_name": b.legal_name.strip(), "entity_type": b.entity_type}
        return {"tenant_id": tid, "legal_name": b.legal_name.strip(), "entity_type": b.entity_type}

    @app.get("/health")
    def health():
        if drafts is None:
            return {"ok": True, "store": "memory", "audit_chain_valid": gate.audit.verify()}
        try:      # Postgres chains are per tenant (verified via /api/v1/audit); here prove we connect as the RLS-bound role, not a bypass role
            with drafts.pg.tx("00000000-0000-0000-0000-000000000000") as c:
                user, bypass = c.execute("SELECT current_user, (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user)").fetchone()
        except Exception as e:      # class name only: connection errors can carry the DSN
            return {"ok": False, "store": "postgres", "error": type(e).__name__}
        return {"ok": not bypass, "store": "postgres", "db_role": user, "bypass_rls": bypass}

    # ---- GSTR-2B reconciliation --------------------------------------------------------------------------------
    # Bounded because amounts are echoed in plain notation: "1E+999999" would come back as a million digits.
    MAX_RUPEES = 10**12
    MONEY = {"le": MAX_RUPEES, "max_digits": 18, "decimal_places": 4}
    plain = AfterValidator(lambda value: value or Decimal(0))      # zero passes every bound whatever its exponent: 0E-999999
    Rupees = Annotated[Decimal, Field(ge=0, **MONEY), plain]
    GainOrLoss = Annotated[Decimal, Field(ge=-MAX_RUPEES, **MONEY), plain]

    class InvIn(BaseModel):
        gstin: str = Field(max_length=15)
        inv_no: str = Field(max_length=64)
        taxable: Decimal = Field(ge=-MAX_RUPEES, **MONEY)
        tax: Decimal = Field(ge=-MAX_RUPEES, **MONEY)
        pos: str = ""
        igst: Decimal | None = Field(default=None, ge=0, **MONEY)
        cgst: Decimal | None = Field(default=None, ge=0, **MONEY)
        sgst: Decimal | None = Field(default=None, ge=0, **MONEY)
        cess: Decimal | None = Field(default=None, ge=0, **MONEY)
        inv_type: str | None = Field(default=None, max_length=10)
        kind: Literal["INV", "C", "D"] = "INV"
        amends: str | None = Field(default=None, min_length=1, max_length=64)
        itc_available: bool | None = None
        itc_reason: str | None = Field(default=None, max_length=10)
        reverse_charge: bool = False
        hsn: str = Field(default="", max_length=20)
        ledger: str = Field(default="", max_length=120)

        @field_validator("taxable", "tax", "igst", "cgst", "sgst", "cess")
        @classmethod
        def plain_zero(cls, value):      # zero passes every bound above whatever its exponent: 0E-999999
            return value if value is None or value else Decimal(0)

        @model_validator(mode="after")
        def split_adds_up(self):
            heads = (self.igst, self.cgst, self.sgst)
            if heads != (None, None, None) and (None in heads or r2(sum(heads)) != r2(self.tax)):
                raise ValueError("igst, cgst and sgst must be sent together and add up to tax")
            return self

    class ReconIn(BaseModel):
        return_period: str
        purchases: list[InvIn] = Field(max_length=5000)
        gstr2b: list[InvIn] = Field(max_length=5000)
        carried: list[InvIn] = Field(default=[], max_length=5000)      # bills an earlier month's 2B did not have

    @app.post(RECON_PATH)
    def reconcile(gstin: str, body: ReconIn, c: dict = Depends(need("OWNER", "CA"))):
        if not gst.is_valid_gstin(gstin):
            raise HTTPException(422, "invalid GSTIN checksum")
        mk = lambda x: recon.Inv(**x.model_dump())
        out = recon.reconcile([mk(p) for p in body.purchases], [mk(g) for g in body.gstr2b], carried=[mk(p) for p in body.carried])

        replies = supplier_replies.latest_replies(gate.audit.events(c["tenant_id"]))

        def show(row):
            invoice, status, matched = row["invoice"], row["status"], row["matched"]
            said = replies.get((invoice.gstin, recon.norm_inv(invoice.inv_no))) if invoice.kind == "INV" else None
            reason = _recon_row_reason(row)
            if said and said["answer"] == "FILED" and status == "MISSING_2B":       # the supplier's word against the portal: flag it
                reason = " ".join(filter(None, [reason, "The supplier said this is filed, but it is not in this 2B."]))
            return {"inv_no": invoice.inv_no, "gstin": invoice.gstin, "status": status, "claim": row["claim"],
                         **({"kind": invoice.kind} if invoice.kind != "INV" else {}),
                         "matched": {k: v for k, v in _known(matched).items() if k != "gstin"} if matched is not None else None,
                         "reason": reason, **({"itc_ineligible": True} if row["itc_ineligible"] else {}),
                         **({"supplier_reply": {"answer": said["answer"], "by": said.get("by")}} if said else {})}

        rows, carried = [show(row) for row in out["rows"]], [show(row) for row in out["carried"]]
        unmatched_2b = [{**_known(invoice), **({"claim": verdict} if (verdict := recon.claim(None, invoice, "EXACT")) != "NOT_IN_REGISTER" else {})}
                        for invoice in out["unmatched_2b"]]
        statuses = Counter(row["status"] for row in rows if "kind" not in row)      # invoices; notes are counted on their own
        counts = {"purchases": len(body.purchases), "gstr2b": len(body.gstr2b), "exact": statuses["EXACT"],
                  "fuzzy": statuses["FUZZY"], "mismatch": statuses["MISMATCH"], "missing_2b": statuses["MISSING_2B"],
                  "unmatched_2b": sum("kind" not in record for record in unmatched_2b)}
        if notes := sum("kind" in record for record in [*rows, *unmatched_2b]):
            counts["notes"] = notes
        gate.audit.append(c["tenant_id"], c["role"], "RECON_COMPLETED", period=body.return_period, counts=counts)
        if drafts is not None:                       # the received bills show their 2B status to the CA and the owner
            with drafts.pg.tx(c["tenant_id"]) as conn:
                received_bills.mark_2b(conn, c["tenant_id"], rows)
        return {"rows": rows, "eligible_itc": out["eligible_itc"], "deferred_itc": out["deferred_itc"], "credit_note_itc": out["credit_note_itc"],
                **{key: out[key] for key in ("late_itc", "blocked_itc", "rcm_payable", "rcm_itc")}, "carried": carried,
                "amendments": [{"gstin": a["record"].gstin, "inv_no": a["record"].inv_no, "amends": a["record"].amends,
                                "kind": a["record"].kind, "replaced": a["replaced"]} for a in out["amendments"]],
                "ineligible_itc": out["ineligible_itc"],
                "to_chase": [i.inv_no for i in out["chase"]], "unmatched_2b": unmatched_2b, "counts": counts}

    # ---- e-Way Bill: generate (staged, 1-tap) or defend MOV-07 -------------------------------------------------
    class EwbIn(BaseModel):
        mode: str = Field(pattern="^(CHECK_EWB|GENERATE_EWB|DEFEND_MOV07)$")
        gstin: str = ""
        vehicle_no: str = ""
        consignment_value: Rupees = Decimal(0)
        distance_km: Annotated[Decimal, Field(ge=0, le=10_000, decimal_places=4), plain] = Decimal(0)
        interstate: bool = True
        defect: str = "OTHER"
        declared_vehicle: str = ""
        actual_vehicle: str = ""
        valid_invoice_on_file: bool = False
        tax_payable: Rupees = Decimal(0)

    @app.post("/api/v1/ewb/generate-or-defend")
    def ewb_route(b: EwbIn, c: dict = Depends(need("OWNER", "CA", "CLERK"))):
        if b.mode == "CHECK_EWB":
            return {"required": ewb.ewb_required(b.consignment_value, b.interstate)}
        if b.mode == "GENERATE_EWB":
            if not gst.is_valid_gstin(b.gstin):
                raise HTTPException(422, "invalid GSTIN checksum")
            if not ewb.ewb_required(b.consignment_value, b.interstate):
                return {"required": False}
            valid = ewb.ewb_valid_until(datetime.now(timezone(timedelta(hours=5, minutes=30))), b.distance_km)
            d = gate.agent_tools.stage(c["tenant_id"], "EWB", {"gstin": b.gstin, "vehicle_no": b.vehicle_no,
                                                              "distance_km": str(b.distance_km), "valid_until": valid.isoformat()})
            return {"required": True, "valid_until": valid.isoformat(), "alert_at": ewb.expiry_alert_time(valid).isoformat(), **d}
        v = ewb.classify_mov07(b.defect, b.valid_invoice_on_file, b.tax_payable,
                               declared=b.declared_vehicle, actual=b.actual_vehicle)
        invoice = "A matching tax invoice is available." if b.valid_invoice_on_file else "A matching tax invoice is unavailable."
        letter = (f"Reply to MOV-07: defect '{b.defect}'. {invoice} "
                  + ("Relief sought under CBIC Circular No. 64/38/2018-GST: penalty limited to Rs 1,000 under Section 125."
                     if v.circular_64_38_applies else "Circular 64/38/2018-GST is NOT cited: " + v.reason + "."))
        return {"circular_64_38_applies": v.circular_64_38_applies, "penalty": v.penalty, "basis": v.basis,
                "reason": v.reason, "draft_reply": letter}

    # ---- ITR compute-and-stage -----------------------------------------------------------------------------------
    class ItrIn(BaseModel):
        assessment_year: str = "2026-27"
        entity: str = "INDIVIDUAL"
        digital_turnover: Rupees = Decimal(0)
        cash_turnover: Rupees = Decimal(0)
        other_income: GainOrLoss = Decimal(0)
        stcg_111a: GainOrLoss = Decimal(0)
        ltcg_112a: GainOrLoss = Decimal(0)
        director: bool = False

    @app.post("/api/v1/itr/{pan}/compute-and-stage")
    def itr_route(pan: str, b: ItrIn, c: dict = Depends(need("OWNER", "CA", "EMPLOYEE"))):
        if not gst.is_valid_pan(pan):
            raise HTTPException(422, "invalid PAN")
        pres = itr.presumptive_44ad(b.digital_turnover, b.cash_turnover) if (b.digital_turnover + b.cash_turnover) else None
        biz_income = pres.income if pres and pres.eligible else Decimal(0)
        total = biz_income + b.other_income + b.stcg_111a + b.ltcg_112a
        form, why = itr.route_itr(itr.Taxpayer(
            entity=b.entity, total_income=total, business_income=pres is not None, presumptive=bool(pres and pres.eligible),
            stcg_111a=b.stcg_111a, ltcg_112a=b.ltcg_112a, director=b.director))
        regimes = itr.compare_regimes(total, salaried=False)
        d = gate.agent_tools.stage(c["tenant_id"], "ITR", {"pan": pan, "assessment_year": b.assessment_year, "form": form,
                                                           "total_income": str(total), "regime": regimes["best"],
                                                           "tax": str(regimes[regimes["best"].lower() + "_tax"])})
        return {"form": form, "reasons": why, "presumptive": pres and {"income": pres.income, "eligible": pres.eligible,
                "cash_ratio_pct": pres.cash_ratio_pct, "reason": pres.reason}, "regimes": regimes, **d}

    @app.get("/api/v1/refund-pathway")
    def refund_route(ay_start_year: int, return_filed: bool = False, today: date | None = None,
                     _: dict = Depends(need("OWNER", "CA", "EMPLOYEE"))):
        a = refund.pick_refund_pathway(ay_start_year, today or date.today(), return_filed=return_filed)
        return {"pathway": a.pathway, "itr_u_allowed": a.itr_u_allowed, "deadline": a.deadline, "notes": a.notes}

    # ---- HITL (human only) ---------------------------------------------------------------------------------------
    class AuthIn(BaseModel):
        draft_id: str
        payload_sha256: str
        verification_mode: str = Field(default="EVC_OTP", pattern="^(EVC_OTP|AADHAAR_OTP|CLASS3_DSC)$")
        otp_or_signature: str

    @app.post("/api/v1/hitl/request-otp/{draft_id}")
    def request_otp(draft_id: str, c: dict = Depends(need("OWNER", "EMPLOYEE", "CA"))):
        try:
            otp = gate.request_otp(c["tenant_id"], draft_id)
        except PortalError as e:
            raise HTTPException(404, str(e))
        if hook := os.environ.get("TAXSETU_OTP_WEBHOOK_URL"):     # deliver to the owner's phone through the operator's SMS/WhatsApp gateway; never echo
            try:
                gsp_live.send_otp(hook, os.environ.get("TAXSETU_OTP_WEBHOOK_TOKEN", ""), c["tenant_id"], draft_id, otp)
            except PortalError as e:
                raise HTTPException(502, str(e))
            return {"sent": True}
        if gsp is not None:
            raise HTTPException(503, "live filing is on but no OTP delivery is configured (TAXSETU_OTP_WEBHOOK_URL)")
        return {"sent": True, "mock_otp": otp}   # mock/demo mode only: no live portal and no delivery channel configured

    @app.post("/api/v1/hitl/authorize-filing")
    def authorize(b: AuthIn, c: dict = Depends(need("OWNER", "EMPLOYEE"))):    # CA cannot self-sign for the client
        try:
            return gate.authorize(c["tenant_id"], b.draft_id, b.payload_sha256, b.otp_or_signature, c["role"], b.verification_mode)
        except PortalError as e:
            raise HTTPException(409, str(e))

    class GspLoginIn(BaseModel):
        gstin: str
        username: str = Field(min_length=1, max_length=60)

    class GspOtpIn(GspLoginIn):
        otp: str = Field(min_length=4, max_length=8)

    @app.get("/api/v1/gsp/status")
    def gsp_status(c: dict = Depends(need("OWNER", "CA", "EMPLOYEE"))):
        return {"live": gsp is not None, "kinds": list(gsp_live.LIVE_KINDS) if gsp else [],
                "note": "Live GST portal access is switched on: returns are SAVED as drafts at the portal and the taxpayer files with EVC/DSC." if gsp
                else "Live GST portal access is off (no GSP credentials on this server); filing is simulated."}

    @app.post("/api/v1/gsp/otp")
    def gsp_otp(b: GspLoginIn, c: dict = Depends(need("OWNER", "CA"))):
        """Ask the GST portal to text the taxpayer's registered mobile an OTP. The OTP never passes through this server until the taxpayer types it in."""
        if gsp is None:
            raise HTTPException(503, "Live GST portal access is not configured on this server")
        try:
            gsp.start(c["tenant_id"], b.gstin, b.username)
        except PortalError as e:
            raise HTTPException(502, str(e))
        return {"sent": True}

    @app.post("/api/v1/gsp/session")
    def gsp_session(b: GspOtpIn, c: dict = Depends(need("OWNER", "CA"))):
        if gsp is None:
            raise HTTPException(503, "Live GST portal access is not configured on this server")
        s = gsp.get(c["tenant_id"], b.gstin)
        if s is None or s.username != b.username:
            raise HTTPException(409, "request an OTP for this GSTIN first")
        try:
            s.verify_otp(b.otp)
        except PortalError as e:
            raise HTTPException(409, str(e))
        return {"active": s.active}

    from . import supplier_reminders, whatsapp_routes
    supplier_replies.mount(app, secret=secret, need=need, audit=gate.audit)
    tally = tally_store.MemoryTally() if drafts is None else tally_store.PgTally(drafts.pg)
    tally_routes.mount(app, secret=secret, gate=gate, who=who, need=need, tally=tally, budget=request_budget)
    whatsapp_routes.mount(app, wa_secret, tally, request_budget)
    supplier_reminders.mount(app, need, drafts.pg if drafts is not None else None)
    books_routes.mount(app, gate=gate, need=need, books=books_store.MemoryBooks() if drafts is None else books_store.PgBooks(drafts.pg))
    workspace_routes.mount(app, need=need, workspace=workspace_store.MemoryWorkspace(gate.audit) if drafts is None else workspace_store.PgWorkspace(drafts.pg, gate.audit))
    firm_clients.mount(app, need, links)
    assistant.mount(app, need, budget=request_budget)
    received_bills.mount(app, need, None if drafts is None else drafts.pg, gate.audit)

    @app.get("/api/v1/compliance/calendar")
    def calendar(c: dict = Depends(need("OWNER", "CA", "CLERK"))):
        if drafts is None:
            return {"registrations": []}
        with drafts.pg.tx(c["tenant_id"]) as conn:
            rows = conn.execute(
                "SELECT gstin, state_code, filing_frequency FROM gst_registrations WHERE tenant_id = %s ORDER BY gstin",
                (c["tenant_id"],),
            ).fetchall()
        return {"registrations": [{"gstin": gstin, "state_code": state, "filing_frequency": frequency}
                                  for gstin, state, frequency in rows]}

    def visible_audit_events(c, events):
        for i, event in enumerate(events, 1):
            if c.get("client_scope") and event["action"] in firm_clients.EVENTS.values() and (
                event.get("firm_id") != c["firm_id"].lower() or event.get("client_tenant_id") != c["tenant_id"]
            ):
                continue
            yield i, event

    @app.get("/api/v1/audit")
    def audit_log(c: dict = Depends(need("OWNER", "CA"))):
        result = gate.audit.verification(c["tenant_id"], include_events=True)
        result["events"] = [{**event, "sequence": i} for i, event in visible_audit_events(c, result["events"])]
        return result

    @app.get("/api/v1/audit/verify")
    def audit_verify(c: dict = Depends(need("OWNER", "CA"))):
        return gate.audit.verification(c["tenant_id"])

    @app.get("/api/v1/audit/activity")
    def audit_activity(c: dict = Depends(need("OWNER", "CA", "CLERK"))):
        return {"events": [{"sequence": i, "ts": event["ts"], "action": event["action"], "actor_role": event["actor_role"]}
                           for i, event in visible_audit_events(c, gate.audit.events(c["tenant_id"]))]}

    return app


app = create_app()
