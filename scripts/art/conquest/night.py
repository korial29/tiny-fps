"""The infiltration's briefing (docs/INFILTRATION.md; the user, 2026-12-28: "assaut sur sa base fortifiée, s'infiltrer,
trouver une issue et tuer l'officier, il y a ses gardes à déjouer. ça se passe de nuit dans le calme"): one marine down
on a knee behind a rock, the searchlight's pool on the slope before him, the fort by the moon, and in its one lit window
the officer. The eye goes him, the beam, the window: warm light is for lamps and that window alone.

On the user's own briefings' grid, 960 x 360. The fort is cast in perspective (night_fort.py), the bodies are the game's
own, staged (scripts/art/pose/night.ts), the land is painted (night_land.py). The rival's hangings and his men wear
brief_kit.THEIRS exactly, and nothing else does; our marine is the Terrans' own, in no banner colour.

Layers for an animation, each an argument of scene(): `sweep` slides the pool and its beam (metres), `flicker` the gate's
lamp, `breath` the marine's chest, `walk` the guard along his round (pixels)."""
from functools import lru_cache

import numpy as np
from PIL import Image

from scene import KEYS, rgb

from . import night_fort as fort
from . import night_land as land
from .brief_kit import OURS, THEIRS
from .given import nearest, oklab, fitted
from .night_hero import FIGHTERS, HERO, gun
from .night_men import H, REST, W, officer, small
from .night_trace import fbm, noise, unit
from .realism import B4, Picture, blur, selout

DITHER = 0.014
FINE = 0.024  # on the fighters who came after the palette was cut on the marine: fewer of its colours are theirs


@lru_cache(maxsize=8)
def ground(sweep, flicker):
    return fort.render(H, W, 2, sweep, flicker)


def backdrop():
    c = land.sky(H, W)
    land.ridge(c, 212, 62, 120, 51, (0.06, 0.085, 0.175), 0.5)
    land.ridge(c, 222, 44, 70, 57, (0.036, 0.052, 0.112), 0.3)
    rng = np.random.default_rng(5)
    for row, (tone, tall, foot, gap, lit) in enumerate((((0.03, 0.046, 0.098), 34, 224, 9, 0.35), ((0.017, 0.028, 0.06), 47, 231, 15, 0.45))):
        x = -10.0
        while x < 480 if row else x < W + 10:
            t = tall * rng.uniform(0.62, 1.2)
            land.pine(c, x, foot + rng.uniform(-2, 2), t, tone, int(rng.integers(1 << 30)), lit)
            x += gap * rng.uniform(0.5, 1.5)
    return c


def outlined(c, who):
    """Where a shape ends against the sky or the ground: a bright edge on the moon's side, a dark one away from it; a dark line
    where one stands before another."""
    out = c.copy()
    flat = np.array([k == 'ground' for _s, k, _n in fort.SHAPES] + [True])[who]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        o, open_ = np.roll(who, (dy, dx), (0, 1)), np.roll(flat, (dy, dx), (0, 1))
        edge = (who != o) & ~flat
        edge[:, [0, -1]] = edge[[0, -1]] = False  # the picture's own border
        inner, outer = edge & ~open_ & (who > o), edge & open_
        out[inner] = c[inner] * 0.55
        out[outer] = np.minimum(c[outer] * 1.7 + 0.02, 1) if dy + dx > 0 else c[outer] * 0.45
    return out


