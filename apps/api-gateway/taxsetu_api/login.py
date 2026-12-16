"""Sign-in for admin-created users and the opt-in shared demo account."""
import hmac
import logging
import os
import re
import time

from fastapi import Header, HTTPException
from pydantic import BaseModel, Field

from . import auth, mfa, users

DEMO_TENANT = "00000000-0000-4000-8000-0000000000a1"        # shared sign-in tenant
DEMO_CLIENT_TENANT = "00000000-0000-4000-8000-0000000000a2"
DEMO_TENANTS = {DEMO_TENANT, DEMO_CLIENT_TENANT}
DEMO_USER, DEMO_PASSWORD = "demo.admin", "Demo@2026"
DEMO_CA, DEMO_OWNER = "demo.ca", "demo.owner"
# The one-click pair shares a workspace for approvals. The other owner represents the linked business.
DEMO_ACCOUNTS = {
    DEMO_CA: ("CA", "Demo CA", DEMO_TENANT),
    DEMO_USER: ("OWNER", "Demo business owner", DEMO_TENANT),
    DEMO_OWNER: ("OWNER", "Demo business owner", DEMO_CLIENT_TENANT),
}
SESSION_TTL_S = 8 * 3600
CHALLENGE_TTL_S = 5 * 60                 # time to type the authenticator code after the password
MFA_ROLES = ("OWNER", "CA")              # roles that must enrol when TAXSETU_MFA_REQUIRED is on
MAX_FAILURES, WINDOW_S = 10, 300


def _enabled(name: str) -> bool:
    return os.environ.get(name, "").strip().lower() in ("1", "true", "yes", "on")


def pilot_enabled() -> bool:
    return _enabled("TAXSETU_PILOT")


def demo_enabled() -> bool:
    return _enabled("TAXSETU_DEMO_LOGIN") and not pilot_enabled()


def mfa_required() -> bool:
    return _enabled("TAXSETU_MFA_REQUIRED")


def challenge_key(secret: bytes) -> bytes:
    """A separate signing key for the short password-passed token, so it can never be used as a session."""
    return hmac.new(secret, b"kosh-mfa-challenge-v1", "sha256").digest()


def authenticate(username: str, password: str, user_store) -> dict | None:
    if demo_enabled():
        right_password = hmac.compare_digest(password.encode(), DEMO_PASSWORD.encode())
        for name, (role, display, tenant) in DEMO_ACCOUNTS.items():
            if hmac.compare_digest(username.encode(), name.encode()) & right_password:
                return {"tenant_id": tenant, "role": role, "name": display, "demo": True}
    key = username.lower()
    try:
        user = user_store.lookup(key) if re.fullmatch(users.USERNAME_PATTERN, key) else None
    except Exception:                      # user store down or migration 0008 not applied: fail closed (401), never 500, and say why in the logs
        logging.getLogger(__name__).exception("user lookup failed")
        user = None
    verified = users.verify_password(password, user.password_hash if user else users.DUMMY_HASH)
    if user and verified and not user.disabled:
        return {"tenant_id": user.tenant_id, "role": user.role, "name": user.display_name, "sub": key, "mfa": user.mfa_enabled}
    return None


class LoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=128)


class MfaLoginIn(BaseModel):
    mfa_token: str = Field(min_length=1, max_length=2048)
    code: str = Field(default="", max_length=12)
    recovery_code: str = Field(default="", max_length=20)


class CodeIn(BaseModel):
    code: str = Field(min_length=1, max_length=12)


