"""Read a bill photo on this server with the PP-OCRv4 models (Apache-2.0, from PaddleOCR).

The detector targets a 736 px short side within a 2000 px long-side limit. It uses a 0.3 mask threshold,
a 0.5 box score and a 1.6 expansion factor. Text regions are boxed using 8-connected components and PCA,
then cropped with Pillow's QUAD transform. The recogniser uses 48 px tall crops and a 0.5 text score.
ponytail: no 180-degree classifier, so an upside-down photo reads as junk and the bill checks ask a person; add the cls model if that happens.
"""
import io
import math
import os
from pathlib import Path
from threading import Lock

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

MODELS = Path(__file__).with_name("ocr_models")
_det = _rec = _chars = None
_load_lock = Lock()


def _load():
    global _det, _rec, _chars
    with _load_lock:
        if _det is not None:
            return
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = int(os.environ.get("TAXSETU_OCR_THREADS", "2"))      # all cores was 5x slower on a 12-core laptop
        det = ort.InferenceSession(str(MODELS / "ch_PP-OCRv4_det_infer.onnx"), opts, providers=["CPUExecutionProvider"])
        rec = ort.InferenceSession(str(MODELS / "ch_PP-OCRv4_rec_infer.onnx"), opts, providers=["CPUExecutionProvider"])
        chars = ["blank"] + rec.get_modelmeta().custom_metadata_map["character"].splitlines() + [" "]
        _det, _rec, _chars = det, rec, chars


def _norm(rgb: np.ndarray) -> np.ndarray:
    """RGB uint8 HxWx3 -> the models' input: BGR, scaled to [-1, 1], channels first."""
    return ((rgb[..., ::-1].astype(np.float32) / 255 - 0.5) / 0.5).transpose(2, 0, 1)


def _components(mask: np.ndarray) -> list:
    """8-connected components of a boolean image, each as a list of (row, first col, last col) runs."""
    parent, runs, prev = [], [], []

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    padded = np.zeros((mask.shape[0], mask.shape[1] + 2), np.int8)
    padded[:, 1:-1] = mask
    edges = np.diff(padded, axis=1)
    for y in range(mask.shape[0]):
        cur, j = [], 0
        for s, e in zip(np.flatnonzero(edges[y] == 1).tolist(), (np.flatnonzero(edges[y] == -1) - 1).tolist()):
            i = len(runs)
            runs.append((y, s, e))
            parent.append(i)
            while j < len(prev) and runs[prev[j]][2] < s - 1:
                j += 1
            k = j
            while k < len(prev) and runs[prev[k]][1] <= e + 1:       # touches this run, diagonals included
                a, b = find(i), find(prev[k])
                if a != b:
                    parent[a] = b
                k += 1
            cur.append(i)
        prev = cur
    groups: dict = {}
    for i, run in enumerate(runs):
        groups.setdefault(find(i), []).append(run)
    return list(groups.values())


def _boxes(pred: np.ndarray, sx: float, sy: float, size: tuple) -> list:
    """Detector probability map -> text-line quads (upper-left, lower-left, lower-right, upper-right) in photo pixels."""
    mask = pred > 0.3
    mask[1:] |= mask[:-1].copy()                                         # 2x2 dilation anchored at the bottom right
    mask[:, 1:] |= mask[:, :-1].copy()
    quads = []
    for runs in _components(mask)[:1000]:
        ys = np.concatenate([np.full(e - s + 1, y) for y, s, e in runs])
        xs = np.concatenate([np.arange(s, e + 1) for _, s, e in runs])
        if len(xs) < 4 or pred[ys, xs].mean() < 0.5:
            continue
        pts = np.stack([xs, ys], 1).astype(np.float64)
        c = pts.mean(0)
        vecs = np.linalg.eigh(np.cov((pts - c).T))[1]
        u = vecs[:, 1] if abs(vecs[0, 1]) >= abs(vecs[1, 1]) else vecs[:, 0]   # the more horizontal axis is the reading direction
        u = -u if u[0] < 0 else u
        v = np.array([-u[1], u[0]])
        pu, pv = (pts - c) @ u, (pts - c) @ v
        u0, u1, v0, v1 = pu.min(), pu.max(), pv.min(), pv.max()
        w, h = u1 - u0, v1 - v0
        if min(w, h) < 3:
            continue
        d = w * h * 1.6 / (2 * (w + h))                                  # DB "unclip": grow the shrunk text kernel back out
        u0, u1, v0, v1 = u0 - d, u1 + d, v0 - d, v1 + d
        if min(w, h) + 2 * d < 5:
            continue
        quad = [c + a * u + b * v for a, b in ((u0, v0), (u0, v1), (u1, v1), (u1, v0))]
        quads.append([(min(max(x * sx, 0), size[0]), min(max(y * sy, 0), size[1])) for x, y in quad])
    return quads


