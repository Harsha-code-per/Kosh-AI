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


class PgUsers:
    def __init__(self, pg, audit):
        self.pg = pg
        self.audit = audit

    def lookup(self, username: str) -> User | None:
        with self.pg.tx(None) as c:
            row = c.execute("SELECT user_id::text, tenant_id::text, display_name, role, password_hash, disabled"
                            " FROM public.auth_lookup_user(%s)", (username,)).fetchone()
        return User(*row) if row else None

    def create(self, tenant_id: str, username: str, display_name: str, role: str, password_hash: str) -> str | None:
        with self.pg.tx(tenant_id) as c:
            user_id, = c.execute("SELECT public.auth_create_user(%s,%s,%s,%s,%s)::text",
                                 (tenant_id, username, display_name, role, password_hash)).fetchone()
            if user_id is not None:
                self.audit.append(tenant_id, "ADMIN", "USER_CREATED", conn=c, user_id=user_id, username=username, role=role)
        return user_id
