"""Colour ramps, noise and polygon masks shared by the 960 x 360 briefings and the opening. The lost conquest
that was drawn here is a given picture since 2026-12-24 (given.py)."""
import numpy as np
from PIL import Image

from .arena_hd import H, W
from .realism import grid, hexf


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


def poly(pts):
    """Any polygon pts as a mask (even-odd)."""
    y, x = grid(H, W)
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        cross = ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / ((y1 - y0) or 1e-9) + x0)
        m ^= cross
    return m
