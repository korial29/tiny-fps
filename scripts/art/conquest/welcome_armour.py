"""The veteran's body in welcome-terran: one staged body from the neck to the thighs, one yaw, one scale (the
review of 2026-12-28: put together from pieces of the advisor's picture he "reads as pasted pieces"). The armour of
the user's advisor is painted on it by where each sample lies on the body, in metres: a scratched breastplate over
a belly plate, a seam of undersuit between, shoulders in overlapping lames, banded forearms, a ribbed waist."""
import math

import numpy as np

from .solid import down, shade, unit, view
from .welcome_body import LACQUER, POSES, STEEL, SUIT, ramp

EYE = 1.4  # the camera's height, metres (solid.view)
RUST = np.array([1.0, 0.5, 0.26])  # the planet's light through the bay window


def stout(v, _joints):
    """A veteran's waist: about 0.7 of his shoulders, the model's being a young man's."""
    y = v[..., 1]
    v[..., 0] *= np.interp(y, (0.7, 0.9, 1.0, 1.12, 1.3, 1.4), (1.02, 1.08, 1.17, 1.17, 1.05, 1.0))
    v[..., 2] *= np.interp(y, (0.9, 1.0, 1.12, 1.35), (1.0, 1.06, 1.06, 1.0))
    return v


def measured(g, deg):
    """Each sample in his own frame: to our right as he faces us, up, ahead; and the way from it to the picture's."""
    a = math.radians(deg)
    cam = np.array([-math.sin(a) * 9.0, EYE, -math.cos(a) * 9.0])
    f = unit(np.array([0, 0.95, 0]) - cam)
    r = unit(np.cross(f, [0, 1, 0]))
    B = np.stack([r, np.cross(r, f), -f])
    return (g.place @ B) * [-1, 1, -1], np.array([-1, 1, -1])[:, None] * B.T


class Paint:
    """What each sample is made of, and what its plate's edges do to its light: `add`."""
    def __init__(self, shape):
        self.suit = np.zeros(shape, bool)
        self.rib = np.zeros(shape, bool)
        self.add = np.zeros(shape)
        self.tilt = np.zeros(shape + (3,))

    def edge(self, on, d, strong=1.0):
        """A plate's free edge where `d`, metres past it (negative on the plate), is 0: a lit lip, a dark gap under."""
        self.add += on * strong * (0.36 * np.exp(-((d + 0.006) / 0.0038) ** 2) - 0.6 * np.exp(-((d - 0.004) / 0.0055) ** 2) * (d > -0.002))


def chest(k, X, Y, Z, trunk):
    """His breast and belly plates, as cut on the advisor: their edges dip in the middle."""
    x = np.abs(X)
    top = np.interp(x, (0, 0.05, 0.1, 0.14, 0.17), (1.452, 1.462, 1.476, 1.468, 1.43))
    low = 1.300 + 1.9 * x ** 2
    foot = np.interp(x, (0, 0.028, 0.05, 0.16), (1.108, 1.108, 1.142, 1.170))
    side = 0.158 + 0.02 * np.clip((Y - 1.3) / 0.12, -1, 1)
    front = trunk & (Z > -0.02)
    breast = front & (Y < top) & (Y > low) & (x < side)
    belly = front & (Y < low - 0.017) & (Y > foot) & (x < side - 0.004)
    # Under the belly plate one more lame, cut to its line.
    lame = front & (Y < foot - 0.012) & (Y > foot - 0.05) & (x < 0.15)
    k.suit |= trunk & (Y > 1.0) & ~breast & ~belly & ~lame
    k.rib |= trunk & (Y < foot) & (Y > 1.0) & ~lame
    d_top, d_side = top - Y, side - x
    for plate, upper, lower in ((breast, d_top, Y - low), (belly, low - 0.017 - Y, Y - foot), (lame, foot - 0.012 - Y, Y - foot + 0.05)):
        near = np.minimum(np.minimum(upper, d_side), 1)
        k.add += plate * (0.3 * np.exp(-((near - 0.003) / 0.0034) ** 2) - 0.3 * np.exp(-(lower / 0.006) ** 2))
        # The plate rolls over at its edges.
        k.tilt[..., 1] += plate * (0.3 * np.exp(-(upper / 0.012) ** 2) - 0.7 * np.exp(-(lower / 0.02) ** 2))


