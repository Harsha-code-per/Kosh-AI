"""Time-based one-time codes (RFC 6238: SHA-1, 6 digits, 30 s) as a second sign-in factor for admin-created accounts.

Secrets are stored encrypted (Fernet, key from TAXSETU_MFA_KEY). Recovery codes are stored as scrypt hashes and work once.
A used time step is remembered per account, so the same code can never be replayed.
"""
import base64
import hashlib
import hmac
import os
import secrets
import struct
import time
from urllib.parse import quote

STEP_S, DIGITS, WINDOW = 30, 6, 1          # accept the previous, current and next 30-second step (clock drift)
RECOVERY_COUNT = 8
ISSUER = "Kosh AI"
_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"   # no 0/o, 1/l/i: easy to read back from paper


class NotConfigured(RuntimeError):
    """TAXSETU_MFA_KEY is missing or too short, so secrets cannot be stored safely."""


def new_secret() -> str:
    return base64.b32encode(os.urandom(20)).decode().rstrip("=")


def _key(secret_b32: str) -> bytes:
    return base64.b32decode(secret_b32 + "=" * (-len(secret_b32) % 8), casefold=True)


def code_at(secret_b32: str, step: int) -> str:
    digest = hmac.new(_key(secret_b32), struct.pack(">Q", step), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    value = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(value % 10 ** DIGITS).zfill(DIGITS)


def current_step(now: float | None = None) -> int:
    return int((time.time() if now is None else now) // STEP_S)


def match_step(secret_b32: str, code: str, last_step: int = 0, now: float | None = None) -> int | None:
    """The time step this code belongs to, if it is valid now and newer than the last step used; else None."""
    code = "".join(code.split())
    if len(code) != DIGITS or not code.isdigit():
        return None
    here = current_step(now)
    found = None
    for step in range(here - WINDOW, here + WINDOW + 1):          # check every candidate: constant work whatever matches
        if hmac.compare_digest(code_at(secret_b32, step), code) and step > last_step:
            found = step
    return found


def otpauth_uri(secret_b32: str, username: str) -> str:
    label = quote(f"{ISSUER}:{username}")
    return f"otpauth://totp/{label}?secret={secret_b32}&issuer={quote(ISSUER)}&algorithm=SHA1&digits={DIGITS}&period={STEP_S}"


def recovery_codes() -> list[str]:
    return ["-".join("".join(secrets.choice(_ALPHABET) for _ in range(4)) for _ in range(2)) for _ in range(RECOVERY_COUNT)]


def normalise_recovery(code: str) -> str:
    raw = "".join(ch for ch in code.lower() if ch.isalnum())
    return f"{raw[:4]}-{raw[4:]}" if len(raw) == 8 else ""


def _fernet():
    from cryptography.fernet import Fernet
    raw = os.environ.get("TAXSETU_MFA_KEY", "").strip()
    if len(raw) < 32:
        raise NotConfigured("TAXSETU_MFA_KEY must be set (32+ characters) to use two-step sign-in")
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(raw.encode()).digest()))


def configured() -> bool:
    try:
        _fernet()
        return True
    except NotConfigured:
        return False


def seal(secret_b32: str) -> str:
    return _fernet().encrypt(secret_b32.encode()).decode()


def unseal(token: str) -> str:
    return _fernet().decrypt(token.encode()).decode()