def window(c, tags, face):
    """The officer's window and the hangings beside it, on the building's face (its own metres u, v)."""
    on, u, v = face
    w = fort.WINDOW
    du, dv = u - w['u'], v - w['v']
    arch = np.where(dv > w['h'] - w['w'] * 0.45, np.sqrt(np.clip(1 - ((dv - w['h'] + w['w'] * 0.45) / (w['w'] * 0.45)) ** 2, 0, 1)), 1)
    glass = on & (dv > 0) & (dv < w['h']) & (np.abs(du) < w['w'] * arch)
    frame = on & (dv > -0.3) & (dv < w['h'] + 0.3) & (np.abs(du) < (w['w'] + 0.28) * np.where(arch < 1, np.sqrt(np.clip(arch, 0.1, 1)), 1)) & ~glass
    y, x = np.mgrid[0:H, 0:W].astype(float)
    ys, xs = np.nonzero(glass)
    cx, x0, x1, y0, y1 = xs.mean(), xs.min(), xs.max(), ys.min(), ys.max()
    # Its warmth on the wall round it, then the room: a lamp hanging right of the middle, a shelf, the curtains.
    r = np.hypot((x - cx) / 1.25, y - (y0 + y1) / 2)
    c[on] += (0.34 * np.exp(-np.maximum(r - 14, 0) / 15))[on][:, None] * fort.WARM
    lx, ly = cx + 11, y0 + 8
    glow = np.clip(1.12 - np.hypot(x - lx, (y - ly) * 1.1) / 44, 0.42, 1)
    room = np.stack([glow * 1.02, glow ** 1.35 * 0.8, glow ** 2.3 * 0.42], -1)
    c[glass] = room[glass]
    shelf = glass & (x > cx + 12) & (y > y0 + 15)
    c[shelf & (((y - y0).astype(int) % 6 == 3) | (noise(x / 1.6, np.floor((y - y0) / 6) * 7, 61) > 0.35))] *= 0.6
    drape = glass & ((x < x0 + 6 - (y - y0) * 0.09) | (x > x1 - 5 + (y - y0) * 0.09))
    c[drape] = (np.array([0.42, 0.17, 0.07]) * (1 + 0.45 * np.sin(x * 1.9))[..., None])[drape]
    c[glass & (np.hypot((x - lx) / 1.5, y - ly) < 2.6)] = (1.0, 0.95, 0.74)
    c[glass & (np.abs(x - lx) < 0.6) & (y < ly - 2)] = (0.3, 0.17, 0.08)
    c[frame] = c[frame] * 0.75 + np.array([0.1, 0.07, 0.03])
    c[frame & (np.roll(glass, -1, 0) | np.roll(glass, -1, 1) | np.roll(glass, 1, 1))] *= 0.55
    c[frame & np.roll(glass, 1, 0)] = (0.92, 0.66, 0.34)  # the sill
    officer(c, glass, int(cx) - 6, int(y0) + 6)
    # Two long hangings of the holder's, their light from the window and the moon.
    for side in (-1, 1):
        mid = w['u'] + side * 4.35
        a, b = u - mid, v - 5.6
        cloth = on & (np.abs(a) < 0.82) & (b > 0.35 * np.abs(a)) & (b < 5.6)
        fold = np.sin(a * 5.5 + 0.6 * np.sin(b * 1.7)) * 0.55 - side * a * 0.9 + 0.35 * (b / 5.6) + 0.12 * noise(x / 2, y / 3, 62)
        step = np.clip(np.floor(fold * 1.1 + 0.55), 0, 2).astype(int)
        tags[cloth] = step[cloth]
        chevron = cloth & (np.abs(b - 3.75 + np.abs(a) * 0.95) < 0.24) & (np.abs(a) < 0.62)
        tags[chevron] = 3
        rod = on & (np.abs(a) < 1.0) & (np.abs(b - 5.75) < 0.12)
        c[rod] = (0.5, 0.42, 0.26)
        edge = (np.roll(cloth, 1, 1) | np.roll(cloth, -1, 1) | np.roll(cloth, 1, 0)) & ~cloth
        c[edge] *= 0.45
    return cx, (y0 + y1) / 2


def beam(c, apex, inside, strength, colour, reach=None):
    """Light in the air from the lamp at `apex` to the pixels `inside` its pool: as wide as the pool from the lamp, brighter near it.
    `reach`: how far one that leaves the picture would go, no pool to stop it."""
    y, x = np.mgrid[0:H, 0:W].astype(float)
    a = np.arctan2(y - apex[1], x - apex[0])
    r = np.hypot(x - apex[0], y - apex[1])
    lo, hi = a[inside].min(), a[inside].max()
    bins = np.clip(((a - lo) / (hi - lo) * 63).astype(int), 0, 63)
    end = np.zeros(64)
    np.maximum.at(end, bins[inside], r[inside])
    if reach:
        end[:] = reach
    t = (a - lo) / (hi - lo)
    side = np.clip(np.minimum(t, 1 - t) / 0.16, 0, 1) * (0.72 + 0.28 * np.sin(np.clip(t, 0, 1) * np.pi))
    m = (t > 0) & (t < 1) & (r < end[bins] - 1)
    far = r / end.max()
    dust = 1 + 0.16 * fbm(t * 3.5, r / 70, 71, 3) + 0.1 * fbm(x / 9, y / 9, 72, 2)
    k = np.where(m, strength * side * (0.18 + 0.82 * np.exp(-far * 2.3)) * dust, 0)[..., None]
    c[:] = c * (1 - 0.55 * k) + np.array(colour) * k


