"""The Hyoko advisor's head as one solid (the user, 2026-12-23: "revoir l'image du mentor des Ninja,
son visage"): the first face was an oval with marks laid on it, its nose from the front, its mouth
slid sideways, its far eye as wide as the near one. Here the skull, the jaw, the nose, the lids and
the lips are modelled once in the head's own space and turned together by one YAW and one PITCH, so
every feature takes the same perspective; adv_hyoko_face.py lights it and paints the skin,
adv_hyoko_hair.py its hair.

Head space, in the picture's pixels: x across from the face's middle (her left, our right), y down
as on the picture (the crown at 2, the chin's foot at 128), z before the skull's axis. About 5.2
pixels a centimetre: an adult woman's head, 24 cm with her hair, the thirds of the face equal
(hairline 36, brows 66, the nose's foot 97, the chin 128)."""
import numpy as np

YAW = np.radians(28)  # the turn to our left, to the candle and the scroll; every feature shares it
PITCH = np.radians(2)  # the chin a little in: level and sure
AXIS, TILT_AT = 725.5, 70.0  # the skull's axis on the picture; the height the pitch turns about
# Head space to the picture, from the crown down: her head keeps the size the user set (2026-12-21), its
# crown at 3 and its chin at 128.
SIZE, FROM = 0.98, 2.6
# The whole head and neck drawn at this scale about the neck's foot, sunk in the collar (the user,
# 2026-12-23: "la tete qui parait grosse", over the sizes of 2026-12-20/21, set on the wider traced body).
SCALE, FOOT = 0.90, (733.0, 142.0)
SS = 3  # samples a pixel, each way
X0, Y0, X1, Y1 = 672, 0, 802, 164  # the part of the picture the head's pieces are drawn in

# The skull and jaw as level slices: height, half breadth, front, back, and the slice's middle.
SLICES = np.array((
    (40, 35.6, 46.6, -44, -2), (52, 36.4, 48.4, -46, -3), (60, 36, 49.2, -46, -3), (66, 35.4, 49.0, -45, -2), (73, 35.2, 46.6, -43, 0),
    (80, 35.4, 46.8, -43, 1), (87, 35, 47.4, -38, 2), (94, 33.6, 47.8, -31, 4), (101, 31, 48.0, -20, 5),
    (107, 28.2, 47.8, -11, 8), (112, 25, 47.0, -2, 13), (116, 21.4, 46.0, 7, 19), (120, 17.4, 46.2, 17, 26),
    (123.5, 13.4, 45.8, 25, 32), (126.5, 8.6, 43.2, 30, 35), (129.5, 1, 37.5, 34, 35.5)), dtype=float)
CROWN = 2.6  # the top of the skull with its hair
# The nose from its root to its foot: height, the ridge's reach, its half breadth.
NOSE = np.array(((62, 46.6, 7), (68, 47.2, 6), (74, 48.6, 5.2), (80, 51.4, 5.4), (86, 54.0, 5.3), (91, 56.4, 5.9), (94.5, 57.2, 6.1),
                 (97, 55.0, 5.6), (99, 50.3, 5.4), (101, 47, 5)))
EYE_X, EYE_Y, BALL_Z, BALL_R = 16.6, 73.0, 34.2, 7.0  # an eyeball, the same on both sides
# The hairline: degrees round from the face's middle, and how low the hair comes there: clear off
# her forehead, rounded at the temples, a short lock before the ear, over the ear, then the nape.
HAIRLINE = np.array(((0, 33.6), (8, 33.2), (17, 32.8), (26, 34.4), (36, 40), (48, 53), (55, 61), (62, 67), (68, 75), (73, 84), (77, 85),
                     (82, 76), (90, 69), (99, 72), (106, 92), (114, 104), (130, 109), (180, 111)), dtype=float)
HAIR_DEEP = 3.2  # the hair's thickness over the skull, drawn tight


