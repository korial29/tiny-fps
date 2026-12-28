"""The bridge of the Terran fleet in welcome-terran: a bay window on the Dictator's rust-coloured planet and two of
the fleet's ships, the blue lamps and wall lockers of the user's advisor picture (given.py, 2026-12-24), a deck
polished enough to give the window back."""
import os

import numpy as np
from PIL import Image

from scene import REFS

from .game_ball import fbm
from .realism import blur, grid, hexf
from .welcome_cut import SOURCE

EYE = 168  # the horizon: the eyes of a man of the officer's height, a step back
SILL, DECK = 212, 250  # the window's foot; the far wall's
PLANET = (196, 128, 118)
FRAME = ('#05070f', '#0c1220', '#18233a', '#2c3d5c', '#5a7aa8')
POSTS = (-6, 96, 300, 424)  # the middles of the window's posts


def planet(c, x, y):
    """The planet of the arena: rust and ochre deserts, lit from the upper left, its thin air burning at the rim."""
    cx, cy, r = PLANET
    X, Y = (x - cx) / r, -(y - cy) / r
    d2 = X * X + Y * Y
    n = np.stack([X, Y, np.sqrt(np.clip(1 - d2, 0, 1))], -1)
    p = n * [2.0, 4.2, 2.0] + [3.0, 1.0, 5.0]
    warp = fbm(p * 0.8, 3, 3)
    land = fbm(p + warp[..., None] * 1.3, 9, 5)
    e = 0.05
    slope = fbm(p + [-e, e, 0] + warp[..., None] * 1.3, 9, 5) - land
    lit = np.clip(n @ (np.array([-0.62, 0.5, 0.6]) / 1.0) + 0.06, 0, 1) ** 0.8
    cols = [np.array(hexf(k)) for k in ('#5c2416', '#a34a24', '#cf7a3c', '#eab878')]
    t = np.clip(land * 1.6 + 1.5, 0, 2.999)
    i = t.astype(int)
    base = np.array(cols)[i] * (1 - (t - i)[..., None]) + np.array(cols)[i + 1] * (t - i)[..., None]
    crater = np.zeros(X.shape)
    rnd = np.random.default_rng(12)
    for _ in range(16):
        q = rnd.normal(size=3)
        q[2] = abs(q[2]) + 0.3
        q /= np.linalg.norm(q)
        size = rnd.uniform(0.03, 0.1)
        far = np.linalg.norm(n - q, axis=-1) / size
        crater += np.where(far < 1.0, -0.3 * ((n - q) @ [-0.7, 0.7, 0]) / size, 0) + 0.16 * np.exp(-((far - 1.08) / 0.14) ** 2)
    col = base * (lit * (1 - 1.1 * slope + crater))[..., None]
    rim = (1 - n[..., 2])
    col += np.array([1.0, 0.55, 0.28]) * (rim ** 3 * (0.12 + lit))[..., None]
    on = d2 < 1
    soft = np.clip((1 - np.sqrt(d2)) * r + 0.5, 0, 1)[..., None]
    air = np.exp(-np.clip(np.sqrt(d2) - 1, 0, None) * r / 9.0) * np.clip(0.55 - 0.45 * (X * 0.75 - Y * 0.6), 0, 1) * ~on
    c = c + np.array([0.9, 0.42, 0.2])[None, None] * air[..., None] * 0.55
    return c * (1 - soft * on[..., None]) + np.clip(col, 0, 1) * soft * on[..., None]


def ship(c, cx, cy, s, face):
    """One of the fleet, side on, a dark hull against the light: a long wedge, a bridge tower, its lamps and drives."""
    H, W, _ = c.shape
    y, x = grid(H, W)
    X, Y = (x - cx) * face / s, (y - cy) / s
    hull = (X > -30) & (X < 34) & (Y < 3.2 - 0.02 * X) & (Y > -3.0 + np.clip(X, 0, None) * 0.15)
    hull |= (X > -22) & (X < -8) & (Y > -8) & (Y < 0)
    hull |= (X > -18) & (X < -13) & (Y > -11) & (Y < 0)
    hull |= (X > -27) & (X < 2) & (Y > 2) & (Y < 5.4)
    plate = np.clip(0.55 - Y * 0.09, 0.15, 1)[..., None]
    c[hull] = (np.array(hexf('#46587a')) * plate)[hull]
    top = hull & ~np.roll(hull, 1, 0)
    c[top] = hexf('#c8b4a4')
    c[hull & (np.abs(Y - 1.2) < 0.5 / s) & (x.astype(int) % 4 < 2)] = hexf('#bfe2ff')
    c[hull & (np.abs((X + 4) % 11 - 5) < 0.4)] *= 0.6
    drive = np.exp(-(((X + 33) / 5) ** 2 + ((Y - 1) / 2.4) ** 2)) * (X < -29)
    return c + drive[..., None] * np.array([0.35, 0.7, 1.0])


def bar(c, box, tone, light=0.0):
    """A bevelled block of the frame: lit above, dark below."""
    x0, y0, x1, y1 = box
    x0, x1 = max(0, x0), min(c.shape[1], x1)
    base = np.array(hexf(FRAME[tone]))
    c[y0:y1, x0:x1] = base * (1 + light)
    c[y0:y0 + 1, x0:x1] = hexf(FRAME[min(tone + 2, 4)])
    c[y1 - 2:y1, x0:x1] = hexf(FRAME[0])


