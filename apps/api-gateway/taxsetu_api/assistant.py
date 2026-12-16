"""Read-only answers from the figures on the current screen and from the Kosh AI help (help.md)."""
import re
import unicodedata
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP, localcontext
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field, field_validator

from taxsetu_agents import claude_llm

from . import help_kb

ASK_PATH = "/api/v1/assistant/ask"
MODEL_CALLS_PER_HOUR = 30
Locale = Literal["en", "hi", "kn"]

# Keep in sync with apps/ca-workbench-web/lib/access.ts.
CA, OWNER = ("CA", "CLERK"), ("OWNER",)
BOTH = CA + OWNER
FIRM_LINKS = ("CA", "OWNER")
PUBLIC_PATHS = ("/", "/signin", "/signup", "/privacy", "/terms")
PUBLIC_PREFIXES = ("/reply/",)
ACCESS = {
    "/clients": CA, "/import": CA, "/reconcile": CA, "/vendors": CA, "/filing": CA, "/books": CA, "/tally": CA, "/impact": CA,
    "/compliance/rules": CA,
    "/owner": OWNER, "/compliance/msme": OWNER, "/cash": OWNER,
    "/account/client-links": FIRM_LINKS,
    "/tally/approvals": BOTH, "/tally/setup": BOTH, "/tally/connection": BOTH, "/compliance/calendar": BOTH, "/compliance/notices": BOTH, "/audit": BOTH,
    "/schemes": BOTH, "/gst": BOTH, "/ewb": BOTH, "/account/security": BOTH,
}


def can_open(role: str | None, path: str) -> bool:
    clean_path = path.rstrip("/") if len(path) > 1 else path
    if clean_path in PUBLIC_PATHS or path.startswith(PUBLIC_PREFIXES):
        return True
    prefix = max((key for key in ACCESS if clean_path == key or clean_path.startswith(key + "/")), key=len, default=None)
    return prefix is not None and role in ACCESS[prefix]


