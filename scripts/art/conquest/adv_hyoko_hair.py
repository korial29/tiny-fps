"""The Hyoko advisor's hair (the user, 2026-12-23: her head redrawn): the first was a dark cap with a
ragged edge low on her forehead, its tail a bent tube. Black hair drawn back tight now, off a clean
hairline (HAIRLINE in adv_hyoko_skull.py), every strand running over the skull to the knot, one grey
streak from her near temple. The knot is wound high on the back of her crown and tied in the clan's
ice; its lock falls behind her in one curve and tapers to loose tips."""
import numpy as np

from .adv_hyoko_skull import FOOT, SCALE, SS, X0, Y0, hair_in, soft, samples, to_view, turn
from .advisor_hd import unit
from .dictator_hd import ramp

HAIR = ('#030308', '#0a0a14', '#161828', '#262c44', '#46567a', '#8aa4c8')
GREY = ('#1c1c26', '#3a3e4c', '#6a7080', '#a4acb8', '#d8dce0')
ICE = ('#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff')
KEY, MOON = unit((-0.78, 0.0, 0.62)), unit((0.62, -0.72, 0.3))
WARM, COOL = np.array([1.0, 0.68, 0.4]), np.array([0.42, 0.66, 0.92])
KNOT = np.array((0.0, 16.5, -66.0))  # its middle in head space
MIDDLE = np.array((0.0, 48.0, -2.0))  # the strands run over the skull from here, like meridians to the knot
BUN = (14.0, 11.5)


def seat(k, seed):
    """A number of its own, 0..1, for each strand k."""
    return np.modf(np.abs(np.sin(k * 12.9898 + seed * 78.233) * 43758.5453))[0]


def across(phase, seed):
    """A strand's roundness and tone: `phase` counts the strands."""
    k = np.floor(phase)
    f = phase - k
    return np.sin(np.pi * f), seat(k, seed)


def sheen(tangent, to, power):
    """How a hair along `tangent` shines to us under a light at `to`."""
    half = unit(to + np.array([0, 0, 1.0]))
    d = (tangent * half).sum(-1)
    return np.sqrt(np.clip(1 - d * d, 0, 1)) ** power


def tone(v, tangent, fine, own, lump, light):
    """Black hair's colour from its normal as we see it, its strand and its lock."""
    warm = np.clip(v @ KEY, 0, 1)
    cool = np.clip(v @ MOON, 0, 1)
    s = 0.12 + 0.20 * warm * light + 0.13 * cool + 0.12 * (own - 0.5) + 0.05 * (fine - 0.6) + 0.13 * (lump - 0.6)
    col = ramp(s, HAIR)
    a = sheen(tangent, KEY, 12) * warm * (0.3 + 0.7 * light) * (0.2 + 0.8 * own) * (0.6 + 0.4 * fine)
    b = sheen(tangent, MOON, 20) * cool ** 0.7 * (0.2 + 0.8 * own) * (0.6 + 0.4 * fine) * (0.4 + 0.6 * lump)
    return col + WARM * (0.30 * a)[:, None] + COOL * (0.34 * b)[:, None]


