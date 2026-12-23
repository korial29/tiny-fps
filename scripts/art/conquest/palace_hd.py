"""The palace, realistic, at 960 x 360 (the user, 2026-12-20: redrawn the way the intros were, not
palace.py enlarged): all twelve territories won, the palace's carved gates half open, seen from the
foot of the stair. palace.py's composition, rendered as one lit scene through hall.py's one-point
perspective (doubled):

- the key light is the Dictator's halo at the far end of the throne room: a point light whose gold
  falls off with distance across the polished floor, the coffered vault, the aisles and the
  columns, which it rims from behind and whose shadows it throws down the floor towards us; the
  floor mirrors it in a long streak;
- the room is shallower than palace.py's so he reads at the far end: the human Dictator of the
  intros (dictator_hd.king) on his throne and dais, rendered at full size and brought down to the
  room's scale, his face (eyes, nose, beard) still readable, not a white blob;
- outside, the facade is cold stone under the moon (high on our left), modelled: fluted columns,
  a knight in a great helm in each niche, both hands on his sword, relief panels, the lintel's
  frieze and carved halo; the gold spilling from the doorway warms the faces turned to it;
- the bronze leaves, swung half in, catch that gold on their free edges; the light pours down the
  stair in a widening pool, its shafts in the dusty air, the treads lit and the risers in shade."""
import math
import random

import numpy as np
from PIL import Image

from scene import Scene, box, masks

from .arena import rests, seat
from .dictator_hd import KEEP as SKIN_KEEP, DRESS, king, unit
from .realism import Picture, blur, grid, hexf, quantise, scale2x, selout

W, H = 960, 360
VX, VY, D = 480, 224, 220  # the vanishing point (the eye's height) and the perspective's depth
X0, X1, TOP, SILL = 352, 608, 36, 292  # the doorway in the facade
OPEN = math.radians(80)  # how far the leaves have swung in (palace.py's 73: more of the room shows)
FAR = 360  # the throne room's far wall (palace.py's at 600: he would be a few pixels high)
WALL, VAULT = 120, -140  # the room's half width and the height of its vault
COLX, COLR, COLS = 68, 13, (60, 160, 260)  # its columns: how far from the middle, their radius, their depths
STEP, RISE = 12.0, 7.0  # each step of the stair: its depth and its rise
KING = 0.7  # the Dictator's scale against the intros'

GOLD = np.array([1.0, 0.74, 0.36])  # the halo's light
MOON = np.array([0.5, 0.58, 0.9]) * 0.62
TO_MOON = unit((-0.45, -0.72, 0.52))  # high on our left, in front
STONE = np.array([0.6, 0.6, 0.66])  # the facade's stone
BRONZE = np.array([0.5, 0.33, 0.2])
MARBLE = np.array([0.82, 0.66, 0.5])  # the room's warm stone
PLUM = np.array([0.34, 0.1, 0.3])
GILT = np.array([0.95, 0.72, 0.32])


def f(z):
    return D / (D + z)


def light_at():
    """Where the halo is in the room: (x, y, z), behind his head."""
    hy = KING_TOP + 36 * KING
    return np.array([VX, VY + (hy - VY) / f(FAR - 8), FAR - 8])


FLOOR_FAR = VY + (SILL - VY) * f(FAR)
DAIS = 9  # the dais's height in the room, three steps
KING_TOP = FLOOR_FAR - DAIS * f(FAR) - 96 * KING  # where the Dictator's canvas starts on the screen


def halo_light(p, n):
    """The halo's light on points p (... x 3, the room's coordinates) of normals n: gold, 0..~1.6."""
    L = light_at()
    d = L - p
    r = np.linalg.norm(d, axis=-1)
    lam = np.clip((n * d).sum(-1) / np.maximum(r, 1e-6), 0, 1)
    return lam * 3.2 / (1 + (r / 260) ** 2)


def col_shadow(px_, pz):
    """1 where the segment from the floor point (px_, pz) to the halo passes a column, soft."""
    L = light_at()
    s = np.zeros(px_.shape)
    for side in (-1, 1):
        for cz in COLS:
            cx = VX + side * COLX
            dx, dz = L[0] - px_, L[2] - pz
            ln2 = dx * dx + dz * dz
            t = np.clip(((cx - px_) * dx + (cz - pz) * dz) / np.maximum(ln2, 1e-6), 0, 1)
            dist = np.hypot(px_ + dx * t - cx, pz + dz * t - cz)
            s = np.maximum(s, np.clip((COLR + 3 - dist) / 6, 0, 1) * (t < 0.999))
    return s


