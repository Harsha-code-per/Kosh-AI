"""Password verification and admin-created accounts."""
import base64
import hashlib
import hmac
import os
import uuid
from dataclasses import dataclass, field
from threading import Lock
from typing import Literal

from pydantic import BaseModel, Field, SecretStr

USERNAME_PATTERN = r"^[a-z0-9._-]{3,40}$"
SCRYPT_PARAMS = "scrypt$16384$8$1"
DUMMY_HASH = (
    SCRYPT_PARAMS + "$AAAAAAAAAAAAAAAAAAAAAA==$"
    "qvz1XkWUdv9r5vB2UucTp/UVJ5rkQ51uGEZfRdILG7PwW8Jyxy1qrioz00iZus9HPhYatQicQZQCt7mjX9WXtw=="
)


def _derive(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    return f"{SCRYPT_PARAMS}${base64.b64encode(salt).decode()}${base64.b64encode(_derive(password, salt)).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        params, salt_b64, hash_b64 = stored.rsplit("$", 2)
        salt = base64.b64decode(salt_b64, validate=True)
        digest = base64.b64decode(hash_b64, validate=True)
    except ValueError:
        return False
    return params == SCRYPT_PARAMS and len(salt) == 16 and len(digest) == 64 and hmac.compare_digest(_derive(password, salt), digest)


class UserIn(BaseModel):
    tenant_id: uuid.UUID
    username: str = Field(pattern=USERNAME_PATTERN)
    password: SecretStr = Field(min_length=10, max_length=128)
    display_name: str = Field(min_length=1, pattern=r"^[^\x00]+$")
    role: Literal["OWNER", "CLERK", "CA"]


@dataclass
class User:
    user_id: str
    tenant_id: str
    display_name: str
    role: str
    password_hash: str = field(repr=False)
    disabled: bool = False
    mfa_secret: str | None = field(default=None, repr=False)      # Fernet-sealed TOTP secret; set at enrolment, live once mfa_enabled
    mfa_enabled: bool = False
    mfa_last_step: int = 0
    mfa_recovery: list[str] = field(default_factory=list, repr=False)   # scrypt hashes of unused recovery codes


class MemoryUsers:
    def __init__(self, audit):
        self._users: dict[str, User] = {}
        self._lock = Lock()
        self.audit = audit

    def lookup(self, username: str) -> User | None:
        return self._users.get(username.lower())

    def create(self, tenant_id: str, username: str, display_name: str, role: str, password_hash: str) -> str | None:
        with self._lock:
            if self.lookup(username) is not None:
                return None
            user_id = str(uuid.uuid4())
            self.audit.append(tenant_id, "ADMIN", "USER_CREATED", user_id=user_id, username=username, role=role)
            self._users[username.lower()] = User(user_id, tenant_id, display_name, role, password_hash)
        return user_id

    # Two-step sign-in. Each change is one locked compare-and-set, as the Postgres functions are.
    def mfa_begin(self, username: str, sealed: str) -> bool:
        with self._lock:
            u = self.lookup(username)
            if u is None or u.mfa_enabled:
                return False
            u.mfa_secret = sealed
            return True

    def mfa_enable(self, username: str, step: int, recovery_hashes: list[str]) -> bool:
        with self._lock:
            u = self.lookup(username)
            if u is None or u.mfa_enabled or not u.mfa_secret:
                return False
            u.mfa_enabled, u.mfa_last_step, u.mfa_recovery = True, step, list(recovery_hashes)
            self.audit.append(u.tenant_id, u.role, "MFA_ENROLLED", user_id=u.user_id)
            return True

    def mfa_clear(self, username: str, actor: str, action: str) -> bool:
        with self._lock:
            u = self.lookup(username)
            if u is None:
                return False
            u.mfa_secret, u.mfa_enabled, u.mfa_last_step, u.mfa_recovery = None, False, 0, []
            self.audit.append(u.tenant_id, actor or u.role, action, user_id=u.user_id)
            return True

    def mfa_mark_step(self, username: str, step: int) -> bool:
        with self._lock:
            u = self.lookup(username)
            if u is None or not u.mfa_enabled or step <= u.mfa_last_step:
                return False
            u.mfa_last_step = step
            return True

    def mfa_use_recovery(self, username: str, code_hash: str) -> bool:
        with self._lock:
            u = self.lookup(username)
            if u is None or not u.mfa_enabled or code_hash not in u.mfa_recovery:
                return False
            u.mfa_recovery.remove(code_hash)
            self.audit.append(u.tenant_id, u.role, "MFA_RECOVERY_USED", user_id=u.user_id, remaining=len(u.mfa_recovery))
            return True


class PgUsers:
    def __init__(self, pg, audit):
        self.pg = pg
        self.audit = audit

    def lookup(self, username: str) -> User | None:
        with self.pg.tx(None) as c:
            row = c.execute("SELECT user_id::text, tenant_id::text, display_name, role, password_hash, disabled,"
                            " mfa_secret, mfa_enabled, mfa_last_step, mfa_recovery"
                            " FROM public.auth_lookup_user(%s)", (username,)).fetchone()
        if not row:
            return None
        *base, secret, enabled, last_step, recovery = row
        return User(*base, mfa_secret=secret, mfa_enabled=bool(enabled), mfa_last_step=int(last_step or 0), mfa_recovery=list(recovery or []))

    def create(self, tenant_id: str, username: str, display_name: str, role: str, password_hash: str) -> str | None:
        with self.pg.tx(tenant_id) as c:
            user_id, = c.execute("SELECT public.auth_create_user(%s,%s,%s,%s,%s)::text",
                                 (tenant_id, username, display_name, role, password_hash)).fetchone()
            if user_id is not None:
                self.audit.append(tenant_id, "ADMIN", "USER_CREATED", conn=c, user_id=user_id, username=username, role=role)
        return user_id

    def _mfa(self, sql: str, username: str, *args, audit: tuple | None = None) -> bool:
        user = self.lookup(username)
        if user is None:
            return False
        with self.pg.tx(user.tenant_id) as c:
            ok, = c.execute(sql, (username, *args)).fetchone()
            if ok and audit is not None:
                actor, action, extra = audit
                self.audit.append(user.tenant_id, actor or user.role, action, conn=c, user_id=user.user_id, **extra)
        return bool(ok)

    def mfa_begin(self, username: str, sealed: str) -> bool:
        return self._mfa("SELECT public.auth_mfa_begin(%s, %s)", username, sealed)

    def mfa_enable(self, username: str, step: int, recovery_hashes: list[str]) -> bool:
        return self._mfa("SELECT public.auth_mfa_enable(%s, %s, %s)", username, step, recovery_hashes,
                         audit=(None, "MFA_ENROLLED", {}))

    def mfa_clear(self, username: str, actor: str, action: str) -> bool:
        return self._mfa("SELECT public.auth_mfa_clear(%s)", username, audit=(actor, action, {}))

    def mfa_mark_step(self, username: str, step: int) -> bool:
        return self._mfa("SELECT public.auth_mfa_mark_step(%s, %s)", username, step)

    def mfa_use_recovery(self, username: str, code_hash: str) -> bool:
        return self._mfa("SELECT public.auth_mfa_use_recovery(%s, %s)", username, code_hash,
                         audit=(None, "MFA_RECOVERY_USED", {}))
