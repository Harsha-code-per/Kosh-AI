"""Ordered, checksum-verified Postgres migration runner for infra/migrations/*.sql.

Uses stdlib + psycopg (owner URL from DATABASE_URL_UNPOOLED or DATABASE_URL; never printed).
Supports --dry-run, --baseline <filename>, and --status.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

DEFAULT_MIGRATIONS_DIR = Path(__file__).resolve().parents[1] / "infra" / "migrations"

CREATE_SCHEMA_MIGRATIONS_SQL = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    filename text PRIMARY KEY,
    applied_at timestamptz DEFAULT now(),
    checksum text
)
""".strip()

SELECT_APPLIED_SQL = "SELECT filename, checksum, applied_at FROM schema_migrations ORDER BY filename"
INSERT_MIGRATION_SQL = "INSERT INTO schema_migrations (filename, checksum) VALUES (%s, %s)"

_DOLLAR_TAG_RE = re.compile(r"\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$")
_BEGIN_RE = re.compile(r"BEGIN(?:\s+(?:TRANSACTION|WORK))?", re.IGNORECASE)
_COMMIT_RE = re.compile(r"COMMIT(?:\s+(?:TRANSACTION|WORK))?", re.IGNORECASE)


class MigrationError(RuntimeError):
    """Base error for migration planning and execution."""


class ChecksumMismatchError(MigrationError):
    """Raised when an already-applied migration file changed on disk."""


@dataclass(frozen=True)
class MigrationFile:
    filename: str
    path: Path
    sql: str
    checksum: str


@dataclass(frozen=True)
class _SqlStatement:
    code: str
    start: int
    end: int
    has_semicolon: bool


@dataclass(frozen=True)
class MigrationPlan:
    migrations: tuple[MigrationFile, ...]
    already_applied: tuple[MigrationFile, ...]
    to_baseline: tuple[MigrationFile, ...]
    pending: tuple[MigrationFile, ...]
    skipped_after_baseline: tuple[MigrationFile, ...]
    orphaned_applied: tuple[str, ...]


def normalize_sql(sql_text: str) -> str:
    """Normalize line endings so Windows and Linux checkouts produce identical checksums."""
    return sql_text.replace("\r\n", "\n").replace("\r", "\n")


def compute_checksum(sql_text: str) -> str:
    """Return the SHA-256 hex digest of line-ending-normalized SQL text."""
    return hashlib.sha256(normalize_sql(sql_text).encode("utf-8")).hexdigest()


def list_migration_files(migrations_dir: Path = DEFAULT_MIGRATIONS_DIR) -> list[Path]:
    """List *.sql migration files directly inside migrations_dir in lexical filename order."""
    if not migrations_dir.is_dir():
        raise MigrationError(f"Migrations directory does not exist: {migrations_dir}")
    return sorted(
        (path for path in migrations_dir.iterdir() if path.is_file() and path.suffix == ".sql"),
        key=lambda path: path.name,
    )


def load_migrations(migrations_dir: Path = DEFAULT_MIGRATIONS_DIR) -> list[MigrationFile]:
    """Read and checksum all *.sql migrations in lexical filename order."""
    items: list[MigrationFile] = []
    for path in list_migration_files(migrations_dir):
        sql = normalize_sql(path.read_text(encoding="utf-8"))
        items.append(
            MigrationFile(
                filename=path.name,
                path=path,
                sql=sql,
                checksum=compute_checksum(sql),
            )
        )
    return items


