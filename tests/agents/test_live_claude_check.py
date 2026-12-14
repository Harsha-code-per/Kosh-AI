import importlib.util
import json
import sys
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace as NS

import pytest

from taxsetu_engine.gst import is_valid_gstin, split_gst
from taxsetu_engine.tally_classify import ALLOWED_HEADS

path = Path(__file__).resolve().parents[2] / "scripts" / "live_claude_check.py"
spec = importlib.util.spec_from_file_location("live_claude_check", path)
harness = importlib.util.module_from_spec(spec)
spec.loader.exec_module(harness)


@pytest.fixture
def fixture_dir(tmp_path, monkeypatch):
    cases = harness.HERE / "live_cases" / "cases.json"
    (tmp_path / "live_cases").mkdir()
    (tmp_path / "live_cases" / cases.name).write_bytes(cases.read_bytes())
    monkeypatch.setattr(harness, "HERE", tmp_path)
    return tmp_path


def test_score_uses_exact_strings_and_penalizes_missing_fields():
    assert harness.score({"rate": "5", "taxable": "100.00", "invoice_no": "X"},
                         {"rate": "5", "taxable": "100", "extra": "X"}) == {
        "rate": True, "taxable": False, "invoice_no": False,
    }


def test_full_fake_run(fixture_dir, monkeypatch, capsys):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setitem(sys.modules, "anthropic", None)
    assert harness.main(["--fake"]) == 0
    report = json.loads((fixture_dir / "live_report.json").read_text(encoding="utf-8"))
    assert report["mode"] == "fake"
    assert report["passed_cases"] == len(report["cases"]) == 33
    assert report["usage"]["requests"] == 58
    assert report["usage"]["requests_with_usage"] == 0
    assert report["accuracy"]["extract_entry"]["head"] == {"correct": 25, "total": 25}
    assert report["accuracy"]["suggest_ledgers"]["head"] == {"correct": 25, "total": 25}
    assert set(report["accuracy"]["extract_bill"]) == {
        "supplier_name", "supplier_gstin", "invoice_no", "invoice_date", "taxable", "rate", "total_amount",
    }
    assert all(count == {"correct": 8, "total": 8} for count in report["accuracy"]["extract_bill"].values())
    assert "Cases passed: 33/33" in capsys.readouterr().out


def test_fixture_labels():
    cases = json.loads((harness.HERE / "live_cases" / "cases.json").read_text(encoding="utf-8"))
    assert len({case["id"] for case in cases}) == len(cases)
    assert {case["expected"]["head"] for case in cases if case["kind"] == "narration"} <= ALLOWED_HEADS
    bills = [case for case in cases if case["kind"] == "bill"]
    assert {case["expected"]["rate"] for case in bills} == {"5", "12", "18", "28"}
    for case in bills:
        expected = case["expected"]
        assert is_valid_gstin(expected["supplier_gstin"])
        assert expected["supplier_gstin"] in case["text"]
        assert split_gst(expected["taxable"], expected["rate"], "27", "29").invoice_total == Decimal(expected["total_amount"])


def test_missing_key_and_invalid_limit(fixture_dir, monkeypatch, capsys):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    with pytest.raises(SystemExit, match="2"):
        harness.main([])
    assert "Set ANTHROPIC_API_KEY" in capsys.readouterr().err
    with pytest.raises(SystemExit, match="2"):
        harness.main(["--fake", "--limit", "34"])
    assert "--limit must be between 1 and 33" in capsys.readouterr().err
    assert not (fixture_dir / "live_report.json").exists()


def test_live_path_with_fake_sdk(fixture_dir, monkeypatch, capsys):
    calls = []
    key = "fake-test-secret"

    def create(**request):
        calls.append(request)
        usage = NS(input_tokens=100, output_tokens=20)
        if len(calls) == 1:
            return NS(stop_reason="refusal", content=[], usage=usage)
        if len(calls) == 2:
            return NS(stop_reason="end_turn", content=[NS(type="text", text='{"suggestions":[{"i":true}]}')], usage=usage)
        raise RuntimeError(key)

    def fake_sdk(**options):
        assert options["max_retries"] == 0
        return NS(messages=NS(create=create))

    monkeypatch.setenv("ANTHROPIC_API_KEY", key)
    monkeypatch.setenv("TAXSETU_LLM_MODEL", "fixture-model")
    monkeypatch.setitem(sys.modules, "anthropic", NS(Anthropic=fake_sdk))
    monkeypatch.setattr(harness, "MAX_TOKENS", 512)
    assert harness.main(["--limit", "2", "--prices", "1", "5"]) == 1
    path = fixture_dir / "live_report.json"
    assert key not in path.read_text(encoding="utf-8")
    report = json.loads(path.read_text(encoding="utf-8"))
    assert [case["id"] for case in report["cases"]] == ["N01", "B01"]
    assert report["usage"]["estimated_cost_usd"] == 0.0004
    assert report["usage"]["requests_with_usage"] == 2
    assert [request["max_tokens"] for request in calls] == [400, 512, 512]
    assert {request["model"] for request in calls} == {"fixture-model"}
    assert "18k by UPI" in calls[0]["messages"][0]["content"]
    assert "18k by UPI" in json.loads(calls[1]["messages"][0]["content"])["rows"][0]["narration"]
    blocks = calls[2]["messages"][0]["content"]
    assert len(blocks) == 1 and blocks[0]["type"] == "text" and "27ZZZZZ0101Z1ZO" not in blocks[0]["text"] and "GSTIN_1" in blocks[0]["text"]
    out = capsys.readouterr().out
    assert all(issue in out for issue in ("refusal", "schema_error", "request_error (RuntimeError)"))
    assert key not in out
