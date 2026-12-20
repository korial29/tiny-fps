"""The Dictator on his throne at full size, for the realistic pictures (the user, 2026-12-19: "plus
humain et réaliste, là il est trop géométrique"). The sheet's design (dictator.py: a calm,
grey-bearded philosopher-king, bald, pale eyes with a pinprick of gold, pale ceremonial armour, a
flared collar behind his head) modelled as a body, not as flat shapes:

- his face is a height field (skull, brow ridge, sunken temples and sockets, cheekbones, a nose
  with its wings, lips, chin), its normals lit by two lights: the halo behind him, which rims his
  crown, ears, beard and shoulders in gold, and a soft fill in front (the fires' warm light in the
  intros, the cold night in the conquest lost; LIGHTS);
- age: forehead lines, crow's feet, bags under the eyes, the folds from nose to mouth;
- his beard and moustache are strands, each with its own light and shadow, flowing to a point;
- the collar rises behind his neck from his pauldrons and flares out, its inside in shade, so it
  reads as one curved collar, not two ears; under it a plum robe falls in folds;
- the throne behind him is dark tufted velvet in a gilded frame, so he stands out against it.
No capture exists of him (there is no 3D model): proportions are a human head's, about 2/3 as wide
as high, eyes half way down, the ears between brow and nose.

The details pass (the user, 2026-12-20: "penser à améliorer les détails du dictateur"): eyes with
an iris, the gold pinprick and a catchlight under heavy lids, crow's feet and creased forehead
lines (a dark line, a lit one under it), a nose bridge lit on one side and shaded on the other,
nostrils, a lower lip under the moustache; the beard in separate silver strands, lit along their
crowns, dark at their roots and between them; his fists gripping the armrests, knuckles and a gold
ring; gold embroidery down the robe's edges and folds that take their own light; the velvet
tufted into lit cushions round gilt buttons, the frame beaded and polished. The same function draws
him in every picture: on the throne for the intros, slumped and bored for the conquest lost
(pose 'bored'), and far down the throne room in the palace (palace_hd.py)."""
import math

import numpy as np

from .realism import blur, grid, hexf, selout

GOLD_RIM = np.array([1.0, 0.82, 0.5])
FILL = np.array([1.0, 0.86, 0.72])  # the fires' warm light in front of him
SKIN = ('#2e1618', '#7a4a3e', '#c88e72', '#f0c8a8')
BEARD = ('#24222c', '#6e6a74', '#b8b4b8', '#f2f0ee')
IVORY = ('#1e1a22', '#6a6058', '#c4b49c', '#f4ead6')
PLUM = ('#0c0410', '#2a0e2a', '#5a1e4a', '#8a3a6a')
GILT = ('#2a1808', '#7c5418', '#d4a038', '#fff0b0')
IRIS = ('#4c5664', '#7c8894', '#e8eef0')  # in the lid's shade, lit, the catchlight
PINPRICK = '#ffd27a'
# Kept exact through the palette's cut: the skin's and the beard's steps would merge into the sand's
# beiges, his pale eyes into the gold.
KEEP = SKIN + BEARD[1:] + (PINPRICK, IRIS[1], IRIS[2])

# The light on him in each picture: the halo's rim behind (colour, strength), the fill in front
# (colour, direction towards it, strength) and the ambient left in the shadows.
LIGHTS = {
    'halo': dict(rim=GOLD_RIM, rim_k=1.0, fill=FILL, to=(-0.35, 0.25, 1.0), fill_k=1.0, amb=0.05, crown=0.4),
    # The conquest lost: the halo burns low, the night comes from our right, cold.
    'ember': dict(rim=np.array([0.88, 0.6, 0.34]), rim_k=0.7, fill=np.array([0.72, 0.74, 0.95]), to=(0.5, -0.2, 1.0),
                  fill_k=1.1, amb=0.1, crown=0.1),
}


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


def blend(c, m, col, k):
    c[m] = c[m] * (1 - k) + hexf(col) * k