# Family names and aliases match both screen keys/labels and questions.
SYNONYMS = {
    "tax payable": ("tax due", "gst payable", "net payable", "net cash payable", "kitna tax", "kitna gst", "देय कर", "कितना टैक्स", "कितना जीएसटी", "ತೆರಿಗೆ ಬಾಕಿ", "ಎಷ್ಟು ತೆರಿಗೆ", "eshtu tax", "gst eshtu"),
    "due date": ("last date", "deadline", "when is gst due", "when is tax due", "when is it due", "aakhri tareekh", "kab tak", "अंतिम तारीख", "आखिरी तारीख", "कब तक", "ಕೊನೆಯ ದಿನಾಂಕ", "ಕೊನೆಯ ದಿನ", "kone dina", "last date yavaga", "koneya dina"),
    "input credit": ("input tax credit", "itc", "eligible itc", "kitna itc", "इनपुट टैक्स क्रेडिट", "आईटीसी", "इनपुट क्रेडिट", "ಇನ್ಪುಟ್ ತೆರಿಗೆ ಕ್ರೆಡಿಟ್", "ಐಟಿಸಿ", "ಇನ್ಪುಟ್ ಕ್ರೆಡಿಟ್", "itc eshtu"),
    "missing supplier bills": ("missing bills", "missing invoices", "to chase", "bill kam", "supplier bill nahi", "गायब बिल", "कम बिल", "सप्लायर के बिल नहीं", "ಕಾಣೆಯಾದ ಬಿಲ್", "ಬಿಲ್ ಕಾಣೆಯಾಗಿದೆ", "bill kadime", "supplier bill bandilla", "bill illa"),
    "mismatched bills": ("bill mismatch", "mismatch", "mismatched invoices", "bill nahi mila", "बिल में अंतर", "बिल मेल नहीं", "ಬಿಲ್ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ", "ಬಿಲ್ ವ್ಯತ್ಯಾಸ", "bill sari illa", "bill match agilla"),
    "cash ledger": ("shortfall", "cash shortfall", "cash needed", "cash kam", "नकद बही", "नकद की कमी", "ನಗದು ಲೆಡ್ಜರ್", "ನಗದು ಕೊರತೆ", "cash kadime", "nagadina korate"),
    "profit loss": ("profit", "loss", "net profit", "munafa", "nuksan", "मुनाफा", "लाभ", "नुकसान", "ನಷ್ಟ", "ಲಾಭ", "labha", "nashta"),
    "sales income": ("sales", "income", "revenue", "bikri", "kamai", "बिक्री", "आमदनी", "आय", "ಮಾರಾಟ", "ಆದಾಯ", "maarata", "aadaya", "aadaaya"),
    "expenses": ("expense", "spending", "kharch", "खर्च", "व्यय", "ವೆಚ್ಚ", "ಖರ್ಚು", "kharchu", "vechha"),
    "cash balance": ("cash on hand", "cash in hand", "cash bacha", "नकद शेष", "कितना नकद बचा", "ನಗದು ಬಾಕಿ", "ಕೈಯಲ್ಲಿರುವ ನಗದು", "kaiyalli cash", "cash ulidide"),
    "trial balance": ("books balanced", "balanced", "debits equal credits", "kitab barabar", "hisab barabar", "ट्रायल बैलेंस", "हिसाब बराबर", "ಟ್ರಯಲ್ ಬ್ಯಾಲೆನ್ಸ್", "ಲೆಕ್ಕಗಳು ಸರಿಯಾಗಿವೆಯೇ", "lekka sari"),
    "assets": ("asset", "what i own", "things owned", "sampatti", "संपत्ति", "संपत्तियां", "ಆಸ್ತಿ", "ಸ್ವತ್ತುಗಳು", "aasthi", "asti"),
    "liabilities": ("liability", "total debt", "denadari", "देनदारियां", "देनदारी", "देयताएं", "ಹೊಣೆಗಾರಿಕೆ", "ಬಾಧ್ಯತೆಗಳು", "saala", "honnegarike"),
    "capital": ("net worth", "owner equity", "equity", "poonji", "पूंजी", "निवल संपत्ति", "ನಿವ್ವಳ ಮೌಲ್ಯ", "ಬಂಡವಾಳ", "bandavaala", "bandavala"),
    "receivables": ("receivable", "customers owe", "customers owe me", "money to receive", "grahak se lena", "ग्राहकों से लेना", "प्राप्य", "ಗ್ರಾಹಕರಿಂದ ಬರಬೇಕಾದ ಹಣ", "ಪಡೆಯಬೇಕಾದ ಹಣ", "grahakarinda barabeku", "customers inda barabeku"),
    "payables": ("accounts payable", "i owe", "supplier dues", "money to pay", "supplier ko dena", "सप्लायर को देना", "देय राशि", "ಪೂರೈಕೆದಾರರಿಗೆ ಕೊಡಬೇಕಾದ ಹಣ", "ಕೊಡಬೇಕಾದ ಹಣ", "supplier ge kodabeku", "nanu kodabeku"),
}

# Loose keywords that count only when the QUESTION contains them; they never decide which family a fact belongs to,
# so a generic word like "tax" cannot pull "Input tax credit" into "tax payable".
QUESTION_ONLY = {
    "tax payable": ("tax", "टैक्स", "जीएसटी", "कितना देना", "ತೆರಿಗೆ", "ಕಟ್ಟಬೇಕು", "ಜಿಎಸ್ಟಿ", "dena hai", "kattabeku"),
    "due date": ("तारीख", "कब", "ದಿನಾಂಕ", "ಯಾವಾಗ", "tareekh", "dinanka", "yavaga"),
    "missing supplier bills": ("सप्लायर बिल", "बिल नहीं आए", "बिल नहीं", "बिल कम", "ಬಿಲ್ ಬಂದಿಲ್ಲ", "ಸರಬರಾಜುದಾರ", "bill banda illa"),
    "mismatched bills": ("बिल अलग", "रकम मेल", "बिल गलत", "ಬಿಲ್ ಬೇರೆ", "ಹೊಂದಿಕೆ"),
    "input credit": ("क्रेडिट", "ಕ್ರೆಡಿಟ್", "credit"),
    "cash ledger": ("नकद", "ನಗದು", "cash"),
    "profit loss": ("कमाई", "ಲಾಭ", "ನಷ್ಟ"),
}