def limb(k, own, q, edges, roll):
    """Overlapping bands down a limb: `q` metres along it, each band's free edge in `edges`, `roll` how much it swells."""
    last = -0.2
    for e in edges:
        band = own & (q > last) & (q <= e)
        t = np.clip((q - last) / (e - last), 0, 1)
        k.tilt += (band * (0.5 - t) * roll)[..., None] * np.array([0, 1.0, 0])
        k.edge(own, q - e, 0.85)
        last = e


def armoured(g, deg, lamps, sky, joints):
    """The body's colours and cover, pixels. `joints`: the staged body's own, metres."""
    p, turn = measured(g, deg)
    j = joints * [-1, 1, -1]
    X, Y, Z = p[..., 0] - 0.0, p[..., 1], p[..., 2]
    r, gr, b = (g.colour[..., i] for i in range(3))
    top = g.colour.max(-1)
    red = (r > 0.22) & (r > gr * 3) & (r > b * 3)
    scuff = ~red & (top > 0.6)
    plate = red | scuff

    def along(a):
        v = j[a + 1] - j[a]
        n = np.linalg.norm(v)
        t = (p - j[a]) @ (v / n)
        return t, np.linalg.norm(p - j[a] - np.clip(t, 0, n)[..., None] * v / n, axis=-1), n
    k = Paint(g.on.shape)
    arms = np.zeros(g.on.shape, bool)
    for a in (6, 10):
        t, d, n = along(a)
        s = np.sign(j[a][0])
        fore, df, nf = along(a + 1)
        lower = (df < 0.095) & (fore > 0.0) & (df < d + 0.01) & (Z < 0.06)
        upper = (d < 0.13) & (X * s > np.interp(Y, (1.2, 1.36, 1.5), (0.17, 0.15, 0.125))) & ~lower
        arms |= upper | lower
        # The shoulder: a cap and three lames; one plate on the arm under them; the forearm in three bands.
        limb(k, upper & plate, t, (0.03, 0.066, 0.1, 0.19), 1.3)
        limb(k, lower & plate, fore, (0.075, 0.145, 0.215), 0.9)
    chest(k, X, Y, Z, plate & ~arms & (Y > 1.0))
    bare = k.suit | ~plate
    n = unit(g.normal + (k.tilt @ turn) * (~bare)[..., None])
    shine = np.where(bare, 0.05, np.where(arms, 0.34, 0.2))
    lum = shade(g, np.ones(g.on.shape + (3,)) * 0.6, (shine, np.full(g.on.shape, 24.0)), lamps, sky, n)[..., 0]
    # The undersuit: ribs round the waist, a fine weave on the shoulders.
    weave = np.where(k.rib | (~plate & (Y < 1.13) & (Y > 1.0)), 0.95 + 0.75 * np.sin(Y * 420 + 60 * X ** 2), 1.0)
    col = ramp(lum * 0.85 * weave, SUIT)
    metal = bare & ~k.suit & (top > 0.3) & ~plate
    col[metal] = ramp(lum, STEEL)[metal]
    own = ~bare
    col[own] = ramp(np.clip(lum + k.add + 0.12 * (scuff & own), 0, 1), LACQUER)[own]
    # The window at our left: the planet's rust on what turns to it.
    side = np.clip(n @ unit(np.array([-1.0, 0.1, -0.05])), 0, 1) ** 5
    k = (side * np.where(own, 0.5, 0.3))[..., None]
    col = col * (1 - k) + k * RUST * 0.62
    return down(col, g.on)


def body(scale, deg):
    return view(POSES + 'officer', scale, deg, EYE, change=stout)