def _scan_sql_statements(sql: str) -> list[_SqlStatement]:
    """Scan top-level SQL statements without splitting inside comments, quotes, or $$ blocks."""
    statements: list[_SqlStatement] = []
    n = len(sql)
    i = 0
    stmt_start: int | None = None
    buf: list[str] = []

    def finish(end: int, has_semicolon: bool) -> None:
        nonlocal stmt_start, buf
        if stmt_start is not None:
            code = " ".join("".join(buf).split())
            if code:
                statements.append(_SqlStatement(code=code, start=stmt_start, end=end, has_semicolon=has_semicolon))
        stmt_start = None
        buf = []

    while i < n:
        ch = sql[i]

        if ch.isspace():
            if stmt_start is not None:
                buf.append(" ")
            i += 1
            continue

        if ch == "-" and i + 1 < n and sql[i + 1] == "-":
            nl = sql.find("\n", i + 2)
            i = n if nl == -1 else nl + 1
            if stmt_start is not None:
                buf.append(" ")
            continue

        if ch == "/" and i + 1 < n and sql[i + 1] == "*":
            depth = 1
            i += 2
            while i < n and depth > 0:
                if sql[i] == "/" and i + 1 < n and sql[i + 1] == "*":
                    depth += 1
                    i += 2
                elif sql[i] == "*" and i + 1 < n and sql[i + 1] == "/":
                    depth -= 1
                    i += 2
                else:
                    i += 1
            if stmt_start is not None:
                buf.append(" ")
            continue

        if ch in ("e", "E") and i + 1 < n and sql[i + 1] == "'" and (i == 0 or not (sql[i - 1].isalnum() or sql[i - 1] == "_")):
            if stmt_start is None:
                stmt_start = i
            start = i
            i += 2
            while i < n:
                if sql[i] == "\\" and i + 1 < n:
                    i += 2
                elif sql[i] == "'":
                    i += 1
                    if i < n and sql[i] == "'":
                        i += 1
                    else:
                        break
                else:
                    i += 1
            buf.append(sql[start:i])
            continue

        if ch == "'":
            if stmt_start is None:
                stmt_start = i
            start = i
            i += 1
            while i < n:
                if sql[i] == "'":
                    i += 1
                    if i < n and sql[i] == "'":
                        i += 1
                    else:
                        break
                else:
                    i += 1
            buf.append(sql[start:i])
            continue

        if ch == '"':
            if stmt_start is None:
                stmt_start = i
            start = i
            i += 1
            while i < n:
                if sql[i] == '"':
                    i += 1
                    if i < n and sql[i] == '"':
                        i += 1
                    else:
                        break
                else:
                    i += 1
            buf.append(sql[start:i])
            continue

        if ch == "$" and (i == 0 or not (sql[i - 1].isalnum() or sql[i - 1] == "_")):
            match = _DOLLAR_TAG_RE.match(sql, i)
            if match:
                tag = match.group(0)
                if stmt_start is None:
                    stmt_start = i
                end_tag = sql.find(tag, match.end())
                new_i = n if end_tag == -1 else end_tag + len(tag)
                buf.append(sql[i:new_i])
                i = new_i
                continue

        if ch == ";":
            if stmt_start is not None:
                finish(i + 1, has_semicolon=True)
            i += 1
            continue

        if stmt_start is None:
            stmt_start = i
        buf.append(ch)
        i += 1

    finish(n, has_semicolon=False)
    return statements


def strip_transaction_wrappers(sql_text: str) -> str:
    """Strip a standalone leading BEGIN; and/or trailing COMMIT; so SQL runs inside one outer tx."""
    sql = normalize_sql(sql_text)
    statements = _scan_sql_statements(sql)
    if not statements:
        return sql.strip()

    removals: list[tuple[int, int]] = []
    first = statements[0]
    if first.has_semicolon and _BEGIN_RE.fullmatch(first.code):
        removals.append((first.start, first.end))

    last = statements[-1]
    if len(statements) > 1 or not removals:
        if _COMMIT_RE.fullmatch(last.code):
            removals.append((last.start, last.end))

    if not removals:
        return sql.strip()

    pieces: list[str] = []
    cursor = 0
    for start, end in sorted(removals):
        pieces.append(sql[cursor:start])
        cursor = end
    pieces.append(sql[cursor:])
    return "".join(pieces).strip()


def has_executable_sql(sql_text: str) -> bool:
    """Return True when sql_text contains at least one non-comment SQL statement."""
    return bool(_scan_sql_statements(normalize_sql(sql_text)))


def _coerce_applied_map(applied_rows: Mapping[str, str] | Iterable[tuple[Any, ...]]) -> dict[str, str]:
    if isinstance(applied_rows, Mapping):
        return {str(k): str(v) for k, v in applied_rows.items()}
    return {str(row[0]): str(row[1]) for row in applied_rows}


