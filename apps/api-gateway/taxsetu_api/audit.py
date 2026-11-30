"""Append-only, SHA-256 hash-chained audit log (NFR-007)."""
import hashlib
import json
import time

GENESIS = "0" * 64


def canonical(body: dict) -> str:
    return json.dumps(body, sort_keys=True, default=str)


def h(prev: str, text: str) -> str:
    return hashlib.sha256((prev + text).encode()).hexdigest()


def _h(prev: str, body: dict) -> str:
    return h(prev, canonical(body))


class AuditLog:
    def __init__(self):
        self._events: list[dict] = []

    def append(self, tenant_id: str, actor_role: str, action: str, **data) -> dict:
        prev = self._events[-1]["event_hash"] if self._events else GENESIS
        body = {"tenant_id": tenant_id, "actor_role": actor_role, "action": action, "ts": time.time(), **data}
        ev = {**body, "prev_event_hash": prev, "event_hash": _h(prev, body)}
        self._events.append(ev)
        return ev

    def events(self, tenant_id: str | None = None) -> list[dict]:
        return [dict(e) for e in self._events if tenant_id in (None, e["tenant_id"])]

    def verification(self, tenant_id: str | None = None, *, include_events: bool = False) -> dict:
        entries = self.events()
        visible = [e for e in entries if tenant_id in (None, e["tenant_id"])]
        prev, visible_index = GENESIS, 0
        result = {"valid": True, "entries": len(visible), "first_bad_index": None}
        for e in entries:
            body = {k: v for k, v in e.items() if k not in ("prev_event_hash", "event_hash")}
            owned = tenant_id in (None, e["tenant_id"])
            if e.get("prev_event_hash") != prev or e.get("event_hash") != _h(prev, body):
                # The memory chain is global. Keep the break's location private if it belongs to another tenant.
                result.update(valid=False, first_bad_index=visible_index if owned else None)
                break
            prev = e["event_hash"]
            visible_index += owned
        if include_events:
            result["events"] = visible
        return result

    def verify(self, tenant_id: str | None = None) -> bool:
        return self.verification(tenant_id)["valid"]
