"""Score ClaudeLlm on a fixed set of synthetic narrations and text bills."""
import argparse
import json
import math
import os
from pathlib import Path
from types import SimpleNamespace


HERE = Path(__file__).resolve().parent
MAX_CASES = 33
MAX_TOKENS = 1500
DEFAULT_MODEL = "claude-haiku-5-5"


def matches_schema(value, schema):
    kind = schema["type"]
    if kind == "object":
        return (isinstance(value, dict) and value.keys() == schema["properties"].keys()
                and all(matches_schema(value[key], rule) for key, rule in schema["properties"].items()))
    if kind == "array":
        return isinstance(value, list) and all(matches_schema(item, schema["items"]) for item in value)
    if kind == "integer":
        return type(value) is int
    return kind == "string" and isinstance(value, str) and ("enum" not in schema or value in schema["enum"])


class ObservedMessages:
    """Record SDK diagnostics before ClaudeLlm reduces unusable responses to empty dicts."""

    def __init__(self, messages):
        self.messages = messages
        self.issue = None
        self.usage = None

    def create(self, **request):
        request["max_tokens"] = min(request["max_tokens"], MAX_TOKENS)
        response = self.messages.create(**request)
        usage = getattr(response, "usage", None)
        if usage is not None:
            self.usage = {key: getattr(usage, key, 0) or 0 for key in (
                "input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"
            )}
        stop = getattr(response, "stop_reason", None)
        if stop in ("refusal", "max_tokens"):
            self.issue = stop
            return response
        raw = next((block.text for block in response.content if block.type == "text"), None)
        try:
            data = json.loads(raw) if raw is not None else None
        except json.JSONDecodeError:
            data = None
        if not matches_schema(data, request["output_config"]["format"]["schema"]):
            self.issue = "schema_error"
        return response


class FakeMessages:
    """Replay fixture labels in the same response envelope as the SDK."""

    def __init__(self, expected):
        self.expected = expected

    def create(self, *, output_config, **request):
        fields = output_config["format"]["schema"]["properties"]
        if "suggestions" in fields:
            data = {"suggestions": [{"i": 0, "ledger": self.expected["head"], "reason": "Fixture label"}]}
        else:
            data = {key: self.expected.get(key, "") for key in fields}
            if "direction" in fields:
                data.update(direction="unknown", mode="unknown")
        return SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text=json.dumps(data))])


def load_env():
    """Read KEY=value lines from the gitignored .env at the repo root; real environment variables win."""
    path = HERE.parent / ".env"
    if path.is_file():
        for line in path.read_text(encoding="utf-8").splitlines():
            key, sep, value = line.partition("=")
            if sep and not line.lstrip().startswith("#"):
                os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def score(expected, actual):
    return {field: actual.get(field) == value for field, value in expected.items()}


def check_case(case, messages, model):
    from taxsetu_agents.claude_llm import ClaudeLlm
    from taxsetu_engine.tally_classify import ALLOWED_HEADS

    narration = case["kind"] == "narration"
    checks = {}
    for method in (("extract_entry", "suggest_ledgers") if narration else ("extract_bill",)):
        observed = ObservedMessages(messages)
        llm = ClaudeLlm(client=SimpleNamespace(messages=observed), model=model)
        expected = case["expected"]
        try:
            if method == "suggest_ledgers":
                picks = llm.suggest_ledgers([{"i": 0, "narration": case["text"]}], sorted(ALLOWED_HEADS))
                actual = {"head": picks[0][0]} if 0 in picks else {}
            else:
                actual = getattr(llm, method)(case["text"])
        except Exception as exc:
            actual = {}
            observed.issue = observed.issue or f"request_error ({type(exc).__name__})"
        actual = {field: actual[field] for field in expected if field in actual}
        fields = score(expected, {} if observed.issue else actual)
        checks[method] = {"passed": not observed.issue and all(fields.values()), "matches": fields,
                          "actual": actual, "issue": observed.issue, "usage": observed.usage}
    return {"id": case["id"], "kind": case["kind"], "expected": case["expected"], "checks": checks,
            "passed": all(check["passed"] for check in checks.values())}


def summarize(results, prices):
    accuracy = {}
    usage = {"requests_with_usage": 0, "requests": 0, "input_tokens": 0, "output_tokens": 0,
             "cache_creation_input_tokens": 0, "cache_read_input_tokens": 0, "estimated_cost_usd": None}
    for result in results:
        for method, check in result["checks"].items():
            fields = accuracy.setdefault(method, {})
            for field, matched in check["matches"].items():
                count = fields.setdefault(field, {"correct": 0, "total": 0})
                count["correct"] += matched
                count["total"] += 1
            usage["requests"] += 1
            if check["usage"] is not None:
                usage["requests_with_usage"] += 1
                for key, count in check["usage"].items():
                    usage[key] += count
    if prices and usage["requests_with_usage"]:
        usage["estimated_cost_usd"] = round(
            (usage["input_tokens"] * prices[0] + usage["output_tokens"] * prices[1]) / 1_000_000, 8
        )
    return accuracy, usage


