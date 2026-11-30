# Running the live check

No live Claude result exists yet. The harness covers 25 synthetic shop narrations and eight synthetic supplier bills in plain text. It compares ledger labels from both Claude methods and checks exact strings for seven bill fields. The GST rates are fixture inputs.

From the repository root, use the project virtual environment with the `taxsetu-agents[claude]` extra installed. Set `ANTHROPIC_API_KEY` in your shell and run:

```powershell
.venv/Scripts/python -m scripts.live_claude_check
```

The default model is `claude-haiku-5-5`. Set `TAXSETU_LLM_MODEL` to select a different model. Use `--limit 2` for one narration and one bill, or run all 33 cases for up to 58 requests. Each request caps output at 1,500 tokens and uses zero SDK retries. Add `--prices INPUT OUTPUT` with your model's current USD prices per million uncached tokens to estimate cost from reported usage. Cache tokens are counted separately and excluded from that estimate.

For an offline smoke test, run `.venv/Scripts/python -m scripts.live_claude_check --fake`. Fake mode replays the fixture labels to verify the harness. Both modes overwrite the gitignored `scripts/live_report.json`, which identifies the mode. A case passes when every field under test matches and every response passes its schema check. Any failed case produces exit status 1. Setup and argument errors produce exit status 2.

## Running with a Grok (xAI) key instead

Put `XAI_API_KEY=...` in the gitignored `.env` at the repo root, then:

    python scripts/live_claude_check.py --provider grok --list-models   # pick a model your key can use
    TAXSETU_GROK_MODEL=<model> python scripts/live_claude_check.py --provider grok --limit 5

The same prompts, schemas and downstream re-validation are used (`taxsetu_agents/grok_client.py` adapts xAI's OpenAI-compatible API). A Grok result shows the pipeline works with a hosted model; it says nothing about Claude's accuracy. With no `ANTHROPIC_API_KEY`, the API server also uses Grok for AI assist when `XAI_API_KEY` is set. Bill-photo reading needs a vision-capable Grok model and has not been tried.

## First live result (30 Nov 2026, Groq `openai/gpt-oss-120b`, not Claude)

Run through the Grok/OpenAI-compatible adapter against Groq's endpoint (`XAI_BASE_URL=https://api.groq.com/openai/v1`), all 33 synthetic cases:

- 32 of 33 cases passed. Ledger suggestion 25/25; typed-sentence head 24/25; supplier-bill text fields 8/8 on every field (name, GSTIN, number, date, taxable, rate, total).
- The one miss (N06, "Bought receipt books and printer paper for Rs 640 cash") was filed as `Purchases` instead of `Printing and Stationery`. The classifier downstream re-validates heads, so a wrong head still needs a person to confirm.
- 58 requests, about 23.7k input and 6.5k output tokens. Free-tier rate limits needed retry with backoff.
- Synthetic cases written by us, one run, text only. No photos, no Claude, no real shopkeeper wording. It shows the pipeline works with a hosted model; it is not an accuracy claim for production. Claude has still not been run.
