"""Ask Kosh's knowledge base: the sections of help.md, found by keyword search (BM25).

Plain-Python retrieval keeps the answers inside Kosh AI's own help: no embedding service, nothing new to pay for.
ponytail: lexical BM25 over ~40 sections; switch to embeddings only if paraphrased questions start missing.
"""
import math
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Literal

HELP_FILE = Path(__file__).with_name("help.md")
Audience = Literal["ca", "owner", "both"]

STOP = set("""
a an and are as at be been by can could did do does doing for from get got had has have how i if in into is it its me my
of on or our please should so tell than that the their them then there these they this to us was we what when where which
who why will with would you your am any about want need know show give explain mean means
है हैं था थी थे का की के में से को कैसे कैसा क्या करें करूँ करना करते कर मैं मेरा मेरी मेरे यह ये इस इसे कौन कब कहाँ और या भी तो
पर लिए होता होती होते करता करती सकता सकती सकते हूँ चाहिए बताओ बताइए बताएं बताएँ हम आप अपना अपनी अपने एक कोई कुछ
ಏನು ಎಂದರೇನು ಎಂದರೆ ಮಾಡುತ್ತದೆ ಮಾಡಬಹುದು ಹೇಗೆ ಮಾಡುವುದು ಮಾಡಬೇಕು ಮಾಡಲಿ ನನ್ನ ನನಗೆ ನಾನು ಇದು ಈ ಯಾವುದು ಯಾವಾಗ ಎಲ್ಲಿ ಮತ್ತು ಅಥವಾ ಬಗ್ಗೆ ಹೇಳಿ ಇದೆ ಇದೆಯೇ ಏನಿದು ಯಾರು ಒಂದು
kya hai hain ho hota hoti kaise kare karen karna karu milega milta milti chahiye sakta sakte sakti mera meri mere ka ki ke me mein se ne ko yeh ye kab kahan aur bhi batao
enu hege madodu madbeku nanna idu yavaga elli mattu bagge heli ide
""".split())

# "What does this page do?" in any of the three languages: answer from the section for the page being viewed.
THIS_PAGE = re.compile(
    r"\b(?:this|current) (?:page|screen|section|tab)\b|\bwhat (?:can|do) i do here\b|\bhow (?:do i|to) use (?:this|it)\b"
    r"|इस (?:पेज|पन्ने|स्क्रीन)|यह (?:पेज|पन्ना|स्क्रीन)|यहाँ क्या|ಈ (?:ಪುಟ|ಪರದೆ)|ಇಲ್ಲಿ ಏನು|is page|ee page|ee puta"
)


@dataclass(frozen=True)
class Section:
    title: str
    page: str           # "*" (any page), an exact address, or a prefix ending in "/"
    audience: Audience
    keys: tuple[str, ...]
    body: str
    translations: dict[str, str]

    def on(self, page: str | None) -> bool:
        if not page or self.page == "*":
            return False
        return page == self.page or (self.page.endswith("/") and page.startswith(self.page))


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).casefold()
    return " ".join("".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text).split())


def tokens(text: str) -> list[str]:
    out = []
    for word in normalize(text).split():
        if word not in STOP and word.isascii() and len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]      # bills -> bill, approvals -> approval
        out.append(word)
    return out


def parse(text: str) -> list[Section]:
    sections = []
    for block in re.split(r"^## ", text, flags=re.M)[1:]:
        lines = block.strip().splitlines()
        meta = {}
        body = []
        for line in lines[1:]:
            name, _, value = line.partition(":")
            if not body and name in ("page", "keys", "audience", "hi", "kn") and value:
                meta[name] = value.strip()
            elif line.strip():
                body.append(line.strip())
        audience = meta["audience"]
        if audience not in ("ca", "owner", "both"):
            raise ValueError(f"Invalid help audience for {lines[0]}: {audience}")
        sections.append(Section(lines[0].strip(), meta.get("page", "*"), audience,
                                tuple(k.strip() for k in meta.get("keys", "").split(",") if k.strip()), " ".join(body),
                                {lang: meta[lang] for lang in ("hi", "kn") if lang in meta}))
    return sections


class Index:
    def __init__(self, sections: list[Section]):
        self.sections = sections
        self.docs = [tokens(f"{s.title} {s.title} {' '.join(s.keys)} {' '.join(s.keys)} {s.body}") for s in sections]
        self.phrases = [[f" {normalize(k)} " for k in s.keys] for s in sections]
        self.vocab = {word for doc in self.docs for word in doc}
        self.avg = sum(map(len, self.docs)) / len(self.docs)
        self.df = {}
        for doc in self.docs:
            for word in set(doc):
                self.df[word] = self.df.get(word, 0) + 1

    def known(self, word: str) -> str | None:
        """The index word a question word stands for. Hindi and Kannada add endings to nouns
        (ಟ್ಯಾಲಿಯಲ್ಲಿ = "in Tally"), so a non-Latin word may match an index word it starts with."""
        if word in self.vocab:
            return word
        if not word.isascii():
            stems = [v for v in self.vocab if len(v) >= 3 and not v.isascii() and word.startswith(v)]
            return max(stems, key=len, default=None)
        return None

    def search(self, question: str, page: str | None = None, limit: int = 3, *,
               audience: Audience | None = None) -> list[Section]:
        eligible = [i for i, s in enumerate(self.sections) if audience is None or s.audience in ("both", audience)]
        q = normalize(question)
        if THIS_PAGE.search(q):
            here = [self.sections[i] for i in eligible if self.sections[i].on(page)]
            if here:
                return here[:1]
        content = [w for w in tokens(question) if w not in STOP]
        mapped = [m for m in map(self.known, content) if m]
        if not content or len(mapped) * 2 <= len(content):
            return []     # mostly words the help never uses: outside Kosh AI, so say so instead of guessing
        n = len(self.sections)
        scores = []
        for i in eligible:
            doc = self.docs[i]
            score = 0.0
            for word in set(mapped):
                tf = doc.count(word)
                if tf:
                    idf = math.log(1 + (n - self.df[word] + 0.5) / (self.df[word] + 0.5))
                    score += idf * tf * 2.5 / (tf + 1.5 * (0.25 + 0.75 * len(doc) / self.avg))
            score += sum(3 for phrase in self.phrases[i] if len(phrase.split()) > 1 and phrase in f" {q} ")
            if score and self.sections[i].on(page):
                score += 1.0
            scores.append((score, i))
        scores.sort(reverse=True)
        top = scores[0][0] if scores else 0
        return [self.sections[i] for score, i in scores[:limit] if score > 0 and score * 2 >= top]


@lru_cache(maxsize=1)
def index() -> Index:
    return Index(parse(HELP_FILE.read_text(encoding="utf-8")))


def excerpt(section: Section, limit: int = 420) -> str:
    """The opening sentences of a section, cut at a sentence end, for answers given without a model."""
    out = ""
    for sentence in re.split(r"(?<=[.!?])\s+", section.body):
        if out and len(out) + len(sentence) + 1 > limit:
            break
        out = f"{out} {sentence}".strip()
    return out
