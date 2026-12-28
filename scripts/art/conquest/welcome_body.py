"""The staged bodies of welcome-terran (scripts/art/pose/prologue.ts, lit by solid.py) in the blue lacquer of the
user's advisor: the marines standing by, and the officer from his belly plate down, where the user's own ends."""
import numpy as np

from .realism import hexf
from .solid import down, shade, view

POSES = 'conquest-art/prologue-2026-12-28/pose/'
# The advisor's own blues and leathers, read off his picture.
LACQUER = ('#070b2a', '#111f66', '#1b349c', '#3560c4', '#66a4ee', '#c4e6ff')
SUIT = ('#04060e', '#0e131f', '#1e2738', '#3c4a62')
STEEL = ('#12161f', '#39424f', '#7c8896', '#d6e2ee')
FLESH = ('#2c1512', '#7a4a34', '#c08058', '#f0be94')


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(s.astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def lacquered(g, lamps, sky, gain=1.0, suit=None):
    """The body's colours and its cover, pixels: its red plates the Terrans' blue, scuffed. `suit`: which
    samples of the body are bare undersuit all the same."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    sat = g.colour.max(-1) - g.colour.min(-1)
    top = g.colour.max(-1)
    plate = (r > 0.22) & (r > gr * 3) & (r > b * 3)
    bare = suit(g) if suit else np.zeros(g.on.shape, bool)
    plate &= ~bare
    skin = (r > 0.3) & (gr > 0.4 * r) & (b < gr) & ~plate & ~bare & (sat > 0.08)
    steel = ~plate & ~skin & ~bare & (top > 0.2)
    shine = np.select([plate, steel, skin], [0.42, 0.3, 0.08], 0.07)
    lum = shade(g, np.ones(g.on.shape + (3,)) * 0.6, (shine, np.full(g.on.shape, 26.0)), lamps, sky)[..., 0] * gain
    scuff = steel & (top > 0.6)  # the model's white scratches
    ribs = 0.75 + 0.5 * np.sin(g.place[..., 1] * 330 + 9 * g.place[..., 0] ** 2 * 20)  # it gives at the waist
    col = ramp(lum * 0.8 * np.where(bare, ribs, 1), SUIT)
    col[steel] = ramp(lum, STEEL)[steel]
    col[plate | scuff] = ramp(lum + 0.16 * scuff, LACQUER)[plate | scuff]
    col[skin] = ramp(lum * 1.05, FLESH)[skin]
    return down(col, g.on)


def trunk(scale, deg):
    """The officer without his arms, his trunk drawn in to the waist of the user's, seen from `deg` round him."""
    def change(v, j):
        mid = v[..., :3].mean(1)
        far = np.full(len(v), 9.0)
        for a in (6, 7, 10, 11):
            d = j[a + 1] - j[a]
            t = np.clip(((mid - j[a]) @ d) / (d @ d), 0, 1.6 if a in (7, 11) else 1)
            far = np.minimum(far, np.linalg.norm(mid - j[a] - t[:, None] * d, axis=1))
        v = v[(far > 0.1) & (mid[:, 1] < 1.32)]
        k = np.interp(v[..., 1], (0.7, 0.95, 1.12, 1.3), (0.92, 0.9, 0.78, 0.7))
        v[..., 0] *= k
        v[..., 2] *= k
        return v
    return view(POSES + 'officer', scale, deg, 1.4, change=change)


def marine(scale, deg):
    return view(POSES + 'guard', scale, deg, 1.4)


def midriff(g):
    """Between the user's belly plate and the staged one: the undersuit."""
    x, y = np.abs(g.place[..., 0] + 0.04), g.place[..., 1]
    flank = (x > 0.122) & (y > 0.98) & (y < 1.25)
    return flank | (y > np.interp(x, (0, 0.03, 0.05, 0.13), (1.092, 1.092, 1.128, 1.155)))


def worn(c):
    """Lacquer scuffed as on the user's plates: grains of shade, a few short scratches."""
    rnd = np.random.default_rng(5)
    h, w, _ = c.shape
    blue = (c[..., 2] > c[..., 0] * 2.2) & (c[..., 2] > 0.25)
    lip = blue & (np.roll(c[..., 2], 1, 0) < 0.19)  # each plate's upper edge takes the light
    c = c * (1 + 0.16 * (rnd.random((h, w, 1)) - 0.5))
    dots = (rnd.random((h, w)) < 0.007) & blue
    c[dots] *= 0.55
    c[lip] = c[lip] * 0.5 + np.array([0.22, 0.36, 0.5])
    for _ in range(46):
        y, x, n, d = rnd.integers(0, h - 6), rnd.integers(6, w - 6), rnd.integers(2, 5), rnd.integers(-1, 2)
        for k in range(n):
            if blue[y + k // 2, x + d * k]:
                c[y + k // 2, x + d * k] = c[y + k // 2, x + d * k] * 0.5 + np.array([0.28, 0.4, 0.5])
    return c