def column_hit(dx, z0=None):
    """The nearest column each ray of screen offset dx meets: depth, normal x and z (nan: none)."""
    a, b = dx / D, VX + dx
    best = np.full(dx.shape, np.inf)
    nx = np.zeros(dx.shape)
    nz = np.zeros(dx.shape)
    for side in (-1, 1):
        cx = VX + side * COLX
        for cz in COLS:
            qa, qb, qc = a * a + 1, 2 * (a * (b - cx) - cz), (b - cx) ** 2 + cz * cz - COLR * COLR
            disc = qb * qb - 4 * qa * qc
            z = (-qb - np.sqrt(np.maximum(disc, 0))) / (2 * qa)
            ok = (disc >= 0) & (z > (0 if z0 is None else z0)) & (z < best)
            best = np.where(ok, z, best)
            x = b + a * z
            nx = np.where(ok, (x - cx) / COLR, nx)
            nz = np.where(ok, (z - cz) / COLR, nz)
    return best, nx, nz


def room(c):
    """What the doorway shows of the throne room, ray by ray, lit by the halo."""
    y, x = grid(H, W)
    win = (x >= X0) & (x < X1) & (y >= TOP) & (y < SILL)
    dx, dy = x[win] + 0.5 - VX, y[win] + 0.5 - VY
    zs = {'far': np.full(dx.shape, float(FAR))}
    with np.errstate(divide='ignore', invalid='ignore'):
        zs['floor'] = np.where(dy > 0, D * ((SILL - VY) / dy - 1), np.inf)
        zs['vault'] = np.where(dy < 0, D * ((VAULT - VY) / dy - 1), np.inf)
        zs['wall'] = np.where(dx != 0, D * (WALL / np.abs(dx) - 1), np.inf)
    zc, cnx, cnz = column_hit(dx)
    zs['col'] = zc
    names = list(zs)
    allz = np.stack([np.where(zs[k] >= 0, zs[k], np.inf) for k in names])
    what = np.argmin(allz, 0)
    z = np.min(allz, 0)
    z = np.minimum(z, FAR)
    wx, wy = VX + dx / f(z), VY + dy / f(z)
    p = np.stack([wx, wy, z], -1)
    n = np.zeros(p.shape)
    alb = np.tile(MARBLE, (len(z), 1))
    near = np.clip(z / FAR, 0, 1)
    k = {name: what == i for i, name in enumerate(names)}
    # The floor: polished marble in slabs, a plum runner with gilt borders down the middle to the
    # dais, the columns' shadows thrown towards us; it mirrors the halo in a long streak.
    fl = k['floor']
    n[fl] = (0, -1, 0)
    joint = ((np.abs(z % 40) < 0.7 + near * 2) | (np.abs((wx - VX) % 40) < 0.8)) & fl
    alb[joint] *= 0.7
    runner = fl & (np.abs(wx - VX) < 16)
    alb[runner] = PLUM * (1 + 0.15 * np.sin(z[runner] * 0.5))[:, None]
    border = fl & (np.abs(np.abs(wx - VX) - 17.5) < 1.6)
    alb[border] = GILT
    n[k['vault']] = (0, 1, 0)
    rib = k['vault'] & ((np.abs(z % 50) < 7) | (np.abs((wx - VX) % 40) < 5))
    alb[k['vault']] *= 0.55
    alb[rib] = MARBLE * 0.95
    wl = k['wall']
    n[wl] = np.stack([-np.sign(dx[wl]), 0 * dx[wl], 0 * dx[wl]], -1)
    alb[wl & (np.abs(wy % 60) < 2.5)] *= 0.6  # the courses
    arch = wl & (np.abs(((z + 25) % 100) - 50) < 30) & (wy > VAULT + 40 + 30 - np.sqrt(np.clip(900 - (((z + 25) % 100) - 50) ** 2, 0, None)))
    alb[arch] *= 0.45  # the aisles' arches, deep
    co = k['col']
    n[co] = np.stack([cnx[co], 0 * cnx[co], cnz[co]], -1)
    flute = (np.arctan2(cnz, cnx) * 8 / math.pi) % 1 < 0.22
    alb[co & flute] *= 0.75
    alb[co & (wy > SILL - 18)] *= 1.1
    fw = k['far']
    n[fw] = (0, 0, -1)
    apse = fw & (np.abs(wx - VX) < 72) & ((wy > 30) | (np.hypot(wx - VX, wy - 30) < 72))
    alb[apse] = MARBLE * 0.7
    gilt_arch = fw & (np.abs(np.hypot(wx - VX, np.minimum(wy - 30, 0)) - 72) < 3.5) & (wy < SILL)
    alb[gilt_arch] = GILT
    I = halo_light(p, n)
    # Lights that the point light alone misses: the columns rimmed by the halo behind them, the
    # far wall's glow round it, the floor's mirror streak.
    L = light_at()
    rim_ = co & (cnz > 0.55)
    I[rim_] += 1.2 * cnz[rim_] ** 3
    r_far = np.hypot(wx - L[0], wy - L[1])
    I[fw] += 1.4 * np.exp(-(r_far[fw] / 55) ** 2)
    sh = col_shadow(wx, z) * fl
    I = I * (1 - 0.7 * sh)
    amb = 0.24 + 0.16 * near
    col = alb * (amb + I)[:, None] * GOLD[None] * 1.05 + alb * 0.03 + GOLD * (0.1 * near)[:, None]  # the gold air
    streak = fl * np.exp(-((wx - VX) / (8 + 22 * (1 - near))) ** 2) * (0.25 + 0.6 * near)
    behind, _, _ = column_hit(dx, z)
    streak = streak * (behind > FAR)
    col += GOLD * streak[:, None] * 0.7
    out = c[win]
    out[:] = col
    c[win] = out


