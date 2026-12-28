"""The staged bodies of welcome-terran (scripts/art/pose/prologue.ts, lit by solid.py) in the blue lacquer of the
user's advisor: the marines standing by behind the officer (his own body: welcome_armour.py)."""
import numpy as np

from .realism import hexf
from .solid import down, shade, view

POSES = 'conquest-art/prologue-2026-12-28/pose/'
# The advisor's own blues and leathers, read off his picture.
LACQUER = ('#070b2a', '#111f66', '#1b349c', '#3560c4', '#66a4ee', '#c4e6ff')
SUIT = ('#04060e', '#0e131f', '#1e2738', '#3c4a62')
STEEL = ('#12161f', '#39424f', '#7c8896', '#d6e2ee')
FLESH = ('#2c1512', '#7a4a34', '#c08058', '#f0be94')
HAIR = ('#0a0808', '#241a16', '#4a3626', '#7a5c40')


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(s.astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def lacquered(g, lamps, sky):
    """The body's colours and its cover, pixels: its red plates the Terrans' blue, scuffed."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    sat = g.colour.max(-1) - g.colour.min(-1)
    top = g.colour.max(-1)
    plate = (r > 0.22) & (r > gr * 3) & (r > b * 3)
    skin = (r > 0.3) & (gr > 0.4 * r) & (b < gr) & ~plate & (sat > 0.08)
    steel = ~plate & ~skin & (top > 0.2)
    shine = np.select([plate, steel, skin], [0.42, 0.3, 0.08], 0.07)
    lum = shade(g, np.ones(g.on.shape + (3,)) * 0.6, (shine, np.full(g.on.shape, 26.0)), lamps, sky)[..., 0]
    scuff = steel & (top > 0.6)  # the model's white scratches
    col = ramp(lum * 0.8, SUIT)
    col[steel] = ramp(lum, STEEL)[steel]
    col[plate | scuff] = ramp(lum + 0.16 * scuff, LACQUER)[plate | scuff]
    col[skin] = ramp(lum * 1.05, FLESH)[skin]
    hair = (r > 0.25) & (b < 0.3 * r) & (gr > 0.35 * r) & (gr < 0.7 * r)
    col[hair] = ramp(lum * 0.9, HAIR)[hair]
    return down(col, g.on)


def marine(pose, scale, deg):
    return view(POSES + pose, scale, deg, 1.4)


def worn(c, lips=True):
    """Lacquer scuffed as on the user's plates: grains of shade, a few short scratches."""
    rnd = np.random.default_rng(5)
    h, w, _ = c.shape
    blue = (c[..., 2] > c[..., 0] * 2.2) & (c[..., 2] > 0.25)
    lip = blue & (np.roll(c[..., 2], 1, 0) < 0.19)  # each plate's upper edge takes the light
    c = c * (1 + 0.16 * (rnd.random((h, w, 1)) - 0.5))
    dots = (rnd.random((h, w)) < 0.007) & blue
    c[dots] *= 0.55
    if lips:
        c[lip] = c[lip] * 0.5 + np.array([0.22, 0.36, 0.5])
    for _ in range(46):
        y, x, n, d = rnd.integers(0, h - 6), rnd.integers(6, w - 6), rnd.integers(2, 5), rnd.integers(-1, 2)
        for k in range(n):
            if blue[y + k // 2, x + d * k]:
                c[y + k // 2, x + d * k] = c[y + k // 2, x + d * k] * 0.5 + np.array([0.28, 0.4, 0.5])
    return c
