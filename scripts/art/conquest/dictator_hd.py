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
SCALE = 100  # pixels a metre: his crown under the frame, his knees at the throne's foot
SEAT = 152  # his feet's line, hidden by the balcony, below `top` + 12


def robes(g):
    """The model's materials in the picture's own colours: the coat plum, the plates pale and gilt, the
    collar ivory outside and in its own shade within. Albedo, shine and its exponent, the cloth's share."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    k = g.layer
    gold = (r > 0.4) & (gr > 0.55 * r) & (b < 0.4 * r)
    ivory = (r > 0.5) & (b > 0.5 * r) & ~gold & (k < -1.05)
    coat = (r > 5 * gr) & (r > 0.2)
    lining = (np.abs(r - 0.14) < 0.03) & (gr < 0.05)
    plate = (k < -1.05) & (k > -1.2) & (r < 0.2) & ~lining
    skin = (r > 0.25) & (gr > 0.45 * r) & (b > 0.35 * r) & ~gold & ~ivory & (k > -1.05) & (k < -0.95)
    legs = ~(gold | ivory | coat | lining | plate | skin) & (r > gr * 1.8)
    # Pale armour on the breast and the shoulders only: the forearms' and the belly's plates are robe.
    y, x = np.mgrid[0:g.on.shape[0], 0:g.on.shape[1]] / SS
    j = g.joints
    sleeve_ = np.zeros(g.on.shape, bool)
    for e, h in ((7, 8), (11, 12)):
        d = j[h] - j[e]
        t = np.clip(((x - j[e][0]) * d[0] + (y - j[e][1]) * d[1]) / max(d @ d, 1e-6), 0, 1)
        sleeve_ |= np.hypot(x - j[e][0] - t * d[0], y - j[e][1] - t * d[1]) < 0.085 * SCALE
    for e, h in ((6, 7), (10, 11)):  # the upper arms below the shoulder's plate
        d = j[h] - j[e]
        t = ((x - j[e][0]) * d[0] + (y - j[e][1]) * d[1]) / max(d @ d, 1e-6)
        sleeve_ |= (t > 0.5) & (t < 1.1) & (np.abs((x - j[e][0]) * d[1] - (y - j[e][1]) * d[0]) / np.sqrt(d @ d) < 0.085 * SCALE)
    down_ = (y - j[3][1]) / SCALE  # metres under the neck's foot
    trunk = np.abs(x - j[2][0]) < 0.17 * SCALE
    robe_ = plate & ((sleeve_ & ((down_ > 0.1) | (y > j[6][1]))) | (trunk & (down_ > 0.27)))
    plate &= ~robe_
    lining_front = lining & trunk & (down_ > 0.02)  # the stole's second band: its cloth is the first's
    a = np.clip(g.colour, 0, 1)
    a[robe_ | lining_front] = [0.115, 0.017, 0.082]
    a[coat] = np.array([0.125, 0.018, 0.088]) * (r[coat] / 0.34)[:, None]
    a[lining & ~lining_front] = [0.23, 0.17, 0.13]
    a[lining & (down_ > 0.35)] = [0.05, 0.014, 0.040]
    a[legs] = [0.12, 0.022, 0.085]
    a[plate] = [0.40, 0.33, 0.25]
    a[ivory] = [0.62, 0.54, 0.42]
    a[gold] = [0.66, 0.41, 0.10]
    glove = ~(robe_ | gold | ivory | coat | lining | plate | skin | legs)
    a[glove] = [0.10, 0.055, 0.055]
    hand = glove & (np.minimum(np.hypot(x - j[8][0], y - j[8][1]), np.hypot(x - j[12][0], y - j[12][1])) < 0.17 * SCALE)
    a[hand] = [0.42, 0.21, 0.13]
    a[skin] = np.array([0.50, 0.26, 0.165])
    shine = np.select([gold, plate, ivory, skin, glove], [0.55, 0.22, 0.10, 0.06, 0.08], 0.02)
    power = np.select([gold, plate, ivory, skin], [14.0, 22.0, 12.0, 10.0], 8.0)
    cloth = np.where(coat | legs | lining | robe_, 0.7, 0.0)
    return a, shine, power, cloth


# The light on the seated body (solid.Lamp): the halo high behind him, the fill in front of him, the
# glow of what he holds under his hands, and the sky all round (above, below).
SEATED = {
    'halo': ([Lamp((-0.45, 0.55, 0.75), np.array([1.0, 0.88, 0.72]) * 1.2, 0.1, True),
              Lamp((0.35, 0.85, -0.25), GOLD_RIM * 1.7, 0.1),
              Lamp((-0.9, 0.35, -0.1), GOLD_RIM * 0.9, 0.0),
              Lamp((0.2, -0.75, 0.6), GOLD_RIM * 0.45, 0.2)], ((0.15, 0.12, 0.15), (0.14, 0.09, 0.06))),
    'ember': ([Lamp((0.6, 0.5, 0.7), np.array([0.62, 0.68, 0.95]) * 1.35, 0.1, True),
               Lamp((-0.3, 0.85, -0.25), np.array([1.0, 0.66, 0.34]) * 1.2, 0.1)], ((0.10, 0.10, 0.16), (0.10, 0.07, 0.07))),
}


def seated(c, cx, top, pose, light, bottom):
    """The staged body lit on the canvas over the throne it shades. Returns its mask, and where a joint shows."""
    g = view(REF + pose, SCALE, 0, 0.0)
    albedo, shine, power, cloth = robes(g)
    n = unit3(g.normal * (1 - cloth[..., None]) + crumple(g, 0.45) * cloth[..., None])
    lamps, sky = SEATED[light]
    lin, full = down(shade(g, albedo, (shine, power), lamps, sky, n), g.on)
    col = np.clip(lin / (1 + 0.18 * lin), 0, 1) ** (1 / 2.2)
    m = (full > 0.5) & (blur((full > 0.5).astype(float), 1) > 0.4)  # no stray thread of a hem
    x, y = round(cx - g.box[0]), round(top + SEAT - 12 - g.box[1])
    if pose == 'throne':  # the skull's crown round: at this size the model's temples squared it
        (fx, fy), *_ = FACE[pose]
        yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
        dx, dy = xx + x - cx - fx, yy + y - top - fy + 4
        m &= ~((dy < 0) & (np.abs(dx) < 11) & (np.hypot(dx / 8.6, dy / 8.6) > 1))
    H, W, _ = c.shape
    body = place(m, x, y, H, W)
    body[bottom + 1:] = False
    shadow = blur(np.roll(body, (3, 2), (0, 1)).astype(float), 3)  # what he keeps from the velvet behind him
    c *= (1 - 0.6 * np.clip(shadow, 0, 1) * ~body)[..., None]
    paste(c, np.zeros((H, W), bool), col[:bottom + 1 - y], m[:bottom + 1 - y], x, y)
    return body, [(jx + x, jy + y) for jx, jy in g.joints]


DEEP, FOLD, SHADED, WARM, PALE = '#2e1618', '#7a4a3e', '#a86e58', '#c88e72', '#f0c8a8'


def visage(c, at, lean, turn, on, L, asleep=False):
    """His face's features over the lit head, from `at`, the pixel between his eyes: each a pixel or two,
    laid by hand as the model's own are lost at this size. `lean`: pixels right a pixel up (his head
    tipped); `turn`: how far they slide to the side he looks to. Eyes lowered on those below, calm; the
    fill's side of the nose lit."""
    ls = 1 if L['to'][0] > 0 else -1

    def dot(fx, fy, col, k=1.0):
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
    half = np.where(v < 11, 8.7, 8.7 * (1 - fall) ** 0.62 * (1 - 0.18 * np.exp(-((v - 14) / 3) ** 2)))
    jaw = 6.2 - 0.075 * np.abs(u) ** 2 + 1.2 * (np.abs(u) < 3)  # its upper edge: high at the ears, under the nose in front
    wave = u + 0.8 * np.sin(v * 0.24 + u * 0.35) * np.clip(v / 14, 0, 1)
    lock = wave / np.maximum(half, 0.6) * 3.5
    n = np.floor(lock)
    part = lock - n
    own = (np.sin(n * 12.9898 + 3.1) * 43758.5453) % 1
    m = (np.abs(u) < half) & (v > jaw) & (v < 13 + length * (1 - 0.3 * own * (np.abs(n + 0.5) > 1)))
    m &= (y < H - 1) & ((v > 7) | on)
    ls = 1 if L['to'][0] > 0 else -1
    across = u / np.maximum(half, 1)
    tone = 0.50 + 0.30 * np.sin(np.clip(part, 0, 1) * math.pi) + 0.14 * ls * across - 0.30 * fall - 0.32 * np.exp(-((v - jaw) / 1.6) ** 2)
    tone += 0.10 * np.sin(v * 0.55 + n * 2.1)
    tone[(part < 0.16)] -= 0.30
    under = np.roll(m, (3, 1), (0, 1)) & ~m & (v > 11)
    c[under] *= 0.5  # its shade on his breast
    c[m] = ramp(np.clip(tone, 0.06, 0.98), BEARD)[m] * (0.80 + 0.20 * L['fill'])

    def dot(fx, fy, col, k=1.0):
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
# The partings of the fingers closed on the armrests, from (cx, top): the first of each fist, and its ring.
KNUCKLES = {'throne': ((-42, 60), (38, 60)), 'bored': ((41, 58),)}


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
    figure, joints = seated(c, cx, top, pose, light, top + 82)
    rim(c, figure, y, top, L)
    (fx, fy), lean, turn, length, sway = FACE[pose]
    at = (cx + fx, top + fy)
    figure |= silver(c, at, lean, turn, figure, L, length, sway)
    visage(c, at, lean, turn, figure, L, asleep=pose == 'bored')
    for kx, ky in KNUCKLES[pose]:
        for i in range(3):
            for j in range(4):
                px(c, cx + kx + 3 * i, top + ky + j, DEEP if j > 1 else FOLD, 0.8)
        px(c, cx + kx + 1, top + ky + 1, GILT[3])
        px(c, cx + kx + 2, top + ky + 1, GILT[2])
    selout(c, figure, 0.3)
    return figure | behind