COPY = {
    "en": ("The screen shows {label} as {value}.",
           "I can only answer from what is on this screen. You can ask about {labels}.",
           "A person needs to do that. Kosh AI never files returns and can explain the figures on this screen.",
           "These figures come from the screen you’re viewing and are not tax advice."),
    "hi": ("स्क्रीन पर {label} का मान {value} है।",
           "मैं सिर्फ़ इस स्क्रीन की जानकारी से जवाब दे सकता हूँ। आप इनके बारे में पूछ सकते हैं − {labels}।",
           "यह काम किसी व्यक्ति को करना होगा। Kosh AI कभी रिटर्न दाखिल नहीं करता और इस स्क्रीन के आंकड़े समझा सकता है।",
           "ये आंकड़े आपकी मौजूदा स्क्रीन से हैं और कर सलाह नहीं हैं।"),
    "kn": ("ಈ ಪರದೆಯಲ್ಲಿ {label} ಮೌಲ್ಯ {value} ಆಗಿದೆ.",
           "ಈ ಪರದೆಯಲ್ಲಿರುವ ಮಾಹಿತಿಯಿಂದ ಮಾತ್ರ ನಾನು ಉತ್ತರಿಸಬಲ್ಲೆ. ನೀವು ಇವುಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು − {labels}.",
           "ಈ ಕೆಲಸವನ್ನು ಒಬ್ಬ ವ್ಯಕ್ತಿ ಮಾಡಬೇಕು. Kosh AI ಎಂದಿಗೂ ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ ಮತ್ತು ಈ ಪರದೆಯ ಅಂಕಿಅಂಶಗಳನ್ನು ವಿವರಿಸಬಹುದು.",
           "ಈ ಅಂಕಿಅಂಶಗಳು ನೀವು ನೋಡುತ್ತಿರುವ ಪರದೆಯಿಂದ ಬಂದಿವೆ ಮತ್ತು ಇವು ತೆರಿಗೆ ಸಲಹೆಯಲ್ಲ."),
}

# Help answers: the lead for an answer quoted from the help without a model, and the reply when neither the screen nor the help covers a question.
HELP_COPY = {
    "en": ("From the Kosh AI help:",
           "That isn’t covered by the Kosh AI help or the figures on this screen, so I won’t guess. Ask what this page does, or about GST, books, Tally or cash in Kosh AI."),
    "hi": ("Kosh AI सहायता से (अंग्रेज़ी में):",
           "यह Kosh AI सहायता या इस स्क्रीन के आंकड़ों में नहीं है, इसलिए मैं अनुमान नहीं लगाऊँगा। पूछें कि यह पेज क्या करता है, या Kosh AI में GST, बही, Tally या नकदी के बारे में।"),
    "kn": ("Kosh AI ಸಹಾಯದಿಂದ (ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ):",
           "ಇದು Kosh AI ಸಹಾಯದಲ್ಲಿ ಅಥವಾ ಈ ಪರದೆಯ ಅಂಕಿಅಂಶಗಳಲ್ಲಿ ಇಲ್ಲ, ಆದ್ದರಿಂದ ನಾನು ಊಹಿಸುವುದಿಲ್ಲ. ಈ ಪುಟ ಏನು ಮಾಡುತ್ತದೆ ಎಂದು ಕೇಳಿ, ಅಥವಾ Kosh AI ನಲ್ಲಿ GST, ಲೆಕ್ಕ, Tally ಅಥವಾ ನಗದು ಬಗ್ಗೆ ಕೇಳಿ."),
}

OWNER_HELP_UNAVAILABLE = {
    "hi": "यह जवाब अभी हिंदी में उपलब्ध नहीं है। नीचे दिए गए सहायता विषय से शुरू करें।",
    "kn": "ಈ ಉತ್ತರ ಈಗ ಕನ್ನಡದಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಸಹಾಯ ವಿಷಯದಿಂದ ಪ್ರಾರಂಭಿಸಿ.",
}
MODEL_LINK = re.compile(r"\b(?:https?://|www\.)|(?<!\w)/[a-z]", re.IGNORECASE)

