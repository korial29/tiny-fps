"""The Dictator's bust as the opening screen was drawn with it: his skull's height field, his beard's
strands, his robe and his plates, from the first conquest/dictator_hd.py. The conquest's Dictator was
redrawn on 2026-12-23 (f7a1077b) without these functions; the approved key art keeps its own."""
import math

import numpy as np

from conquest.realism import hexf

GOLD_RIM = np.array([1.0, 0.82, 0.5])
FILL = np.array([1.0, 0.86, 0.72])  # the fires' warm light in front of him
SKIN = ('#2e1618', '#7a4a3e', '#c88e72', '#f0c8a8')
BEARD = ('#24222c', '#6e6a74', '#b8b4b8', '#f2f0ee')
IVORY = ('#1e1a22', '#6a6058', '#c4b49c', '#f4ead6')
PLUM = ('#0c0410', '#2a0e2a', '#5a1e4a', '#8a3a6a')
GILT = ('#2a1808', '#7c5418', '#d4a038', '#fff0b0')
PINPRICK = '#ffd27a'
# The halo behind him and the fires' warm light in front.
HALO = dict(rim=GOLD_RIM, rim_k=1.0, fill=FILL, to=(-0.35, 0.25, 1.0), fill_k=1.0, amb=0.05, crown=0.4)


