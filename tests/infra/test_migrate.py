"""Unit tests for scripts/migrate.py using an in-memory fake Postgres connection."""
from __future__ import annotations

import importlib.util
import sys
from contextlib import contextmanager
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
MIGRATE_PATH = REPO_ROOT / "scripts" / "migrate.py"

_spec = importlib.util.spec_from_file_location("taxsetu_migrate", MIGRATE_PATH)
assert _spec and _spec.loader
migrate = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = migrate
_spec.loader.exec_module(migrate)


class FakeUndefinedTable(Exception):
    sqlstate = "42P01"


class FakeResult:
    def __init__(self, rows=()):
        self._rows = list(rows)

    def fetchall(self):
        return list(self._rows)


class FakeConnection:
    """In-memory fake psycopg connection supporting transactions, rollback, and SQL failure injection."""

    def __init__(self, *, table_exists: bool = False, applied: dict[str, tuple[str, str]] | None = None, fail_on: str | None = None):
        self.autocommit = True
        self.table_exists = table_exists
        self.schema_migrations: dict[str, tuple[str, str]] = dict(applied or {})
        self.applied_sql: list[str] = []
        self.executed_queries: list[str] = []
        self.fail_on = fail_on
        self.closed = False

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        self.closed = True
        return False

    @contextmanager
    def transaction(self):
        snapshot = (self.table_exists, dict(self.schema_migrations), list(self.applied_sql))
        try:
            yield self
        except Exception:
            self.table_exists, self.schema_migrations, self.applied_sql = snapshot
            raise

    def execute(self, sql: str, params=None):
        self.executed_queries.append(sql)
        normalized = " ".join(sql.split())
        if normalized.startswith("CREATE TABLE IF NOT EXISTS schema_migrations"):
            self.table_exists = True
            return FakeResult()
        if normalized.startswith("SELECT filename, checksum, applied_at FROM schema_migrations"):
            if not self.table_exists:
                raise FakeUndefinedTable('relation "schema_migrations" does not exist')
            rows = [(name, chk, ts) for name, (chk, ts) in sorted(self.schema_migrations.items())]
            return FakeResult(rows)
        if normalized.startswith("INSERT INTO schema_migrations"):
            filename, checksum = params
            if not self.table_exists:
                raise FakeUndefinedTable('relation "schema_migrations" does not exist')
            self.schema_migrations[filename] = (checksum, "2026-11-30T00:00:00Z")
            return FakeResult()
        self.applied_sql.append(sql)
        if self.fail_on and self.fail_on in sql:
            raise RuntimeError(f"boom on {self.fail_on}")
        return FakeResult()


def _write_sql(directory: Path, files: dict[str, str]) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        (directory / name).write_text(content, encoding="utf-8")
    return directory


def test_lists_sql_files_in_lexical_order_and_ignores_non_sql(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0010_later.sql": "SELECT 10;",
            "0002_second.sql": "SELECT 2;",
            "0001_first.sql": "SELECT 1;",
            "README.md": "ignore me",
        },
    )
    loaded = migrate.load_migrations(mdir)
    assert [m.filename for m in loaded] == ["0001_first.sql", "0002_second.sql", "0010_later.sql"]


def test_checksum_normalizes_crlf_and_detects_edits(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0001_a.sql": "CREATE TABLE a (id int);\r\n",
            "0002_b.sql": "CREATE TABLE b (id int);\n",
        },
    )
    assert migrate.compute_checksum("SELECT 1;\r\n") == migrate.compute_checksum("SELECT 1;\n")

    migrations = migrate.load_migrations(mdir)
    applied = {"0001_a.sql": migrations[0].checksum}
    plan = migrate.plan_migrations(migrations, applied)
    assert [m.filename for m in plan.already_applied] == ["0001_a.sql"]
    assert [m.filename for m in plan.pending] == ["0002_b.sql"]

    (mdir / "0001_a.sql").write_text("CREATE TABLE a (id bigint);\n", encoding="utf-8")
    edited = migrate.load_migrations(mdir)
    with pytest.raises(migrate.ChecksumMismatchError, match="0001_a.sql"):
        migrate.plan_migrations(edited, applied)