ACTION = re.compile(r"\b(?:file|pay|submit|change|delete)\b")
ACTION_PREFIX = re.compile(
    r"(?:please |kindly |(?:can|could|would|will) you |help me |(?:how (?:do i|to)|i (?:want|need) (?:you )?to) )*"
)
ACTION_PHRASE = re.compile(
    r"(?<!\S)(?:(?:file|pay|submit|change|delete|भुगतान|दाखिल|फाइल|फ़ाइल|जमा|बदल|डिलीट|हटा)"
    r" (?:kar do|karo|kar dijiye|कर दो|करो|कर दें|कर दीजिए|maadi|madi|ಮಾಡಿ)"
    r"|ಬದಲಿಸಿ|ಅಳಿಸಿ|ಸಲ್ಲಿಸಿ|ಪಾವತಿಸಿ|बदलो|हटाओ)(?!\S)"
)
LABEL_STOP_WORDS = set("a an am and are as at be by can do for how i is it me my of on or show tell the to was what when which with you your amount total".split())

# A sign after a digit is a separator (for example, in an ISO date).
SIGN = r"(?<!\d)[+−-]"
NUMBER = re.compile(
    rf"(?:(?P<sign>{SIGN})\s*)?(?:(?P<rupee>₹)\s*)?(?P<amount_sign>{SIGN}\s*)?"
    r"(?P<number>(?:\d{1,2}(?:,\d{2})+,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)"
    r"(?P<exponent>[eE][+−-]?\d+)?(?P<percent>\s*%)?"
)


def clean(text: str, limit: int) -> str:
    return "".join(
        " " if unicodedata.category(char) == "Cc" else char
        for char in text[:limit]
        if unicodedata.category(char) not in ("Cf", "Cs")
    )


class Fact(BaseModel):
    key: str = Field(max_length=40)
    label: str = Field(max_length=80)
    value: str | Decimal
    unit: Literal["INR", "count", "percent", "date", "text"]

    @field_validator("label")
    @classmethod
    def clean_label(cls, value):
        return clean(value, 80)

    @field_validator("value")
    @classmethod
    def clean_value(cls, value):
        return clean(value, 500) if isinstance(value, str) else value


class ScreenFacts(BaseModel):
    topic: str = Field(max_length=60)
    items: list[Fact] = Field(min_length=1, max_length=60)

    @field_validator("topic")
    @classmethod
    def clean_topic(cls, value):
        return clean(value, 60)


class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    locale: Locale
    facts: ScreenFacts | None = None      # pages without figures still get answers from the help
    page: str | None = Field(default=None, max_length=80, pattern=r"^/[a-z0-9/-]*$")

    @field_validator("question")
    @classmethod
    def clean_question(cls, value):
        return clean(value, 500)


class HelpSource(BaseModel):
    title: str
    page: str | None = None


class AskOut(BaseModel):
    answer: str
    used: list[str]
    source: Literal["rules", "model"]
    provider: str | None = None
    sources: list[HelpSource] | None = None
    grounded: Literal[True] = True


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).casefold()
    return " ".join("".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text).split())


def fact_score(question: str, fact: Fact) -> int:
    label = normalize(fact.label)
    words = set(question.split())
    label_hits = len(words & (set(label.split()) - LABEL_STOP_WORDS))
    key = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", fact.key)
    identity = f" {normalize(key)} {label} "
    question = f" {question} "
    synonym_hits = 0
    for family, aliases in SYNONYMS.items():
        phrases = (family, *aliases)
        if any(f" {phrase} " in identity for phrase in phrases):
            hits = (len(phrase.split()) for phrase in (*phrases, *QUESTION_ONLY.get(family, ())) if f" {phrase} " in question)
            synonym_hits = max(synonym_hits, max(hits, default=0))
    return label_hits + 2 * synonym_hits


def decimal_token(match: re.Match) -> Decimal:
    sign = (match["sign"] or match["amount_sign"] or "").strip()
    return Decimal((sign + match["number"].replace(",", "") + (match["exponent"] or "")).replace("−", "-"))