def lamps(c, y, x0, x1, step=21):
    """The row of blue and white lamps under the window, as the user's."""
    H, W, _ = c.shape
    yy, xx = grid(H, W)
    for k, x in enumerate(range(x0, x1, step)):
        d = np.hypot(xx - x, yy - y)
        hot = np.array([0.95, 0.97, 1.0]) if k % 3 == 1 else np.array([0.4, 0.66, 1.0])
        c += (np.exp(-(d / 5.5) ** 2) * 0.5)[..., None] * hot * [0.6, 0.8, 1.0]
        c[d < 2.4] = hot
    return c


def room(H, W):
    """The bay with nobody in it."""
    y, x = grid(H, W)
    rnd = np.random.default_rng(4)
    c = np.zeros((H, W, 3)) + np.array([0.008, 0.012, 0.03])
    c += np.clip(fbm(np.stack([x / 90, y / 60, x * 0], -1), 31, 4), 0, 1)[..., None] * np.array([0.03, 0.035, 0.09])
    for _ in range(260):
        px, py, b = rnd.integers(0, 440), rnd.integers(0, SILL), rnd.random() ** 3
        c[py, px] = np.array([0.75, 0.85, 1.0]) * (0.25 + 0.75 * b)
        if b > 0.75:
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                c[min(py + dy, H - 1), max(px + dx, 0)] = np.array([0.3, 0.42, 0.7])
    c = planet(c, x, y)
    c = ship(c, 358, 66, 1.25, -1)
    c = ship(c, 262, 178, 0.6, -1)
    # The far wall right of the window: the lockers of the user's picture.
    src = Image.open(os.path.join(REFS, SOURCE)).convert('RGB')
    k = src.width / 960
    wall = np.asarray(src.crop([round(v * k) for v in (733, 0, 885, 198)]).resize((190, 248), Image.LANCZOS)) / 255.0
    c[:248, 424:614], c[:248, 614:804], c[:248, 804:960] = wall, wall[:, ::-1], wall[:, :156]
    c[:DECK, 424:] *= (0.95 - 0.35 * np.clip((x[:DECK, 424:] - 700) / 260, 0, 1))[..., None]
    # The window's frame: lintel, posts, sill, the wall under it.
    bar(c, (0, 0, 436, 13), 2)
    bar(c, (0, 13, 436, 18), 1)
    for px in POSTS:
        for lo, hi, tone in ((-9, 9, 1), (-6, 6, 2), (-1, 1, 1)):
            q = slice(max(0, px + lo), max(0, px + hi))
            c[14:SILL, q] = hexf(FRAME[tone])
        # The planet's glow on the post's edge turned to it, the room's blue on the other.
        warm, cold = (px + 8, px - 9) if px < PLANET[0] else (px - 9, px + 8)
        for q, col, a in ((warm, '#d08048', 0.75), (cold, FRAME[3], 0.8)):
            if 0 <= q < W:
                c[18:SILL, q] = c[18:SILL, q] * (1 - a) + np.array(hexf(col)) * a
        for v in (44, 108, 172):
            for q in (px - 4, px + 3):
                if q >= 0:
                    c[v:v + 2, q:q + 2] = hexf(FRAME[4])
    bar(c, (0, SILL, W, SILL + 5), 3)
    bar(c, (0, SILL + 5, W, SILL + 17), 1)
    c = lamps(c, SILL + 11, 12, W)
    bar(c, (0, SILL + 17, W, DECK), 1, -0.15)
    for q in range(40, W, 118):
        c[SILL + 18:DECK - 2, q:q + 1] = hexf(FRAME[0])
        c[SILL + 18:DECK - 2, q + 1:q + 2] = hexf(FRAME[2])
    return deck(c, x, y)


def deck(c, x, y):
    """The deck: plates in perspective to a point under his chest, the room above given back, blurred and dim."""
    H, W, _ = c.shape
    vx = 520
    rows = np.arange(DECK, H)
    back = c[np.clip(2 * DECK - rows - 1, 0, H - 1)]
    back = np.dstack([blur(back[..., k], 2) for k in range(3)])
    near = np.clip((rows - DECK) / (H - DECK), 0, 1)[:, None]
    base = np.array(hexf('#141c2c')) * (0.75 + 0.75 * near)[..., None]
    out = base + back * (0.5 - 0.22 * near)[..., None]
    z = 1.0 / (rows - EYE)[:, None]
    across = (x[DECK:] - vx) * z * 1.45
    along = 95.0 / (rows - EYE)[:, None]
    grit = np.random.default_rng(8).random(across.shape)
    out *= (0.95 + 0.1 * grit)[..., None]
    lane = np.abs(across - np.round(across)) / z / 1.45
    step = np.abs(along * 4 - np.round(along * 4)) * (rows - EYE)[:, None] ** 2 / 95 / 4
    seam = (lane < 0.9) | (step < 0.7)
    out[seam] *= 0.45
    lip = ((lane >= 0.9) & (lane < 1.9)) | ((step >= 0.7) & (step < 1.6))
    out[lip] = out[lip] * 1.12 + 0.018
    c[DECK:] = out
    return c
