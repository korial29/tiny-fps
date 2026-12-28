"""What lies behind the Dictator's box in game_scene.py: the dark stands and their crowd, cut from the user's
own picture of the lost conquest (given.conquest_lost, 2026-12-24), so the arena is the same; the sand, and
on it the teleporter: three gold rings, a shaft of light standing in each."""
import os

import numpy as np
from PIL import Image

from scene import REFS

from .realism import blur, grid, hexf

SOURCE = 'conquest-art/lost-2026-12-24/lost.png'
STANDS = 1.15  # how large the far stands are, against the user's picture
RAIL = 207  # the row the far stands end at, the sand's first
FLOOR = 311  # the top of his box's own rail
RINGS = ((92, 252, 46), (216, 262, 54), (344, 252, 46))  # middle, radius: the three factions' landings
GOLD = np.array([1.0, 0.8, 0.42])


def cut(x0, x1, w, h):
    """The columns x0 to x1 of the user's stands, as w x h pixels ending at their rail's foot, 0..1."""
    src = Image.open(os.path.join(REFS, SOURCE)).convert('RGB')
    k = src.width / 960
    foot = 238
    return np.asarray(src.crop([round(v * k) for v in (x0, foot - h / STANDS, x1, foot)]).resize((w, h), Image.LANCZOS)) / 255.0


