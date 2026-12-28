"""Terra Nova behind the Terran quay (home_terran.py): the city whose windows never go dark, the yard in orbit that
built the fleet, the sea between."""
import numpy as np

from .home_light import H, HORIZON, W, box, fbm, ground, mix, solids, step
from .realism import grid

LAMP = np.array([0.80, 0.93, 1.0])  # the city's windows, a cold white: the omen's gold stays the only warm light
CREAM = np.array([0.98, 0.90, 0.80])
SHADE, FAR = np.array([0.045, 0.085, 0.20]), np.array([0.33, 0.32, 0.50])  # a tower near, and lost in the dusk
SUNSET = np.array([0.93, 0.56, 0.60])


def about(axis, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    i, j = (axis + 1) % 3, (axis + 2) % 3
    m = np.eye(3)
    m[i, i], m[i, j], m[j, i], m[j, j] = c, -s, s, c
    return m


def yard():
    """The orbital shipyard, a unit its ring's radius: the ring's blocks, their lamps, the spokes, the hub and its
    mast, and the hulls being built on the arms outside."""
    hull, dark = np.array([0.62, 0.68, 0.82]), np.array([0.30, 0.36, 0.50])
    parts = []
    n = 40
    for k in range(n):
        a = 2 * np.pi * k / n
        r, t, up = np.array([np.cos(a), 0, np.sin(a)]), np.array([-np.sin(a), 0, np.cos(a)]), np.array([0, 1.0, 0])
        ax = np.stack([r, up, t])
        big = k % 5 == 0
        parts.append((box(r, (0.05 + 0.03 * big, 0.05 + 0.045 * big, 0.073), ax), hull if k % 2 or big else hull * 0.72, 0))
        parts.append((box(r * 1.052, (0.004, 0.012, 0.05), ax), LAMP, 1.0) if not big else
                     (box(r * 1.085, (0.004, 0.05, 0.02), ax), LAMP, 1.0))
        if k % 10 == 0:
            parts.append((box(r * 0.5, (0.46, 0.016, 0.022), ax), dark, 0))
        if k in (3, 8, 18, 27, 33):  # an arm and a hull on the stocks
            parts.append((box(r * 1.17, (0.12, 0.012, 0.014), ax), dark, 0))
            at = r * 1.3
            parts += [(box(at, (0.045, 0.035, 0.17), ax), hull * 0.85, 0), (box(at + up * 0.05, (0.02, 0.025, 0.06), ax), hull, 0),
                      (box(at + t * 0.19, (0.025, 0.02, 0.05), ax), hull * 0.6, 0), (box(at - t * 0.18, (0.03, 0.022, 0.008), ax), LAMP, 1.0)]
    for y, h, w in ((0, 0.11, 0.12), (0.16, 0.06, 0.08), (-0.18, 0.09, 0.06), (0.32, 0.12, 0.018), (-0.36, 0.12, 0.022)):
        for turn in (0, 45):
            parts.append((box((0, y, 0), (w, h, w), about(1, turn)), hull * 0.9, 0))
    parts.append((box((0, 0.02, 0), (0.125, 0.012, 0.125), about(1, 22)), LAMP, 1.0))
    return parts


def orbit(c, at, size):
    """The yard put in the sky at `at`, washed by the air towards the horizon."""
    lit, cover = solids(yard(), at, size, about(2, 13) @ about(0, 19), (((-0.8, -0.1, 0.5), SUNSET * 1.0), ((0.3, 0.8, 0.5), (0.34, 0.42, 0.66))),
                        (0.10, 0.13, 0.26))
    y, _x = grid(H, W)
    haze = 0.12 + 0.28 * np.clip(y / HORIZON, 0, 1)
    c[:] = mix(c, mix(lit, c, haze), cover)


def tower(c, x0, x1, top, base, near, rnd, lit=0.4, crown=0, glow=None):
    """A tower from column x0 to x1, its left side to the last of the sun; `near`: 1 dark and sharp, 0 lost in the
    dusk; `crown`: 0 flat, 1 stepped, 2 a spire, 3 a dome, 4 a slant."""
    w = x1 - x0
    y, x = grid(H, W)
    roof = np.full(W, float(top))
    cx = (x0 + x1 - 1) / 2
    col = np.arange(W)
    u = np.abs(col - cx) / max(1, w / 2)
    if crown == 1:
        roof = np.where(u > 0.66, top + w * 0.7, np.where(u > 0.33, top + w * 0.25, top))
    elif crown == 2:
        roof = top + np.where(u < 0.14, 0, w * (0.5 + 1.1 * u))
    elif crown == 3:
        roof = top + w * 0.5 * (1 - np.sqrt(np.clip(1 - u * u, 0, 1)))
    elif crown == 4:
        roof = top + (col - x0) * 0.8
    m = (x >= x0) & (x < x1) & (y >= roof[None, :]) & (y < base)
    face = x < x0 + max(1, round(w * 0.36))
    body = SHADE * near + FAR * (1 - near)
    fade = np.clip((base - y) / 90.0, 0, 1)[..., None]
    tone = body * (0.92 + 0.22 * fade) + SUNSET * (0.11 * face + 0.03)[..., None]
    c[m] = tone[m]
    first = m & (x == x0)
    c[first] = (tone + SUNSET * 0.24)[first]
    top_edge = m & ~np.roll(m, 1, 0)
    c[top_edge] = (tone + np.array([0.12, 0.14, 0.24]))[top_edge]
    # Its floors: rows of windows, whole floors lit, others dark.
    ys = np.arange(int(roof.min()) + 2, base - 1, 2 if near < 0.75 else 3)
    for yy in ys:
        busy = lit * (0.35 + 1.5 * rnd.random() ** 2)
        for xx in range(x0 + 1, x1 - 1, 2):
            if m[yy, xx] and rnd.random() < busy:
                k = (0.45 + 0.55 * rnd.random()) * (0.45 + 0.55 * near)
                c[yy, xx] = c[yy, xx] * (1 - k) + (CREAM if rnd.random() < 0.18 else LAMP) * k
    if glow is not None:  # a band of light up its edge
        band = m & (x == glow)
        c[band] = c[band] * 0.35 + np.array([0.40, 0.72, 1.0]) * 0.65
    if crown == 2 or rnd.random() < 0.3:
        mast = int(cx)
        c[max(0, top - 9):top + 1, mast] = body * 0.9
        c[max(0, top - 9), mast] = LAMP


def city(c, seed, right=520):
    """Three ranks of towers up from the sea, the highest on the left, and their bridges."""
    rnd = np.random.default_rng(seed)
    y, x = grid(H, W)
    # What the city itself throws into the dusk.
    c += np.array([0.10, 0.17, 0.28]) * (np.exp(-((x - 120) / 170) ** 2) * np.exp(-np.clip(HORIZON - y, 0, None) / 42.0) * (y < HORIZON))[..., None]
    rise = lambda v: 0.30 + 0.70 * np.exp(-((v - 118) / 105.0) ** 2) + 0.16 * np.exp(-((v - 372) / 46.0) ** 2)
    for near, high, wide, gap in ((0.22, 76, (7, 15), 1), (0.55, 74, (9, 19), 4), (0.9, 58, (12, 25), 9)):
        at = 0
        while at < right:
            w = int(rnd.integers(*wide))
            tall = high * rise(at + w / 2) * rnd.uniform(0.62, 1.12)
            x0, x1 = max(0, at), min(W, at + w)
            if x1 - x0 > 3:
                tower(c, x0, x1, int(HORIZON - tall), HORIZON, near, rnd, 0.36 + 0.1 * near, int(rnd.choice([0, 0, 1, 2, 3, 4])),
                      x0 + w // 2 if rnd.random() < 0.22 and w > 9 else None)
            at += w + int(rnd.integers(0, gap + 1))
    # The two great ones, and the bridge between them: the shape one remembers.
    tower(c, 92, 116, 40, HORIZON, 0.72, rnd, 0.5, 2, 104)
    tower(c, 138, 158, 62, HORIZON, 0.76, rnd, 0.5, 4, 148)
    for yy, k in ((98, 0.12), (99, 0.0), (100, -0.02)):
        c[yy, 116:138] = SHADE * 1.3 + k
    c[99, 117:138:3] = LAMP
    c[HORIZON - 3:HORIZON, 0:right - 16] = SHADE * 0.8  # the sea wall
    c[HORIZON - 2, 1:right - 16:5] = LAMP * 0.8


def sea(c, seed, edge_row):
    """The sea to the quay's edge (`edge_row` a column): deep blue, the sky and the city broken in its waves."""
    y, x = grid(H, W)
    _gx, d = ground()
    wet = (y >= HORIZON) & (y < edge_row[None, :])
    sway = fbm(x / 9.0, 60.0 / np.nan_to_num(d, nan=1e4).clip(6) * 9.0 + y * 0.45, seed, 3)
    rows = np.clip(2 * HORIZON - y - 1 - np.round((y - HORIZON) * 1.15), 0, H - 1).astype(int)
    cols = np.clip(x + np.round((sway - 0.5) * (3 + (y - HORIZON) * 0.5)), 0, W - 1).astype(int)
    seen = c[rows, cols]
    # What it mirrors runs down the water in streaks.
    streak = sum(np.roll(seen, k, 0) for k in range(-2, 3)) / 5
    t = np.clip((y - HORIZON) / 46.0, 0, 1)
    deep = np.array([0.035, 0.105, 0.30])
    out = mix(streak * [0.62, 0.72, 0.92], deep, 0.22 + 0.45 * t)
    crest = step(0.60, 0.72, sway)
    out += np.array([0.16, 0.22, 0.38]) * (crest * (0.30 + 0.25 * t))[..., None]
    out *= (0.86 + 0.26 * step(0.3, 0.6, sway))[..., None]
    c[wet] = out[wet]
    c[HORIZON, :] = mix(c[HORIZON], np.array([0.50, 0.55, 0.75]), np.full(W, 0.35))


def warship(c, x0, length, seed, tone=0.6):
    """One of the fleet at its moorings, far out, its hull on the horizon."""
    rnd = np.random.default_rng(seed)
    body = SHADE * tone + FAR * (1 - tone)
    for k in range(length):
        t = k / length
        h = 6 + 1.5 * (t < 0.08) - (t > 0.86) * (t - 0.86) * 24
        h += 7 * (0.30 < t < 0.55) + 6 * (0.38 < t < 0.47) + 4 * (0.62 < t < 0.70)
        top = round(HORIZON + 1 - h)
        c[top:HORIZON + 2, x0 + k] = body
        c[top, x0 + k] = body + 0.12
    mast = x0 + round(length * 0.43)
    c[HORIZON - 27:HORIZON - 16, mast] = body
    c[HORIZON - 28, mast] = LAMP
    c[HORIZON - 23, mast - 3:mast + 4] = body
    for _ in range(length // 5):
        k = int(rnd.integers(4, length - 8))
        c[HORIZON - int(rnd.integers(1, 5)), x0 + k] = LAMP * 0.85


def crane(c, x, d_px, tone=0.75):
    """A yard crane on the far quay, `d_px` high: its legs, its boom and its cable."""
    body = SHADE * tone + FAR * (1 - tone)
    top = HORIZON - d_px
    for side in (-1, 1):
        for k in range(d_px):
            c[HORIZON - k, round(x + side * (9 - 5 * k / d_px))] = body
    for k in range(6, d_px, 9):
        w = round(9 - 5 * k / d_px)
        c[HORIZON - k, x - w:x + w + 1] = body
    c[top - 2:top + 1, x - 40:x + 18] = body
    c[top - 3, x - 40:x + 18:2] = body
    c[top - 14:top, x - 1:x + 2] = body
    for k in range(38):
        c[round(top - 14 + 12 * k / 38), x - k] = body
    c[top:top + 26, x - 33] = body
    c[top + 26:top + 29, x - 36:x - 30] = body
    c[top - 15, x] = np.array([0.55, 0.80, 1.0])
