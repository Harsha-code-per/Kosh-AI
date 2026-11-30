"""Unit tests for pure result-evaluation logic in scripts/uptime_check.py."""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
UPTIME_PATH = REPO_ROOT / "scripts" / "uptime_check.py"

_spec = importlib.util.spec_from_file_location("taxsetu_uptime_check", UPTIME_PATH)
assert _spec and _spec.loader
uptime_check = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = uptime_check
_spec.loader.exec_module(uptime_check)

Probe = uptime_check.ProbeResponse


def _health(status=200, payload=None, error=None):
    body = "" if payload is None else (payload if isinstance(payload, str) else json.dumps(payload))
    return Probe(name="API /health", url="https://api.example/health", status=status, body=body, error=error)


def test_evaluate_health_passes_only_for_postgres_non_bypass_and_ok_true():
    good = _health(200, {"ok": True, "store": "postgres", "db_role": "taxsetu_app", "bypass_rls": False})
    outcome = uptime_check.evaluate_health(good)
    assert outcome.passed is True

    bad_cases = [
        _health(503, {"ok": False}),
        _health(200, {"ok": False, "store": "postgres", "bypass_rls": False}),
        _health(200, {"ok": True, "store": "memory", "bypass_rls": False}),
        _health(200, {"ok": True, "store": "postgres", "bypass_rls": True}),
        _health(200, {"ok": True, "store": "postgres"}),
        _health(200, "not json"),
        _health(200, "[]"),
        _health(None, None, error="timed out"),
    ]
    for probe in bad_cases:
        res = uptime_check.evaluate_health(probe)
        assert res.passed is False, res


def test_evaluate_page_and_auth_refusal():
    assert uptime_check.evaluate_page(Probe("page", "https://web/welcome", 200)).passed is True
    assert uptime_check.evaluate_page(Probe("page", "https://web/welcome", 404)).passed is False
    assert uptime_check.evaluate_page(Probe("page", "https://web/welcome", None, error="dns failed")).passed is False

    assert uptime_check.evaluate_auth_refusal(Probe("books", "https://api/api/v1/books", 401)).passed is True
    assert uptime_check.evaluate_auth_refusal(Probe("books", "https://api/api/v1/books", 403)).passed is True
    for bad_status in (200, 404, 500):
        assert uptime_check.evaluate_auth_refusal(Probe("books", "https://api/api/v1/books", bad_status)).passed is False
    assert uptime_check.evaluate_auth_refusal(Probe("books", "https://api/api/v1/books", None, error="refused")).passed is False


def test_evaluate_results_and_cli_collect_all_failures(capsys):
    pages = [
        Probe("Workbench /welcome", "https://web/welcome", 200),
        Probe("Workbench /signin", "https://web/signin", 500),
    ]
    summary = uptime_check.evaluate_results(
        _health(200, {"ok": True, "store": "postgres", "bypass_rls": False}),
        pages,
        Probe("API /api/v1/books", "https://api/api/v1/books", 401),
    )
    assert summary.ok is False
    assert len(summary.failures) == 1
    assert summary.failures[0].name == "Workbench /signin"

    report = uptime_check.format_report(summary)
    assert "FAIL  Workbench /signin" in report
    assert "Failures:" in report

    responses = {
        "https://api.example/health": _health(200, {"ok": True, "store": "postgres", "bypass_rls": False}),
        "https://web.example/welcome": Probe("w", "https://web.example/welcome", 200),
        "https://web.example/signin": Probe("s", "https://web.example/signin", 200),
        "https://web.example/signup": Probe("u", "https://web.example/signup", 200),
        "https://web.example/deck/slides.html": Probe("d", "https://web.example/deck/slides.html", 200),
        "https://api.example/api/v1/books": Probe("b", "https://api.example/api/v1/books", 401),
    }

    def fake_fetch(name, url, timeout):
        base = responses[url]
        return Probe(name=name, url=url, status=base.status, body=base.body, error=base.error)

    rc_ok = uptime_check.main(["--api-url", "https://api.example", "--web-url", "https://web.example"], fetch_fn=fake_fetch)
    assert rc_ok == 0
    assert "6/6 checks passed" in capsys.readouterr().out

    responses["https://api.example/api/v1/books"] = Probe("b", "https://api.example/api/v1/books", 200)
    rc_fail = uptime_check.main(["--api-url", "https://api.example", "--web-url", "https://web.example"], fetch_fn=fake_fetch)
    assert rc_fail == 1
    out_fail = capsys.readouterr().out
    assert "5/6 checks passed" in out_fail and "expected HTTP 401 or 403, got 200" in out_fail