def throne(c, cx, top, x, y):
    """The seat's back behind him: tufted velvet in a gilded frame. The halo's ring and its beads,
    already there (bright and warm), stay."""
    s = 2  # the seat was laid out at 480 x 180 (arena.seat)
    X0, X1, T = cx - 21 * s, cx + 20 * s, top - 4 * s
    inside = (x >= X0) & (x <= X1) & (y >= T + (np.abs(x - cx) > 11 * s) * (np.abs(x - cx) - 11 * s) * 1.0) & (y <= top + 40 * s)
    # The halo's ring (arena.seat's, doubled) and its beads, bright and warm: left as drawn.
    lum = c @ np.array([0.3, 0.59, 0.11])
    near_ring = np.abs(np.hypot(x - cx + 1, y - top - 24) - 40) < 7
    ring = near_ring & (lum > 0.3) & (c[..., 0] > c[..., 2] + 0.12)
    ring = blur(ring.astype(float), 1) > 0.2  # the halo and a pixel round it
    er = lambda m, k: m & np.roll(m, k, 0) & np.roll(m, -k, 0) & np.roll(m, k, 1) & np.roll(m, -k, 1)
    ins = er(inside, 5)
    rim = inside & ~ins
    # The velvet: deep plum, tufted into cushions round each button, each cushion lit from above
    # and from the halo's glow, its creases running to the buttons in shade.
    u, v = (x - cx) / 7.0, (y - top) / 7.0
    tuft = np.abs(np.sin((u + v) * math.pi / 2)) * np.abs(np.sin((u - v) * math.pi / 2))
    puff = np.sqrt(tuft)
    gy, gx = np.gradient(puff * 6)
    nrm = np.stack([-gx, -gy, np.ones_like(puff)], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    up = np.clip(nrm @ unit((0.2, -0.8, 0.6)), 0, 1)
    glow = np.exp(-(np.hypot(x - cx, y - top - 24) / 34) ** 2)
    velvet = ramp(0.08 + 0.3 * puff + 0.22 * up + 0.32 * glow, PLUM)
    crease = (np.abs(np.sin((u + v) * math.pi / 2)) < 0.12) | (np.abs(np.sin((u - v) * math.pi / 2)) < 0.12)
    velvet[crease] *= 0.75
    da, db = np.abs(np.sin((u + v) * math.pi / 2)), np.abs(np.sin((u - v) * math.pi / 2))
    buttons = ins & (da < 0.25) & (db < 0.25)  # where two creases cross
    paint = ins & ~ring
    c[paint] = velvet[paint]
    c[buttons & ~ring] = hexf(GILT[2])
    shine = buttons & ~np.roll(buttons, 1, 0) & ~np.roll(buttons, 1, 1)  # a glint on each button's top left
    c[shine & ~ring] = hexf(GILT[3])
    # The gilt frame: a polished outer bevel, a row of beads, a dark inner moulding against the
    # velvet; a sheen running down the sides from the halo.
    depth = np.zeros(x.shape)  # 0 on the outer edge to 4 on the inner
    m = inside.copy()
    for k in range(5):
        m = er(m, 1)
        depth += m
    sheen = 0.5 + 0.25 * np.sin(y * 0.3 + x * 0.04) + 0.25 * np.exp(-(np.hypot(x - cx, y - top) / 40) ** 2)
    g = np.where(depth < 1, 0.95, np.where(depth < 2, sheen + 0.15, np.where(depth < 4, sheen - 0.1, 0.18)))
    along = np.where(np.abs(x - cx) > 11 * s + 14, y, x)  # beads along the frame
    beads = (depth >= 2) & (depth < 4) & (((along + 0.5).astype(int) % 4) < 2)
    g = np.where(beads, g + 0.3, g)
    gilt = ramp(g, GILT)
    c[rim & ~ring] = gilt[rim & ~ring]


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


def px(c, x, y, col, k=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= y < c.shape[0] and 0 <= x < c.shape[1]:
        c[y, x] = c[y, x] * (1 - k) + hexf(col) * k


def eye(c, hd, side, L, open_=2, look=0):
    """One eye at its pixels: the crease and the heavy lid over it, the pale eye `open_` rows high,
    the iris (`look`: its shift in pixels), the gold pinprick and a catchlight, the bag under it,
    crow's feet at its outer corner, the brow's white hair over it."""
    (ex, ey), fs = hd.at(side * 0.36, 0.04)
    if fs < 0.25:
        return
    w = max(1, round(2.2 * fs * hd.rx / 11.5))
    ex, ey = round(ex), round(ey)
    lit_side = 1 if L['to'][0] > 0 else -1
    for i in range(-w, w + 1):
        t = i / (w + 0.5)
        dy = round(0.6 * t * t)
        px(c, ex + i, ey - 2 + dy, SKIN[3 if i * lit_side > 0 else 2], 0.35)  # the heavy lid's fold, lit
        px(c, ex + i, ey - 1 + dy, SKIN[0], 0.75 if abs(t) < 0.85 else 0.4)  # its edge, the lashes' shade
        for r in range(open_):
            px(c, ex + i, ey + r, '#b8aaa0' if abs(t) < 0.6 else '#86706a', 1.0)
        px(c, ex + i, ey + open_, SKIN[1], 0.3)  # the lower lid
        px(c, ex + i, ey + open_ + 1, SKIN[3], 0.15)  # the bag's light under it
    ix = ex + look
    for r in range(open_):
        for k in (-1, 0, 1) if w >= 2 else (0,):
            px(c, ix + k, ey + r, IRIS[0] if r == 0 else IRIS[1])
    if open_ >= 2:
        px(c, ix, ey + 1, PINPRICK)
        px(c, ix - lit_side * (1 if w >= 2 else 0), ey, IRIS[2])
    else:
        px(c, ix, ey, PINPRICK, 0.6)
    out = ex + side * (w + 1)
    if fs > 0.5:  # crow's feet, fanning out of the outer corner
        for ddx, ddy in ((0, -1), (1, -2), (2, -2), (0, 0), (1, 0), (2, 0), (0, 1), (1, 2), (2, 3)):
            px(c, out + side * ddx, ey + ddy, SKIN[1], 0.5)
        for ddx, ddy in ((1, -1), (1, 1), (2, 1)):
            px(c, out + side * ddx, ey + ddy, SKIN[3], 0.25)
    for i in range(-w - 1, w + 2):  # the brow: white hair, bushier and drooping at the outside
        t = i * side / (w + 1)
        y0 = ey - 4 + round(max(0.0, t - 0.4) * 2)
        if t > -0.75:
            px(c, ex + i, y0, BEARD[3 if -0.3 < t < 0.4 else 2], 0.85)
        if t > 0.0:
            px(c, ex + i, y0 - 1, BEARD[2], 0.8)


def head(c, x, y, hd, L, lids=2, look=0):
    """The bald head, its features, age and eyes. Returns its mask (head and ears)."""
    X, Y, F = hd.X, hd.Y, hd.F
    shape = (np.hypot(X, (Y + 0.15) / 1.12) < 1) | ((np.abs(X) < 0.82 - np.clip(Y - 0.35, 0, 9) * 0.55) & (Y > -0.2) & (Y < 1.0))
    ears = np.zeros(X.shape, bool)
    for s in (-1, 1):
        (ax, ay), fs = hd.at(s * 0.999, 0.08)
        if 0.02 < fs or abs(hd.yaw) < 0.15:
            Xe, Ye = (x - ax) / hd.rx, (y - ay) / hd.ry
            ear = np.hypot(Xe / (0.16 * (1 - 0.5 * abs(math.sin(hd.yaw)))), Ye / 0.27) < 1
            ears |= ear & ~shape
    h = dome(X, Y) + face(F, Y) * np.clip(hd.front * 1.4, 0, 1)
    fill, back = lit(h, L)
    ao = np.clip(1 + (h - blur(h, 3)) * 2.5, 0.55, 1.1)
    s = (L['amb'] + 0.6 * L['fill_k'] * fill ** 1.6) * ao
    skin = ramp(s, SKIN) * (0.9 + 0.1 * L['fill']) + L['rim'] * (L['crown'] * L['rim_k'] * back ** 3)[..., None]
    c[shape] = skin[shape]
    c[ears] = ramp(0.45 - 0.15 * (x < hd.hx), SKIN)[ears] * (0.9 + 0.1 * L['fill'])
    on = shape & (hd.front > 0.35)
    k = 0.5 / hd.ry
    # Forehead lines: each a dark crease with the lit skin rolling over it just below.
    for fy in (-0.66, -0.52, -0.39):
        bend = fy + 0.035 * np.cos(F * 3)
        span = (np.abs(F) < 0.5) & (np.abs(F) > 0.05)
        blend(c, on & span & (np.abs(Y - bend) < k), SKIN[1], 0.4)
        blend(c, on & span & (np.abs(Y - bend - 2 * k) < k), SKIN[3], 0.15)
    # The nose: its bridge lit on the side towards the fill, shaded on the other; nostrils, the tip.
    ls = 1 if L['to'][0] > 0 else -1
    bridge = on & (Y > -0.08) & (Y < 0.3)
    blend(c, bridge & (np.abs(F - ls * 0.07) < 0.5 / hd.rx), SKIN[3], 0.45)
    blend(c, bridge & (np.abs(F + ls * 0.13) < 0.5 / hd.rx), SKIN[0], 0.4)
    (nx, ny), _ = hd.at(0.0, 0.3)
    px(c, nx + ls * 0.5, ny, SKIN[3], 0.7)  # the tip's highlight
    for s_ in (-1, 1):
        (qx, qy), fs = hd.at(s_ * 0.11, 0.41)
        if fs > 0.3:
            px(c, qx, qy, SKIN[0], 0.9)
            px(c, qx + s_, qy, SKIN[1], 0.4)
    blend(c, on & (np.abs(F) < 0.16) & (np.abs(Y - 0.45) < k), SKIN[0], 0.35)  # the shade under the nose
    # The white hair left over the ears.
    for s_ in (-1, 1):
        tuft = on & (np.abs(F - s_ * 0.9) < 0.12) & (Y > -0.45) & (Y < 0.08)
        strands = 0.45 + 0.25 * np.sin(Y * 16 + F * 5)
        c[tuft] = ramp(strands, BEARD)[tuft]
    for s_ in (-1, 1):
        eye(c, hd, s_, L, lids, look)
    return shape | ears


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


def fist(c, fx, fy, w, L, ring_at=1, facing=1, thumb=True, round_=False):
    """A fist gripping, its knuckles to us, w pixels wide, its top left at (fx, fy): four fingers
    curled under the knuckle row, the thumb across, a gold ring on one finger. `round_`: the fist
    seen end on under his jaw, an oval, its knuckles up. Returns its mask."""
    H, W_, _ = c.shape
    y, x = np.mgrid[0:H, 0:W_].astype(float)
    h = w * 0.85
    u, v = (x - fx) / w, (y - fy) / h
    m = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)
    m &= ~(((u < 0.12) | (u > 0.88)) & ((v < 0.12) | (v > 0.9)))  # rounded corners
    if round_:
        m &= np.hypot((u - 0.5) / 0.52, (v - 0.5) / 0.55) < 1
    if not m.any():
        return m
    finger = np.floor(u * 4)
    fu = u * 4 - finger
    hf = 0.6 * np.sin(np.clip(fu, 0, 1) * math.pi) ** 0.5 + 0.5 * np.sin(np.clip(v, 0, 1) * math.pi)
    hf = hf + 0.5 * np.exp(-((v - 0.28) / 0.12) ** 2) * np.sin(np.clip(fu, 0, 1) * math.pi)  # the knuckles
    fill, back = lit(hf, L, 3.0)
    s = L['amb'] + 0.25 + 0.5 * L['fill_k'] * fill - 0.15 * v
    col = ramp(s, SKIN) * (0.9 + 0.1 * L['fill']) + L['rim'] * (0.5 * L['rim_k'] * back ** 2)[..., None]
    c[m] = col[m]
    gaps = m & ((fu < 0.12) | (fu > 0.94)) & (v > 0.32) & ((v < 0.6) | (not round_))
    c[gaps] = c[gaps] * 0.45 + hexf(SKIN[0]) * 0.3
    if not round_:
        c[m & (np.abs(v - 0.62) < 0.5 / h)] *= 0.72  # the fingers' middle joints
    if thumb:  # the thumb laid across the fingers' front
        tm = m & (np.abs(v - 0.78) < 0.13) & ((u * facing if facing > 0 else 1 - u) < 0.6)
        c[tm] = ramp(s[tm] + 0.1, SKIN)
        c[tm & (np.abs(v - 0.66) < 0.5 / h)] *= 0.55
    if ring_at is not None:  # the ring: a gold band on the finger, a red stone
        rm = m & (finger == ring_at) & (np.abs(v - 0.55) < 0.6 / h)
        c[rm] = ramp(0.7 + 0.25 * np.sin(fu[rm] * math.pi), GILT)
        gx = fx + (ring_at + 0.5) * w / 4
        px(c, gx, fy + 0.55 * h, '#c0283c')
        px(c, gx - 1, fy + 0.55 * h - 1, GILT[3])
    selout(c, m, 0.35)
    return m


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


def sleeve(c, x, y, a, b, r, L, cols=PLUM):
    """A sleeve from a to b (plum, or the bracer's ivory in `cols`), r thick, lit across like a
    cylinder, its gold cuff at b."""
    (ax, ay), (bx_, by_) = a, b
    dx, dy = bx_ - ax, by_ - ay
    ln = math.hypot(dx, dy)
    t = ((x - ax) * dx + (y - ay) * dy) / ln ** 2
    s = ((x - ax) * -dy + (y - ay) * dx) / ln / r
    m = (t >= 0) & (t <= 1) & (np.abs(s) < 1)
    ls = L['to'][0] * (1 if dy >= 0 else -1)
    lv = 0.25 + 0.35 * np.cos(np.clip(s, -1, 1) * 1.3) - 0.2 * s * np.sign(ls) * 0.6
    c[m] = ramp(lv, cols)[m]
    cuff = m & (t > 1 - 3.5 / ln)
    c[cuff] = ramp(0.55 + 0.3 * np.cos(np.clip(s, -1, 1) * 1.3), GILT)[cuff]
    return m


def rim(c, fig, y, top, L):
    """The halo behind: a rim round his whole outline, strongest on the crown."""
    for reach, k in ((1, 0.8), (2, 0.4)):
        out = fig & ~(np.roll(fig, reach, 0) & np.roll(fig, -reach, 0) & np.roll(fig, reach, 1) & np.roll(fig, -reach, 1))
        up = np.clip(1.2 - (y - top) / 60, 0.3, 1)[..., None] * L['rim_k']
        c[out] = c[out] * (1 - k * up[out]) + L['rim'] * k * up[out]


def king(c, cx, top, pose='throne', light='halo'):
    """The Dictator on his throne: see the module's docstring. (cx, top) as arena.throne's, doubled.
    `pose` 'throne' sits him square, his fists on the armrests; 'bored' slumps him to our right,
    his elbow on the armrest, his chin on his fist, his face turned aside, his eyes half shut.
    `light` names his LIGHTS."""
    L = LIGHTS[light]
    H, W, _ = c.shape
    y, x = grid(H, W)
    throne(c, cx, top, x, y)
    sh, bottom = top + 52, top + 82  # the shoulders' line, the robe's foot behind the throne's
    if pose == 'bored':
        lean, tilt = -0.12, -0.07
        hd = Head(x, y, cx + 5, top + 27, 11.5, 15.0, yaw=0.38, roll=0.12)
    else:
        lean, tilt = 0.0, 0.0
        hd = Head(x, y, cx - 1, top + 25, 11.5, 15.0)
    body = robe(c, x, y, cx, sh, bottom, L, lean, tilt)
    hands = np.zeros((H, W), bool)
    (chx, chy), _ = hd.at(0.62, 0.92)  # his jaw on the side he leans to, where the fist props it
    elbow = (cx + 40, top + 70)
    # The upper arms go under the pauldrons, the fists and the raised forearm over the armour.
    if pose == 'bored':
        hands |= sleeve(c, x, y, (cx - 33, sh + 7), (cx - 40, top + 62), 5.5, L)
        hands |= sleeve(c, x, y, (cx + 28, sh + 4), elbow, 5.5, L)
    else:
        for s in (-1, 1):
            hands |= sleeve(c, x, y, (cx + s * 33, sh + 7), (cx + s * 40, top + 62), 5.5, L)
    body |= armour(c, x, y, cx, sh, bottom, L, lean, tilt)
    if pose == 'bored':
        # His left fist loose round the armrest's end at our left; his right elbow on the other
        # armrest, the forearm rising to the fist under his jaw.
        hands |= fist(c, cx - 48, top + 61, 12, L, ring_at=1, facing=1)
        hands |= sleeve(c, x, y, elbow, (chx + 1, chy + 8), 4.2, L, cols=IVORY)
    else:
        for s, ring_at in ((-1, 1), (1, 2)):
            hands |= fist(c, cx + s * 42 - 6 + (1 if s > 0 else 0), top + 61, 12, L, ring_at=ring_at, facing=-s)
    fig_head = head(c, x, y, hd, L, lids=1 if pose == 'bored' else 2, look=1 if pose == 'bored' else 0)
    hair = beard(c, x, y, hd, L, length=2.6 if pose == 'bored' else 2.7)
    if pose == 'bored':  # the fist under his jaw, over the beard's top
        hands |= fist(c, chx - 6, chy - 1, 11, L, ring_at=None, thumb=False, round_=True)
    figure = body | hands | fig_head | hair
    rim(c, figure, y, top, L)
    selout(c, figure, 0.3)
    return figure
