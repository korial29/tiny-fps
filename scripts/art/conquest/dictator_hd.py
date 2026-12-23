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
Proportions are a human head's, about 2/3 as wide
as high, eyes half way down, the ears between brow and nose.

The details pass (the user, 2026-12-20: "penser à améliorer les détails du dictateur"): eyes with
an iris, the gold pinprick and a catchlight under heavy lids, crow's feet and creased forehead
lines (a dark line, a lit one under it), a nose bridge lit on one side and shaded on the other,
nostrils, a lower lip under the moustache; the beard in separate silver strands, lit along their
crowns, dark at their roots and between them; his fists gripping the armrests, knuckles and a gold
ring; gold embroidery down the robe's edges and folds that take their own light; the velvet
tufted into lit cushions round gilt buttons, the frame beaded and polished. The same function draws
him in every picture: on the throne for the intros, slumped and bored for the conquest lost
(pose 'bored'), and far down the throne room in the palace (palace_hd.py).

A man on a seat (the user, 2026-12-23: "en profiter pour rendre le dictateur plus réaliste, réduire un
peu son col aussi"): he read as a bust set on the throne. His body is now the game's own Dictator,
staged seated (scripts/art/pose/dictator.ts) and lit here (solid.py): neck, shoulders, arms down to the
armrests, belt and lap in one man's proportions, in the picture's plum, ivory and gold. The collar is one
stiff band round the back of his neck, about a quarter less wide and high. His face and his long beard are still
drawn by hand over it (`visage`, `silver`), his eyes lowered on those he took."""
import math

import numpy as np

from .realism import blur, grid, hexf, paste, place, selout
from .snatch import crumple
from .solid import Lamp, SS, down, shade, unit as unit3, view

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

# His robe's plums and the shade of his collar, kept by the pictures he sits in: a cut by numbers gave
# them the sand's browns (the user, 2026-12-23). Apart from KEEP, which the victories share.
ROBES = ('#1c0a1c', '#34122f', '#542049', '#763361', '#9a5080')
BRASS = ('#2a1c0c', '#4e3816', '#7c6024', '#c8a048')  # his plates: old gold, no pink in it
DRESS = ROBES + BRASS

# The light on him in each picture: the halo's rim behind (colour, strength), the fill in front
# (colour, direction towards it, strength) and the ambient left in the shadows.
LIGHTS = {
    'halo': dict(rim=GOLD_RIM, rim_k=1.0, fill=FILL, to=(-0.35, 0.25, 1.0), fill_k=1.0, amb=0.05, crown=0.4),
    # The conquest lost: the halo burns low, the night comes from our right, cold.
    'ember': dict(rim=np.array([1.0, 0.72, 0.4]), rim_k=1.0, fill=np.array([0.72, 0.74, 0.95]), to=(0.5, -0.2, 1.0),
                  fill_k=1.1, amb=0.1, crown=0.22),
}


def ramp(s, cols):
    """s (0..1) along len(cols) colours, dark to light, smoothly."""
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(np.floor(s).astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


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


def rim(c, fig, y, top, L):
    """The halo behind: a rim round his whole outline, strongest on the crown."""
    for reach, k in ((1, 0.8), (2, 0.4)):
        out = fig & ~(np.roll(fig, reach, 0) & np.roll(fig, -reach, 0) & np.roll(fig, reach, 1) & np.roll(fig, -reach, 1))
        up = np.clip(1.2 - (y - top) / 60, 0.3, 1)[..., None] * L['rim_k']
        c[out] = c[out] * (1 - k * up[out]) + L['rim'] * k * up[out]


REF = 'conquest-art/dictator-2026-12-23/'  # scripts/art/pose/dictator.ts, dumped under solid.REFS
SCALE = 110  # pixels a metre: his crown under the frame, his knees at the throne's foot
SEAT = 152  # his feet's line, hidden by the balcony, below `top`

# What he wears, each material shaded along its own few colours, exact through the palette's cut (the
# review of 2026-12-23: lit in full colour then cut, his plates came out the pink of his skin and his
# robe in patches of plum and brown). No skin hue but on his face and his hands.
ROBE, PANEL, PLATE, GOLD_, INNER, FLESH, BELT = range(7)
RAMPS = {
    ROBE: ROBES[:4],
    PANEL: ROBES[1:],
    PLATE: BRASS,
    GOLD_: (BRASS[1], '#a8842f', '#e2bc58', '#fff0b0'),
    INNER: ('#12060f', '#1c0a1c', '#34122f'),
    FLESH: SKIN,
    BELT: ('#12060f', '#2a1808', BRASS[1]),
}


def materials(g):
    """Which of the materials each sample of the model is, and where it lies along his trunk (metres
    aside of its axis, down from the neck's foot)."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    k = g.layer
    gold = (r > 0.4) & (gr > 0.55 * r) & (b < 0.4 * r)
    lining = (np.abs(r - 0.14) < 0.03) & (gr < 0.05)
    ivory = (r > 0.5) & (b > 0.5 * r) & ~gold & (k < -1.05)
    plate = (k < -1.05) & (k > -1.2) & (r < 0.2) & ~lining
    skin = (r > 0.25) & (gr > 0.45 * r) & (b > 0.35 * r) & ~gold & ~ivory & (k > -1.05) & (k < -0.95)
    dark = ~(gold | lining | ivory | plate | skin) & (r < 0.07)
    y, x = np.mgrid[0:g.on.shape[0], 0:g.on.shape[1]] / SS
    j = g.joints
    out = np.full(g.on.shape, ROBE)
    out[lining | ivory] = INNER
    # Along his trunk, from the neck's foot to the hips: how far down, how far aside.
    ax = j[0] - j[3]
    L = np.hypot(*ax)
    down_ = ((x - j[3][0]) * ax[0] + (y - j[3][1]) * ax[1]) / L / SCALE
    aside = ((x - j[3][0]) * ax[1] - (y - j[3][1]) * ax[0]) / L / SCALE
    trunk = np.abs(aside) < 0.17
    # The plates: the shoulders' and the breast's. The forearms' and the belly's are robe.
    shoulder = np.minimum(*(np.hypot(x - j[a][0], y - j[a][1]) for a in (6, 10))) < 0.105 * SCALE
    out[plate & (shoulder | (trunk & (down_ < 0.24)))] = PLATE
    front = trunk & (down_ > 0.0) & (down_ < 0.47) & (g.place[..., 2] > -0.12)
    out[front & (np.abs(aside) < 0.088)] = PANEL  # one panel down his front
    out[gold & ~(front & (np.abs(aside) < 0.13))] = GOLD_
    belt = dark & trunk & (down_ > 0.3)
    out[belt] = BELT
    hand = np.minimum(*(np.hypot(x - j[a][0], y - j[a][1]) for a in (8, 12))) < 0.17 * SCALE
    beard_ = (r > 0.3) & (np.abs(r - b) < 0.12) & ~gold & ~ivory  # the model's short beard, under the drawn one
    out[skin | beard_ | (dark & hand)] = FLESH
    return out, aside, down_


# The light on the seated body (solid.Lamp, in grey: the ramps carry the colours), the sky all round
# (above, below), and how much of each ramp it reaches.
SEATED = {
    'halo': ([Lamp((-0.55, 0.6, 0.6), np.ones(3) * 1.0, 0.1, True), Lamp((0.5, 0.8, -0.2), np.ones(3) * 0.5, 0.1)], ((0.30,) * 3, (0.16,) * 3), 1.0),
    'ember': ([Lamp((0.65, 0.55, 0.55), np.ones(3) * 0.85, 0.1, True), Lamp((-0.4, 0.85, -0.2), np.ones(3) * 0.4, 0.1)], ((0.24,) * 3, (0.14,) * 3), 0.85),
}


def seated(c, cx, top, pose, light, bottom):
    """The staged body lit on the canvas over the throne it shades. Returns its mask."""
    g = view(REF + pose, SCALE, 0, 0.0)
    kind, aside, down_ = materials(g)
    cloth = np.isin(kind, (ROBE, PANEL)) * 0.8
    n = unit3(g.normal * (1 - cloth[..., None]) + crumple(g, 0.35) * cloth[..., None])
    lamps, sky, reach = SEATED[light]
    shine = np.select([kind == GOLD_, kind == PLATE], [0.5, 0.55], 0.0)
    lum, full = down(shade(g, np.ones(g.on.shape + (3,)) * 0.62, (shine, np.full(g.on.shape, 22.0)), lamps, sky, n), g.on)
    lum = lum[..., 0] * reach
    every = np.ones(g.on.shape, bool)
    aside, down_ = (down(a[..., None] * np.ones(3), every)[0][..., 0] for a in (aside, down_))
    share = np.stack([down(((kind == q) & g.on).astype(float)[..., None] * np.ones(3), np.ones(g.on.shape, bool))[0][..., 0]
                      * (1.6 if q == GOLD_ else 1) for q in RAMPS], -1)  # the thin gold wins its pixel
    kind = share.argmax(-1)
    robe_ = kind == ROBE  # broad folds, no speckle
    lum = np.where(robe_, blur(np.where(robe_, lum, 0), 1) / blur(robe_.astype(float), 1).clip(1e-3), lum)
    # The panel hangs flat from the breast: lit from the fill's side, two long folds down it, corded in gold.
    ls = 1 if lamps[0].to[0] > 0 else -1
    hang = 0.50 + 1.6 * ls * aside + 0.12 * np.cos(aside * 95) - 0.25 * down_
    lum = np.where(kind == PANEL, hang * reach, lum)
    cord = (np.abs(np.abs(aside) - 0.094) < 0.5 / SCALE) & (down_ > 0.02) & (down_ < 0.45) & (kind != FLESH)
    kind[cord] = GOLD_
    lum[cord] = np.where(ls * aside > 0, 0.72, 0.4)[cord]
    col = np.zeros(lum.shape + (3,))
    for q, colours in RAMPS.items():
        cols = np.array([hexf(k) for k in colours])
        v = np.clip(lum * (1.05 if q == FLESH else 1.0), 0, 0.999)
        if q == FLESH:
            col[kind == q] = ramp(v, colours)[kind == q]
        else:  # whole steps: folds and plates in clean flats, no mixed pixel
            col[kind == q] = cols[(v ** 1.15 * len(cols)).astype(int)][kind == q]
    m = (full > 0.5) & (blur((full > 0.5).astype(float), 1) > 0.4)  # no stray thread of a hem
    # Each plate and the panel set off by a dark seam against what lies beside it.
    for q in (PLATE,):
        part = kind == q
        seam = m & (kind != q) & (kind != GOLD_) & (kind != FLESH) & (np.roll(part, 1, 0) | np.roll(part, 1, 1) | np.roll(part, -1, 1))
        col[seam] = hexf(RAMPS[INNER][0])
        lip = part & ~np.roll(part, 1, 0) & m
        col[lip] = hexf(BRASS[-1])
    x, y = round(cx - g.box[0]), round(top + SEAT - g.box[1])
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    X, Y = xx + x - cx, yy + y - top
    # The skull's crown round: at this size the model's temples squared it.
    sx, sy, r = SKULL[pose]
    m &= ~((Y < sy) & (np.abs(X - sx) < r + 4) & (np.hypot((X - sx) / r, (Y - sy) / (r + 0.6)) > 1))
    m &= (np.abs(X) < 50) & ~((Y > 70) & (np.abs(X) > 36))  # his coat's tails stay within the seat
    for q in (8, 12):  # his fists are drawn (FIST, PROP)
        off = np.hypot(xx - g.joints[q][0], yy - g.joints[q][1])
        m &= ~((kind == FLESH) & (off < 0.17 * SCALE) & (np.abs(X) > 17))
    H, W, _ = c.shape
    body = place(m, x, y, H, W)
    body[bottom + 1:] = False
    shadow = blur(np.roll(body, (3, 2), (0, 1)).astype(float), 3)  # what he keeps from the velvet behind him
    c *= (1 - 0.6 * np.clip(shadow, 0, 1) * ~body)[..., None]
    paste(c, np.zeros((H, W), bool), col[:bottom + 1 - y], m[:bottom + 1 - y], x, y)
    return body


# His right fist (at our left) closed over the armrest's end, seen from in front: the back of the hand,
# the row of four knuckles, the fingers folded under it, the thumb across them on his own side.
FIST = ("...dddddddd...",
        "..dWWWWWWWWd..",
        ".dWWPWWPWWPWd.",
        ".dPPfPPfPPfPPd",
        ".dWWfWWfWWfWWd",
        ".dWsdGGdWsdPPWd",
        ".dssdssdsdPWWsd",
        "..dffdffddWssd.",
        "...dddddddddd..")


# The one he props his cheek on, its back to us, the four fingers folded against his jaw.
PROP = ("...dddddd.",
        "..dPWfPPPd",
        ".dPWWfsssd",
        ".dWWWfPPPd",
        ".dWWsfsssd",
        ".dWWsfPPPd",
        ".dWssfsssd",
        "..dWsfPPWd",
        "..dWWsfssd",
        "..dWWWddd.",
        "..dsWWd...",
        "..dsWWd...")
# The sun on his breast and his buckle, from (cx, top), and their radius.
SUNS = {'throne': ((0, 54, 4.3), (0, 77, 3.4)), 'bored': ((4, 58, 4.3), (7, 77, 3.4))}
# The top of his skull in each pose, from (cx, top): its middle and its radius.
SKULL = {'throne': (0, 11, 9.4), 'bored': (-7.5, 12, 9.8)}


def closed(c, x, y, mirror, shape=FIST):
    """The fist `shape` with its top left at (x, y), mirrored for his left hand. Returns its mask."""
    tint = {'d': SKIN[0], 'f': FOLD, 's': SHADED, 'W': WARM, 'P': PALE, 'G': GILT[2]}
    m = np.zeros(c.shape[:2], bool)
    for r, row in enumerate(shape):
        for i, k in enumerate(row):
            if k != '.':
                q = x + (14 - i if mirror else i)
                c[y + r, q] = hexf(tint[k])
                m[y + r, q] = True
    return m


DEEP, FOLD, SHADED, WARM, PALE = '#2e1618', '#7a4a3e', '#a86e58', '#c88e72', '#f0c8a8'


def visage(c, at, lean, turn, on, L, asleep=False):
    """His face's features over the lit head, from `at`, the pixel between his eyes: each a pixel or two,
    laid by hand as the model's own are lost at this size. `lean`: pixels right a pixel up (his head
    tipped); `turn`: how far they slide to the side he looks to. Eyes lowered on those below, calm; the
    fill's side of the nose lit."""
    ls = 1 if L['to'][0] > 0 else -1

    def dot(fx, fy, col, k=1.0):
        fy += fy > 3
        qx = at[0] + fx + turn * (1 - abs(fx) / 10) - round(lean * fy)
        qy = at[1] + fy + round(lean * fx)
        qx, qy = int(round(qx)), int(round(qy))
        if on[qy, qx]:
            px(c, qx, qy, col, k)

    for fy, w in ((-9, 3), (-7, 5), (-5, 4)):  # the forehead's lines, each lit under its crease
        for fx in range(-w, w + 1):
            if fx:
                dot(fx, fy + (abs(fx) > 3), FOLD, 0.38)
                dot(fx, fy + 1 + (abs(fx) > 3), PALE, 0.16)
    for s_ in (-1, 1):
        for fx, fy, col, k in (
            (2, -3, BEARD[2], 0.8), (3, -3, BEARD[3], 0.95), (4, -3, BEARD[3], 0.95), (5, -3, BEARD[3], 0.9),
            (6, -2, BEARD[2], 0.9), (7, -1, BEARD[2], 0.7), (4, -4, BEARD[2], 0.6), (5, -4, BEARD[2], 0.6),  # the brow, heavy, drooping
            (1, -2, FOLD, 0.7), (2, -2, DEEP, 0.7), (3, -2, FOLD, 0.9), (4, -2, FOLD, 0.8), (5, -2, FOLD, 0.8),  # the socket under it
            (2, -1, FOLD, 0.8), (3, -1, WARM, 0.9), (4, -1, PALE, 0.75), (5, -1, WARM, 0.8), (6, -1, FOLD, 0.7),  # the lowered lid
            (2, 0, DEEP, 0.8), (3, 0, DEEP, 1), (4, 0, DEEP, 1), (5, 0, DEEP, 1), (6, 0, FOLD, 0.8),  # its lashes
            (2, 2, SHADED, 0.4), (3, 2, SHADED, 0.8), (4, 2, SHADED, 0.8), (5, 2, SHADED, 0.8), (6, 1, SHADED, 0.7),  # the bag
            (3, 3, WARM, 0.5), (4, 3, WARM, 0.6), (5, 3, PALE, 0.5), (6, 3, PALE, 0.45), (6, 2, WARM, 0.5),  # the cheekbone
            (3, 4, FOLD, 0.4), (4, 5, FOLD, 0.55), (6, 5, FOLD, 0.5), (7, 4, FOLD, 0.5), (5, 5, FOLD, 0.5),  # the hollow cheek
            (7, 0, FOLD, 0.4), (8, 1, FOLD, 0.35),  # crow's feet
        ):
            dot(s_ * fx, fy, col, k)
        if asleep:
            dot(s_ * 4, 1, SHADED, 0.7)
        else:
            for fx, col in ((2, SHADED), (3, IRIS[2]), (4, IRIS[1]), (5, IRIS[2])):
                dot(s_ * fx, 1, col, 1)
            dot(s_ * 4, 0, IRIS[0], 1)  # the iris runs up under the lid: he looks down
    for fy in range(-2, 5):  # the nose: a lit ridge, its far side in shade
        dot(0, fy, PALE, 0.55)
        dot(ls, fy, PALE if fy > 1 else WARM, 0.5)
        dot(-ls, fy, FOLD, 0.45 + 0.05 * fy)
    dot(0, 4, '#f0c8a8', 0.9)
    dot(0, 3.4, PALE, 0.6)
    for s_ in (-1, 1):
        dot(s_ * 2, 4, SHADED, 0.8)
        dot(s_, 5, DEEP, 0.85)
        dot(s_ * 2, 5, FOLD, 0.6)
    dot(0, 5, FOLD, 0.7)


def silver(c, at, lean, turn, on, L, length, sway=0.0):
    """His long beard, grown from the jaw: it starts as stubble by the ears, thickens down the cheeks,
    and falls from the chin in locks that narrow and end each at its own length, on his breast. Each lock
    is lit along its crown and dark in its parting; the moustache lies over it. Returns its mask."""
    H, W, _ = c.shape
    y, x = np.mgrid[0:H, 0:W].astype(float)
    v = y - at[1]
    fall = np.clip((v - 13) / length, 0, 1)
    u = x - at[0] - turn * np.clip(1 - v / 24, 0, 1) + lean * np.minimum(v, 13) - sway * length * fall ** 1.4
    half = np.where(v < 12, 9.5, 9.5 * (1 - fall) ** 0.62 * (1 - 0.18 * np.exp(-((v - 14) / 3) ** 2)))
    jaw = 7.0 - 0.068 * np.abs(u) ** 2 + 1.2 * (np.abs(u) < 3)  # its upper edge: high at the ears, under the nose in front
    wave = u + 0.8 * np.sin(v * 0.24 + u * 0.35) * np.clip(v / 14, 0, 1)
    lock = wave / np.maximum(half, 0.6) * 2.5
    n = np.floor(lock)
    part = lock - n
    own = np.abs(np.sin(n * 2.3 + 0.7))
    m = (np.abs(u) < half) & (v > jaw) & (v < 13 + length * (1 - 0.3 * own * (np.abs(n + 0.5) > 1)))
    m &= (y < H - 1) & ((v > 7) | on)
    ls = 1 if L['to'][0] > 0 else -1
    across = u / np.maximum(half, 1)
    # Five broad locks, in whole steps: the parting dark, the crown lit, a shade less down their length.
    step = np.where(part < 0.2, 1, np.where((part > 0.42) & (part < 0.8) & (ls * across > -0.55) & (fall < 0.62), 3, 2))
    step = np.where((v - jaw < 1.2) & (np.abs(u) > 3), 1, step)
    step = np.where((fall > 0.75) & (step == 2) & (ls * across < 0), 1, step)
    under = np.roll(m, (3, 1), (0, 1)) & ~m & (v > 11)
    c[under] *= 0.5  # its shade on his breast
    c[m] = np.array([hexf(b) for b in BEARD])[step][m]

    def dot(fx, fy, col, k=1.0):
        fy += 1
        px(c, at[0] + fx + turn * (1 - abs(fx) / 10) - round(lean * fy), at[1] + fy + round(lean * fx), col, k)

    for s_ in (-1, 1):  # the moustache, over the corners of the mouth
        for fx, fy, k in ((1, 6, 3), (2, 6, 3), (3, 6, 3), (3, 7, 2), (4, 7, 3), (5, 7, 2), (5, 8, 3), (6, 8, 2), (6, 9, 2), (4, 8, 1), (2, 7, 2), (5, 9, 1), (6, 10, 1)):
            dot(s_ * fx, fy, BEARD[k - (s_ != ls and k == 3 and fx > 3)])
    for fx in (-2, -1, 0, 1, 2):
        dot(fx, 8, DEEP if abs(fx) < 2 else FOLD, 0.95)  # the mouth, shut; the lip under it
    dot(0, 7, BEARD[1])
    dot(-1, 9, '#a86e58', 0.9)
    dot(0, 9, '#c88e72', 0.9)
    dot(1, 9, '#a86e58', 0.9)
    dot(0, 10, BEARD[1])
    return m


# Where his face is in each pose, from (cx, top): between his eyes, the tip of his head, its turn, the
# beard's length and its sway to one side.
FACE = {'throne': ((0, 14), 0.0, 0, 22, 0.0), 'bored': ((-5, 18), 0.2, -1, 18, 0.12)}
# His fists on the armrests' ends, from (cx, top): the top left of each, mirrored for his left.
FISTS = {'throne': ((-51, 54, False), (36, 54, True)), 'bored': ((36, 54, True),)}


def king(c, cx, top, pose='throne', light='halo'):
    """The Dictator on his throne: see the module's docstring. (cx, top) as arena.throne's, doubled.
    `pose` 'throne' sits him square, his fists on the armrests; 'bored' slumps him to our left, his
    elbow on the armrest, his cheek on his fist, his face turned aside, his eyes half shut.
    `light` names his LIGHTS."""
    L = LIGHTS[light]
    H, W, _ = c.shape
    y, x = grid(H, W)
    throne(c, cx, top, x, y)
    behind = robe(c, x, y, cx, top + 50, top + 82, L)  # his robe spread over the seat behind him, in his shade
    c[behind] *= 0.55
    figure = seated(c, cx, top, pose, light, top + 82)
    rim(c, figure, y, top, L)
    for sx, sy, r in SUNS[pose]:  # a gilt boss: its rim dark, its face domed, lit from the fill's side
        dx, dy = x - cx - sx, y - top - sy
        d = np.hypot(dx, dy)
        c[d < r + 1] = hexf(BRASS[0])
        lit = 1 if L['to'][0] > 0 else -1
        v = 0.92 - 0.42 * np.hypot(dx - lit * 0.35 * r, dy + 0.35 * r) / r
        c[d < r] = np.array([hexf(k) for k in RAMPS[GOLD_]])[(np.clip(v, 0, 0.99) * 4).astype(int)][d < r]
    (fx, fy), lean, turn, length, sway = FACE[pose]
    at = (cx + fx, top + fy)
    figure |= silver(c, at, lean, turn, figure, L, length, sway)
    visage(c, at, lean, turn, figure, L, asleep=pose == 'bored')
    for kx, ky, mirror in FISTS[pose]:
        figure |= closed(c, cx + kx, top + ky, mirror)
    if pose == 'bored':
        figure |= closed(c, cx - 26, top + 17, False, PROP)
    selout(c, figure, 0.3)
    return figure | behind