def plan_migrations(
    migrations: Iterable[MigrationFile],
    applied_rows: Mapping[str, str] | Iterable[tuple[Any, ...]],
    *,
    baseline: str | None = None,
) -> MigrationPlan:
    """Validate checksums of applied migrations and determine pending or baseline work."""
    ordered = tuple(sorted(migrations, key=lambda item: item.filename))
    applied = _coerce_applied_map(applied_rows)
    by_name = {item.filename: item for item in ordered}

    for item in ordered:
        if item.filename in applied and applied[item.filename] != item.checksum:
            raise ChecksumMismatchError(
                f"Checksum mismatch for applied migration {item.filename}: "
                f"recorded {applied[item.filename]}, on disk {item.checksum}"
            )

    orphaned = tuple(sorted(name for name in applied if name not in by_name))
    already_applied = tuple(item for item in ordered if item.filename in applied)

    if baseline is not None:
        if "/" in baseline or "\\" in baseline:
            raise MigrationError(f"Pass a migration filename (e.g. 0008_users.sql), not a path: {baseline}")
        if baseline not in by_name:
            raise MigrationError(f"Baseline migration file not found in migrations directory: {baseline}")
        to_baseline = tuple(
            item for item in ordered if item.filename <= baseline and item.filename not in applied
        )
        skipped_after = tuple(
            item for item in ordered if item.filename > baseline and item.filename not in applied
        )
        return MigrationPlan(
            migrations=ordered,
            already_applied=already_applied,
            to_baseline=to_baseline,
            pending=(),
            skipped_after_baseline=skipped_after,
            orphaned_applied=orphaned,
        )

    pending = tuple(item for item in ordered if item.filename not in applied)
    return MigrationPlan(
        migrations=ordered,
        already_applied=already_applied,
        to_baseline=(),
        pending=pending,
        skipped_after_baseline=(),
        orphaned_applied=orphaned,
    )


def get_database_url(environ: Mapping[str, str] | None = None) -> str:
    """Read the Postgres owner URL from DATABASE_URL_UNPOOLED or DATABASE_URL."""
    env = os.environ if environ is None else environ
    for key in ("DATABASE_URL_UNPOOLED", "DATABASE_URL"):
        value = env.get(key, "").strip()
        if value:
            return value
    raise MigrationError("Database URL not set: export DATABASE_URL_UNPOOLED or DATABASE_URL.")


def _connect_pg(url: str):
    try:
        import psycopg
    except ImportError as exc:
        raise MigrationError("psycopg is required to run migrations against Postgres.") from exc
    try:
        return psycopg.connect(url, autocommit=True, prepare_threshold=None)
    except Exception as exc:
        # Never print or re-raise raw connection error text because it can contain the DSN.
        raise MigrationError(f"Could not connect to Postgres ({type(exc).__name__}).") from None


def _is_missing_table_error(exc: Exception) -> bool:
    return getattr(exc, "sqlstate", None) == "42P01" or "does not exist" in str(exc).lower()


def fetch_applied(conn: Any, *, create_if_missing: bool) -> dict[str, tuple[str, Any]]:
    """Return {filename: (checksum, applied_at)} from schema_migrations."""
    if create_if_missing:
        conn.execute(CREATE_SCHEMA_MIGRATIONS_SQL)
        rows = conn.execute(SELECT_APPLIED_SQL).fetchall()
    else:
        try:
            rows = conn.execute(SELECT_APPLIED_SQL).fetchall()
        except Exception as exc:
            if _is_missing_table_error(exc):
                if not getattr(conn, "autocommit", True) and hasattr(conn, "rollback"):
                    conn.rollback()
                return {}
            raise
    return {str(row[0]): (str(row[1]), row[2] if len(row) > 2 else None) for row in rows}


def run_migrations(
    conn: Any,
    migrations_dir: Path = DEFAULT_MIGRATIONS_DIR,
    *,
    dry_run: bool = False,
    baseline: str | None = None,
    status_only: bool = False,
) -> tuple[MigrationPlan, dict[str, tuple[str, Any]]]:
    """Plan and optionally apply or baseline migrations using an open DB connection."""
    migrations = load_migrations(migrations_dir)
    read_only = dry_run or status_only
    applied_meta = fetch_applied(conn, create_if_missing=not read_only)
    applied_checksums = {name: meta[0] for name, meta in applied_meta.items()}
    plan = plan_migrations(migrations, applied_checksums, baseline=baseline)

    if read_only:
        return plan, applied_meta

    if baseline is not None:
        if plan.to_baseline:
            with conn.transaction():
                for item in plan.to_baseline:
                    conn.execute(INSERT_MIGRATION_SQL, (item.filename, item.checksum))
        return plan, applied_meta

    for item in plan.pending:
        sql_body = strip_transaction_wrappers(item.sql)
        with conn.transaction():
            if has_executable_sql(sql_body):
                conn.execute(sql_body)
            conn.execute(INSERT_MIGRATION_SQL, (item.filename, item.checksum))

    return plan, applied_meta