def mount(app, *, secret: bytes, tenant_exists, user_store, clock=time.time) -> None:
    failures: dict = {}                       # username -> (count, window start); in memory, per process

    @app.get("/api/v1/auth/demo-info", tags=["auth"])
    def demo_info():
        """Tells the sign-in page whether to offer the one-click demo and what to fill in. Nothing secret: it only answers when the demo account is on."""
        if not demo_enabled():
            return {"enabled": False}
        accounts = [{"role": DEMO_ACCOUNTS[u][0], "username": u, "password": DEMO_PASSWORD} for u in (DEMO_CA, DEMO_USER)]
        return {"enabled": True, "label": "Demo admin", "username": DEMO_USER, "password": DEMO_PASSWORD, "accounts": accounts}

    @app.post("/api/v1/auth/login", tags=["auth"])
    def login(b: LoginIn):
        key = b.username.strip().lower()[:80]
        count, start = failures.get(key, (0, clock()))
        if clock() - start > WINDOW_S:
            count, start = 0, clock()
        if count >= MAX_FAILURES:
            raise HTTPException(429, "Too many wrong attempts. Wait a few minutes and try again.")
        claims = authenticate(b.username.strip(), b.password, user_store)
        if claims is None:
            failures[key] = (count + 1, start)
            raise HTTPException(401, "Wrong username or password.")
        failures.pop(key, None)
        if pilot_enabled() and claims["tenant_id"] in DEMO_TENANTS:
            raise HTTPException(403, "The shared demo tenant is disabled in the pilot")
        if not tenant_exists(claims["tenant_id"]):
            if claims.get("demo"):
                raise HTTPException(503, "The demo workspace is not set up on this server yet.")
            raise HTTPException(401, "Wrong username or password.")
        if claims.get("mfa"):
            if not mfa.configured():
                raise HTTPException(503, "Two-step sign-in is not set up on this server. Ask your administrator.")
            challenge = auth.encode({"tenant_id": claims["tenant_id"], "role": claims["role"], "name": claims["name"], "sub": claims["sub"], "purpose": "mfa"},
                                    challenge_key(secret), ttl_s=CHALLENGE_TTL_S)
            return {"mfa_required": True, "mfa_token": challenge, "expires_in_s": CHALLENGE_TTL_S}
        return session(claims)

    def session(claims: dict, *, fresh: bool = False) -> dict:
        body = auth.session_claims(claims["tenant_id"], claims["role"], name=claims["name"])
        if claims.get("sub"):
            body["sub"] = claims["sub"]
            if mfa_required() and claims["role"] in MFA_ROLES and not claims.get("mfa") and not fresh:
                body["mfa_setup"] = True          # this session may only enrol; who() refuses it everywhere else
        token = auth.encode(body, secret, ttl_s=SESSION_TTL_S)
        user = {"name": claims["name"], "role": claims["role"], "demo": bool(claims.get("demo"))}
        if body.get("mfa_setup"):
            user["mfa_setup"] = True
        return {"token": token, "expires_in_s": SESSION_TTL_S, "user": user}

    @app.post("/api/v1/auth/login/mfa", tags=["auth"])
    def login_mfa(b: MfaLoginIn):
        try:
            c = auth.decode(b.mfa_token, challenge_key(secret))
        except ValueError:
            raise HTTPException(401, "Your sign-in took too long. Enter your password again.")
        if c.get("purpose") != "mfa" or not c.get("sub"):
            raise HTTPException(401, "Your sign-in took too long. Enter your password again.")
        key = c["sub"]
        count, start = failures.get(key, (0, clock()))
        if clock() - start > WINDOW_S:
            count, start = 0, clock()
        if count >= MAX_FAILURES:
            raise HTTPException(429, "Too many wrong attempts. Wait a few minutes and try again.")
        user = user_store.lookup(key)
        ok = False
        if user is not None and not user.disabled and user.mfa_enabled and user.mfa_secret:
            if b.code.strip():
                step = mfa.match_step(mfa.unseal(user.mfa_secret), b.code, user.mfa_last_step)
                ok = step is not None and user_store.mfa_mark_step(key, step)
            elif (rc := mfa.normalise_recovery(b.recovery_code)):
                hit = next((h for h in user.mfa_recovery if users.verify_password(rc, h)), None)
                ok = hit is not None and user_store.mfa_use_recovery(key, hit)
        if not ok:
            failures[key] = (count + 1, start)
            raise HTTPException(401, "That code did not work. Check the time on your phone and try the newest code.")
        failures.pop(key, None)
        return session({**c, "tenant_id": user.tenant_id, "role": user.role, "name": user.display_name, "mfa": True})

    def account(authorization: str) -> tuple[dict, "users.User"]:
        try:
            c = auth.decode(authorization.removeprefix("Bearer ").strip(), secret)
        except ValueError:
            raise HTTPException(401, "invalid or missing token")
        user = user_store.lookup(c["sub"]) if c.get("sub") else None
        if user is None or user.disabled or user.tenant_id != c["tenant_id"]:
            raise HTTPException(403, "Two-step sign-in is only for personal accounts, not the shared demo.")
        if not mfa.configured():
            raise HTTPException(503, "Two-step sign-in is not set up on this server. Ask your administrator.")
        return c, user

    @app.get("/api/v1/auth/mfa", tags=["auth"])
    def mfa_status(authorization: str = Header(default="")):
        c, user = account(authorization)
        return {"enabled": user.mfa_enabled, "required": mfa_required() and user.role in MFA_ROLES, "recovery_left": len(user.mfa_recovery)}

    @app.post("/api/v1/auth/mfa/enroll", tags=["auth"])
    def mfa_enroll(authorization: str = Header(default="")):
        """Start enrolment: returns a new secret to add to an authenticator app. Nothing changes until /confirm."""
        c, user = account(authorization)
        if user.mfa_enabled:
            raise HTTPException(409, "Two-step sign-in is already on.")
        secret_b32 = mfa.new_secret()
        if not user_store.mfa_begin(c["sub"], mfa.seal(secret_b32)):
            raise HTTPException(409, "Two-step sign-in is already on.")
        return {"secret": secret_b32, "otpauth_uri": mfa.otpauth_uri(secret_b32, c["sub"])}

    @app.post("/api/v1/auth/mfa/confirm", tags=["auth"])
    def mfa_confirm(b: CodeIn, authorization: str = Header(default="")):
        """Finish enrolment with one code from the app. Returns the recovery codes once; only their hashes are kept."""
        c, user = account(authorization)
        if user.mfa_enabled or not user.mfa_secret:
            raise HTTPException(409, "Start again: open the set-up step first.")
        step = mfa.match_step(mfa.unseal(user.mfa_secret), b.code)
        if step is None:
            raise HTTPException(400, "That code did not match. Check the time on your phone and try the newest code.")
        codes = mfa.recovery_codes()
        if not user_store.mfa_enable(c["sub"], step, [users.hash_password(x) for x in codes]):
            raise HTTPException(409, "Start again: open the set-up step first.")
        return {"recovery_codes": codes, **session({**c, "mfa": True}, fresh=True)}

    @app.post("/api/v1/auth/mfa/disable", tags=["auth"])
    def mfa_disable(b: CodeIn, authorization: str = Header(default="")):
        c, user = account(authorization)
        if mfa_required() and user.role in MFA_ROLES:
            raise HTTPException(403, "Two-step sign-in is required for your role on this server.")
        if not user.mfa_enabled or not user.mfa_secret:
            raise HTTPException(409, "Two-step sign-in is already off.")
        step = mfa.match_step(mfa.unseal(user.mfa_secret), b.code, user.mfa_last_step)
        if step is None or not user_store.mfa_mark_step(c["sub"], step):
            raise HTTPException(400, "That code did not match. Check the time on your phone and try the newest code.")
        user_store.mfa_clear(c["sub"], user.role, "MFA_DISABLED")
        return {"enabled": False}
