"""Unauthenticated production uptime check for Kosh AI API and workbench (stdlib only).

Checks:
  1. GET /health on the API (HTTP 200, ok=true, store=postgres, bypass_rls=false)
  2. Public workbench pages return HTTP 200
  3. GET /api/v1/books without credentials refuses with HTTP 401 or 403
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Callable, Iterable

DEFAULT_API_URL = "https://taxsetu-ai.vercel.app"
DEFAULT_WEB_URL = "https://taxsetu-workbench.vercel.app"
# public/deck/slides.html is the static deck file (there is no public/deck/index.html route).
DEFAULT_WORKBENCH_PAGES = ("/welcome", "/signin", "/signup", "/deck/slides.html")
DEFAULT_TIMEOUT_S = 25.0


@dataclass(frozen=True)
class ProbeResponse:
    name: str
    url: str
    status: int | None
    body: str = ""
    error: str | None = None


@dataclass(frozen=True)
class CheckOutcome:
    name: str
    passed: bool
    detail: str


@dataclass(frozen=True)
class UptimeSummary:
    outcomes: tuple[CheckOutcome, ...]

    @property
    def ok(self) -> bool:
        return all(item.passed for item in self.outcomes)

    @property
    def failures(self) -> tuple[CheckOutcome, ...]:
        return tuple(item for item in self.outcomes if not item.passed)


def evaluate_health(probe: ProbeResponse) -> CheckOutcome:
    """Verify /health returns 200 with ok=True, store='postgres', and bypass_rls=False."""
    if probe.error:
        return CheckOutcome(probe.name, False, f"request error: {probe.error}")
    if probe.status != 200:
        return CheckOutcome(probe.name, False, f"expected HTTP 200, got {probe.status}")
    try:
        payload = json.loads(probe.body)
    except json.JSONDecodeError as exc:
        return CheckOutcome(probe.name, False, f"invalid JSON ({exc.msg})")
    if not isinstance(payload, dict):
        return CheckOutcome(probe.name, False, "expected JSON object from /health")

    problems: list[str] = []
    if payload.get("ok") is not True:
        problems.append(f"ok={payload.get('ok')!r}")
    if payload.get("store") != "postgres":
        problems.append(f"store={payload.get('store')!r}")
    if payload.get("bypass_rls") is not False:
        problems.append(f"bypass_rls={payload.get('bypass_rls')!r}")

    if problems:
        return CheckOutcome(probe.name, False, "unexpected /health payload: " + ", ".join(problems))
    return CheckOutcome(probe.name, True, "HTTP 200, ok=True, store=postgres, bypass_rls=False")


def evaluate_page(probe: ProbeResponse) -> CheckOutcome:
    """Verify a public workbench page responds with HTTP 200."""
    if probe.error:
        return CheckOutcome(probe.name, False, f"request error: {probe.error}")
    if probe.status != 200:
        return CheckOutcome(probe.name, False, f"expected HTTP 200, got {probe.status}")
    return CheckOutcome(probe.name, True, "HTTP 200")


def evaluate_auth_refusal(probe: ProbeResponse) -> CheckOutcome:
    """Verify an unauthenticated protected API route refuses with 401 or 403."""
    if probe.error:
        return CheckOutcome(probe.name, False, f"request error: {probe.error}")
    if probe.status not in (401, 403):
        return CheckOutcome(probe.name, False, f"expected HTTP 401 or 403, got {probe.status}")
    return CheckOutcome(probe.name, True, f"HTTP {probe.status}")


def evaluate_results(
    health_probe: ProbeResponse,
    page_probes: Iterable[ProbeResponse],
    auth_probe: ProbeResponse,
) -> UptimeSummary:
    """Purely evaluate all probed uptime checks into a summary."""
    outcomes = [evaluate_health(health_probe)]
    outcomes.extend(evaluate_page(probe) for probe in page_probes)
    outcomes.append(evaluate_auth_refusal(auth_probe))
    return UptimeSummary(tuple(outcomes))


def format_report(summary: UptimeSummary) -> str:
    """Format check outcomes and any failures as a readable report."""
    lines = [f"{'PASS' if item.passed else 'FAIL'}  {item.name}  ({item.detail})" for item in summary.outcomes]
    passed_count = sum(1 for item in summary.outcomes if item.passed)
    lines.append(f"\n{passed_count}/{len(summary.outcomes)} checks passed")
    if summary.failures:
        lines.append("Failures:")
        lines.extend(f"  - {item.name}: {item.detail}" for item in summary.failures)
    return "\n".join(lines)


def fetch_probe(name: str, url: str, timeout: float = DEFAULT_TIMEOUT_S) -> ProbeResponse:
    """Perform a single unauthenticated GET probe and capture status, body, or transport error."""
    req = urllib.request.Request(url, headers={"User-Agent": "kosh-uptime-check/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(65536).decode("utf-8", errors="replace")
            return ProbeResponse(name=name, url=url, status=resp.status, body=body)
    except urllib.error.HTTPError as exc:
        body = exc.read(65536).decode("utf-8", errors="replace")
        return ProbeResponse(name=name, url=url, status=exc.code, body=body)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return ProbeResponse(name=name, url=url, status=None, error=str(exc))


def run_uptime_check(
    *,
    api_url: str = DEFAULT_API_URL,
    web_url: str = DEFAULT_WEB_URL,
    pages: Iterable[str] = DEFAULT_WORKBENCH_PAGES,
    timeout: float = DEFAULT_TIMEOUT_S,
    fetch_fn: Callable[[str, str, float], ProbeResponse] = fetch_probe,
) -> UptimeSummary:
    """Probe the API and workbench endpoints and evaluate uptime assertions."""
    api = api_url.rstrip("/")
    web = web_url.rstrip("/")
    health_probe = fetch_fn("API /health", f"{api}/health", timeout)
    page_probes = [fetch_fn(f"Workbench {path}", f"{web}{path}", timeout) for path in pages]
    auth_probe = fetch_fn("API unauthenticated refusal (/api/v1/books)", f"{api}/api/v1/books", timeout)
    return evaluate_results(health_probe, page_probes, auth_probe)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-url", default=DEFAULT_API_URL, help=f"API base URL (default: {DEFAULT_API_URL})")
    parser.add_argument("--web-url", default=DEFAULT_WEB_URL, help=f"Workbench base URL (default: {DEFAULT_WEB_URL})")
    parser.add_argument("--timeout", type=float, default=DEFAULT_TIMEOUT_S, help="request timeout in seconds")
    return parser


def main(
    argv: list[str] | None = None,
    *,
    fetch_fn: Callable[[str, str, float], ProbeResponse] = fetch_probe,
) -> int:
    args = build_parser().parse_args(argv)
    summary = run_uptime_check(
        api_url=args.api_url,
        web_url=args.web_url,
        timeout=args.timeout,
        fetch_fn=fetch_fn,
    )
    print(format_report(summary))
    return 0 if summary.ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