def format_value(fact: Fact) -> str:
    value = str(fact.value)
    if fact.unit in ("date", "text"):
        return value
    match = NUMBER.fullmatch(unicodedata.normalize("NFKC", value).strip())
    if match is None:
        return value
    try:
        amount = decimal_token(match)
    except InvalidOperation:
        return value
    if fact.unit == "percent":
        return f"{amount}%"
    # shortcut: preserve scientific notation for extreme exponents, expand only if screens start using them.
    if amount.adjusted() > 500:
        return f"₹{amount}" if fact.unit == "INR" else value
    with localcontext() as context:
        context.rounding = ROUND_HALF_UP
        if fact.unit == "count":
            return f"{amount:.0f}"
        whole, fraction = f"{amount.copy_abs():.2f}".split(".")
    if len(whole) > 3:
        leading = re.sub(r"(?<=\d)(?=(?:\d{2})+$)", ",", whole[:-3])
        whole = f"{leading},{whole[-3:]}"
    sign = "-" if amount.is_signed() else ""
    return f"₹{sign}{whole}.{fraction}"


def rules_answer(request: AskIn) -> AskOut:
    template, no_match, redirect, closing = COPY[request.locale]
    question = normalize(request.question)
    if ACTION.match(ACTION_PREFIX.sub("", question, count=1)) or ACTION_PHRASE.search(question):
        return AskOut(answer=redirect, used=[], source="rules")
    scored = [(fact_score(question, fact), fact) for fact in request.facts.items]
    ranked = sorted(scored, key=lambda entry: entry[0], reverse=True)
    top = ranked[0][0] if ranked else 0
    matches = [fact for score, fact in ranked if score and score * 2 >= top][:3]
    if not matches:
        labels = ", ".join(fact.label for fact in request.facts.items[:5])
        return AskOut(answer=no_match.format(labels=labels), used=[], source="rules")
    lines = [template.format(label=fact.label, value=format_value(fact)) for fact in matches]
    return AskOut(answer="\n".join([*lines, closing]), used=[fact.key for fact in matches], source="rules")


def model_facts(items: list[Fact]) -> list[dict]:
    return [{k: v for k, v in fact.model_dump(mode="json").items() if k != "key"} for fact in items]      # the model sees labels only, so it cannot echo internal field names


def numbers(text: str):
    return NUMBER.finditer(unicodedata.normalize("NFKC", text))


def validate_answer(answer: str, facts: list[Fact]) -> list[str] | None:
    if not isinstance(answer, str) or len(answer) > 600 or not answer.strip() or MODEL_LINK.search(answer):
        return None
    fact_numbers = [{decimal_token(match) for match in numbers(str(fact.value))} for fact in facts]
    cited = set()
    text = unicodedata.normalize("NFKC", answer)
    for match in numbers(text):
        amount = decimal_token(match)
        unit = "INR" if match["rupee"] else "percent" if match["percent"] else None
        matching = {fact.key for fact, values in zip(facts, fact_numbers)
                    if amount in values and (unit is None or unit == fact.unit)}
        if matching:
            cited.update(matching)
        elif not (
            len(match["number"]) == 1 and amount in (1, 2, 3)
            and not any(match[name] for name in ("sign", "rupee", "amount_sign", "exponent", "percent"))
            and re.match(r"\s+(?:facts?|items?|points?)\b", text[match.end():], re.IGNORECASE)
        ):
            return None
    prose = f" {normalize(answer)} "
    return list(dict.fromkeys(
        fact.key for fact in facts
        if fact.key in cited or (fact.label and f" {normalize(fact.label)} " in prose)
        or (fact.unit in ("date", "text") and fact.value and str(fact.value) in answer)
    ))