def glow(c, x0, y0, size, strength, colour):
    y, x = np.mgrid[0:H, 0:W].astype(float)
    r = np.hypot(x - x0, y - y0)
    c += (strength * np.exp(-r / size))[..., None] * np.array(colour)


def lens(c, at, tall, wide, turn):
    """The lamp's mouth, burning."""
    y, x = np.mgrid[0:H, 0:W].astype(float)
    ca, sa = np.cos(turn), np.sin(turn)
    p, q = (x - at[0]) * ca + (y - at[1]) * sa, -(x - at[0]) * sa + (y - at[1]) * ca
    r = np.hypot(p / wide, q / tall)
    c[r < 1.28] = (0.09, 0.1, 0.13)
    c[r < 1] = (1.0, 0.9, 0.62)
    c[r < 0.7] = (1.0, 0.99, 0.9)


def wire(c, who):
    """The coils along the wall's top."""
    for a, b, y0 in ((fort.CORNER, fort.EAST, 7.5),):
        for t in np.linspace(0.11, 0.80, 424):
            s = t * 96 * 2 * np.pi / 2.4
            p = np.array([a[0] + (b[0] - a[0]) * t + 0.34 * np.cos(s), y0 + 0.34 * np.sin(s) + 0.15, a[1] + (b[1] - a[1]) * t - 0.4])
            x, y, _ = fort.seen(p)
            x, y = int(round(x)), int(round(y))
            if 0 <= x < W and fort.SHAPES[who[y, x]][2] not in ('near', 'drum', 'gate') and (int(s * 3) % 3):
                if (np.sin(s) > 0.2 or fort.SHAPES[who[y, x]][1] != 'roll') and not 686 < x < 742:
                    c[y, x] = (0.30, 0.37, 0.56) if np.sin(s) > 0.2 else (0.05, 0.065, 0.12)


STONES = ((452, 303, 24, 12, 1), (478, 309, 11, 6, 2), (700, 304, 31, 16, 3), (735, 312, 15, 8, 4), (556, 324, 9, 5, 5), (640, 286, 8, 4, 6),
          (318, 268, 18, 10, 7), (546, 347, 20, 10, 8), (905, 312, 25, 13, 9), (880, 340, 12, 6, 10), (800, 345, 9, 4, 11), (505, 281, 6, 3, 12),
          (775, 285, 7, 4, 13))


def fence(c):
    """The old wire across the slope, low before us: posts that lean, three strands, cut and curled where it nears the light."""

    def post(k):
        return 596 + 52 * k + 5 * np.sin(k * 2.3), 349 - 4.6 * k + 1.5 * np.sin(k * 1.7), 27 - 0.9 * k, 0.09 * np.sin(k * 3.1 + 1)
    moonlit, dark = np.array([0.3, 0.38, 0.58]), np.array([0.022, 0.028, 0.05])
    ends = []
    for k in range(8):
        x, y, tall, lean = post(k)
        ends.append([(x + lean * tall * f, y - tall * f) for f in (0.34, 0.62, 0.9)])
        for j in range(int(tall)):
            px, py = int(round(x + lean * j)), int(round(y - j))
            if px + 2 < W:
                c[py, px - 1:px + 3] = dark
                c[py, px] = moonlit * (0.62 + 0.25 * (j % 7 > 1))
                c[py, px + 1] = (0.09, 0.105, 0.16)
        for px in range(int(x) - 4, int(x) + 7):
            if px < W:
                c[int(y), px] = dark

    def strand(p, q, sag, seed):
        n = int(abs(q[0] - p[0])) + 1
        for i in range(n):
            f = i / n
            px, py = int(round(p[0] + (q[0] - p[0]) * f)), int(round(p[1] + (q[1] - p[1]) * f + sag * 4 * f * (1 - f)))
            if 0 <= px < W:
                c[py, px] = moonlit * (0.75 if (i + seed) % 3 else 0.42)
                if (i + seed * 3) % 8 == 0:  # a barb
                    c[py - 1, px] = moonlit * 1.35
                    c[min(py + 1, H - 1), min(px + 1, W - 1)] = moonlit * 0.6
    for k in range(7):
        for r in range(3):
            strand(ends[k][r], ends[k + 1][r], 1.5 + ((k * 5 + r * 3) % 4) * 0.8, k + r)
    for r in range(3):  # the cut ends hang from the first post
        ax, ay = ends[0][r]
        for i in range(16 + 5 * r):
            a = i / 6.5
            px, py = int(round(ax - 9 * np.sin(a) - i * 0.35)), int(round(ay + 5 * (1 - np.cos(a)) + i * 0.3))
            c[py, px] = moonlit * (0.8 if i % 3 else 0.45)


