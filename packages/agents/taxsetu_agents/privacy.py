"""Pseudonymise identifiers before anything reaches a hosted model, and restore them in its answer.

`PrivateMessages` wraps the `client.messages` seam that ClaudeLlm calls, so every provider (Anthropic, Lyzr, Groq/xAI) gets the same treatment:
  * text: GSTIN, PAN, Aadhaar, phone, e-mail, UPI ID, IFSC, bank account numbers and any long letter+digit code become tokens such as
    GSTIN_1. The mapping lives only in this request's memory: it is never logged, stored or sent.
  * images: by default, the built-in reader (ocr.py) reads photos on this server and only masked text is sent.
    Unreadable photos raise PrivacyError. Operators can set TAXSETU_PHOTOS=model to send photos to the provider as a fallback.
  * the reply: tokens are swapped back for the real values, which the deterministic checks then validate as before (GSTIN checksum, totals).
Masking is lossless, so over-masking (an invoice number that looks like an account number) costs nothing: the token comes back as the same value.
TAXSETU_PRIVATE_AI=0 bypasses this wrapper.
Digits in any script (Devanagari ९, Kannada ೯) are read as ASCII first, so a phone typed in Hindi is masked too.
ponytail: a person's name is masked only after an honorific (Mr, Smt, Shri, Dr...); other names, business names and addresses still
reach the provider (business names are fields the model must read). Add a local NER pass if that matters.
"""
import base64
import os
import re
from types import SimpleNamespace