def drawn_back(P, n, ao, light):
    """The hair on the skull: its colours and how much it covers the skin, for each sample."""
    up = hair_in(*P.T)
    k = unit(KNOT - MIDDLE)
    d = P - MIDDLE
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    along = d @ k
    flow = k - d * along[:, None]  # along the skull, to the knot
    flow -= n * (flow * n).sum(-1, keepdims=True)
    flow /= np.maximum(np.linalg.norm(flow, axis=-1, keepdims=True), 1e-6)
    side = np.array((1.0, 0, 0))
    high = np.cross(k, side)
    turn_ = np.arctan2(d @ side, d @ high)
    polar = np.arccos(np.clip(along, -1, 1))
    wander = 0.02 * np.sin(polar * 5 + turn_ * 9)
    fine, own = across((turn_ + wander) * 19, 1)
    thin, each = across((turn_ - wander) * 33, 3)
    fine, own = 0.6 * fine + 0.4 * thin, 0.6 * own + 0.4 * each
    lump, big = across((turn_ + wander * 2) * 7.5 + 0.3, 5)
    v = turn(n)
    col = tone(v, turn(flow), fine, 0.6 * own + 0.4 * big, lump, light) * (0.55 + 0.45 * ao)[:, None]
    # The grey streak from her near temple to the knot.
    g = np.exp(-(((turn_ + wander) - 1.02) / 0.075) ** 2) * soft((polar - 0.2) / 0.5)
    silver = ramp(0.22 + 0.5 * np.clip(v @ MOON, 0, 1) + 0.25 * np.clip(v @ KEY, 0, 1) + 0.25 * (own - 0.5), GREY)
    mix = 0.85 * g * soft((own - 0.2) / 0.4)
    col = col * (1 - mix[:, None]) + silver * mix[:, None]
    # The hairline: roots of uneven length, the skin showing between them over two or three pixels.
    root = np.clip((up + 2.6 * (own - 0.5) - 0.1) / 3.4, 0, 1)
    return np.clip(col, 0, 1), root ** 0.8


def strokes(shape, lines):
    """Hairs drawn far to near on a fine layer: each a list of points (picture x, y), its half width
    along it and its colours; returns the layer, colours times coverage."""
    h, w = shape
    layer = np.zeros((h, w, 4))
    for pts, wide, cols in lines:
        for (x, y), r, col in zip(pts, wide, cols):
            fx, fy = (x - X0 + 0.5) * SS - 0.5, (y - Y0 + 0.5) * SS - 0.5
            r = r * SS
            x0, x1, y0, y1 = int(max(0, fx - r - 1)), int(min(w, fx + r + 2)), int(max(0, fy - r - 1)), int(min(h, fy + r + 2))
            if x1 <= x0 or y1 <= y0:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1]
            a = np.clip(r - np.hypot(xx - fx, yy - fy) + 0.5, 0, 1)[..., None]
            part = layer[y0:y1, x0:x1]
            part[:] = part * (1 - a) + np.concatenate([np.broadcast_to(col, a.shape[:2] + (3,)), np.ones_like(a)], -1) * a
    return layer