def print_report(report):
    print(f"Mode: {report['mode']} | Model: {report['model']}")
    print(f"{'Case':<8} {'Result':<6} Checks")
    for result in report["cases"]:
        details = []
        for method, check in result["checks"].items():
            detail = check["issue"] or ", ".join(field for field, ok in check["matches"].items() if not ok)
            details.append(f"{method} ({detail or 'PASS'})")
        status = "PASS" if result["passed"] else "FAIL"
        print(f"{result['id']:<8} {status:<6} {' | '.join(details)}")
    print(f"\nCases passed: {report['passed_cases']}/{len(report['cases'])}")
    print(f"{'Check':<17} {'Field':<16} Accuracy")
    for method, fields in report["accuracy"].items():
        for field, count in fields.items():
            correct, total = count["correct"], count["total"]
            print(f"{method:<17} {field:<16} {correct}/{total} ({correct / total:.1%})")
    usage = report["usage"]
    print(f"\nToken usage reported for {usage['requests_with_usage']}/{usage['requests']} requests.")
    if usage["requests_with_usage"]:
        print(f"Input: {usage['input_tokens']} | Output: {usage['output_tokens']} | "
              f"Cache write: {usage['cache_creation_input_tokens']} | Cache read: {usage['cache_read_input_tokens']}")
    cost = usage["estimated_cost_usd"]
    print(f"Estimated cost: ${cost:.8f} (uncached tokens)" if cost is not None else "Estimated cost: unavailable")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fake", action="store_true", help="replay labels offline through ClaudeLlm")
    parser.add_argument("--provider", choices=("claude", "grok"), default="claude")
    parser.add_argument("--list-models", action="store_true", help="grok only: print the models your key can use, then exit")
    parser.add_argument("--limit", type=int, default=MAX_CASES, help=f"run the first N cases (1–{MAX_CASES})")
    parser.add_argument("--prices", type=float, nargs=2, metavar=("INPUT", "OUTPUT"),
                        help="model prices in USD per million uncached input and output tokens")
    args = parser.parse_args(argv)
    if not 1 <= args.limit <= MAX_CASES:
        parser.error(f"--limit must be between 1 and {MAX_CASES}")
    if args.prices and any(not math.isfinite(price) or price < 0 for price in args.prices):
        parser.error("--prices requires two finite, nonnegative prices")

    load_env()
    if args.provider == "grok" and not args.fake:
        from taxsetu_agents.grok_client import MODEL as GROK_MODEL, grok_client, list_models
        if not os.environ.get("XAI_API_KEY", "").strip():
            parser.exit(2, "Put XAI_API_KEY=... in the .env file at the repo root, or use --fake.\n")
        if args.list_models:
            print("\n".join(list_models(os.environ["XAI_API_KEY"].strip())))
            return 0
        client, model = grok_client(), GROK_MODEL
    else:
        model = "fixture-replay" if args.fake else os.environ.get("TAXSETU_LLM_MODEL") or DEFAULT_MODEL
    if not args.fake and args.provider == "claude":
        if not os.environ.get("ANTHROPIC_API_KEY", "").strip():
            parser.exit(2, "Set ANTHROPIC_API_KEY for a live run, or use --fake for an offline run.\n")
        try:
            from anthropic import Anthropic

            client = Anthropic(base_url="https://api.anthropic.com", max_retries=0, timeout=30.0)
        except ImportError:
            parser.exit(2, "Install taxsetu-agents with the claude extra for a live run.\n")
        except Exception as exc:
            parser.exit(2, f"Could not initialize the Anthropic SDK ({type(exc).__name__}).\n")

    cases = json.loads((HERE / "live_cases" / "cases.json").read_text(encoding="utf-8"))[:args.limit]
    results = [check_case(case, FakeMessages(case["expected"]) if args.fake else client.messages, model) for case in cases]
    accuracy, usage = summarize(results, args.prices)
    report = {"mode": "fake" if args.fake else "live", "model": model, "prices_usd_per_million": args.prices,
              "passed_cases": sum(result["passed"] for result in results), "accuracy": accuracy,
              "usage": usage, "cases": results}
    print_report(report)
    path = HERE / "live_report.json"
    path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"Report written to {path}")
    return 0 if report["passed_cases"] == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