# Most specific first: a GSTIN contains a PAN, an e-mail contains what looks like a UPI ID.
PATTERNS = (
    ("GSTIN", re.compile(r"\b\d{2}[ -]?[A-Z]{5}[ -]?\d{4}[ -]?[A-Z][ -]?[0-9A-Z][ -]?Z[ -]?[0-9A-Z]\b", re.I)),   # OCR often splits it: 29 ABCDE 1234 F1Z5
    ("EMAIL", re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")),
    ("UPI", re.compile(r"\b[\w.-]{2,}@[a-z]{2,}\b", re.I)),
    ("NAME", re.compile(r"\b(?:Mr|Mrs|Ms|Miss|Shri|Sri|Smt|Kumari|Dr)\.?[ \t]+(?P<v>[A-Z][a-z]+(?:[ \t]+[A-Z][a-z]*\.?){0,2})")),
    ("PAN", re.compile(r"\b[A-Z]{5}[ -]?\d{4}[ -]?[A-Z]\b", re.I)),
    ("IFSC", re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b", re.I)),
    ("ACCOUNT", re.compile(r"(?i)\b(?:a/c|acct|account|ac)\b[\s.:#-]{0,4}(?:no|number)?[\s.:#-]{0,4}(?P<v>\d[\d -]{6,20}\d)\b")),
    ("AADHAAR", re.compile(r"\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b")),
    ("PHONE", re.compile(r"(?<![\d.,])(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}\b(?![.,]\d)")),
    ("PHONE", re.compile(r"(?<![\d.,])(?:\+?91[ -]?|0)?[6-9]\d{2}[ -]\d{3}[ -]\d{4}\b(?![.,]\d)")),               # 987 654 3210
    ("PHONE", re.compile(r"(?<![\d.,-])0\d{2,4}[ -]\d{6,8}\b(?![.,]\d)")),                 # landline with its STD code: 080-2345678
    ("ACCOUNT", re.compile(r"(?<![\d.,])\d{11,18}\b(?![.,]\d)")),
    ("ID", re.compile(r"\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{10,}\b", re.I)),     # an ID the rules above missed, e.g. a GSTIN misread by OCR
)
KINDS = sorted({kind for kind, _ in PATTERNS})
TOKEN = re.compile(r"\b(" + "|".join(KINDS) + r")_(\d+)\b")
NOTE = (" Identifiers in the data were replaced with placeholders such as GSTIN_1, PHONE_2 or ID_3. Treat each placeholder as the value it "
        "stands for and copy it exactly as written wherever that value belongs.")
PHOTO_INTRO = ("Text read from the bill photo, one printed line per row (cells separated by ' | '). The reader often drops the spaces "
               "in large headings, so write names with their spaces restored (NEWINDIATRADERS is New India Traders):\n")


class PrivacyError(Exception):
    """The input could not be made safe to send (for example, a photo the local OCR could not read). Nothing was sent."""


class OcrUnavailable(PrivacyError):
    """This server has no local OCR engine, so photos are refused rather than sent."""


class Vault:
    """Per-request token <-> value map. Same value, same token, so the model can still see that two lines share a GSTIN."""

    def __init__(self):
        self.by_value, self.by_token = {}, {}

    def __bool__(self):
        return bool(self.by_token)

    def _token(self, kind: str, value: str) -> str:
        key = (kind, re.sub(r"[ -]", "", value).upper() if kind not in ("EMAIL", "UPI", "NAME") else value)
        if key not in self.by_value:
            n = sum(1 for k in self.by_value if k[0] == kind) + 1
            self.by_value[key] = token = f"{kind}_{n}"
            self.by_token[token] = key[1]
        return self.by_value[key]

    def mask(self, text: str) -> str:
        if not isinstance(text, str):
            return text
        if not text.isascii():
            text = re.sub(r"\d", lambda m: str(int(m.group())), text)          # ९८७६... -> 9876...: the patterns below are ASCII
        def swap(m, kind):
            if "v" not in m.re.groupindex:
                return self._token(kind, m.group(0))
            s, e = m.start("v") - m.start(), m.end("v") - m.start()           # keep the label ("A/c No:"), mask only the number
            return m.group(0)[:s] + self._token(kind, m.group("v")) + m.group(0)[e:]
        for kind, pattern in PATTERNS:
            text = pattern.sub(lambda m, kind=kind: swap(m, kind), text)
        return text

    def restore(self, text: str) -> str:
        """Unknown tokens stay as they are; the checks downstream then reject them (an invalid GSTIN asks a person)."""
        return TOKEN.sub(lambda m: self.by_token.get(m.group(0), m.group(0)), text) if isinstance(text, str) and self else text


def photo_text(image: bytes) -> str:
    """Read a photo on this server. Rows are rebuilt from the OCR boxes so table cells stay on their line."""
    try:
        from . import ocr
    except ImportError:
        raise OcrUnavailable("reading photos on this server needs onnxruntime, numpy and pillow (pip install 'taxsetu-agents[ocr]')") from None
    try:
        found = ocr.read(image)
    except Exception:
        raise PrivacyError("this photo could not be read on our server") from None
    boxes = sorted(((min(p[1] for p in box), max(p[1] for p in box), min(p[0] for p in box), text) for box, text, _score in found or ()))
    rows: list[list] = []
    for top, bottom, left, text in boxes:
        if rows and top < (rows[-1][0][0] + rows[-1][0][1]) / 2:        # starts above the middle of the row's first box: same printed line
            rows[-1].append((top, bottom, left, text))
        else:
            rows.append([(top, bottom, left, text)])
    lines = [" | ".join(t for *_, t in sorted(row, key=lambda b: b[2])) for row in rows]
    if not any(line.strip() for line in lines):
        raise PrivacyError("no text could be read from this photo on our server")
    return "\n".join(lines)


class PrivateMessages:
    def __init__(self, messages, read_photo=photo_text, send_photos: bool | None = None):
        """send_photos (default off; TAXSETU_PHOTOS=model turns it on): pass bill photos to the provider as images, the
        pre-masking behaviour, kept as an instant fallback if on-server reading misbehaves. Text is masked either way."""
        self.messages, self.read_photo = messages, read_photo
        self.send_photos = send_photos if send_photos is not None else os.environ.get("TAXSETU_PHOTOS", "local") == "model"

    def __getattr__(self, name):           # provider-specific attributes (e.g. Lyzr agent IDs) pass through
        return getattr(self.messages, name)

    def _block(self, block, vault: Vault):
        if not isinstance(block, dict):
            return block
        if block.get("type") == "image":
            if self.send_photos:
                return block
            return {"type": "text", "text": PHOTO_INTRO + vault.mask(self.read_photo(base64.b64decode(block["source"]["data"])))}
        if block.get("type") == "text":
            return {**block, "text": vault.mask(block["text"])}
        raise PrivacyError(f"refusing to send a {block.get('type')!r} block that cannot be masked")

    def create(self, **kw):
        vault = Vault()
        messages = []
        for m in kw.get("messages", []):
            content = m.get("content", "")
            content = vault.mask(content) if isinstance(content, str) else [self._block(b, vault) for b in content]
            messages.append({**m, "content": content})
        kw["messages"] = messages
        if vault:
            kw["system"] = (kw.get("system") or "") + NOTE
        msg = self.messages.create(**kw)
        if not vault:
            return msg
        content = [SimpleNamespace(type="text", text=vault.restore(b.text)) if getattr(b, "type", None) == "text" else b for b in msg.content]
        return SimpleNamespace(content=content, stop_reason=getattr(msg, "stop_reason", None), provider=getattr(msg, "provider", None))


def private(client, read_photo=photo_text):
    """The same client with its `messages` seam masked."""
    return SimpleNamespace(messages=PrivateMessages(client.messages, read_photo))