def slope(c, lit):
    """Stones and grass on the slope; `lit`: the pool's pixels."""
    rng = np.random.default_rng(9)
    y, x = np.mgrid[0:H, 0:W].astype(float)
    dark, moon = (0.035, 0.05, 0.075), (0.2, 0.27, 0.36)
    spots = sorted((int(rng.integers(262, 358)), int(rng.integers(250, W))) for _ in range(230))
    for sy, sx in spots:
        if noise(np.array(sx / 55.0), np.array(sy / 22.0), 81) < -0.12 or c[sy, sx].sum() < 0:
            continue
        tall = 2.5 + (sy - 250) * 0.055
        if lit[sy, sx]:
            land.tuft(c, sx, sy, tall, int(rng.integers(1 << 30)), (0.2, 0.17, 0.1), (0.95, 0.83, 0.55))
        else:
            land.tuft(c, sx, sy, tall, int(rng.integers(1 << 30)), dark, moon)
    for sx, sy, a, b, seed in STONES:
        shadow = (((x - sx - a * 0.7) / (a * 1.5)) ** 2 + ((y - sy - b * 0.35) / (b * 0.5)) ** 2 < 1) & (y > sy - b * 0.5)
        c[shadow] *= 0.42
        a_, m = land.rock(H, W, sx, sy, a, b * 1.25, seed + 120, 9 if a < 14 else 13, ((-0.66, 0.6, 0.3), (0.46, 0.6, 0.98)), (0.06, 0.08, 0.15))
        m &= y < sy + b * 0.55 + 1.5 * noise(x / 4, 0 * x, seed)
        c[m] = a_[m]
        selout(c, m, 0.2)


# The boulder he hides behind and the cliff over him, each some rocks: middle, half sizes, faces, from the back to the front.
BOULDER = ((214, 304, 52, 60, 14, 401), (276, 318, 58, 52, 16, 402), (322, 344, 44, 38, 13, 403), (168, 344, 44, 34, 12, 404))
CLIFF = ((8, 128, 34, 64, 13, 411), (-4, 210, 66, 72, 16, 412), (14, 292, 68, 66, 16, 413), (30, 352, 72, 36, 13, 414))
def beamlight(x, y, n):
    """The searchlight's pool on the rocks' far side: warm, from the right."""
    k = np.clip(n[..., 0] * 0.8 + n[..., 1] * 0.25 - 0.25, 0, 1)
    return k[..., None] * np.array([0.5, 0.4, 0.23])


def hide(c, ground_, breath, who):
    """`who` (night_hero.FIGHTERS) on the ground and the rocks `ground_`: his pixels."""
    out, on, g = FIGHTERS[who](breath)
    h, w = on.shape
    ox, oy = int(round(HERO[0] - g.box[0])), int(round(HERO[1] - g.box[1]))
    # His shadow on the rock and the ground.
    full = np.zeros((H, W), bool)
    y0, x0 = max(0, oy), max(0, ox)
    full[y0:min(H, oy + h), x0:min(W, ox + w)] = on[y0 - oy:min(H, oy + h) - oy, x0 - ox:min(W, ox + w) - ox]
    cast_ = blur(np.roll(np.roll(full, 5, 0), 12, 1).astype(float), 3)
    under = ground_ & ~full
    c[under] *= (1 - 0.6 * cast_)[under][:, None]
    colour = np.zeros((H, W, 3))
    colour[y0:min(H, oy + h), x0:min(W, ox + w)] = out[y0 - oy:min(H, oy + h) - oy, x0 - ox:min(W, ox + w) - ox]
    c[full] = colour[full]
    selout(c, full, 0.16)
    return full | gun(c, full, 1 if breath else 0) if who == 'terran' else full