def stair(c):
    """The stair before the gates across the whole width: treads cold under the moon, their noses
    catching it, risers in shade; where the halo's light comes out through the doorway, gold on
    the treads, widening as it comes. Returns how strongly each pixel is lit gold."""
    y, x = grid(H, W)
    m = y >= SILL
    dx, dy = x[m] + 0.5 - VX, y[m] + 0.5 - VY
    z = np.full(dx.shape, np.nan)
    face = np.zeros(dx.shape, int)  # 1 tread, 2 riser
    kk = np.zeros(dx.shape)
    for k in range(60):
        ty = SILL + k * RISE
        zt = D * ((ty - VY) / dy - 1)
        tread = np.isnan(z) & (zt >= -(k + 1) * STEP) & (zt <= -k * STEP)
        z[tread], face[tread], kk[tread] = zt[tread], 1, k
        zr = -(k + 1) * STEP
        sy = VY + dy * (D + zr) / D
        riser = np.isnan(z) & (sy >= ty) & (sy <= ty + RISE)
        z[riser], face[riser], kk[riser] = zr, 2, k
    z = np.nan_to_num(z, nan=-500)
    wx = VX + dx / f(z)
    tread = face == 1
    nose = tread & (z < -(kk + 1) * STEP + 0.9)
    lam = np.where(tread, -TO_MOON[1], TO_MOON[2] * 0.6)  # the risers face us, a little in shade
    lam = np.where(nose, lam + 0.25, lam)
    moon = STONE * MOON * (0.22 + 0.75 * lam)[:, None] * (1 - np.clip(-z / 700, 0, 0.5))[:, None]
    hw = (X1 - X0) / 2 * (FAR - z) / FAR  # the doorway's light, cast down the stair
    beam = np.clip((hw - np.abs(wx - VX)) / 30, 0, 1) * np.exp(-(np.abs(wx - VX) / hw) ** 2 * 0.8)
    gold = beam * (0.95 * tread + 0.15 * (face == 2)) * (1.1 / (1 + ((FAR - z) / 330) ** 2) * 3.2)
    gold = gold * (1 + 0.3 * nose)
    col = moon + STONE[None] * GOLD[None] * gold[:, None] * 0.9
    out = c[m]
    out[:] = col
    c[m] = out
    g = np.zeros((H, W))
    g[m] = gold
    return g


# --- The facade.

def moonlit(alb, n, bounce, ao=1.0):
    """Stone of albedo alb and normals n: the moon, the ambient night, the gold from the doorway."""
    lam = np.clip(n @ TO_MOON, 0, 1)
    return alb * ((0.07 + MOON[None] * lam[..., None] * 1.25) * ao + GOLD * bounce[..., None])