def _read_lines(img: Image.Image, quads: list) -> list:
    crops = []
    for q in quads:
        cw = max(1, int(max(math.dist(q[0], q[3]), math.dist(q[1], q[2]))))
        ch = max(1, int(max(math.dist(q[0], q[1]), math.dist(q[2], q[3]))))
        crop = img.transform((cw, ch), Image.Transform.QUAD, [n for p in q for n in p], Image.Resampling.BICUBIC)
        crops.append(crop.transpose(Image.Transpose.ROTATE_90) if ch / cw >= 1.5 else crop)
    order = sorted(range(len(crops)), key=lambda i: crops[i].width / crops[i].height)
    found = []
    for at in range(0, len(order), 6):
        batch = order[at:at + 6]
        ratio = max(320 / 48, max(crops[i].width / crops[i].height for i in batch))
        width = int(48 * ratio)
        x = np.zeros((len(batch), 3, 48, width), np.float32)
        for n, i in enumerate(batch):
            rw = min(width, math.ceil(48 * crops[i].width / crops[i].height))
            x[n, :, :, :rw] = _norm(np.asarray(crops[i].resize((rw, 48), Image.Resampling.BILINEAR)))
        out = _rec.run(None, {_rec.get_inputs()[0].name: x})[0]
        idx, prob = out.argmax(2), out.max(2)
        for n, i in enumerate(batch):
            keep = idx[n] != 0
            keep[1:] &= idx[n][1:] != idx[n][:-1]                       # CTC: drop blanks and repeats
            text = "".join(_chars[k] for k in idx[n][keep])
            score = float(prob[n][keep].mean()) if keep.any() else 0.0
            if text.strip() and score >= 0.5:
                found.append((quads[i], text, score))
    return found


def read(image: bytes) -> list:
    """Return (quad, text, score) tuples in EXIF-oriented photo pixels. Raise on invalid image bytes."""
    with Image.open(io.BytesIO(image)) as source:
        img = ImageOps.exif_transpose(source)
    ow, oh = img.size
    if "A" in img.getbands() or "transparency" in img.info:
        rgba = img.convert("RGBA")
        img = Image.new("RGB", rgba.size, "white")
        img.paste(rgba, mask=rgba.getchannel("A"))
    else:
        img = img.convert("RGB")
    img.thumbnail((2000, 2000))
    _load()
    w, h = img.size
    r = min(max(1, 736 / min(w, h)), 2000 / max(w, h))
    rw, rh = max(32, round(int(w * r) / 32) * 32), max(32, round(int(h * r) / 32) * 32)
    x = _norm(np.asarray(img.resize((rw, rh), Image.Resampling.BILINEAR)))[None]
    pred = _det.run(None, {_det.get_inputs()[0].name: x})[0][0, 0]
    quads = _boxes(pred, w / rw, h / rh, (w, h))
    found = _read_lines(img, quads) if quads else []
    if img.size != (ow, oh):
        found = [([(x * ow / w, y * oh / h) for x, y in q], text, score) for q, text, score in found]
    return found