def curve(points, t):
    """A smooth line through the points (Catmull-Rom), at t 0..1, and its direction."""
    p = np.array(points, dtype=float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    u = np.clip(t, 0, 0.99999) * (len(p) - 3)
    i = u.astype(int)
    f = (u - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    at = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
    to = np.gradient(at, axis=0)
    return at, to / np.maximum(np.linalg.norm(to, axis=-1, keepdims=True), 1e-6)


def lock(shape):
    """The tail: some ninety hairs in one falling curve, wide under the knot, tapering, each ending
    where it likes; lit by the screens on its right edge."""
    kx, ky, _ = (float(v) for v in to_view(*KNOT))
    spine = ((kx + 3, ky - 1), (kx + 14, ky + 5), (kx + 21.5, ky + 22), (kx + 22, ky + 47), (kx + 16.5, ky + 72), (kx + 17.5, ky + 97))
    rnd = np.random.default_rng(4)
    t = np.linspace(0, 1, 230)
    at, to = curve(spine, t)
    out = np.stack([-to[:, 1], to[:, 0]], -1) * -1  # to our right
    lines = []
    for i in range(110):
        u = rnd.uniform(-1, 1)
        depth = i / 110
        end = rnd.uniform(0.66, 1.0) * (1 - 0.12 * abs(u))
        wide = 6.6 * np.interp(t, (0, 0.12, 0.35, 0.7, 1), (0.6, 0.8, 1.0, 0.76, 0.16))
        sway = 0.5 * np.sin(t * 7 + u * 5) * t
        p = at + out * (u * wide + sway)[:, None]
        keep = t < end
        own = rnd.uniform()
        z = np.sqrt(max(0.0, 1 - u * u))
        v = out * u + np.array([0, 0])
        v = np.concatenate([v, np.full((len(t), 1), z)], -1)
        tan = np.concatenate([to, np.zeros((len(t), 1))], -1)
        lump = 0.5 + 0.5 * np.sin(u * 8 + 1 + 1.5 * t)
        col = tone(v, tan, np.full(len(t), 0.55 + 0.45 * depth), np.full(len(t), own), lump, 0.0)
        r = 0.62 * np.clip((end - t) / 0.18, 0.3, 1)
        lines.append((p[keep], r[keep], np.clip(col, 0, 1)[keep]))
    for x_, end, bend in ((1.5, 0.42, 1.6), (-1.5, 0.33, -1.2)):  # the cord's two ends, falling with it
        keep = (t > 0.13) & (t < end)
        q = (t[keep] - 0.13) / (end - 0.13)
        p = at[keep] + out[keep] * (x_ + bend * np.sin(q * 3))[:, None]
        col = ramp(0.50 - 0.2 * q + 0.10 * np.sin(q * 60), ICE)
        lines.append((p, np.where(q > 0.9, 0.85, 0.5), col))
    foot = np.array(FOOT)  # at the head's scale on the picture
    return strokes(shape, [(foot + (p - foot) * SCALE, r * SCALE, col) for p, r, col in lines])


def bun(shape):
    """The knot: one thick lock wound on itself, a ring round its heart, and the ice cord's turns
    where its lock leaves."""
    kx, ky, _ = (float(v) for v in to_view(*KNOT))
    px, py = samples()
    u, v_ = (px - kx) / BUN[0], (py - ky) / BUN[1]
    r = np.hypot(u, v_)
    a = np.arctan2(v_, u)
    m = np.clip((1 - r) * BUN[1] * SS + 0.5, 0, 1)
    coil = r * 2.0 + a / (2 * np.pi) + 0.15  # the lock's turns, a spiral
    f = coil - np.floor(coil)
    z = np.sqrt(np.clip(1 - r * r, 0.02, 1))
    ring = (f - 0.5) * 1.5
    n = np.stack([u * 0.75 + ring * np.cos(a), v_ * 0.75 + ring * np.sin(a), z], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    tan = np.stack([-np.sin(a), np.cos(a), np.zeros_like(a)], -1)
    fine, own = across(coil * 9 + 0.12 * np.sin(a * 3), 9)
    k = m > 0
    col = tone(n[k], tan[k], fine[k], own[k], np.sin(np.pi * f[k]), 0.6)
    col *= (0.35 + 0.65 * soft(np.minimum(f, 1 - f)[k] / 0.16))[:, None]
    layer = np.zeros(shape + (4,))
    layer[k, :3], layer[k, 3] = np.clip(col, 0, 1) * m[k, None], m[k]
    # The cord: three turns where the lock leaves the knot.
    cx, cy = kx + 13.0, ky + 4.5
    ux, uy = 0.80, 0.60  # the way the lock leaves
    s, q = (px - cx) * ux + (py - cy) * uy, -(px - cx) * uy + (py - cy) * ux
    bow = s - 0.05 * q ** 2 + 0.6
    cord = np.clip((2.6 - np.abs(bow)) * SS + 0.5, 0, 1) * np.clip((6.2 - np.abs(q)) * SS + 0.5, 0, 1)
    turns = np.sin(np.pi * np.mod(bow + 2.6, 1.74) / 1.74)
    s_ = 0.12 + 0.40 * turns + 0.42 * np.sqrt(np.clip(1 - ((q + 1.2) / 6.6) ** 2, 0, 1)) * turns
    cc = ramp(s_, ICE)
    a_ = cord[..., None]
    layer[..., :3] = layer[..., :3] * (1 - a_) + cc * a_
    layer[..., 3:] = layer[..., 3:] * (1 - a_) + a_
    return layer