def facade(c, rnd):
    """The palace's front at z = 0, both halves (the right one the left's mirror, but for the
    light): its stone modelled, lit by the moon, warmed by the gold near the doorway."""
    y, x = grid(H, W)
    side = np.where(x + 0.5 < VX, -1.0, 1.0)  # which half; its normals' x turn with it
    u = VX - np.abs(x + 0.5 - VX)  # 0 at the picture's edge, VX at the middle
    nx = np.zeros((H, W))
    ny = np.zeros((H, W))
    ao = np.ones((H, W))
    alb = np.ones((H, W)) * 0.9
    # The wall: ashlar courses, each block a little different.
    course = (y // 24).astype(int)
    blk = ((u + course * 23) // 48).astype(int)
    alb *= 0.86 + 0.1 * np.sin(blk * 12.9898 + course * 78.233) ** 2
    joints = (y % 24 < 1) | ((u + course * 23) % 48 < 1)
    ao[joints] = 0.6
    # The outer wall's cornice and the corner of night sky over it.
    cor = (u < 88) & (y >= 52) & (y < 68)
    ny[cor & (y < 56)] = -0.8
    ny[cor & (y >= 64)] = 0.8
    cornice_teeth = cor & (y >= 57) & (y < 63) & ((u % 12) < 6)
    ao[cornice_teeth] = 0.55
    sky = (u < 86) & (y < 50)
    # The relief panels: a bevelled frame, a halo with rays carved in each.
    for (a0, b0, a1, b1) in ((16, 92, 72, 168), (16, 184, 72, 248)):
        pm = (u >= a0) & (u <= a1) & (y >= b0) & (y <= b1)
        bev = 4
        ny[pm & (y < b0 + bev)] = -0.7
        ny[pm & (y > b1 - bev)] = 0.7
        nx[pm & (u < a0 + bev)] = -0.7
        nx[pm & (u > a1 - bev)] = 0.7
        inner = pm & (u >= a0 + bev) & (u <= a1 - bev) & (y >= b0 + bev) & (y <= b1 - bev)
        ao[inner] = 0.75
        pcx, pcy = (a0 + a1) / 2, (b0 + b1) / 2
        rr = np.hypot(u - pcx, (y - pcy) * 0.8)
        ang = np.arctan2(y - pcy, u - pcx)
        ring_ = inner & (np.abs(rr - 11) < 3)
        nx[ring_] = (u - pcx)[ring_] / rr[ring_] * 0.7 * np.sign(rr[ring_] - 11)
        ny[ring_] = (y - pcy)[ring_] / rr[ring_] * 0.7 * np.sign(rr[ring_] - 11)
        ray = inner & (rr > 15) & (rr < 24) & ((ang * 8 / math.pi) % 1 < 0.3)
        ao[ray] = 1.1
        ny[ray & (y < pcy)] = -0.3
    band = (u < 88) & (y >= 262) & (y < 268)
    ny[band & (y < 264)] = -0.8
    ny[band & (y >= 266)] = 0.7
    # The colossal columns: fluted shafts, a torus at the foot, a plinth.
    for c0, c1 in ((88, 128), (248, 288)):
        cm = (u >= c0) & (u < c1)
        mid, rad = (c0 + c1) / 2, (c1 - c0) / 2
        q = np.clip((u - mid) / rad, -1, 1)
        shaft = cm & (y < 256)
        fl = np.sin((u - c0) * math.pi / 2.5)
        nx[shaft] = (q + 0.25 * fl * np.sqrt(1 - q ** 2))[shaft]
        ao[shaft] = (0.75 + 0.25 * np.sqrt(1 - q ** 2))[shaft]
        alb[shaft] = 0.95
        tor = (u >= c0 - 6) & (u < c1 + 6) & (y >= 256) & (y < 274)
        tq = np.clip((u - mid) / (rad + 6), -1, 1)
        nx[tor] = tq[tor]
        ny[tor] = np.where((y % 8) < 4, -0.6, 0.6)[tor]
        pl = (u >= c0 - 10) & (u < c1 + 10) & (y >= 274) & (y < SILL)
        ny[pl & (y < 276)] = -0.9
        nx[pl & ~tor] = 0
        cm_all = cm & (y < 256) | tor | pl
        ao[cm_all & ~np.roll(cm_all, 1, 1)] *= 0.6
    # The doorway's stepped frame: an outer band, a sunk band with a chain of carved rings, the
    # reveal facing the doorway.
    fr1 = (u >= 290) & (u < 312) & (y < SILL)
    fr2 = (u >= 312) & (u < 334) & (y < SILL)
    rev = (u >= 334) & (u < X0) & (y >= TOP) & (y < SILL)
    nx[fr1 & (u < 292)] = -0.8
    ao[fr2] = 0.7
    nx[fr2 & (u < 314)] = 0.8
    ringc = np.hypot(u - 323, ((y - 26) % 22) - 11)
    rings = fr2 & (np.abs(ringc - 6) < 2) & (y > 20)
    alb[rings] = 0.6
    ny[rings] = np.sign((((y - 26) % 22) - 11))[rings] * 0.6
    nx[rev] = 1.0  # turned to the doorway
    ao[rev] = 0.8
    # The lintel over the doorway: architrave, a frieze of rings, the carved halo with its rays.
    lin = (u >= 290) & (y < TOP)
    ny[lin & (y < 4)] = -0.8
    ny[lin & (y >= 28) & (y < 32)] = 0.7
    ao[lin & (y >= 6) & (y < 8)] = 0.5
    fr = np.hypot(((x + 0.5 - VX) % 20) - 10, y - 17)
    frieze = lin & (np.abs(fr - 5) < 1.7) & (np.abs(x + 0.5 - VX) > 44)
    ny[frieze] = np.sign(y - 17)[frieze] * 0.6
    hr = np.hypot(x + 0.5 - VX, (y - 17) * 1.3)
    hang = np.arctan2(y - 17, x + 0.5 - VX)
    halo_c = lin & (hr < 34)
    ao[halo_c] = 0.55
    hray = halo_c & (hr > 18) & ((hang * 12 / math.pi) % 1 < 0.5)
    ao[hray] = 1.05
    hring = lin & (np.abs(hr - 13) < 4)
    # The guardians in their niches.
    g = statue(u, y)
    nx, ny, ao, alb = (np.where(g['m'], g[k], v) for k, v in (('nx', nx), ('ny', ny), ('ao', ao), ('alb', alb)))
    nx = np.where(g['niche'] & ~g['m'], 0, nx)
    ao = np.where(g['niche'] & ~g['m'], ao * (0.35 + 0.25 * np.clip((y - 10) / 230, 0, 1)), ao)
    # The normals, the x turned with each half.
    nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0.05, 1))
    n = np.stack([nx * -side, ny, nz], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    # The gold spilling from the doorway: on what faces it, falling off away from it.
    to_door = np.stack([VX - x, 200 - y, np.full((H, W), 60.0)], -1)
    dd = np.linalg.norm(to_door, axis=-1)
    bl = np.clip((n * to_door).sum(-1) / dd, 0, 1)
    bounce = bl * 1.8 / (1 + (dd / 130) ** 2)
    alb3 = alb[..., None] * STONE
    alb3[g['m']] *= 1.08
    alb3[rings | frieze | hring | g['gold']] = GILT * 0.6
    col = moonlit(alb3, n, bounce, ao[..., None])
    col[hring] += GOLD * 0.12
    # The night over the outer walls, a few stars.
    sy_ = np.clip(y / 50, 0, 1)[..., None]
    col[sky] = (np.array([0.02, 0.02, 0.06]) * (1 - sy_) + np.array([0.06, 0.06, 0.14]) * sy_)[sky]
    for _ in range(30):
        sx, sy2 = rnd.randrange(86), rnd.randrange(48)
        for xx in (sx, W - 1 - sx):
            col[sy2, xx] = np.array([0.7, 0.72, 0.9]) * rnd.uniform(0.4, 1)
    keep = (y < SILL) & ~((x >= X0) & (x < X1) & (y >= TOP))
    c[keep] = col[keep]
    sil = keep & (sky | cor)
    return keep


def statue(u, y):
    """A knight carved in his niche (at u = 188 in each half), standing guard: a flat-topped great
    helm with its brow band, its slit and its cross, a mail collar, square pauldrons, a surcoat
    belted over the breastplate, a cloak behind, both gauntlets round the grip of a sword that
    stands point down before him; the carved halo behind his head. The user, 2026-12-23: the hooded
    guardians before him looked like artillery shells. An adult's canon under the armour: 7.3 heads
    of 28 px (the helm, over it, 36), the upper arm 1.35, the forearm 1.1 as it comes forward, the fist
    0.65 wide, 3 heads across the pauldrons.
    Returns his normals, ambient shade and albedo, and his masks."""
    X = u - 188
    niche = ((np.abs(X) < 56) & (y >= 60) & (y < 236)) | (np.hypot(X / 56, (y - 62) / 54) < 1)
    nx, ny = np.zeros(u.shape), np.zeros(u.shape)
    ao, alb = np.ones(u.shape), np.full(u.shape, 0.95)
    gold, m = np.zeros(u.shape, bool), np.zeros(u.shape, bool)
    halo = np.abs(np.hypot(X, y - 60) - 36) < 4

    def part(k, ax=0.0, ay=0.0, shade=1.0, stone=0.95, gilt=False, cut=0.22):
        """Lay a piece k over what is carved so far, its normals (ax, ay), a dark cut round it."""
        nonlocal nx, ny, ao, alb, gold, m
        ring = (np.roll(k, 1, 0) | np.roll(k, -1, 0) | np.roll(k, 1, 1) | np.roll(k, -1, 1)) & ~k
        ao = np.where(ring, cut, np.where(k, shade, ao))
        nx, ny = np.where(k, ax, nx), np.where(k, ay, ny)
        alb = np.where(k, stone, alb)
        gold = np.where(k, gilt, gold & ~ring)
        m = m | k | ring

    def limb(x0, y0, x1, y1, r0, r1):
        """A tapered round limb: its mask, its normals and how far along it."""
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        r = r0 + (r1 - r0) * t
        ex, ey = (X - x0 - dx * t) / r, (y - y0 - dy * t) / r
        return np.hypot(ex, ey) < 1, ex * 0.85, ey * 0.85, t

    def ball(x0, y0, rx, ry):
        ex, ey = (X - x0) / rx, (y - y0) / ry
        return np.hypot(ex, ey) < 1, ex * 0.85, ey * 0.85

    def slab(half, y0, y1, turn=0.8):
        """A piece `half` wide on each side of his axis (a number or one a row), rounded across."""
        return (np.abs(X) < half) & (y >= y0) & (y < y1), np.clip(X / half, -1, 1) * turn

    ped = (np.abs(X) < 44) & (y >= 236) & (y < 276)
    m |= ped
    ny = np.where(ped & (y < 240), -0.9, ny)
    ao = np.where(ped & (y >= 254) & (y < 257), 0.6, ao)
    part(halo & niche, gilt=True, cut=0.5)
    # The cloak, from the shoulders to the plinth, hanging in deep folds behind him.
    k, q = slab(33 + (y - 80) * 0.07, 78, 233)
    fold = np.sin(X * 0.62 + np.sin(y * 0.025))
    part(k, q * 0.3 + 0.6 * fold, 0, 0.42 + 0.14 * fold, 0.8)
    # The legs, a little apart, in plate: cuisse, knee, greave, the foot turned out on the plinth.
    for s in (-1, 1):
        k, ax, ay, _ = limb(s * 11, 150, s * 13, 186, 10, 8)
        part(k, ax, ay)
        k, ax, ay, t = limb(s * 13, 192, s * 14, 226, 8, 5.5)
        part(k, np.where(np.abs(X - s * 13.5) < 1, 0, ax), ay)
        k, ax, ay = ball(s * 13, 188, 8.5, 7)
        part(k, ax, np.where(np.abs(y - 188) < 1, 0.8, ay), 1.05)
        foot = (y >= 226) & (y < 236) & (s * X > 6) & (s * X < 18 + (y - 226) * 0.6)
        part(foot, (X - s * 14) / 12, np.where(y < 230, -0.6, 0.1), np.where(y % 4 < 1, 0.6, 1.0))
    # The surcoat's skirt, split before the thighs, in broad folds, a gilt hem.
    k, q = slab(19 + (y - 126) * 0.13, 126, 178)
    fold = np.sin(X * 0.5 + 0.6)
    part(k, q * 0.5 + 0.4 * fold, 0, 0.78 + 0.18 * fold, 1.0)
    gold |= k & (y >= 174) & (y < 176)
    # The trunk: the breast broad under the pauldrons, the waist drawn in to the belt.
    k, q = slab(np.interp(y, (76, 92, 122), (26, 25, 17.5)), 76, 124)
    ridge = np.where(np.abs(X) < 2, np.sign(X) * 0.5, q)
    part(k, ridge, np.interp(y, (76, 90, 122), (-0.35, 0, 0.35)), 1.0, 1.0)
    k, q = slab(18.5, 121, 128)
    part(k, q, 0, 0.8, 0.8)
    part((np.abs(X) < 5) & (y >= 120) & (y < 129), 0, -0.2, gilt=True)
    # The mail collar: rows of small rings between the helm and the shoulders.
    k, q = slab(np.interp(y, (60, 68, 80), (11, 12, 20)), 60, 80)
    part(k, q, -0.2, np.where((X.astype(int) + (y // 2).astype(int)) % 2 == 0, 0.8, 0.4), 0.9)
    # The arms, down from the shoulders and in to the grip, over the trunk; a couter at each elbow.
    for s in (-1, 1):
        k, ax, ay, _ = limb(s * 31, 84, s * 36, 116, 8, 7)
        part(k, ax, ay)
        k, ax, ay, t = limb(s * 36, 119, s * 10, 132 + s * 6.5, 7, 5.5)
        part(k, ax, ay, 1.0)
        k, ax, ay = ball(s * 36.5, 117, 8.5, 7.5)
        part(k, ax, ay, 1.05)
        # The pauldron: square, wide of the arm, a lip and two lames under it.
        for y0, y1, x1 in ((92, 98, 38), (86, 93, 40), (72, 88, 42)):
            e = s * X
            k = (e > 17 + (y0 > 80) * 4) & (e < x1 - 5 * np.clip((77 - y) / 5, 0, 1)) & (y >= y0) & (y < y1)
            part(k, s * np.clip((e - 28) / 15, -0.4, 0.8), np.clip((y0 + 5 - y) / 5, 0, 1) * -0.8, 1.05, 1.0)
            gold |= k & (y0 == 72) & (y >= 85) & (y < 87)
    # The sword, point down on the plinth: blade with its fuller, guard, grip, pommel.
    k = (np.abs(X) < 5 * np.clip((236 - y) / 12, 0, 1)) & (y >= 152) & (y < 236)
    part(k, np.sign(X) * 0.6, 0, np.where(np.abs(X) < 1.1, 0.5, 1.0), 1.35, cut=0.12)
    k = (np.abs(X) < 21) & (y >= 147) & (y < 152)
    part(k | ((np.abs(np.abs(X) - 20) < 3) & (y >= 146) & (y < 154)), 0, np.where(y < 149, -0.7, 0.3), gilt=True, cut=0.12)
    part((np.abs(X) < 3) & (y >= 118) & (y < 147), X / 3 * 0.8, 0, 0.7, 0.7)
    k, ax, ay = ball(0, 114, 5.5, 5.5)
    part(k, ax, ay, gilt=True, cut=0.12)
    # The gauntlets, one over the other round the grip: four fingers each, folded across it from the
    # back of the hand, which carries on its forearm; the thumbs are behind the grip.
    for s, y0 in ((1, 132), (-1, 119)):
        e, v = s * X, y - y0 - 6.5
        cuff = (e > 9) & (e < 17) & (np.abs(v + (e - 9) * -s * 0.1) < 5 + (e - 9) * 0.35)  # the flared cuff
        part(cuff, s * 0.2, v / 8, np.where(e > 15, 1.15, 0.85), 1.05)
        finger = np.clip(((v + 6.5) // 3.25).astype(int), 0, 3)
        reach = np.array([5.5, 7.5, 7.0, 5.0])[finger]  # how far each finger comes round the grip
        k = (np.abs(v) < 6.5) & (e < 10 - (np.abs(v) > 5) * 1.5) & (e > -reach)
        row = (v + 6.5) % 3.25
        gap = (row < 1) & (finger > 0) & (e < 3)
        round_ = np.clip(X / 9, -0.8, 0.8)
        part(k, round_, v / 9, np.where(gap, 0.5, np.where(np.abs(e - 3.5) < 1, 1.25, 1.0)), 1.05, cut=0.15)
    # The great helm: a barrel a head wide, its crown flat, the face plate keeled down the middle.
    half = np.interp(y, (31, 35, 44, 58, 66), (10, 12.5, 13.5, 13, 10.5))
    k, q = slab(half, 31, 67, 0.85)
    keel = np.where(np.abs(X) < 6, np.sign(X) * 0.35, q)
    part(k, keel, np.where(y < 34, -0.9, np.where(y > 58, 0.25, 0)), 1.1, 1.1, cut=0.12)
    band = k & (y >= 39) & (y < 43)  # the brow band and its rivets
    part(band, q, -0.35, np.where((np.abs(X).astype(int) % 5 == 2) & (y >= 40) & (y < 42), 0.45, 1.15), 1.15, cut=0.55)
    slit = k & (np.abs(X) > 1.5) & (np.abs(X) < 11.5) & (y >= 46) & (y < 49)
    ao = np.where(slit, 0.03, ao)
    ny = np.where(k & (y >= 49) & (y < 50), -0.8, ny)  # the slit's lower lip takes the light
    cross = k & ((np.abs(X) < 1.5) & (y >= 43) & (y < 64))
    gold |= cross
    for bx in (5, 8):  # the breaths, on both cheeks
        for by in (53, 56, 59):
            ao = np.where(k & (np.abs(np.abs(X) - bx) < 0.8) & (y == by), 0.1, ao)
    return dict(nx=nx, ny=ny, ao=ao, alb=alb, m=m, niche=niche, gold=gold)


def leaves(c):
    """The gates' two bronze leaves, swung half in on their hinges: four tiers of raised panels,
    each bevelled and carved with a gilt ring and rays, studs down the stiles; the moon on their
    faces, the gold leaking round their free edges. Returns their mask."""
    every = np.zeros((H, W), bool)
    w = (X1 - X0) / 2
    hh = (SILL - TOP) / w  # the leaf's height in widths
    s, t = np.meshgrid(np.linspace(0, 1, 300), np.linspace(0, 1, 620))
    for x0, sign in ((X0, 1), (X1 - 1, -1)):
        wx, wz = x0 + sign * w * s * math.cos(OPEN), w * s * math.sin(OPEN)
        sx = VX + (wx - VX) * f(wz)
        sy = VY + (TOP + (SILL - TOP) * t - VY) * f(wz)
        ty = t * hh
        v = 0.0 - s * 0.1
        stile = (s < 0.1) | (s > 0.9) | (t < 0.03) | (t > 0.97)
        tier = np.clip(((ty - 0.06) / ((hh - 0.12) / 4)).astype(int), 0, 3)
        t0 = 0.06 + tier * (hh - 0.12) / 4
        uu, qq = (s - 0.1) / 0.8, (ty - t0) / ((hh - 0.12) / 4)
        v = np.where(stile, v + 0.12, v)
        stud = (s < 0.1) & (np.abs((ty * 6) % 1 - 0.5) < 0.09) & (np.abs(s - 0.05) < 0.025)
        v = np.where(stud, v + 0.4, v)
        panel = ~stile
        v = np.where(panel & ((qq < 0.06) | (uu < 0.06)), v + 0.3, v)
        v = np.where(panel & ((qq > 0.94) | (uu > 0.94)), v - 0.2, v)
        cu, cq = uu - 0.5, (qq - 0.5) * (hh - 0.12) / 4 / 0.8
        r = np.hypot(cu, cq)
        ray = (np.arctan2(cq, cu) * 8 / math.pi) % 1 < 0.35
        inner = panel & (qq >= 0.06) & (qq <= 0.94) & (uu >= 0.06) & (uu <= 0.94)
        ringm = inner & (np.abs(r - 0.2) < 0.045)
        v = np.where(inner & (r < 0.4) & (r > 0.25) & ray, v + 0.16, v)
        v = np.where(inner & (r < 0.16), v + 0.08, v)
        leak = np.clip((s - 0.3) / 0.7, 0, 1) ** 1.2 * (0.5 + 0.5 * t)
        lum = (0.12 + 0.55 * v) * 0.8 + 0.06
        face_moon = max(0.0, float(np.dot((sign * math.sin(OPEN), 0, -math.cos(OPEN)), TO_MOON)))
        col = BRONZE * (MOON * (0.4 + 1.6 * face_moon) * (0.6 + v[..., None]) + lum[..., None] * 0.7)
        col = col + GOLD * BRONZE * 1.6 * (leak * (0.45 + 0.6 * np.clip(v, 0, 1)))[..., None]
        col[ringm] = GILT * (0.35 + 0.8 * leak[ringm])[..., None]
        xi, yi = np.floor(sx).astype(int), np.floor(sy).astype(int)
        ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
        c[yi[ok], xi[ok]] = col[ok]
        m = np.zeros((H, W), bool)
        m[yi[ok], xi[ok]] = True
        # Its free edge's thickness, lit by the room.
        ys, xs = np.nonzero(m)
        for yy in range(TOP, SILL + 1):
            row = xs[ys == yy]
            if len(row):
                ex = row.max() if sign > 0 else row.min()
                c[yy, ex] = GOLD * 1.1
                c[yy, ex - sign] = GILT * 0.9
                if 0 <= ex + sign < W:
                    c[yy, ex + sign] = np.array([0.03, 0.02, 0.04])
        every |= m
    return every


def the_king():
    """The Dictator on his throne as the intros draw him (dictator_hd.king), brought down to the
    room's scale: his colours (premultiplied) and his mask."""
    with masks(480, 180):
        p = Scene(480, 180)
        bg = '#ff00fe'
        p.fill(box(0, 0, 479, 179), bg)
        rests(p, 240, 6, seat(p, 240, 6))
    big = scale2x(p.im)
    m = ~np.all(np.abs(big - np.array([1.0, 0.0, 254 / 255])) < 0.01, axis=-1)
    fig = king(big, 480, 12)
    m |= fig
    x0, x1, y0, y1 = 480 - 56, 480 + 56, 0, 96
    rgb_ = big[y0:y1, x0:x1] * m[y0:y1, x0:x1][..., None]
    a = m[y0:y1, x0:x1].astype(float)
    w, h = round((x1 - x0) * KING), round((y1 - y0) * KING)
    rs = lambda arr: np.asarray(Image.fromarray(arr.astype(np.float32), mode='F').resize((w, h), Image.BOX))
    al = rs(a)
    col = np.stack([rs(rgb_[..., k]) for k in range(3)], -1) / np.maximum(al, 1e-6)[..., None]
    return col, al > 0.5


def dais(c):
    """His dais at the far end: three gilt steps, lit from the halo above, on the runner."""
    y, x = grid(H, W)
    fy = FLOOR_FAR
    every = np.zeros((H, W), bool)
    for k, hw in enumerate((48, 40, 32)):
        top = fy - (k + 1) * DAIS / 3 * f(FAR) * 1.0 - k
        mm = (np.abs(x + 0.5 - VX) < hw * f(FAR) * 1.4) & (y >= top - 1) & (y < top + 2)
        c[mm] = GILT * (0.8 + 0.5 * (y[mm] < top)[..., None]) * GOLD * 1.2
        every |= mm
    return every


def rays(c, keep):
    """Shafts of the gold light fanning out of the doorway over the steps, in the dusty air; and
    a glow round the doorway itself."""
    y, x = grid(H, W)
    ox, oy = VX, SILL - 60
    a = np.arctan2(y - oy, x - ox)
    cone = np.clip(1 - np.abs(a - math.pi / 2) / 0.95, 0, 1)
    shaft = 0.5 + 0.5 * np.sin(a * 29) * np.sin(a * 11 + 1.3)
    reach = np.clip(1 - np.hypot(x - ox, (y - oy) * 1.5) / 520, 0, 1)
    v = cone * shaft * reach * (y > SILL - 8)
    add = GOLD * (0.3 * v)[..., None]
    g = np.hypot((x - VX) / 150, (y - 170) / 140)
    add += GOLD * (0.12 * np.exp(-g ** 2))[..., None] * ~keep[..., None]
    c += add


def the_palace():
    rnd = random.Random(12)
    c = np.zeros((H, W, 3))
    facade(c, rnd)
    lit = stair(c)
    room(c)
    col, km = the_king()
    kh, kw = km.shape
    kx, ky = VX - kw // 2, round(KING_TOP)
    sub = c[ky:ky + kh, kx:kx + kw]
    sub[km] = col[km]
    dais(c)
    gates = leaves(c)
    rays(c, gates)
    for _ in range(140):  # dust in the light
        x, y = rnd.randrange(300, 660), rnd.randrange(SILL - 40, H)
        if lit[min(H - 1, y + 4), x] > 0.3:
            c[y, x] = c[y, x] * 0.4 + np.array([1.0, 0.9, 0.7]) * 0.6
    yy, xx = grid(H, W)
    vig = 1 - 0.35 * (((xx - VX) / (W / 2)) ** 2 + ((yy - H * 0.5) / H) ** 2)
    c *= vig[..., None]
    return Picture(quantise(np.clip(c, 0, 1), keep=SKIN_KEEP + DRESS))
