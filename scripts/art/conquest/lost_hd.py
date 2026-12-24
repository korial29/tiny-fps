"""Colour ramps and noise, the opening's. The lost conquest
that was drawn here is a given picture since 2026-12-24 (given.py)."""
import numpy as np
from PIL import Image

from .realism import hexf


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(np.floor(s).astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def noise(h, w, cells, rnd, octaves=3):
    """Smooth noise in about -1..1 over h x w: random grids of `cells` columns, enlarged bicubic."""
    out = np.zeros((h, w))
    amp = 1.0
    for o in range(octaves):
        cw = cells * 2 ** o
        ch = max(2, round(cw * h / w))
        g = np.array([[rnd.uniform(-1, 1) for _ in range(cw + 3)] for _ in range(ch + 3)], dtype=np.float32)
        im = Image.fromarray(g, mode='F').resize((w + 3 * w // cw, h + 3 * h // ch), Image.BICUBIC)
        out += amp * np.asarray(im)[:h, :w]
        amp *= 0.5
    return out