def front(c, tags, breath, who):
    """The rocks he hides behind, him, and the dark ground under us."""
    y, x = np.mgrid[0:H, 0:W].astype(float)
    edge, side = c[:2].copy(), c[:, -1].copy()  # selout() rolls the picture round: a rock's edge would come out opposite
    # The knoll he kneels on.
    top = 322 + 7 * np.sin(x / 47 + 0.6) + 9 * fbm(x / 60, 0 * x, 83, 3) + np.clip(x - 330, 0, None) * 0.3
    knoll = (y >= top) & (x < 470)
    k = fbm(x / 11, y / 4, 84, 4)
    c[knoll] = (np.array([0.075, 0.095, 0.135]) * (1 + 0.65 * k[..., None]) * np.clip(1.25 - (y - top) / 46, 0.35, 1.25)[..., None])[knoll]
    # The boulder before him: in its own shadow to us, its right side towards the light.
    rocks = np.zeros((H, W), bool)
    for cx, cy, a, b, faces, seed in BOULDER:
        stone, m = land.rock(H, W, cx, cy, a, b, seed, faces, ((-0.6, 0.75, 0.2), (0.4, 0.54, 0.95)), (0.075, 0.095, 0.17), under=beamlight)
        c[m] = stone[m]
        selout(c, m, 0.2)
        rocks |= m
    full = hide(c, rocks | knoll, breath, who) if who else np.zeros((H, W), bool)
    # The cliff at our left, over him, and what grows at our feet.
    for cx, cy, a, b, faces, seed in CLIFF:
        stone, m = land.rock(H, W, cx, cy, a, b, seed, faces, ((0.45, 0.8, 0.3), (0.17, 0.23, 0.42)), (0.04, 0.052, 0.095))
        c[m] = stone[m]
        selout(c, m, 0.2)
        rocks |= m
    rng = np.random.default_rng(12)
    for _ in range(54):
        gx = int(rng.integers(-5, 440))
        gy = int(top[0, min(max(gx, 0), W - 1)] + rng.uniform(14, 40))
        land.tuft(c, gx, gy, rng.uniform(9, 20), int(rng.integers(1 << 30)), (0.02, 0.028, 0.05), (0.11, 0.15, 0.24), 0.15)
    tags[(c != c).any(-1)] = REST
    c[:2], c[:, -1] = edge, side
    return knoll | full | rocks


def coloured(c, tags, look=None, fine=None):
    """The picture's 90 colours: the rival's five exact, the rest fitted to what is there and never one of a banner's.
    `look` keeps them: cut once, for every other moment and fighter; `fine`: where the dither is stronger."""
    look = {} if look is None else look
    b = np.clip(c * 255 + 0.5, 0, 255).astype(np.uint8)
    reserved = np.array([rgb(k) for k in (*OURS, *THEIRS)], np.uint8)
    if 'pal' not in look:
        pal = fitted(b[tags < 0], len(KEYS) - len(THEIRS), 0.42, 1.35)
        _, d = nearest(oklab(pal), oklab(reserved))
        look['pal'] = pal[d > 1e-5]
    pal = look['pal']
    lab = oklab(b, 1.35)
    y, x = np.mgrid[0:H, 0:W]
    lab[..., 0] += B4[y & 3, x & 3] * (DITHER if fine is None else np.where(fine, FINE, DITHER))
    own, _d = nearest(lab.reshape(-1, 3), oklab(pal, 1.35))
    out = pal[own].reshape(b.shape)
    ramp = np.array([rgb(k) for k in THEIRS], np.uint8)
    out[tags >= 0] = ramp[tags[tags >= 0]]
    return out


ALONG = unit(np.array(fort.EAST) - np.array(fort.CORNER))  # the wall's way, which his round follows


def guard(c, tags, walk=0, pose='guard', deg=66):
    """The guard on his round, `walk` pixels along the wall from where the still picture has him, turned `deg` to us."""
    at = np.array([18.3, 0, 76.4])
    *_, k = fort.seen(at)
    x, y, _ = fort.seen(at + np.array([ALONG[0], 0, ALONG[1]]) * walk / k)
    small(c, tags, pose, k * 1.42, deg, (x, y), None, 0.95)


