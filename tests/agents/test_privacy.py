import json
from types import SimpleNamespace as NS

import pytest
from taxsetu_agents import privacy
from taxsetu_agents.claude_llm import BILL_KEYS, ClaudeLlm
from taxsetu_agents.privacy import PrivacyError, PrivateMessages, Vault

BILL = """Lakshmi Textiles  GSTIN: 29ABCDE1234F1Z5  PAN ABCDE1234F
Ph: +91 98450 12345 / 080-2345678  lakshmi.tex@gmail.com  UPI lakshmi@okaxis
SBI A/c No: 3456 7890 1234  IFSC SBIN0001234  Aadhaar 2345 6789 0123  Ref AB12CD34EF56
Invoice No: INV-2026-042  Date 2026-12-01  HSN 52081190  Taxable 10,000.00  GST 18%  Total 10800.00"""
SECRETS = ("29ABCDE1234F1Z5", "ABCDE1234F", "98450", "2345678", "lakshmi.tex@gmail.com", "lakshmi@okaxis", "3456 7890 1234",
           "SBIN0001234", "2345 6789 0123", "AB12CD34EF56")


def msg(text):
    return NS(stop_reason="end_turn", content=[NS(type="text", text=text)])


class Fake:
    def __init__(self, *replies):
        self.replies, self.calls = list(replies), []
        self.messages = self

    def create(self, **kw):
        self.calls.append(kw)
        return self.replies.pop(0)


def test_every_identifier_is_masked_and_the_figures_are_not():
    v = Vault()
    masked = v.mask(BILL)
    assert not [s for s in SECRETS if s in masked]
    for kept in ("Lakshmi Textiles", "INV-2026-042", "2026-12-01", "52081190", "10,000.00", "18%", "10800.00"):
        assert kept in masked
    assert v.restore("GSTIN_1 / PHONE_1 / ACCOUNT_1") == "29ABCDE1234F1Z5 / +919845012345 / 345678901234"


def test_the_same_value_gets_the_same_token_and_unknown_tokens_stay():
    v = Vault()
    assert v.mask("29ABCDE1234F1Z5 then 29abcde1234f1z5") == "GSTIN_1 then GSTIN_1"
    assert v.restore("GSTIN_2") == "GSTIN_2"           # never invented: the GSTIN checksum then rejects it


def test_a_photo_is_read_here_and_only_masked_text_leaves():
    fake = Fake(msg(json.dumps({"supplier_gstin": "GSTIN_1", "supplier_name": "Lakshmi Textiles"})))
    llm = ClaudeLlm(fake)
    privacy_reader = lambda image: BILL if image == b"\xff\xd8photo" else ""
    llm.client.messages.read_photo = privacy_reader
    out = llm.extract_bill("", image=b"\xff\xd8photo")
    sent = fake.calls[0]
    wire = json.dumps(sent["messages"])
    assert '"image"' not in wire and "base64" not in wire
    assert not [s for s in SECRETS if s in wire]
    assert "GSTIN_1" in wire and "placeholders" in sent["system"]
    assert out["supplier_gstin"] == "29ABCDE1234F1Z5" and set(out) <= set(BILL_KEYS)


def test_an_unreadable_photo_fails_closed_and_sends_nothing():
    fake = Fake(msg("{}"))
    def unreadable(_image):
        raise PrivacyError("no text")
    llm = ClaudeLlm(fake)
    llm.client.messages.read_photo = unreadable
    with pytest.raises(PrivacyError):
        llm.extract_bill("", image=b"\xff\xd8blur")
    assert fake.calls == []


def test_text_calls_are_masked_too():
    fake = Fake(msg(json.dumps({"amount": "25000", "direction": "paid", "party": "ACCOUNT_1", "head": "", "date": "", "mode": "bank"})))
    out = ClaudeLlm(fake).extract_entry("paid 25000 to a/c 123456789012 call 9845012345")
    assert "123456789012" not in json.dumps(fake.calls[0]["messages"]) and "9845012345" not in json.dumps(fake.calls[0]["messages"])
    assert out["party"] == "123456789012"


def test_blocks_that_cannot_be_masked_are_refused():
    fake = Fake(msg("{}"))
    with pytest.raises(PrivacyError):
        PrivateMessages(fake).create(messages=[{"role": "user", "content": [{"type": "document", "source": {}}]}])
    assert fake.calls == []


def test_it_can_be_switched_off(monkeypatch):
    monkeypatch.setenv("TAXSETU_PRIVATE_AI", "0")
    fake = Fake(msg("{}"))
    assert ClaudeLlm(fake).client is fake


def test_missing_ocr_engine_fails_closed(monkeypatch):
    import sys
    import taxsetu_agents
    monkeypatch.setitem(sys.modules, "onnxruntime", None)              # importing it now raises ImportError
    monkeypatch.delitem(sys.modules, "taxsetu_agents.ocr", raising=False)
    monkeypatch.delattr(taxsetu_agents, "ocr", raising=False)
    with pytest.raises(privacy.OcrUnavailable):
        privacy.photo_text(b"\xff\xd8")