def validate_help(answer: str, sections: list, facts: list[Fact]) -> list[str] | None:
    """Every number in a help answer must be in the retrieved help or a screen figure; returns the screen figures cited."""
    if not isinstance(answer, str) or not answer.strip() or len(answer) > 700 or MODEL_LINK.search(answer):
        return None
    allowed = {abs(decimal_token(match)) for section in sections for match in numbers(f"{section.title} {section.body}")}
    fact_numbers = [{abs(decimal_token(match)) for match in numbers(str(fact.value))} for fact in facts]
    cited = []
    for match in numbers(answer):
        amount = abs(decimal_token(match))
        hits = [fact.key for fact, values in zip(facts, fact_numbers) if amount in values]
        if not hits and amount not in allowed:
            return None
        cited += hits
    return list(dict.fromkeys(cited))


def help_sources(sections: list, role: str | None) -> list[HelpSource]:
    return [HelpSource(title=s.title, page=s.page if (s.page == "/" or not s.page.endswith("/")) and can_open(role, s.page) else None)
            for s in sections]


def help_reply(body: AskIn, sections: list, role: str | None, claims: dict, llm_getter, budget) -> AskOut:
    lead = HELP_COPY[body.locale][0]
    answer = f"{lead}\n{help_kb.excerpt(sections[0])}"
    if role == "OWNER" and body.locale in OWNER_HELP_UNAVAILABLE:
        answer = sections[0].translations.get(body.locale, OWNER_HELP_UNAVAILABLE[body.locale])
    fallback = AskOut(answer=answer, used=[], source="rules",
                      sources=help_sources(sections[:1], role))
    facts = body.facts.items if body.facts else []
    try:
        llm = (llm_getter or claude_llm.llm_from_env)()
        if llm is None or not hasattr(llm, "help_answer"):
            return fallback
        budget.charge(claims["tenant_id"], "assistant", MODEL_CALLS_PER_HOUR)
        screen = {"topic": body.facts.topic, "items": model_facts(facts)} if body.facts else None
        raw = llm.help_answer(body.question, [{"title": s.title, "text": s.body} for s in sections], screen, body.locale, role)
        answer = clean(raw, 700).strip() if isinstance(raw, str) and len(raw) <= 700 else ""
        used = validate_help(answer, sections, facts)
        if used is not None:
            return AskOut(answer=answer, used=used, source="model", provider=getattr(llm, "response_provider", None),
                          sources=help_sources(sections, role))
    except HTTPException:
        raise
    except Exception:
        pass
    return fallback


def mount(app, need, llm_getter=None, *, budget):
    @app.post(ASK_PATH, response_model=AskOut, response_model_exclude_none=True, tags=["assistant"])
    def ask(body: AskIn, claims: dict = Depends(need("OWNER", "CA", "CLERK"))):
        role = claims["role"]
        audience = "owner" if role == "OWNER" else "ca" if role in CA else "both"
        if body.page and not can_open(role, body.page):
            body = body.model_copy(update={"page": None, "facts": None})
        if body.facts is None:
            question = normalize(body.question)
            if ACTION.match(ACTION_PREFIX.sub("", question, count=1)) or ACTION_PHRASE.search(question):
                return AskOut(answer=COPY[body.locale][2], used=[], source="rules")
            fallback = None
        else:
            fallback = rules_answer(body)
            if fallback.answer == COPY[body.locale][2]:
                return fallback
        if fallback is None or not fallback.used:
            sections = help_kb.index().search(body.question, body.page, audience=audience)
            if sections:
                return help_reply(body, sections, role, claims, llm_getter, budget)
            if fallback is None:
                return AskOut(answer=HELP_COPY[body.locale][1], used=[], source="rules")
            return fallback
        try:
            llm = (llm_getter or claude_llm.llm_from_env)()
            if llm is not None:
                budget.charge(claims["tenant_id"], "assistant", MODEL_CALLS_PER_HOUR)
                facts = {"topic": body.facts.topic, "items": model_facts(body.facts.items)}
                raw = llm.answer(body.question, facts, body.locale, role)
                answer = clean(raw, 600).strip() if isinstance(raw, str) and len(raw) <= 600 else ""
                used = validate_answer(answer, body.facts.items)
                if used is not None:
                    return AskOut(answer=answer, used=used, source="model", provider=getattr(llm, "response_provider", None))
        except HTTPException:
            raise
        except Exception:
            return fallback
        return fallback