def soft(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def _fine(table):
    """The table's columns every half pixel of height, their corners smoothed."""
    y = np.arange(-10, 145, 0.5)
    out = [np.interp(y, table[:, 0], table[:, k]) for k in range(1, table.shape[1])]
    k = np.exp(-(np.arange(-8, 9) / 4.0) ** 2)
    k /= k.sum()
    return y, [np.convolve(np.pad(o, 8, mode='edge'), k, 'valid') for o in out]


SLICE_Y, SLICE = _fine(SLICES)
_top = SLICE_Y < 46
_dome = np.clip(1 - (np.clip(46 - SLICE_Y, 0, None) / (46 - CROWN)) ** 2.15, 0, 1) ** (1 / 2.15)
for _k in range(3):
    SLICE[_k] = np.where(_top, SLICE[_k] * _dome, SLICE[_k])
NOSE_Y, NOSE_F = _fine(NOSE)
_a = np.arange(-20, 201.0)
_k = np.exp(-(np.arange(-7, 8) / 3.5) ** 2)
LINE = _a[7:-7], np.convolve(np.interp(np.abs(_a), HAIRLINE[:, 0], HAIRLINE[:, 1]), _k / _k.sum(), 'valid')


def rows(y, tables):
    i = np.clip((y + 10) * 2, 0, len(SLICE_Y) - 1.001)
    k = i.astype(int)
    f = i - k
    return [t[k] * (1 - f) + t[k + 1] * f for t in tables]


def gauss(x, y, x0, y0, sx, sy):
    return np.exp(-((x - x0) / sx) ** 2 - ((y - y0) / sy) ** 2)


def hair_in(x, y, z):
    """How far above the hairline a point is, in pixels (under 0: skin)."""
    a = np.degrees(np.arctan2(np.abs(x), z))
    return np.interp(a, *LINE) - y


def lip_line(x):
    """The height of the line between her lips: level, its corners a hair lower, never a smile."""
    a = np.abs(x)
    return 108.2 + 0.5 * np.exp(-(a / 2.6) ** 2) + 0.004 * a ** 2


def relief(x, y):
    """The face's soft forms over the slices, outwards."""
    a = np.abs(x)
    h = 0.9 * gauss(a, y, 15, 63.5, 13, 5)  # the brow bone
    h -= 3.4 * gauss(a, y, 14.5, 72, 8.5, 6.5)  # the socket
    h += 2.2 * gauss(a, y, 26, 84, 10, 8)  # the cheekbone
    h -= 1.7 * gauss(a, y, 25, 101, 8, 8)  # the hollow under it
    h += 1.0 * gauss(a, y, 15, 92, 7, 8)  # the cheek's fullness by the nose
    h -= 1.0 * gauss(a, y, 33, 62, 7, 10)  # the temple
    h += 1.6 * gauss(a, y, 0, 107, 13, 8)  # the muzzle under the lips
    fold = 12.6 + 0.42 * (y - 98)  # from the nose's wing to the mouth's corner: her age
    h -= 0.55 * np.exp(-((a - fold) / 1.8) ** 2) * soft((y - 94) / 4) * soft((112 - y) / 6)
    h -= 0.7 * np.exp(-(x / 1.7) ** 2) * soft((y - 98) / 2) * soft((105 - y) / 2)  # the philtrum
    line = lip_line(x)
    across = np.clip(1 - (a / 12.4) ** 2, 0, 1)
    h += 1.7 * across ** 0.7 * np.exp(-((y - line + 2.3) / 1.9) ** 2)  # the upper lip
    h += 2.1 * across ** 0.8 * np.exp(-((y - line - 3.0) / 2.3) ** 2)  # the lower
    h -= 1.3 * across ** 0.3 * np.exp(-((y - line) / 0.8) ** 2)
    h -= 1.0 * gauss(a, y, 13, 109.2, 1.8, 1.8)  # the mouth's corners
    h -= 1.2 * gauss(a, y, 0, 117.2, 9, 2.4)  # the hollow under the lower lip
    h += 1.3 * gauss(a, y, 0, 123, 8, 4.5)  # the chin
    return h


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def solid(x, y, z, hair=True):
    """About how far outside the head a point is, in pixels (under 0: inside)."""
    w, zf, zb, zc = rows(y, SLICE)
    d = np.where(z > zc, zf - zc, zc - zb)
    w, d = np.maximum(w, 0.3), np.maximum(d, 0.3)
    p = 2.15
    g = ((np.abs(x) / w) ** p + (np.abs(z - zc) / d) ** p) ** (1 / p)
    g = np.maximum(g, 1e-3)
    f = np.hypot(x, z - zc) * (1 - 1 / g) - relief(x, y) * soft((z - 4) / 16)
    a = np.abs(x)
    front = z > 20
    if front.any():
        lids = np.sqrt((a - EYE_X) ** 2 + (y - EYE_Y) ** 2 + (z - BALL_Z) ** 2) - BALL_R
        f = np.where(front, smin(f, lids, 3.0), f)
        ridge, nb = rows(y, NOSE_F)
        on = soft((y - 60) / 14) * soft((101.5 - y) / 2)
        s = (a / nb) ** 1.75
        nose = (z - (ridge - (ridge - 41) * s * 0.85)) * 0.6 + 9 * (1 - on) + 60 * ((y < 58) | (y > 103))
        f = np.where(front, smin(f, nose, 2.4), f)
        tip = np.sqrt((x / 1.05) ** 2 + (y - 93.6) ** 2 + (z - 53.6) ** 2) - 3.7
        wing = np.sqrt(((a - 5.4) / 0.95) ** 2 + ((y - 95.0) / 0.95) ** 2 + ((z - 48.6) / 1.35) ** 2) - 2.7
        f = np.where(front, smin(smin(f, tip, 3.4), wing, 2.4), f)
    f = np.maximum(f, np.maximum((CROWN - y) * 9, y - 129))
    if hair:
        f = f - HAIR_DEEP * soft((hair_in(x, y, z) + 0.6) / 15)
    return f


CS, SN, CP, SP = np.cos(YAW), np.sin(YAW), np.cos(PITCH), np.sin(PITCH)


def to_head(vx, vy, vz):
    """From the picture (from the axis, down, towards us) to head space."""
    vx, vz = vx / SIZE, vz / SIZE
    x, z = vx * CS + vz * SN, vz * CS - vx * SN
    y = FROM + (vy - FROM) / SIZE - TILT_AT
    return x, y * CP - z * SP + TILT_AT, z * CP + y * SP


def to_view(x, y, z):
    """From head space to the picture: its column and row, and the depth towards us."""
    y = np.asarray(y) - TILT_AT
    y, z = y * CP + z * SP, z * CP - y * SP
    return AXIS + SIZE * (x * CS - z * SN), FROM + SIZE * (y + TILT_AT - FROM), SIZE * (x * SN + z * CS)


def turn(v):
    """A head-space direction (…, 3) as the picture sees it."""
    x, y, z = v[..., 0], v[..., 1], v[..., 2]
    y, z = y * CP + z * SP, z * CP - y * SP
    return np.stack([x * CS - z * SN, y, x * SN + z * CS], -1)


def samples(scale=SCALE):
    """The fine grid's columns and rows on the picture, as the head's own drawing counts them."""
    xs = X0 + (np.arange((X1 - X0) * SS) + 0.5) / SS - 0.5
    ys = Y0 + (np.arange((Y1 - Y0) * SS) + 0.5) / SS - 0.5
    return np.meshgrid(FOOT[0] + (xs - FOOT[0]) / scale, FOOT[1] + (ys - FOOT[1]) / scale)


def cast():
    """The head seen from the picture: on the fine grid, the hit mask, and for each hit its head-space
    point, its normal and its occlusion."""
    px, py = samples()
    shape = px.shape
    vx, vy = (px - AXIS).ravel(), py.ravel()
    live = np.nonzero((np.abs(vx) < 58) & (vy < 136))[0]
    depth = np.full(vx.shape, np.nan)
    for t in np.arange(66, -46, -2.0):  # march in from us, then close on the surface
        inside = solid(*to_head(vx[live], vy[live], t)) < 0
        depth[live[inside]] = t
        live = live[~inside]
    hit = ~np.isnan(depth)
    vx, vy, near = vx[hit], vy[hit], depth[hit]
    lo, hi = near, near + 2.0
    for _ in range(7):
        mid = (lo + hi) / 2
        inside = solid(*to_head(vx, vy, mid)) < 0
        lo, hi = np.where(inside, mid, lo), np.where(inside, hi, mid)
    P = np.stack(to_head(vx, vy, lo), -1)
    e = 0.45
    f0 = solid(*P.T)
    n = np.stack([solid(*(P + e * np.eye(3)[k]).T) - f0 for k in range(3)], -1)
    n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    ao = sum(k * np.clip(1 - solid(*(P + n * r).T) / r, 0, 1) for r, k in ((2.0, 0.35), (4.5, 0.4), (9.0, 0.25)))
    return hit.reshape(shape), P, n, np.clip(1 - ao, 0, 1)


def shaded(P, n, to, reach=34):
    """How much of a light in head-space direction `to` the head hides from each point, 0..1."""
    dark = np.zeros(len(P))
    Q = P + n * 1.0
    for t in np.arange(1.5, reach, 1.5):
        dark = np.maximum(dark, np.clip(-solid(*(Q + to * t).T, False) / (0.35 + 0.05 * t), 0, 1))
    return dark


def to_picture(fine):
    """A fine layer (…, channels) averaged down to the picture's pixels."""
    h, w = fine.shape[0] // SS, fine.shape[1] // SS
    return fine.reshape(h, SS, w, SS, -1).mean((1, 3))
