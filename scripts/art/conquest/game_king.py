"""The Dictator of game_scene.py, large, on his throne. He is the man of the user's pictures: his head, his
beard, his collar, his epaulettes and the front of his robe are cut from the Krigare intro (given.py,
2026-12-24), brought up FACE times; his arms, his open hands and his lap are the game's own Dictator, staged
with his hands round the planet (scripts/art/pose/prologue.ts `cradle`) and lit by it (solid.py)."""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from scene import REFS

from .realism import blur, edge, grid, hexf
from .solid import Lamp, SS, down, shade, unit, view

SOURCE = 'conquest-art/intro-krigare-2026-12-24/intro.png'  # 1920 x 720
FACE = 1.8
AXIS, CROWN = 959.5, 27  # his middle and the top of his head there
# His outline there, clockwise from his crown: head, ear, collar, epaulette, breast, robe.
# The right half of his outline there, his head to the end of his robe's front, the other its mirror; his collar
# is drawn (`collar`).
HALF = ((960, 27), (964, 27.3), (968, 28.5), (971.5, 30.6), (974.5, 33.4), (976.8, 37), (978.3, 41), (979, 45), (982, 48), (981, 56), (978.6, 63), (978, 76), (976, 87), (990, 87), (998, 83), (1009, 85), (1019, 93), (1024, 103.5), (1013, 116), (1003, 113.5), (997, 118), (996, 137.5), (983, 139), (982.5, 185))
OUTLINE = HALF + tuple((1920 - x, y) for x, y in reversed(HALF))
SCALE = 400  # pixels a metre of the staged body: its head is as large as the one drawn
REF = 'conquest-art/prologue-2026-12-28/pose/cradle'
PLUM = ('#12060f', '#2a0e2a', '#541a4e', '#8a2f78', '#c060a0')
GILT = ('#2a1808', '#7c5418', '#d4a038', '#ffe9a0')
FLESH = ('#34181a', '#7e4a3a', '#c68a68', '#f2c8a0', '#fff0d8')


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(s.astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def bust(cx, top, H, W):
    """The user's own man, from his crown to his lap, on the canvas: his colours and his mask."""
    src = Image.open(os.path.join(REFS, SOURCE)).convert('RGB')
    x0, y0, x1, y1 = 870, 20, 1050, 192
    big = Image.new('L', ((x1 - x0) * 4, (y1 - y0) * 4))
    ImageDraw.Draw(big).polygon([((x - x0 + 0.5) * 4, (y - y0 + 0.5) * 4) for x, y in OUTLINE], fill=255)
    size = round((x1 - x0) * FACE), round((y1 - y0) * FACE)
    src.paste(src.crop((950, 150, 970, 168)), (950, 170))  # his buckle: the planet hangs before it
    im = src.crop((x0, y0, x1, y1)).resize(size, Image.BICUBIC).filter(ImageFilter.UnsharpMask(1.3, 85, 1))
    m = np.asarray(big.resize(size, Image.BOX)) > 127
    left, up = round(cx - (AXIS - x0) * FACE), round(top - (CROWN - y0) * FACE)
    a = np.asarray(im) / 255.0
    grey = (a @ [0.3, 0.59, 0.11])[..., None]
    a = np.where((a[..., 2:] > a[..., :1]) & (a[..., 1:2] > a[..., :1] * 0.9), grey * [0.97, 0.98, 1.05], a)  # his beard: silver, no teal
    c, on = np.zeros((H, W, 3)), np.zeros((H, W), bool)
    h = min(size[1], H - up)
    lo, b = max(0, -up), left
    c[up + lo:up + h, b:b + size[0]] = a[lo:h]
    on[up + lo:up + h, b:b + size[0]] = m[lo:h]
    return c, on


def throne(c, cx, top):
    """The back of his throne: plum velvet tufted round gilt buttons, in a carved gold frame, and its armrests."""
    H, W, _ = c.shape
    y, x = grid(H, W)
    X, Y = x - cx, y - top
    # Straight sides under a round arch, its top above the picture.
    d = np.where(Y > 62, np.abs(X) - 131, (np.hypot(X / 131, np.minimum(Y - 62, 0) / 100) - 1) * 131)
    inner = d < 0
    # Diamonds of velvet, each a cushion.
    a, b = (X / 44 + Y / 52), (X / 44 - Y / 52)
    fa, fb = a - np.round(a), b - np.round(b)
    swell = np.cos(fa * np.pi) * np.cos(fb * np.pi)
    lum = 0.2 + 0.62 * np.clip(swell, 0, 1) ** 0.38 * (0.55 - 0.55 * (fa + fb) - 0.7 * (fa - fb))
    lum *= 1 - 0.45 * np.clip(Y / 260, 0, 1)
    lum *= 1 - 0.55 * np.exp(-(np.abs(d) / 22) ** 2)
    c[inner] = ramp(lum, PLUM[:4])[inner]
    ka, kb = np.round(a - 0.5) + 0.5, np.round(b - 0.5) + 0.5
    bx, by = (ka + kb) * 22, (ka - kb) * 26
    q = np.hypot(X - bx, Y - by)
    c[inner & (q < 5)] *= 0.55
    c[inner & (q < 3)] = ramp(0.62 - (X - bx + Y - by) * 0.1, GILT)[inner & (q < 3)]
    frame = (d >= 0) & (d < 25)
    bead = np.hypot(d - 12.5, (Y + 4) % 9 - 4.5)
    side = np.where(X < 0, 1, -1)
    prof = 0.4 + 0.34 * np.sin(d / 25 * np.pi * 4 * side + 0.6)
    prof = np.where(np.abs(d - 12.5) < 5, 0.12, prof)
    prof = np.where(bead < 4.2, 0.55 - 0.1 * ((d - 12.5) * -side + (Y + 4) % 9 - 4.5), prof)
    prof *= np.where(X < 0, 1.1, 0.78) * (1 - 0.25 * np.clip(Y / 300, 0, 1))
    c[frame] = ramp(prof, GILT)[frame]
    c[(np.abs(d) < 0.8) | (np.abs(d - 25) < 0.8)] = hexf('#160a08')
    lit = (d >= 23) & (d < 24.2)
    c[lit & (X < 0)] = hexf('#ffe9a0')
    # The armrests, coming towards us at each side: a scroll on a post.
    for s in (-1, 1):
        U, V = X * s - 146, Y - 268
        post = (np.abs(U) < 21) & (V > 10)
        c[post] = ramp(0.36 + 0.3 * np.cos(U / 21 * 2.4 + s * 0.5) + 0.12 * (np.abs(U) > 15), GILT)[post]
        r = np.hypot(U, V)
        scroll = r < 25
        nl = np.clip(0.42 + 0.3 * (-U * s - V) / 25 * np.sqrt(np.clip(1 - (r / 25) ** 2, 0, 1)) + 0.28 * np.cos(r / 25 * 9), 0, 1)
        c[scroll] = ramp(nl, GILT)[scroll]
        c[(np.abs(r - 25) < 0.9) | ((np.abs(np.abs(U) - 21) < 0.8) & (V > 22))] = hexf('#160a08')
    return (d < 25) | ((np.abs(np.abs(X) - 146) < 25) & (Y > 245))


def drape(g):
    """The normals of heavy silk: long folds that hang from the shoulder and gather at the elbow and the knee."""
    p = g.place
    u, v = p[..., 0], p[..., 1]
    f = np.sin(v * 58 + 26 * np.abs(u) + 2.4 * np.sin(u * 21 + v * 9)) * (0.55 + 0.45 * np.sin(v * 15 + np.abs(u) * 23 + 1.0))
    h = np.sin(u * 74 + 2.0 * np.sin(v * 13) + p[..., 2] * 20)
    n = g.normal.copy()
    n[..., 1] += 0.5 * f
    n[..., 0] += 0.34 * h - 0.2 * f * np.sign(u)
    return unit(n)


def collar(c, cx, top):
    """His collar: a stiff band round the back of his neck, plum inside, its edge gilt."""
    big = [Image.new('L', (c.shape[1] * 4, c.shape[0] * 4)) for _ in range(2)]
    for im, grow in zip(big, (2.4, 0)):
        d = ImageDraw.Draw(im)
        for s in (-1, 1):
            pts = ((22, 60), (42, 58), (53, 64), (57, 74), (52, 92), (40, 108), (18, 112))
            q = [((cx + s * (X + grow * (1 if X > 20 else 0)) + 0.5) * 4, (top + Y + grow * (-1 if Y < 80 else 0.6)) * 4) for X, Y in pts]
            d.polygon(q, fill=255)
    trim, lining = (np.asarray(im.resize((c.shape[1], c.shape[0]), Image.BOX)) > 127 for im in big)
    y, x = grid(*c.shape[:2])
    c[soft(trim, 2) > 0.05] *= 0.5
    c[trim] = ramp(0.78 - 0.004 * (x - cx) - 0.004 * (y - top - 60), GILT)[trim]
    fold = 0.12 + (np.abs(x - cx) - 24) / 80 + 0.06 * np.sin((x - cx) * 0.9 - (y - top) * 0.12)
    c[lining] = ramp(np.clip(fold * np.where(x < cx, 0.85, 1.1), 0, 1), PLUM)[lining]
    return trim


def body(cx, neck, planet):
    """His arms, hands and lap, lit by the arena's gold behind him, a soft front light and the planet:
    colours, mask, which of it are the arms, and its place on the canvas."""
    g = view(REF, SCALE, 0, 1.2)
    j = g.joints
    y, x = np.mgrid[0:g.on.shape[0], 0:g.on.shape[1]] / SS
    x0, y0 = round(cx - j[3][0]), round(neck - j[3][1])
    r, gr, b = (g.colour[..., i] for i in range(3))
    gold = (r > 0.4) & (gr > 0.55 * r) & (b < 0.4 * r)

    at = np.array(json.load(open(os.path.join(REFS, REF + '.json')))) * [1, 1, -1]  # view() from his front
    tilt = math.atan2(1.2 - 0.95, 9)
    at = at @ np.array([[1, 0, 0], [0, math.cos(tilt), math.sin(tilt)], [0, -math.sin(tilt), math.cos(tilt)]])

    def bone(a, q):
        """How far each sample is from the bone (metres), and how far down it."""
        v = at[q] - at[a]
        t = ((g.place - at[a]) @ v) / (v @ v)
        return np.linalg.norm(g.place - at[a] - np.clip(t, 0, 1)[..., None] * v, axis=-1), t
    arms, hand, cuff = (np.zeros(g.on.shape, bool) for _ in range(3))
    for a in (6, 10):
        up, _ = bone(a, a + 1)
        fore, t = bone(a + 1, a + 2)
        wrist = np.linalg.norm(g.place - at[a + 2], axis=-1)
        mine = (wrist < 0.21) & (t > 0.97) & (np.abs(r - gr) < 0.025) & (g.place[..., 1] > at[a + 2][1] - 0.09)  # the gloves, not the knees
        hand |= mine
        cuff |= (t > 0.8) & (t <= 0.97) & (fore < 0.08)
        arms |= mine | (up < 0.095) | ((fore < 0.078) & (t < 0.99))
    hand &= ~gold
    cloth = ~(hand | gold | cuff)
    n = unit(g.normal + (drape(g) - g.normal) * cloth[..., None])
    grey = np.ones(g.on.shape + (3,)) * 0.62
    shine = np.select([gold | cuff, hand], [0.7, 0.12], 0.06)
    lum = shade(g, grey, (shine, np.full(g.on.shape, 18.0)),
                [Lamp((-0.55, 0.65, 0.5), np.ones(3) * 0.95, 0.15, True), Lamp((0.8, 0.5, -0.3), np.ones(3) * 0.5, 0.05)],
                ((0.3,) * 3, (0.14,) * 3), n)[..., 0]
    # His sleeves in broad folds: the plates' seams and lights of the model under them blurred away.
    sleeve = (cloth & g.on).astype(float)
    lum = np.where(cloth, blur(np.where(cloth & g.on, lum, 0), 2) / blur(sleeve, 2).clip(1e-3), lum)
    col = np.where(hand[..., None], ramp(lum * 0.95, FLESH), np.where((gold | cuff)[..., None], ramp(lum, GILT), ramp(np.clip(np.round((lum * 1.12 - 0.06) * 11) / 11, 0, 1), PLUM)))
    # The planet's own light, from where it floats before him.
    px, py = planet[0] - x0, planet[1] - y0
    to = np.stack([(px - x) / SCALE, (y - py) / SCALE, 0.42 - g.place[..., 2]], -1)
    far = np.linalg.norm(to, axis=-1)
    k = np.clip((n * to).sum(-1) / far.clip(0.05) + 0.25, 0, 1.2) * np.clip(1.0 - (far - 0.12) / 0.38, 0, 1) ** 1.5
    hue = np.where((x < px)[..., None], np.array([0.42, 0.55, 1.0]), np.array([1.0, 0.42, 0.62]))
    hue = np.where(((y < py - 8) & (x > px))[..., None], np.array([0.45, 0.9, 1.0]), hue)
    # His lap sinks into the shade under the light he holds.
    low = np.clip(((y + y0) - planet[1] - 45) / 70, 0, 1)[..., None] * ~arms[..., None]
    col = col * (1 - 0.62 * low)
    col = col + (k * np.where(hand, 0.4, 0.3))[..., None] * hue
    col, cover = down(col, g.on)
    part = down(arms[..., None] * np.ones(3), g.on)[0][..., 0] > 0.5
    skin = down(hand[..., None] * np.ones(3), g.on)[0][..., 0] > 0.5
    m = cover > 0.5
    m[:round(neck - y0) + 8] = False  # his neck and head are the user's
    return col, m, part, skin, (x0, y0), j


def lines(c, m, dark=0.32):
    """A dark line in the edge of mask m, of its own colour: his arms apart from the robe behind them."""
    ring = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    c[ring] *= dark
    return ring


def rims(c, m, cx, k=0.75):
    """The teleporter's gold on the edge turned to it, at our left; a cold one on the other."""
    x = grid(*m.shape)[1]
    left = edge(m, -1, 0, 1) | (edge(m, 0, -1, 1) & (x < cx + 20))
    c[left] = c[left] * (1 - k) + np.array([1.0, 0.84, 0.5]) * k
    return c


def panel(c, cx, y0):
    """The front of his robe falls on between his knees from the row `y0` the user's own ends at, into the shade."""
    for y in range(y0, c.shape[0]):
        t = (y - y0) / 52
        c[y, cx - 40:cx + 41] = c[2 * y0 - y - 1 if y - y0 < 14 else y0 - 14, cx - 40:cx + 41] * (0.85 - 0.6 * t)


def padded(cx, top, H, W):
    """What his epaulettes cover: all above their lower edge."""
    y, x = grid(H, W)
    return y < top + np.interp(np.abs(x - cx), (40, 56, 78, 94, 115), (134, 138, 154, 161, 139))


def soft(m, r):
    return blur(m.astype(float), r)