def ramp(s, cols):
    """s (0..1) along len(cols) colours, dark to light, smoothly."""
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(np.floor(s).astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def bump(X, Y, x0, y0, sx, sy, a):
    return a * np.exp(-(((X - x0) / sx) ** 2 + ((Y - y0) / sy) ** 2))


def unit(v):
    v = np.array(v, dtype=float)
    return v / np.linalg.norm(v)


def lit(h, L, scale=9.0):
    """How the height field h takes the fill (0..1) and the rim from the halo behind (0..1)."""
    gy, gx = np.gradient(h * scale)
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    fill = np.clip(n @ unit(L['to']), 0, 1)
    back = np.clip(n @ unit((0.0, -1.0, -0.2)), 0, 1)
    return fill, back


def face(X, Y):
    """The head's features as heights over its own coordinates (X across, -1..1; Y down, crown
    -1.25 to chin about 1), without the skull's dome."""
    h = bump(X, Y, 0, -0.16, 0.55, 0.07, 0.10)  # the brow ridge
    for s in (-1, 1):
        h = h + bump(X, Y, s * 0.34, 0.0, 0.17, 0.09, -0.20)  # the eye sockets
        h = h + bump(X, Y, s * 0.82, -0.3, 0.14, 0.2, -0.10)  # the hollow temples
        h = h + bump(X, Y, s * 0.52, 0.2, 0.15, 0.1, 0.10)  # the cheekbones
        h = h + bump(X, Y, s * 0.55, 0.42, 0.14, 0.14, -0.06)  # the sunken cheeks under them
        h = h + bump(X, Y, s * 0.17, 0.37, 0.08, 0.06, 0.08)  # the nose's wings
        h = h + bump(X, Y, s * 0.3, 0.42, 0.04, 0.16, -0.05)  # the folds from the nose to the mouth
    h = h + bump(X, Y, 0, 0.14, 0.09, 0.22, 0.2)  # the nose's bridge and ridge
    h = h + bump(X, Y, 0, 0.33, 0.13, 0.08, 0.12)  # its tip
    h = h + bump(X, Y, 0, 0.58, 0.22, 0.05, 0.06)  # the lower lip
    return h


def dome(X, Y):
    return np.sqrt(np.clip(1 - X ** 2 * 0.95 - ((Y + 0.15) / 1.15) ** 2 * 0.9, 0, 1))


class Head:
    """The head's frame on the canvas: centre (hx, hy), half sizes (rx, ry), turned by `yaw` (to
    our right when positive) and tipped by `roll`. Gives each pixel's head coordinates (X, Y), the
    face's own across (F, what turns with the face) and where a point of the face shows."""
    def __init__(self, x, y, hx, hy, rx, ry, yaw=0.0, roll=0.0):
        self.hx, self.hy, self.rx, self.ry, self.yaw, self.roll = hx, hy, rx, ry, yaw, roll
        dx, dy = x - hx, y - hy
        cr, sr = math.cos(roll), math.sin(roll)
        self.X, self.Y = (dx * cr + dy * sr) / rx, (-dx * sr + dy * cr) / ry
        Xc = np.clip(self.X, -0.999, 0.999)
        self.F = Xc * math.cos(yaw) - np.sqrt(1 - Xc ** 2) * math.sin(yaw)
        self.front = np.cos(np.arcsin(Xc) - yaw)  # how squarely the face's surface turns to us there

    def at(self, F, Y):
        """The canvas pixel (x, y) of the face's point (F, Y), and how much it is foreshortened."""
        phi = math.asin(max(-1.0, min(1.0, F))) + self.yaw
        X = math.sin(phi)
        u, v = X * self.rx, Y * self.ry
        cr, sr = math.cos(self.roll), math.sin(self.roll)
        return (self.hx + u * cr - v * sr, self.hy + u * sr + v * cr), max(0.0, math.cos(phi)) / max(0.2, math.cos(math.asin(F)))


def strands(c, mask, P, Q, L, n, seed, dark_root=0.0):
    """Hair as n strands across `mask`: P (-1..1) across them, Q (0 at the root) along them; each
    strand a little cylinder lit along its crown, its own shade, dark at the root and in the gaps."""
    ph = (P + 1) / 2 * n + 0.25 * np.sin(Q * 4 + P * 1.5)
    idx = np.floor(ph)
    f = ph - idx
    jit = (np.sin(idx * 12.9898 + seed * 78.233) * 43758.5453) % 1
    crown = np.sin(f * math.pi)
    ls = 1 if L['to'][0] > 0 else -1
    # Three clear steps a strand (its gap, its body, its lit crown), each one of the beard's own
    # colours, exact, so the palette's cut keeps the strands apart; a step darker at the roots, on
    # the side away from the fill and down the length.
    hi = (jit > 0.35) & (ls * P > -0.3) & (Q < 0.75)  # the strands whose crown takes the light
    k = np.where(crown > 0.7, 2 + hi, np.where(crown > 0.3, 2 - (Q > 0.45) - (ls * P < -0.4), 1))
    k = k - ((Q < 0.1) & (crown < 0.7)) * int(dark_root > 0)
    k = np.clip(k, 0, 3)
    col = np.array([hexf(b) for b in BEARD])[k]
    c[mask] = col[mask]


def beard(c, x, y, hd, L, length=2.7):
    """The flowing beard and the moustache over his lip, the lower lip under it. Returns its mask."""
    X, Y, F = hd.X, hd.Y, hd.F
    width = np.where(Y < 0.6, 0.86, 0.86 * np.clip(1 - (Y - 0.6) / (length - 0.6), 0, 1) ** 0.8)
    tip = length - 0.3 * ((np.sin(np.floor((F / 0.86 + 1) * 5) * 7.1) * 99) % 1)  # the strands end at their own lengths
    m = (np.abs(F) < width) & (Y > 0.42 + 0.3 * (1 - np.abs(F) / 0.86)) & (Y < tip)
    m &= ~((np.abs(F) < 0.26) & (Y < 0.8))  # the mouth clear, the moustache over it
    m &= ((hd.front > 0.05) | (Y > 1.0)) & (np.abs(X) < 1.05)
    P = np.clip(F / np.maximum(width, 0.1), -1, 1)
    strands(c, m, P, (Y - 0.4) / (length - 0.4), L, max(4, round(hd.rx * 1.72 / 3.2)), 3, dark_root=1.0)
    # The lips: the mouth's dark line, the lower lip lit under it, its shade on the chin.
    my = 0.62
    near = np.abs(X) < 1.0
    mouth = near & (np.abs(F) < 0.22) & (np.abs(Y - (my - 0.1 * F ** 2)) < 0.5 / hd.ry) & ~m
    c[mouth] = hexf(SKIN[0])
    lip = near & (np.abs(F) < 0.17) & (np.abs(Y - my - 1.0 / hd.ry) < 0.5 / hd.ry) & ~m
    c[lip] = ramp(0.78 - np.abs(F[lip]) * 1.5, SKIN)
    under = near & (np.abs(F) < 0.14) & (np.abs(Y - my - 2.0 / hd.ry) < 0.5 / hd.ry) & ~m
    c[under] = c[under] * 0.6
    mo_all = np.zeros(X.shape, bool)
    for s_ in (-1, 1):  # the moustache: two curls from under the nose over the corners of the mouth
        t = (s_ * F - 0.02) / 0.44
        tt = np.clip(t, 0, 1)
        mid = 0.5 + 0.26 * tt ** 1.6
        mo = (t > 0) & (t < 1) & (np.abs(Y - mid) < 0.06 + 0.05 * np.sin(t * math.pi)) & (hd.front > 0.1) & (np.abs(X) < 1.0)
        c[mo] = ramp(0.82 - 0.3 * tt - 2.0 * (Y - mid) + 0.06 * np.sin(F * 30), BEARD)[mo] * (0.88 + 0.12 * L['fill'])
        mo_all |= mo
    return m | mo_all


def robe(c, x, y, cx, sh, bottom, L, lean=0.0, tilt=0.0):
    """The plum robe under the armour, its folds lit by the fill and rimmed by the halo on their
    ridges, gold embroidery down its edges by the breastplate. Returns its mask."""
    bx = x - cx - lean * (y - sh)
    yy = y + tilt * (x - cx)
    m = (np.abs(bx) < 30 + (yy - sh) * 0.25) & (yy >= sh - 2) & (y <= bottom)
    hf = 0.5 * np.sin(bx * 0.42 + np.sin(yy * 0.12) * 1.4) + 0.3 * np.sin(bx * 0.9 + 2.0) * np.clip((yy - sh) / 20, 0, 1)
    fill, back = lit(hf, L, 2.0)
    s = 0.12 + 0.45 * L['fill_k'] * fill + 0.12 * hf - (yy - sh) / 140
    col = ramp(s, PLUM) + L['rim'] * (0.25 * L['rim_k'] * back ** 4 * (yy < sh + 10))[..., None]
    c[m] = col[m]
    for s_ in (-1, 1):  # the embroidered borders: a gilt band, a stitch of diamonds down it
        band = m & (np.abs(s_ * bx - 15) < 1.8)
        lv = 0.5 + 0.3 * np.sin(yy * 0.5) + 0.2 * fill
        c[band] = ramp(lv[band] * 0.55, GILT)
        dia = band & (((yy.astype(int) + 1) % 4) == 0)
        c[dia] = hexf(GILT[2])
        edge_ = m & (np.abs(s_ * bx - 17.3) < 0.6)
        c[edge_] = hexf(GILT[1])
    return m


def armour(c, x, y, cx, sh, bottom, L, lean=0.0, tilt=0.0):
    """The collar flaring behind the neck, the pauldrons and the breastplate with its gem."""
    H, W = x.shape
    bx = x - cx - lean * (y - sh)
    yy = y + tilt * (x - cx)
    collar = np.zeros((H, W), bool)
    for s in (-1, 1):  # each half rises from the pauldron, leans out and curls at the top
        t = np.clip((sh + 2 - yy) / 24, 0, 1)  # 0 at the shoulders, 1 at the top
        inner = 9 + 5 * t + 4 * t * t
        outer = 20 + 12 * t * t
        side = s * bx
        half = (side > inner) & (side < outer) & (yy <= sh + 2) & (yy >= sh - 22 - (side - inner) * 0.3)
        collar |= half
        shade = 0.25 + 0.55 * ((side - inner) / np.maximum(outer - inner, 1)) + 0.2 * t
        c[half] = ramp(shade * 0.7, IVORY)[half]  # its face is turned from the halo: in shade
        lip = half & ~np.roll(half, s, 1)  # its outer edge, catching the halo
        c[lip] = c[lip] * (1 - L['rim_k']) + hexf(GILT[2]) * L['rim_k']
    top_edge = collar & ~np.roll(collar, 1, 0)
    c[top_edge] = c[top_edge] * (1 - L['rim_k']) + hexf(GILT[3]) * L['rim_k']
    paul = np.zeros((H, W), bool)
    for s in (-1, 1):
        q = np.hypot((bx - s * 23) / 15, (yy - (sh + 5 + s * (bx - s * 23) * 0.25)) / 6.5)
        p_ = (q < 1) & (yy >= sh - 2)
        paul |= p_
        nz = np.sqrt(np.clip(1 - q ** 2, 0, 1))
        fl = 0.5 + 0.5 * np.clip(-s * (bx - s * 23) / 15 * L['to'][0] * 2 + 0.3, -1, 1)
        c[p_] = ramp(0.12 + 0.4 * nz * (0.6 + 0.4 * fl) - (yy - sh) / 60, IVORY)[p_]
        for k in (2, 6):  # the lames' gold trims
            band = p_ & (np.abs(yy - (sh + k - 1 + s * (bx - s * 23) * 0.25)) < 0.6)
            c[band] = hexf(GILT[2])
        topl = p_ & ~np.roll(p_, 1, 0)
        c[topl] = c[topl] * (1 - 0.6 * L['rim_k']) + L['rim'] * 0.6 * L['rim_k']
    plate = (np.abs(bx) < 13 - np.clip(yy - sh - 18, 0, 99) * 0.2) & (yy >= sh) & (y <= bottom)
    c[plate] = ramp(0.7 - np.abs(bx + 4 * L['to'][0]) / 30 - (yy - sh) / 80, IVORY)[plate]
    ridge = plate & (np.abs(bx) < 0.6)
    c[ridge] = c[ridge] * 0.7 + hexf(IVORY[3]) * 0.3
    gem = np.hypot(bx, yy - sh - 12) < 3.5
    c[gem] = ramp(1 - np.hypot(bx + 1, yy - sh - 13) / 4, GILT)[gem]
    return collar | paul | plate | gem
