# Ask Kosh

`POST /api/v1/assistant/ask` explains facts supplied by the screen the user is viewing. Send `Authorization: Bearer <token>` with an OWNER, CA, or CLERK token.

## Contract

```json
{
  "question": "How much GST is due?",
  "locale": "en",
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