def test_strip_transaction_wrappers_handles_outer_begin_commit_only():
    wrapped = "-- header\nBEGIN;\nCREATE TABLE t (x int);\nCOMMIT;\n-- tail\n"
    stripped = migrate.strip_transaction_wrappers(wrapped)
    assert "BEGIN;" not in stripped and "COMMIT;" not in stripped
    assert "CREATE TABLE t (x int);" in stripped
    assert "-- header" in stripped and "-- tail" in stripped

    do_block = "DO $$ BEGIN IF true THEN RAISE NOTICE 'BEGIN; COMMIT;'; END IF; END $$;"
    assert migrate.strip_transaction_wrappers(do_block) == do_block

    commented = "-- BEGIN;\nSELECT 'COMMIT;';\n/* COMMIT; */"
    assert migrate.strip_transaction_wrappers(commented) == commented

    only_tx = "BEGIN; COMMIT;"
    assert not migrate.has_executable_sql(migrate.strip_transaction_wrappers(only_tx))


def test_real_repo_migrations_strip_cleanly():
    migrations = migrate.load_migrations()
    names = [m.filename for m in migrations]
    assert names[0] == "0001_core.sql" and "0008_users.sql" in names
    assert names == sorted(names)

    core = next(m for m in migrations if m.filename == "0001_core.sql")
    assert "DO $$ BEGIN" in migrate.strip_transaction_wrappers(core.sql)

    users = next(m for m in migrations if m.filename == "0008_users.sql")
    users_stripped = migrate.strip_transaction_wrappers(users.sql)
    assert not users_stripped.lstrip().upper().startswith("BEGIN;")
    assert "COMMIT;" not in users_stripped
    assert "CREATE TABLE IF NOT EXISTS public.app_users" in users_stripped
    assert "CREATE OR REPLACE FUNCTION public.auth_lookup_user" in users_stripped


def test_apply_runs_pending_once_and_strips_begin_commit(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0001_init.sql": "CREATE TABLE one (id int);",
            "0002_users.sql": "-- users\nBEGIN;\nCREATE TABLE two (id int);\nCOMMIT;\n",
        },
    )
    conn = FakeConnection()
    plan, _ = migrate.run_migrations(conn, mdir)
    assert [m.filename for m in plan.pending] == ["0001_init.sql", "0002_users.sql"]
    assert len(conn.applied_sql) == 2
    assert "BEGIN;" not in conn.applied_sql[1] and "COMMIT;" not in conn.applied_sql[1]
    assert "CREATE TABLE two (id int);" in conn.applied_sql[1]
    assert set(conn.schema_migrations) == {"0001_init.sql", "0002_users.sql"}

    # Running again skips already applied migrations.
    conn.executed_queries.clear()
    plan2, _ = migrate.run_migrations(conn, mdir)
    assert plan2.pending == ()
    assert len(plan2.already_applied) == 2
    assert len(conn.applied_sql) == 2


def test_baseline_marks_up_to_target_without_executing_sql(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0001_core.sql": "CREATE TABLE t1 (id int);",
            "0002_users.sql": "BEGIN; CREATE TABLE t2 (id int); COMMIT;",
            "0003_extra.sql": "CREATE TABLE t3 (id int);",
        },
    )
    conn = FakeConnection()
    plan, _ = migrate.run_migrations(conn, mdir, baseline="0002_users.sql")
    assert [m.filename for m in plan.to_baseline] == ["0001_core.sql", "0002_users.sql"]
    assert [m.filename for m in plan.skipped_after_baseline] == ["0003_extra.sql"]
    assert conn.applied_sql == []
    assert set(conn.schema_migrations) == {"0001_core.sql", "0002_users.sql"}

    # Applying afterwards runs only 0003_extra.sql.
    plan_after, _ = migrate.run_migrations(conn, mdir)
    assert [m.filename for m in plan_after.pending] == ["0003_extra.sql"]
    assert conn.applied_sql == ["CREATE TABLE t3 (id int);"]
    assert set(conn.schema_migrations) == {"0001_core.sql", "0002_users.sql", "0003_extra.sql"}


def test_baseline_rejects_unknown_filename(tmp_path):
    mdir = _write_sql(tmp_path, {"0001_core.sql": "SELECT 1;"})
    conn = FakeConnection()
    with pytest.raises(migrate.MigrationError, match="not found"):
        migrate.run_migrations(conn, mdir, baseline="9999_missing.sql")
    assert conn.schema_migrations == {}