def scene(sweep=0.0, flicker=1.0, breath=False, walk=0, hero='terran'):
    """The picture in one moment, its colours not yet cut to a palette, and where the rival's ramp goes (-1: nowhere).
    No near searchlight with `sweep` None, no guard with `walk` None, no one behind the rock with `hero` None."""
    c = backdrop()
    a, who, z, face = ground(sweep, flicker)
    tags = np.full((H, W), REST)
    on = (who >= 0) & ~((who == 0) & (z > 118))
    who = np.where(on, who, -1)
    lines = outlined(a, who)
    c[on] = lines[on]
    y, x = np.mgrid[0:H, 0:W].astype(float)
    # Scrub where the open ground meets the trees, no ruled line.
    far = np.isin(who, [-1, 0]) & (x < 470)
    scrub = far & (np.abs(y - 222 - 3 * noise(x / 23, 0 * x, 87)) < 2.2 + 3.4 * fbm(x / 8, 0 * x, 86, 3))
    c[scrub] = np.array([0.022, 0.034, 0.068]) * (1 + 0.5 * noise(x / 2, y / 2, 88))[scrub][:, None]
    mist = np.exp(-((y - 229) / 13) ** 2) * np.clip(0.62 + 0.45 * fbm(x / 50, y / 12, 85, 3), 0, 1) * (np.isin(who, [-1, 0]))
    c += (c * -0.35 + np.array([0.1, 0.14, 0.27]) * 0.45) * mist[..., None]
    at = window(c, tags, face)
    wire(c, who)
    lit = np.zeros((H, W), bool)
    g = who == 0
    d = np.stack([(x - fort.MIDDLE) / fort.LENS, (fort.HORIZON - y) / fort.LENS, np.ones(x.shape)], -1)
    if sweep is not None:
        lit[g] = fort.pool(fort.EYE + d[g] * z[g][:, None], sweep) > 0.5
    slope(c, lit)
    fence(c)
    # The sentries, each under his roof, and the guard on his round.
    for name, deg, flip in (('near', 40, False), ('far', -50, False)):
        tx, tz, _ = fort.TOWERS[name]
        px, py, k = fort.seen((tx + (0.3 if name == 'near' else -0.6), 9.95, tz))
        parapet = np.isin(who, [i for i, s in enumerate(fort.SHAPES) if s[2] == name and s[1] in ('wall', 'roll')])
        small(c, tags, 'sentry', k * 1.42, deg, (px, py + 4), ~parapet, 0.8, flip)
    if walk is not None:
        guard(c, tags, walk)
    # The two lamps and their light in the air.
    for name in ('far', 'near'):
        lx, ly, _ = fort.seen(fort.lamp_of(name))
        if name == 'near' and sweep is None:
            continue
        if name == 'near':
            tx, ty = x[lit].mean(), y[lit].mean()
            way = unit([tx - lx, ty - ly])
            mouth = lx + way[0] * 9, ly + way[1] * 9
            beam(c, mouth, lit, 0.62, (1.0, 0.9, 0.66))
            lens(c, mouth, 9.5, 4.2, np.arctan2(way[1], way[0]))
            glow(c, *mouth, 9, 0.55, (1.0, 0.8, 0.45))
            glow(c, *mouth, 34, 0.16, (1.0, 0.8, 0.45))
        else:
            a_ = np.arctan2(y - ly - 2, x - lx - 5)
            pool = (np.abs(a_ - 0.3) < 0.12) & (x > lx + 5) & (np.hypot(x - lx, y - ly) < 190)
            beam(c, (lx + 5, ly + 2), pool, 0.55, (1.0, 0.9, 0.66), reach=190)
            lens(c, (lx + 5, ly + 2), 6, 3, 0.36)
            glow(c, lx + 5, ly + 2, 8, 0.35, (1.0, 0.8, 0.45))
    bulb = fort.seen(fort.GATE_FOOT + fort.GATE_SIDE * 1.4 + np.array([0, 5.65, 0]))
    c[int(bulb[1]):int(bulb[1]) + 2, int(bulb[0]) - 3:int(bulb[0]) + 4] = (1.0, 0.92, 0.66)
    glow(c, bulb[0], bulb[1] + 1, 9, 0.3 * flicker, (1.0, 0.7, 0.32))
    glow(c, *at, 26, 0.13, (1.0, 0.66, 0.28))
    cover = front(c, tags, breath, hero)
    tags[cover] = REST
    return np.clip(c, 0, 1), tags


def briefing_infiltration():
    return Picture(Image.fromarray(coloured(*scene())))
