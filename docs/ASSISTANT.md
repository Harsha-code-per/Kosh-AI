# Ask Kosh

`POST /api/v1/assistant/ask` explains facts supplied by the screen the user is viewing. Send `Authorization: Bearer <token>` with an OWNER, CA, or CLERK token.

It works on every workbench page. It answers in this order:

1. **Screen figures:** when the page sends `facts` and the question names one of them, the answer comes from those figures, as described below.
2. **Kosh AI help:** otherwise it searches [`help.md`](../apps/api-gateway/taxsetu_api/help.md), the knowledge base, with plain-Python BM25 keyword search in [`help_kb.py`](../apps/api-gateway/taxsetu_api/help_kb.py). There is no embedding service or extra cost. The optional `page` field (for example `"/tally/approvals"`) ranks that page's section first, and "What can I do on this page?" returns it directly. The model gets the top three sections plus any screen figures. Its answer is kept only if every number in it appears in those sections or figures; otherwise, or with no model, the reply quotes the top section. Each answer lists its `sources` (section title and page).
3. **Outside Kosh AI:** if most of the question's words never appear in the help, the reply says it isn't covered and does not guess.

To teach Ask Kosh something, add or edit a `## ` section in `help.md`. Each section has a `page:` line and a `keys:` line; put Hindi, Kannada and Hinglish search words in `keys:`. Write only what the app does or shows, in plain words, with no API paths or settings. `tests/e2e-demo/test_assistant_api.py` checks that sample questions in all three languages find the right section.

## Contract

```json
{
  "question": "How much GST is due?",
  "locale": "en",
  "page": "/compliance/calendar",
  "facts": {
    "topic": "GST reconciliation",
    "items": [
      { "key": "tax_payable", "label": "GST due", "value": "123456.00", "unit": "INR" }
    ]
  }
}
```

| Field | Accepted values |
| --- | --- |
| `question` | String, 1–500 characters |
| `locale` | `en`, `hi`, or `kn` |
| `page` | Optional. The workbench path, up to 80 characters of `a-z`, `0-9`, `/` and `-` |
| `facts` | Optional. Leave it out on pages with no figures |
| `facts.topic` | String, up to 60 characters |
| `facts.items` | 1–60 items |
| `item.key` | String, up to 40 characters |
| `item.label` | String, up to 80 characters |
| `item.value` | String or JSON number. Send decimal strings to preserve exact money through JSON decoding. |
| `item.unit` | `INR`, `count`, `percent`, `date`, or `text` |

```json
{
  "answer": "The screen shows GST due as ₹1,23,456.00.\nThese figures come from the screen you’re viewing and are not tax advice.",
  "used": ["tax_payable"],
  "source": "rules",
  "grounded": true
}
```

`used` lists the screen keys cited by the explanation. For model responses, the server infers these keys from the numbers, labels, and text values in the answer. Shared numbers can point to multiple keys. `source` is `rules` or `model`. Unauthenticated requests receive 401, disallowed roles receive 403, and invalid bodies receive 422 with only `loc`, `msg`, and `type` in each error entry.

## Behaviour and guardrails

- Without a configured model, the route matches the question against the fact families and label words. It reports up to three ranked matches, with Indian grouping for INR, integer counts, and a percent sign for rates. If there is no match, it offers up to five screen labels. Action requests receive a localized redirect before model selection.
- With a model from the shared environment factory, the route sends the question and screen facts as data in the user message. It removes control characters and caps string fact values at 500 characters. The system message and output schema constrain the response to a short explanation without tools. Model setup or call failures, empty or oversized answers, and unknown numeric tokens trigger the rules fallback.
- The numeric check compares normalized decimals from the answer and fact values, including Indian grouping and Devanagari and Kannada digits. Explicit rupee and percent tokens must agree with the fact unit. Small integers may also organize an answer as a count of facts, items, or points.
- The endpoint does not log questions, write to the database, or append audit events. Configuring a model provider enables sending the sanitized question and supplied facts to that provider.

## Extending coverage

Add a normalized phrase to the appropriate family in `SYNONYMS` in `apps/api-gateway/taxsetu_api/assistant.py`. A family can be recognized from a screen key or label. Include common Hindi and Kannada spellings and their Latin transliterations, and add a question to the parametrized rules test in `tests/e2e-demo/test_assistant_api.py`.

## Limits

Ask Kosh explains client-supplied facts. It does not verify them against the books or a tax portal, look up other screens or tax law, calculate new figures, give tax advice, or perform filing, payment, submission, or edits. The model check verifies numeric tokens and explicit units. It cannot prove that the surrounding prose or its interpretation of a fact is correct.