def test_dry_run_does_not_execute_sql_or_create_table(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0001_core.sql": "CREATE TABLE t1 (id int);",
            "0002_next.sql": "CREATE TABLE t2 (id int);",
        },
    )
    fresh_conn = FakeConnection(table_exists=False)
    plan, _ = migrate.run_migrations(fresh_conn, mdir, dry_run=True)
    assert [m.filename for m in plan.pending] == ["0001_core.sql", "0002_next.sql"]
    assert fresh_conn.table_exists is False
    assert fresh_conn.applied_sql == []
    assert fresh_conn.schema_migrations == {}
    assert not any("CREATE TABLE" in q or "INSERT" in q for q in fresh_conn.executed_queries)

    existing_conn = FakeConnection(
        table_exists=True,
        applied={"0001_core.sql": (migrate.compute_checksum("CREATE TABLE t1 (id int);"), "2026-11-29")},
    )
    plan2, _ = migrate.run_migrations(existing_conn, mdir, dry_run=True)
    assert [m.filename for m in plan2.pending] == ["0002_next.sql"]
    assert existing_conn.applied_sql == []
    assert set(existing_conn.schema_migrations) == {"0001_core.sql"}


def test_failure_rolls_back_and_records_nothing_for_failed_migration(tmp_path):
    mdir = _write_sql(
        tmp_path,
        {
            "0001_ok.sql": "CREATE TABLE ok (id int);",
            "0002_bad.sql": "CREATE TABLE bad (id int); FAIL_HERE;",
        },
    )
    conn = FakeConnection(fail_on="FAIL_HERE")
    with pytest.raises(RuntimeError, match="FAIL_HERE"):
        migrate.run_migrations(conn, mdir)

    assert conn.applied_sql == ["CREATE TABLE ok (id int);"]
    assert set(conn.schema_migrations) == {"0001_ok.sql"}
    assert "0002_bad.sql" not in conn.schema_migrations


def test_cli_status_baseline_dry_run_and_secret_safety(tmp_path, capsys):
    mdir = _write_sql(tmp_path, {"0001_a.sql": "SELECT 1;", "0002_b.sql": "SELECT 2;"})
    conn = FakeConnection()
    secret_url = "postgresql://neondb_owner:super-secret-password@ep-example.neon.tech/neondb"

    rc = migrate.main(
        ["--migrations-dir", str(mdir), "--dry-run"],
        connect_fn=lambda url: conn if url == secret_url else pytest.fail("unexpected URL"),
        environ={"DATABASE_URL_UNPOOLED": secret_url, "DATABASE_URL": "postgresql://pooled/db"},
    )
    assert rc == 0
    out = capsys.readouterr().out
    assert "0001_a.sql" in out and "0002_b.sql" in out
    assert "super-secret-password" not in out

    rc_base = migrate.main(
        ["--migrations-dir", str(mdir), "--baseline", "0001_a.sql"],
        connect_fn=lambda url: conn,
        environ={"DATABASE_URL": secret_url},
    )
    assert rc_base == 0
    assert "Baselined 1 migration(s) up to 0001_a.sql" in capsys.readouterr().out

    rc_status = migrate.main(
        ["--migrations-dir", str(mdir), "--status"],
        connect_fn=lambda url: conn,
        environ={"DATABASE_URL": secret_url},
    )
    assert rc_status == 0
    status_out = capsys.readouterr().out
    assert "APPLIED  0001_a.sql" in status_out and "PENDING  0002_b.sql" in status_out

    rc_missing = migrate.main(["--migrations-dir", str(mdir)], environ={})
    assert rc_missing == 1
    assert "DATABASE_URL_UNPOOLED" in capsys.readouterr().err

    (mdir / "0001_a.sql").write_text("SELECT 99;", encoding="utf-8")
    rc_mismatch = migrate.main(
        ["--migrations-dir", str(mdir), "--dry-run"],
        connect_fn=lambda url: conn,
        environ={"DATABASE_URL_UNPOOLED": secret_url},
    )
    assert rc_mismatch == 1
    assert "Checksum mismatch" in capsys.readouterr().err


def test_connection_failure_never_leaks_database_url(tmp_path, monkeypatch, capsys):
    mdir = _write_sql(tmp_path, {"0001_a.sql": "SELECT 1;"})
    secret_url = "postgresql://neondb_owner:super-secret-password@ep-example.neon.tech/neondb"

    class BrokenPsycopg:
        @staticmethod
        def connect(url, **_kwargs):
            raise RuntimeError(f"connection to {url} failed")

    monkeypatch.setitem(sys.modules, "psycopg", BrokenPsycopg)
    rc = migrate.main(
        ["--migrations-dir", str(mdir)],
        environ={"DATABASE_URL_UNPOOLED": secret_url},
    )
    assert rc == 1
    err = capsys.readouterr().err
    assert "Could not connect to Postgres (RuntimeError)" in err
    assert "super-secret-password" not in err and secret_url not in err
