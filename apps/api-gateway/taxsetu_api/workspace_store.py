"""Tenant-scoped workspace documents with a per-kind quota."""
import json
from datetime import datetime, timezone
from threading import Lock

DOC_LIMIT = 100
_METADATA = "doc_id, updated_at, size_bytes"


def _metadata(doc_id, updated_at, size_bytes):
    return {"doc_id": doc_id, "updated_at": updated_at.isoformat(), "size_bytes": size_bytes}


class MemoryWorkspace:
    def __init__(self, audit):
        self.audit = audit
        self._docs = {}
        self._lock = Lock()

    def list(self, tenant, kind):
        with self._lock:
            rows = [row[:3] for key, row in reversed(self._docs.items()) if key[:2] == (tenant, kind)]
        rows.sort(key=lambda row: row[1], reverse=True)
        return [_metadata(*row) for row in rows[:DOC_LIMIT]]

    def get(self, tenant, kind, doc_id):
        with self._lock:
            row = self._docs.get((tenant, kind, doc_id))
        if row is None:
            return None
        return {"doc_id": doc_id, "kind": kind, "updated_at": row[1].isoformat(), "data": json.loads(row[3])}

    def save(self, tenant, kind, doc_id, payload, role, updated_by):
        key = (tenant, kind, doc_id)
        with self._lock:
            if key not in self._docs and sum(k[:2] == (tenant, kind) for k in self._docs) >= DOC_LIMIT:
                return None
            row = (doc_id, datetime.now(timezone.utc), len(payload))
            self.audit.append(tenant, role, "WORKSPACE_DOC_SAVED", kind=kind, doc_id=doc_id)
            # Writes can share a clock tick, so keep insertion order as the tie-breaker.
            self._docs.pop(key, None)
            self._docs[key] = (*row, payload)
        return _metadata(*row)

    def delete(self, tenant, kind, doc_id, role):
        with self._lock:
            self.audit.append(tenant, role, "WORKSPACE_DOC_DELETED", kind=kind, doc_id=doc_id)
            self._docs.pop((tenant, kind, doc_id), None)


class PgWorkspace:
    def __init__(self, pg, audit):
        self.pg = pg
        self.audit = audit

    def list(self, tenant, kind):
        with self.pg.tx(tenant) as c:
            rows = c.execute(
                f"SELECT {_METADATA} FROM workspace_docs WHERE kind = %s ORDER BY updated_at DESC LIMIT %s",
                (kind, DOC_LIMIT),
            ).fetchall()
        return [_metadata(*row) for row in rows]

    def get(self, tenant, kind, doc_id):
        with self.pg.tx(tenant) as c:
            row = c.execute(
                "SELECT updated_at, data FROM workspace_docs WHERE kind = %s AND doc_id = %s", (kind, doc_id)
            ).fetchone()
        if row is None:
            return None
        return {"doc_id": doc_id, "kind": kind, "updated_at": row[0].isoformat(), "data": row[1]}

    @staticmethod
    def _lock_kind(conn, tenant, kind):
        # A transaction-scoped lock also protects the quota when the kind has no rows yet.
        conn.execute("SELECT pg_advisory_xact_lock(hashtext(%s::uuid::text), hashtext(%s))", (tenant, kind))

    def save(self, tenant, kind, doc_id, payload, role, updated_by):
        with self.pg.tx(tenant) as c:
            self._lock_kind(c, tenant, kind)
            row = c.execute(
                f"""
                INSERT INTO workspace_docs (tenant_id, kind, doc_id, data, size_bytes, updated_by, updated_at)
                SELECT %s::uuid, %s, %s, %s::jsonb, %s, %s, clock_timestamp()
                WHERE (SELECT count(*) FROM workspace_docs WHERE kind = %s) < %s
                   OR EXISTS (SELECT 1 FROM workspace_docs WHERE kind = %s AND doc_id = %s)
                ON CONFLICT (tenant_id, kind, doc_id) DO UPDATE SET
                  data = EXCLUDED.data, size_bytes = EXCLUDED.size_bytes,
                  updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
                RETURNING {_METADATA}
                """,
                (tenant, kind, doc_id, payload.decode(), len(payload), updated_by, kind, DOC_LIMIT, kind, doc_id),
            ).fetchone()
            if row is None:
                return None
            self.audit.append(tenant, role, "WORKSPACE_DOC_SAVED", conn=c, kind=kind, doc_id=doc_id)
        return _metadata(*row)

    def delete(self, tenant, kind, doc_id, role):
        with self.pg.tx(tenant) as c:
            self._lock_kind(c, tenant, kind)
            c.execute("DELETE FROM workspace_docs WHERE kind = %s AND doc_id = %s", (kind, doc_id))
            self.audit.append(tenant, role, "WORKSPACE_DOC_DELETED", conn=c, kind=kind, doc_id=doc_id)