def test_the_operator_can_send_photos_as_before_and_text_is_still_masked(monkeypatch):
    monkeypatch.setenv("TAXSETU_PHOTOS", "model")
    fake = Fake(msg("{}"))
    image = {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": "AAAA"}}
    ClaudeLlm(fake).client.messages.create(messages=[{"role": "user", "content": [image, {"type": "text", "text": "GSTIN 29ABCDE1234F1Z5"}]}])
    sent = fake.calls[0]["messages"][0]["content"]
    assert sent[0] == image and "29ABCDE1234F1Z5" not in sent[1]["text"]


def test_text_regions_join_diagonally_and_stay_apart_across_a_gap():
    np = pytest.importorskip("numpy")
    from taxsetu_agents.ocr import _components
    mask = np.zeros((4, 8), bool)
    mask[0, 0:2] = mask[1, 2:4] = True                                 # touch only at a corner: one region
    mask[3, 6:8] = True                                                # separate
    assert sorted(len(c) for c in _components(mask)) == [1, 2]


@pytest.mark.parametrize("mode", ["RGB", "L", "RGBA"])
def test_the_on_server_reader_reads_a_printed_bill(mode):
    pytest.importorskip("onnxruntime")
    import io
    from PIL import Image, ImageDraw, ImageFont
    paper = (0, 0, 0, 0) if mode == "RGBA" else "white"
    img = Image.new(mode, (900, 400), paper)
    draw, font = ImageDraw.Draw(img), ImageFont.load_default(size=40)
    for y, line in ((40, "Lakshmi Textiles"), (140, "GSTIN 29ABCDE1234F1Z5"), (240, "Total 11800.00")):
        draw.text((40, y), line, fill="black", font=font)
    buf = io.BytesIO()
    img.rotate(-3, fillcolor=paper, expand=True).save(buf, "PNG")      # a slightly tilted photo
    text = privacy.photo_text(buf.getvalue())
    assert "29ABCDE1234F1Z5" in text.replace(" ", "") and "11800.00" in text and "Textiles" in text


def test_a_very_wide_photo_bounds_detector_input_and_returns_photo_pixels(monkeypatch):
    pytest.importorskip("onnxruntime")
    import io
    from PIL import Image
    from taxsetu_agents import ocr

    buf = io.BytesIO()
    Image.new("RGB", (3000, 45), "white").save(buf, "PNG")

    def detect(_outputs, inputs):
        _, _, height, width = inputs["image"].shape
        assert height % 32 == width % 32 == 0 and max(height, width) <= 2000
        pred = ocr.np.zeros((1, 1, height, width), dtype=ocr.np.float32)
        pred[0, 0, 8:24, width - 100:] = 1
        return [pred]

    monkeypatch.setattr(ocr, "_load", lambda: None)
    monkeypatch.setattr(ocr, "_det", NS(get_inputs=lambda: [NS(name="image")], run=detect))
    monkeypatch.setattr(ocr, "_read_lines", lambda img, quads: [(quads[0], "text", 1.0)])
    [(quad, _, _)] = ocr.read(buf.getvalue())
    assert max(x for x, _ in quad) == 3000
    assert all(0 <= y <= 45 for _, y in quad)


def test_failed_ocr_model_load_can_be_retried(monkeypatch):
    pytest.importorskip("onnxruntime")
    from taxsetu_agents import ocr

    detector = object()
    recognizer = NS(get_modelmeta=lambda: NS(custom_metadata_map={"character": "a"}))
    sessions = iter([detector, RuntimeError("model load failed"), detector, recognizer])

    def load_session(*args, **kwargs):
        session = next(sessions)
        if isinstance(session, Exception):
            raise session
        return session

    for name in ("_det", "_rec", "_chars"):
        monkeypatch.setattr(ocr, name, None)
    monkeypatch.setattr(ocr.ort, "InferenceSession", load_session)
    with pytest.raises(RuntimeError, match="model load failed"):
        ocr._load()
    ocr._load()
    assert (ocr._det, ocr._rec, ocr._chars) == (detector, recognizer, ["blank", "a", " "])


@pytest.mark.parametrize("value", ["29 ABCDE 1234 F1Z5", "ABCDE 1234 F", "987 654 3210", "+91 987-654-3210", "९८७६५४३२१०", "೯೮೭೬೫೪೩೨೧೦"])
def test_split_and_non_ascii_identifiers_are_masked(value):
    v = Vault()
    masked = v.mask(f"Supplier ref {value} paid")
    assert value not in masked and not any(ch.isdigit() for ch in masked.split("ref ")[1].split(" paid")[0].split("_")[0])


def test_a_name_after_an_honorific_is_masked_and_comes_back_unchanged():
    v = Vault()
    masked = v.mask("Received from Smt. Lakshmi Devi for Lakshmi Textiles")
    assert "Lakshmi Devi" not in masked and "Lakshmi Textiles" in masked
    assert v.restore(masked) == "Received from Smt. Lakshmi Devi for Lakshmi Textiles"