def stands(H, W, cx):
    """The stands, the sand and the teleporter, light and all, behind a man at `cx`."""
    y, x = grid(H, W)
    c = np.zeros((H, W, 3))
    w = round(356 * STANDS)
    c[:RAIL, :w] = cut(2, 358, w, RAIL)
    rest = round(338 * STANDS)  # past his own box there, hidden by his throne here
    side = cut(622, 960, rest, RAIL)
    c[:RAIL, w:w + 200] = side[:, :200]
    c[:RAIL, W - rest + 40:] = side[:, 40:]
    # Night over the far side: colder and paler with the height, so he stands clear of it.
    far = np.clip(1 - y / RAIL, 0, 1)[..., None]
    c = c * (0.92 - 0.2 * far) + np.array([0.035, 0.03, 0.07]) * (0.5 + 0.5 * far)
    # The sand, raked in level lines, lit where the rings burn.
    rnd = np.random.default_rng(7)
    grit = blur(rnd.random((H, W)), 1) - 0.5
    long_ = np.repeat(rnd.random((H, W // 12 + 1)), 12, 1)[:, :W] - 0.5
    lit = sum(np.exp(-(((x - rx) / (r * 2.0)) ** 2 + ((y - ry) / (r * 0.75)) ** 2)) for rx, ry, r in RINGS)
    sand = np.array([0.15, 0.1, 0.095]) * (1 + 1.3 * grit + 0.25 * long_)[..., None] + np.array([0.5, 0.33, 0.13]) * (
        lit * (0.8 + 1.5 * grit + 0.3 * long_))[..., None]
    c = np.where((y >= RAIL)[..., None], sand * (0.55 + 0.45 * np.clip((y - RAIL) / 25, 0, 1))[..., None], c)
    for rx, ry, r in RINGS:
        c = shaft(c, x, y, rx, ry, r, rnd)
    return c


def shaft(c, x, y, rx, ry, r, rnd):
    """One ring on the sand and its shaft of light, gone in the dark overhead."""
    u = (x - rx) / (r * (0.72 + 0.1 * (ry - y) / ry))
    inside = np.clip(1 - np.abs(u), 0, 1)
    foot = ry + np.sqrt(np.clip(1 - u ** 2, 0, 1)) * r * 0.2
    up = np.clip(y / ry, 0, 1)
    beam = (np.clip(inside * 5, 0, 1) * 0.16 + inside ** 1.5 * 0.34) * (0.25 + 0.75 * up ** 1.6) * (y < foot)
    beam *= 1 + 0.35 * np.sin(u * 9 + rx) * (inside > 0)
    c = c * (1 - 0.35 * beam[..., None]) + GOLD * beam[..., None]
    for k, (scale, lift, bright) in enumerate(((1.0, 0, 1.0), (0.74, 0, 0.8), (0.86, 26, 0.55), (0.8, 52, 0.32))):
        q = np.hypot((x - rx) / (r * scale), (y - ry + lift) / (r * scale * 0.27))
        line = np.clip(1 - np.abs(q - 1) * r * scale * 0.27 / 1.1, 0, 1)
        front = 1.0 if k < 2 else np.where(y > ry - lift, 1.0, 0.45)
        glow = np.clip(1 - np.abs(q - 1) / 0.5, 0, 1) ** 2 * 0.28
        a = (np.clip(line, 0, 1) * bright * front)[..., None]
        c = c * (1 - a) + np.array([1.0, 0.92, 0.66]) * a + GOLD * (glow * bright * front)[..., None]
    for _ in range(26):  # motes risen in the light
        px, py = round(rx + rnd.uniform(-0.8, 0.8) * r), round(ry - rnd.random() ** 1.6 * 200)
        if 0 <= py < c.shape[0] and 0 <= px < c.shape[1]:
            c[py:py + rnd.integers(1, 4), px] = GOLD * rnd.uniform(0.5, 1.0)
    return c


def rail(c, x0, x1):
    """His box's rail behind him, against the light of the arena: a gilt handrail on turned balusters."""
    H, W, _ = c.shape
    y, x = grid(H, W)
    on = (x >= x0) & (x < x1)
    pale, mid, deep, ink = (np.array(hexf(k)) for k in ('#ffdc8a', '#a8752c', '#4a2c18', '#120a12'))
    u = np.abs((x - x0) % 22 - 10.5)
    t = np.clip((y - FLOOR - 9) / 40, 0, 1)
    wide = 3.2 + 3.4 * np.sin(np.clip(t * 1.25, 0, 1) * np.pi) ** 2 + 2.0 * (t > 0.86)
    post = on & (y > FLOOR + 8) & (u < wide)
    c[on & (y > FLOOR + 8)] *= 0.4
    side = np.clip(((x - x0) % 22 - 10.5) / wide.clip(1), -1, 1)
    c[post] = (deep + (mid - deep) * np.clip(0.55 - side, 0, 1)[..., None] * 0.9)[post]
    c[on & (y > FLOOR + 8) & (np.abs(u - wide) < 0.7)] = ink
    for lo, hi, col in ((0, 1, pale), (1, 3, mid * 1.25), (3, 6, mid * 0.8), (6, 8, deep), (8, 10, ink)):
        c[on & (y >= FLOOR + lo) & (y < FLOOR + hi)] = col
    # The three shafts behind it light its top.
    glow = sum(np.exp(-((x - rx) / (r * 1.2)) ** 2) for rx, _, r in RINGS)
    top = on & (y >= FLOOR) & (y < FLOOR + 6)
    c[top] *= (0.62 + 0.5 * glow)[..., None][top]
    return c


def curtain(c):
    """The hanging of his box at our right, plum with a gold hem, drawn back by its cord: it closes the picture."""
    H, W, _ = c.shape
    y, x = grid(H, W)
    tie = 232
    hem = np.where(y < tie, W - 92 + 62 * (np.clip(y / tie, 0, 1) ** 2.2), W - 30 - 26 * np.clip((y - tie) / 70, 0, 1) ** 0.7)
    u = (x - hem) / (W - hem + 6)
    on = u >= 0
    fold = np.sin(np.clip(u, 0, 1) ** 0.8 * 17 + 0.5 * np.sin(y / 31)) * 0.5 + 0.28 * np.sin(u * 41 + y / 40)
    lum = np.clip(0.34 + 0.4 * fold - 0.18 * u, 0, 1)[..., None] * (0.75 + 0.25 * np.clip(y / H, 0, 1))[..., None]
    dark, mid, pale = (np.array(hexf(k)) for k in ('#12060f', '#4a1744', '#8a2f78'))
    cloth = np.where(lum < 0.5, dark + (mid - dark) * lum * 2, mid + (pale - mid) * (lum - 0.5) * 2)
    c[blur(on.astype(float), 4) > 0.02] *= 0.6
    c[on] = cloth[on]
    gold = np.array(hexf('#d4a038'))
    band = on & (x - hem < 5)
    c[band] = (gold * (0.55 + 0.45 * np.sin(y * 1.9 + x))[..., None])[band]
    c[on & (x - hem < 1)] = hexf('#ffe9a0')
    cord = on & (np.abs(y - tie - 3 * u) < 5)
    c[cord] = (gold * (0.62 + 0.4 * np.sin(x * 1.3 + y * 1.3))[..., None])[cord]
    return c