def format_status(plan: MigrationPlan, applied_meta: Mapping[str, tuple[str, Any]]) -> str:
    """Format a human-readable migration status table."""
    lines = ["Migration status:"]
    for item in plan.migrations:
        if item.filename in applied_meta:
            _, applied_at = applied_meta[item.filename]
            when = f" ({applied_at})" if applied_at is not None else ""
            lines.append(f"  APPLIED  {item.filename}{when}")
        else:
            lines.append(f"  PENDING  {item.filename}")
    for name in plan.orphaned_applied:
        lines.append(f"  ORPHAN   {name} (present in schema_migrations, missing on disk)")
    lines.append(
        f"Summary: {len(plan.already_applied)} applied, {len(plan.pending)} pending"
        + (f", {len(plan.orphaned_applied)} orphaned" if plan.orphaned_applied else "")
    )
    return "\n".join(lines)


def format_summary(plan: MigrationPlan, *, dry_run: bool = False, baseline: str | None = None) -> str:
    """Format a human-readable summary for apply, baseline, or dry-run execution."""
    lines: list[str] = []
    if baseline is not None:
        verb = "Would baseline" if dry_run else "Baselined"
        if plan.to_baseline:
            lines.append(f"{verb} {len(plan.to_baseline)} migration(s) up to {baseline}:")
            lines.extend(f"  - {item.filename}" for item in plan.to_baseline)
        else:
            lines.append(f"Nothing to baseline: all migrations up to {baseline} are already recorded.")
        if plan.skipped_after_baseline:
            lines.append(
                f"{len(plan.skipped_after_baseline)} newer migration(s) remain pending; "
                "run without --baseline to apply."
            )
        return "\n".join(lines)

    if dry_run:
        if plan.pending:
            lines.append(f"Dry run: {len(plan.pending)} pending migration(s):")
            lines.extend(f"  - {item.filename}" for item in plan.pending)
        else:
            lines.append(f"Dry run: up to date ({len(plan.already_applied)} applied, 0 pending).")
        return "\n".join(lines)

    if plan.pending:
        lines.append(f"Applied {len(plan.pending)} migration(s):")
        lines.extend(f"  - {item.filename}" for item in plan.pending)
    lines.append(
        f"Summary: {len(plan.pending)} newly applied, {len(plan.already_applied)} already applied, "
        f"{len(plan.migrations)} total."
    )
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="list pending (or baseline) work without changing the database")
    parser.add_argument("--baseline", metavar="FILENAME", help="mark migrations up to and including FILENAME as applied without running SQL")
    parser.add_argument("--status", action="store_true", help="print applied/pending status for every migration")
    parser.add_argument("--migrations-dir", type=Path, default=DEFAULT_MIGRATIONS_DIR, help="path to SQL migrations directory")
    return parser


def main(
    argv: list[str] | None = None,
    *,
    connect_fn: Callable[[str], Any] = _connect_pg,
    environ: Mapping[str, str] | None = None,
) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.status and (args.dry_run or args.baseline is not None):
        parser.error("--status cannot be combined with --dry-run or --baseline")

    try:
        url = get_database_url(environ)
        with connect_fn(url) as conn:
            plan, applied_meta = run_migrations(
                conn,
                args.migrations_dir,
                dry_run=args.dry_run,
                baseline=args.baseline,
                status_only=args.status,
            )
    except MigrationError as exc:
        print(f"Migration error: {exc}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"Migration failed ({type(exc).__name__}): {exc}", file=sys.stderr)
        return 1

    if args.status:
        print(format_status(plan, applied_meta))
    else:
        print(format_summary(plan, dry_run=args.dry_run, baseline=args.baseline))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
