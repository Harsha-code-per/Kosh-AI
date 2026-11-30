"""Walk the public demo path against a deployed Kosh AI and report pass/fail per step. Needs no admin key: it signs in with the public demo account.
Usage: python scripts/demo_smoke.py [API_URL] [WORKBENCH_URL]   (defaults: the production Vercel projects)
Exit code 0 only if every step passed. Writes nothing to the demo workspace (read and sandbox calls only)."""
import json
import sys
import urllib.error
import urllib.request

API = (sys.argv[1] if len(sys.argv) > 1 else "https://taxsetu-ai.vercel.app").rstrip("/")
WEB = (sys.argv[2] if len(sys.argv) > 2 else "https://taxsetu-workbench.vercel.app").rstrip("/")
PAGES = ["/welcome", "/signin", "/signup", "/", "/owner", "/impact", "/clients/ca-001", "/books", "/books/summary", "/books/statements", "/books/ledgers", "/books/journal", "/books/checks", "/books/saved", "/tally", "/tally/bank", "/tally/approvals", "/tally/setup", "/tally/connection", "/compliance/calendar", "/compliance/notices", "/compliance/msme", "/cash/forecast", "/cash/discounting", "/vendors", "/audit", "/import", "/reconcile", "/privacy", "/terms"]


def call(url, body=None, token=None):
    req = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None,
                                 {"content-type": "application/json", **({"authorization": f"Bearer {token}"} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw[:1] in "{[" else raw)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:200]


def gstin(base):
    a = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    s = sum((lambda v: v // 36 + v % 36)(a.index(c) * (1 if i % 2 == 0 else 2)) for i, c in enumerate(base))
    return base + a[(36 - s % 36) % 36]


results = []


def step(name, ok, detail=""):
    ok = bool(ok); results.append(ok)
    print(f"{'PASS' if ok else 'FAIL'}  {name}{('  ' + detail) if detail and not ok else ''}")


s, h = call(f"{API}/health")
step("API health: Postgres, RLS enforced", s == 200 and h.get("store") == "postgres" and h.get("bypass_rls") is False, str(h))
s, info = call(f"{API}/api/v1/auth/demo-info")
step("demo account offered", s == 200 and info.get("enabled") is True, str(info))
token = None
if s == 200 and info.get("enabled"):
    s, t = call(f"{API}/api/v1/auth/login", {"username": info["username"], "password": info["password"]})
    token = t.get("token") if s == 200 else None
    step("demo sign-in returns a token", bool(token), str(t))
s, _ = call(f"{API}/api/v1/auth/login", {"username": "demo.admin", "password": "wrong-password-x"})
step("wrong password is refused", s == 401, f"status {s}")

if token:
    me, vendor = gstin("27ABCDE1000F1Z"), gstin("27ABCDE2000F1Z")
    inv = lambda n, tax: {"gstin": vendor, "inv_no": n, "taxable": "1000.00", "tax": tax, "pos": ""}
    s, r = call(f"{API}/api/v1/gst/{me}/reconcile-2b", {"return_period": "102026", "purchases": [inv("A1", "180.00"), inv("A2", "180.00")], "gstr2b": [inv("A1", "180.00")]}, token)
    st = {x["inv_no"]: x["status"] for x in r["rows"]} if s == 200 else {}
    step("reconcile-2b: exact + missing, ITC split", st == {"A1": "EXACT", "A2": "MISSING_2B"} and r["eligible_itc"] == "180.00" and r["deferred_itc"] == "180.00", str(r))
    s, r = call(f"{API}/api/v1/gst/{me}/reconcile-2b", {"return_period": "102026", "purchases": [inv("A1", "180.00"), inv("A2", "180.00")], "gstr2b": [inv("A1", "180.00"), inv("Z9", "90.00")]}, token)
    ok = s == 200 and r.get("counts", {}).get("exact") == 1 and r["counts"].get("missing_2b") == 1 and r["counts"].get("unmatched_2b") == 1 and r["rows"][1].get("reason") and len(r.get("unmatched_2b", [])) == 1
    step("reconcile-2b: reasons, matched values, only-in-2B and counts", ok, str(r)[:200])
    s, r = call(f"{API}/api/v1/gst/{me[:-1]}0/reconcile-2b", {"return_period": "102026", "purchases": [], "gstr2b": []}, token)
    step("reconcile-2b: bad GSTIN checksum rejected", s == 422, f"status {s}")
    s, r = call(f"{API}/api/v1/books", token=token)
    step("books list readable for the demo tenant", s == 200, str(r)[:120])
    s, r = call(f"{API}/api/v1/audit/verify", token=token)
    step("audit chain verifies for the demo tenant", s == 200 and r.get("valid") is True, str(r)[:120])
    s, r = call(f"{API}/api/v1/tally/ledgers", token=token)
    step("tally ledgers readable for the demo tenant", s == 200, str(r)[:120])
s, _ = call(f"{API}/api/v1/books")
step("books refuse an anonymous caller", s in (401, 403), f"status {s}")

s, ex = call(f"{API}/api/v1/books/sandbox/examples")
step("books sandbox examples", s == 200 and ex.get("examples"), str(ex)[:120])
if s == 200 and ex.get("examples"):
    s, b = call(f"{API}/api/v1/books/sandbox/examples/{ex['examples'][0]['id']}")
    s2, out = call(f"{API}/api/v1/books/sandbox/convert", {"book": b["book"]}) if s == 200 else (0, "")
    step("books sandbox converts an example to double entry", s2 == 200, str(out)[:120])
s, pack = call(f"{API}/api/v1/tally/sandbox/starter-pack")
step("tally starter pack with masters XML", s == 200 and pack.get("ledgers") and "<" in pack.get("xml", ""), str(pack)[:120])
s, e = call(f"{API}/api/v1/tally/sandbox/entry", {"text": "paid Ravi 2500 rent by cash", "today": "2026-11-02"})
step("tally sandbox: typed sentence to a voucher", s == 200, str(e)[:160])

for p in PAGES:
    try:
        with urllib.request.urlopen(urllib.request.Request(WEB + p, headers={"user-agent": "demo-smoke"}), timeout=40) as r:
            ok = r.status == 200
    except urllib.error.HTTPError as err:
        ok = False
    step(f"page {p}", ok)

try:
    with urllib.request.urlopen(urllib.request.Request(WEB + "/", headers={"user-agent": "demo-smoke"}), timeout=40) as r:
        step("bare address shows the landing page to a visitor who is not signed in", r.geturl().rstrip("/").endswith("/welcome"), r.geturl())
except Exception as err:
    step("bare address shows the landing page to a visitor who is not signed in", False, str(err))

print(f"\n{sum(results)}/{len(results)} steps passed")
sys.exit(0 if all(results) else 1)
