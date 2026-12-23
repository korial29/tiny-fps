"""The conquest lost, realistic, at 960 x 360 (the user, 2026-12-20: redrawn the way the intros
were, not lost.py enlarged): the arena at night after the battle. A banner with no crest lies torn
in the sand beside its snapped pole and a broken rifle, the near rows roar with their fists up, and
high on his throne the Dictator does not even look: slumped, his chin on his fist, his face turned
aside, his eyes half shut (dictator_hd.king, pose 'bored').

- One key light: the moon, high on our right, cold; it pools on the sand where the banner fell.
  The Dictator's halo burns low (lost.EMBER): a dull gold rim on him and a faint warmth round the
  throne, nothing more.
- The arena and its crowd are the intros' (arena_hd.py) graded to the night: their colours carried
  to a cold grey-violet at their own lightness, a share of their hue kept (lost.py's grade).
- On the sand, drawn at full size and lit: the banner's cloth folded by a height field, its rip and
  frayed swallowtail, the gilt pole snapped with its splinters, the rifle broken in two, a fallen
  helmet, craters, boot prints, a drag mark, spent brass; each throws its shadow from the moon.
- The battle's smoke drifts low over the sand in soft banks (no dot pattern), lit on top."""
import math
import random

import numpy as np
from PIL import Image

from .arena import CX, SANDY, rests, seat
from .arena_hd import H, W, background, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, ROBES, king, unit
from .lost import EMBER
from .realism import Picture, blur, grid, hexf, quantise, selout

MOON = np.array([0.62, 0.68, 1.0])  # the moonlight's colour
TO_MOON = unit((0.55, -0.75, 0.6))  # towards it: high on our right, a little in front
NIGHT_HAZE = np.array([0.07, 0.07, 0.13])
POOL = (500, 306, 300, 62)  # the halo's pool on the sand where the banner lies: centre, half width, half height
EMBER_LIGHT = np.array([1.0, 0.74, 0.46])  # the halo burning low
ASH = ('#0a0912', '#24213a', '#66607c', '#dcd8e4')
CLOTH = ('#16141e', '#544e5e', '#a49c9c', '#dcd2c4')  # the banner's ivory under the moon
BAND = ('#0e0812', '#2a1430', '#4e2852', '#7a4a78')  # its plum bands
GOLDS = ('#1e140c', '#5c4420', '#a88440', '#efd68c')
STEEL = ('#0c0c14', '#3a3c4c', '#8a8ea0', '#dde2ee')
WOOD = ('#120a0c', '#3a2224', '#6a4038', '#98705c')
BRASS = '#e8c870'


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(np.floor(s).astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def noise(h, w, cells, rnd, octaves=3):
    """Smooth noise in about -1..1 over h x w: random grids of `cells` columns, enlarged bicubic."""
    out = np.zeros((h, w))
    amp = 1.0
    for o in range(octaves):
        cw = cells * 2 ** o
        ch = max(2, round(cw * h / w))
        g = np.array([[rnd.uniform(-1, 1) for _ in range(cw + 3)] for _ in range(ch + 3)], dtype=np.float32)
        im = Image.fromarray(g, mode='F').resize((w + 3 * w // cw, h + 3 * h // ch), Image.BICUBIC)
        out += amp * np.asarray(im)[:h, :w]
        amp *= 0.5
    return out


def night(c, spare, rim):
    """The arena's colours at night: a cold grey-violet at their lightness, 45 % of their own kept
    so the heads stay apart; the rows sinking darker towards the back; but the throne in `spare`
    (x0, y0, x1, y1), its halo burning low, and the crowd's edges lit by it (`rim`, a mask), which
    keep their warmth."""
    lum = c @ np.array([0.3, 0.59, 0.11])
    y, _ = grid(H, W)
    depth = np.where(y < SANDY * 2, 0.85 + 1.6 * np.clip((y - 40) / 150, 0, 1) ** 1.3, 1.3)
    cold = ramp(np.clip(lum * depth, 0, 1), ASH)
    x0, y0, x1, y1 = spare
    keep = c[y0:y1, x0:x1].copy()
    warm = c[rim].copy()
    c[:] = cold * 0.55 + c * 0.45 * depth[..., None] * 0.8
    c[rim] = warm * 0.9
    c[y0:y1, x0:x1] = keep


def light(c):
    """The night's light: the halo's last glow, high in the middle, pooling on the sand where the
    banner fell; a cold moon from our right filling the rest; haze up the stands, the dark at the
    edges."""
    y, x = grid(H, W)
    sand = y >= SANDY * 2
    lit = 0.55 + 0.3 * (x / W)  # the moon, on our right
    px_, py_, rx, ry = POOL
    q = np.hypot((x - px_) / rx, (y - py_) / ry)
    pool = sand * np.exp(-q ** 2 * 1.4)
    lit = lit + 0.7 * pool
    haze = np.clip((SANDY * 2 - 40 - y) / 200, 0, 1)[..., None]
    c[:] = c * (1 - 0.4 * haze) + NIGHT_HAZE * 0.4 * haze
    r = np.hypot(x - CX * 2, (y - 40) * 1.3)
    glow = EMBER_LIGHT * (0.16 * np.exp(-(r / 80) ** 2))[..., None]
    vig = 1 - 0.28 * (((x - W * 0.5) / (W / 2)) ** 2 + ((y - H * 0.5) / H) ** 2)
    pw = 0.55 * pool[..., None]  # the halo's warmth in its pool, the moon's cold round it
    tint = (0.55 + 0.45 * MOON) * (1 - pw) + EMBER_LIGHT * pw
    c[:] = c * (lit * vig)[..., None] * tint + glow + EMBER_LIGHT * (0.09 * pool)[..., None]


def shade(nrm):
    """How a surface of normals nrm (... x 3) takes the moon: 0..1."""
    return np.clip(nrm @ TO_MOON, 0, 1)


def cylinder(c, a, b, r, cols):
    """A round rod from a to b, r thick, lit by the moon across it. Returns its mask."""
    y, x = grid(H, W)
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    ln = math.hypot(dx, dy)
    t = ((x - ax) * dx + (y - ay) * dy) / ln ** 2
    s = ((x - ax) * -dy + (y - ay) * dx) / ln / r
    m = (t >= 0) & (t <= 1) & (np.abs(s) <= 1)
    nx, ny = -dy / ln, dx / ln  # across the rod, the s direction on screen
    nz = np.sqrt(np.clip(1 - s ** 2, 0, 1))
    nrm = np.stack([nx * s, ny * s, nz], -1)
    lam = shade(nrm)
    col = ramp(0.12 + 0.75 * lam + 0.25 * np.clip(lam - 0.85, 0, 1) * 4, cols)
    c[m] = col[m]
    return m


def banner(c, rnd):
    """The fallen banner: its cloth along the snapped pole, crumpled by a height field, ripped up
    its middle, its swallowtail end shredded, no crest; the pole's two halves with their splinters,
    the finial at its head. Returns its mask."""
    a, b = (694, 258), (712, 334)  # the crossbar: its far end and its near end
    L, Wd, slope = 380, 72, 0.05  # along the pole, across it, the pole's slope on the sand
    on = lambda u, dv=0: (a[0] - u, a[1] + slope * u - 3 + dv)
    every = np.zeros((H, W), bool)
    # The pole: the shaft under the cloth's head, the broken butt beyond it; a gilt finial.
    every |= cylinder(c, on(-24), on(270), 5.5, GOLDS)
    every |= cylinder(c, on(292, 3), on(600, 7), 5.5, GOLDS)
    for (sx, sy), d in ((on(270), 1), (on(292, 3), -1)):  # the splinters of the break
        for k in range(5):
            ex, ey = sx + d * rnd.uniform(3, 9), sy + rnd.uniform(-4, 4)
            every |= cylinder(c, (sx, sy + (k - 2) * 1.5), (ex, ey), 1.0, GOLDS)
    fx, fy = on(-30)
    y, x = grid(H, W)
    q = np.hypot(x - fx, y - fy) / 7
    ball = q < 1
    nrm = np.stack([(x - fx) / 7, (y - fy) / 7, np.sqrt(np.clip(1 - q ** 2, 0, 1))], -1)
    c[ball] = ramp(0.1 + 0.8 * shade(nrm) + 0.4 * (shade(nrm) > 0.92), GOLDS)[ball]
    every |= ball
    every |= cylinder(c, (fx + 6, fy - 2), (fx + 18, fy - 4), 1.6, GOLDS)
    selout(c, every, 0.25)
    # The cloth: (u, v) on it, u from the crossbar along the pole, v across, splatted half a pixel
    # at a time; its height h (the folds) gives its normal.
    us, vs = np.meshgrid(np.arange(0, L, 0.5), np.arange(0, Wd + 0.5, 0.5))
    fold = us * 0.11 + vs * 0.06 + np.sin(us * 0.025) * 2.4 + np.sin(vs * 0.09 + us * 0.015) * 1.2
    amp = 3.6
    h = np.sin(fold) * amp
    tail = us > L - 44 * (1 - np.abs(2 * vs / Wd - 1)) + np.sin(vs * 0.85) * 5  # the swallowtail, torn
    rip_w = np.where(us > 130, 1.5 + (us - 130) / (L - 130) * 7.5, 0)
    mid = Wd * 0.52 + np.sin(us * 0.135) * 2.6
    rip = np.abs(vs - mid) < rip_w
    keep = ~tail & ~rip
    sx = a[0] + (b[0] - a[0]) * vs / Wd - us
    sy = a[1] + (b[1] - a[1]) * vs / Wd + us * slope - h
    # The normal: the folds slope along u, the cloth lying flat on the sand.
    dfold = 0.11 + 0.06 * np.cos(us * 0.025) + 0.018 * np.cos(vs * 0.09 + us * 0.015)
    dh = np.cos(fold) * amp * dfold
    nrm = np.stack([-dh * 0.9, -np.ones_like(dh), np.full_like(dh, 0.3)], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    lam = shade(nrm)
    lv = -0.25 + 1.1 * lam - us / 1200
    edge_band = (vs < 8) | (vs > Wd - 8) | (us < 10)
    col = np.where(edge_band[..., None], ramp(0.05 + 0.95 * lv, BAND), ramp(lv, CLOTH))
    stitch = ((np.abs(vs - 9) < 0.6) | (np.abs(vs - (Wd - 9)) < 0.6)) & (us > 10)
    col[stitch] = ramp(lv[stitch] * 0.9, GOLDS)
    lips = ~rip & (np.abs(vs - mid) < rip_w + 1.2) & (us > 130)
    col[lips] = col[lips] * 0.55  # the rip's frayed lips in shade
    xi, yi = np.round(sx[keep]).astype(int), np.round(sy[keep]).astype(int)
    order = np.argsort(-h[keep], kind='stable')  # the folds' crests over their troughs
    xi, yi, cc = xi[order], yi[order], col[keep][order]
    ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
    cloth = np.zeros((H, W), bool)
    c[yi[ok], xi[ok]] = cc[ok]
    cloth[yi[ok], xi[ok]] = True
    selout(c, cloth & ~every, 0.3)
    # Threads frayed off the torn end.
    tips = np.argwhere(cloth & ~np.roll(cloth, 1, 1) & (x < a[0] - L + 70))
    for _ in range(26):
        ty, tx = tips[rnd.randrange(len(tips))]
        ln = rnd.uniform(3, 9)
        ang = rnd.uniform(-0.5, 0.6) + math.pi
        for k in range(int(ln)):
            px, py = round(tx + math.cos(ang) * k), round(ty + math.sin(ang) * k * 0.6)
            if 0 <= px < W and 0 <= py < H:
                c[py, px] = hexf(CLOTH[2]) * (1 - k / ln * 0.5)
    return every | cloth


def poly(pts):
    """Any polygon pts as a mask (even-odd)."""
    y, x = grid(H, W)
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        cross = ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / ((y1 - y0) or 1e-9) + x0)
        m ^= cross
    return m


def bevel(c, m, cols, base, k=0.35):
    """A flat part lit by the moon: `base` (0..1) along cols, its upper edges lit, its lower edges
    in shade."""
    c[m] = ramp(np.broadcast_to(base, (int(m.sum()),)), cols)
    up = m & ~np.roll(m, 1, 0)
    down = m & ~np.roll(m, -1, 0)
    c[up] = c[up] * (1 - k) + hexf(cols[-1]) * k
    c[down] *= 0.6


def rifle(c, ox=0, oy=0, k=1.0):
    """A rifle snapped in two beside the banner: the wooden stock with its butt plate, the steel
    receiver with its rail, grip and curved magazine, torn at the break; the barrel apart with its
    sight. Lit by the moon from the right, its top edges catching it. Drawn k times its size,
    moved by (ox, oy)."""
    T = lambda px_, py_: (724 + ox + (px_ - 724) * k, 336 + oy + (py_ - 336) * k)
    y, x = grid(H, W)
    stock = poly([T(722, 340), T(728, 330), T(764, 322), T(770, 334), T(732, 348)])
    wood = 0.35 + 0.35 * np.clip(1 - (y - T(0, 322)[1]) / (26 * k), 0, 1) + 0.08 * np.sin(x * 0.7 + y * 0.25)
    bevel(c, stock, WOOD, wood[stock])
    butt = stock & (x < T(731, 0)[0])
    c[butt] = hexf(STEEL[1])
    recv = poly([T(764, 322), T(806, 313), T(809, 318), T(804, 326), T(770, 334)])
    bevel(c, recv, STEEL, 0.45)
    rail = poly([T(770, 319), T(804, 312), T(805, 314), T(771, 321)])
    bevel(c, rail, STEEL, 0.75, 0.5)
    teeth = rail & ((x.astype(int) % 4) == 0)
    c[teeth] *= 0.6
    grip = poly([T(772, 333), T(779, 331), T(783, 342), T(777, 344)])
    bevel(c, grip, WOOD, 0.3)
    mag = poly([T(786, 329), T(795, 327), T(801, 337), T(800, 346), T(792, 347), T(792, 338)])
    bevel(c, mag, STEEL, 0.3)
    every = stock | recv | grip | mag
    every |= cylinder(c, T(826, 317), T(884, 309), 2.4 * k, STEEL)
    every |= cylinder(c, T(868, 309), T(872, 305), 1.2 * k, STEEL)  # the front sight
    for gx, gy in ((808, 315), (810, 318), (807, 322), (827, 314), (825, 318)):  # the torn ends
        tx, ty = T(gx, gy)
        c[round(ty), round(tx)] = hexf(STEEL[3])
    selout(c, every, 0.25)
    return every


def helmet(c, cx, cy, k=1.0):
    """A helmet fallen on its side: its shell lit by the moon, the dark opening turned to us with
    its padded rim, the visor's band catching a sliver of the light."""
    y, x = grid(H, W)
    q = np.hypot((x - cx) / (17 * k), (y - cy) / (13 * k))
    shell = q < 1
    nrm = np.stack([(x - cx) / (17 * k), (y - cy) / (13 * k), np.sqrt(np.clip(1 - q ** 2, 0, 1))], -1)
    lam = shade(nrm)
    c[shell] = ramp(0.08 + 0.85 * lam, STEEL)[shell]
    hole = np.hypot((x - cx + 9 * k) / (9 * k), (y - cy - 4 * k) / (9 * k)) < 1
    opening = shell & hole
    c[opening] = ramp(0.05 + 0.15 * np.clip((x - cx + 18 * k) / (18 * k), 0, 1), STEEL)[opening]
    lip = shell & ~hole & (np.hypot((x - cx + 9 * k) / (10.5 * k), (y - cy - 4 * k) / (10.5 * k)) < 1)
    c[lip] = hexf('#2a2c3a')
    visor = shell & ~hole & (np.abs(np.hypot((x - cx + 9) / (13 * k), (y - cy - 4) / (13 * k)) - 1.05) < 0.16)
    c[visor] = ramp(0.1 + 0.6 * lam, ('#04040a', '#0e1222', '#2a3450', '#8a9cc8'))[visor]
    glint = visor & (lam > 0.85)
    c[glint] = hexf('#c4d2f0')
    selout(c, shell, 0.25)
    return shell


def crater(c, cx, cy, r, rnd):
    """A shell's crater: a bowl whose inner wall facing the moon is lit, the rest in shade, its
    lip raised, the sand thrown out round it in scorched rays."""
    y, x = grid(H, W)
    ang = np.arctan2((y - cy) / 0.36, x - cx)
    d = np.hypot(x - cx, (y - cy) / 0.36)
    rays = (d > r * 1.05) & (d < r * (1.5 + 0.4 * np.sin(ang * 9 + rnd.uniform(0, 6)))) & (np.sin(ang * 18 + rnd.uniform(0, 6)) > 0.2)
    c[rays] *= 0.7
    lip = (d >= r * 0.82) & (d < r * 1.05)
    c[lip] = c[lip] * 0.85 + 0.05
    bowl = d < r * 0.82
    inside = np.clip(-np.cos(ang - math.atan2(TO_MOON[1], TO_MOON[0])), 0, 1)  # the inner wall facing the moon
    c[bowl] = c[bowl] * (0.25 + 0.6 * inside[bowl])[..., None]


def tracks(c, pts):
    """Boot prints along a path, left and right: each sole an oval pressed into the sand, dark, its
    heel apart, its near lip catching the light."""
    for k in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / 14))
        for i in range(n):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            side = 1 if (k * 31 + i) % 2 else -1
            fx, fy = x, y + side * 3.5
            yy, xx = np.mgrid[int(fy) - 4:int(fy) + 5, int(fx) - 7:int(fx) + 8].astype(float)
            sole = np.hypot((xx - fx - 1.5) / 4.2, (yy - fy) / 1.8) < 1
            heel = np.hypot((xx - fx + 4.5) / 2.0, (yy - fy) / 1.6) < 1
            m = sole | heel
            lip = np.roll(m, 1, 0) & ~m
            patch = c[int(fy) - 4:int(fy) + 5, int(fx) - 7:int(fx) + 8]
            patch[m] *= 0.42
            patch[lip] = patch[lip] * 1.3 + 0.04


def drag(c, pts):
    """Two grooves where a body was dragged: the far edge in shade, the near edge lit."""
    for off in (0, 9):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for xx in range(min(x0, x1), max(x0, x1)):
                yy = round(y0 + (y1 - y0) * (xx - x0) / (x1 - x0)) + off
                c[yy, xx] *= 0.4
                c[yy + 1, xx] *= 0.6
                c[yy + 2, xx] = c[yy + 2, xx] * 0.8 + 0.08


def casings(c, cx, cy, n, rnd):
    """Spent brass round a firing place, each catching the moon."""
    for _ in range(n):
        x, y = cx + rnd.randint(-28, 28), cy + rnd.randint(-6, 6)
        c[y, x:x + 3] = hexf('#6a5428')
        c[y, x + 1] = hexf(BRASS)


def smoke(c, rnd, cover):
    """The battle's smoke in soft banks low over the sand, thicker towards the edges, lit by the
    moon along their tops; it leaves the props (`cover`) and the moon's pool clearer."""
    y, x = grid(H, W)
    n = noise(H, W, 7, rnd) + 0.4 * noise(H, W, 18, rnd, 2)
    band = np.exp(-((y - 268) / 46) ** 2) + 0.6 * np.exp(-((y - 222) / 22) ** 2)
    px_, py_, rx, ry = POOL
    clear = np.clip(np.hypot((x - px_) / (rx * 0.8), (y - py_) / (ry * 1.6)), 0, 1)
    dens = np.clip(n * 0.7 + 0.15, 0, 1) * band * (0.35 + 0.65 * clear)
    top = np.clip(dens - np.roll(dens, 6, 0), 0, 1) * 3  # where a bank's top meets the moon
    col = np.array([0.24, 0.23, 0.32]) + MOON * 0.25 * np.clip(top, 0, 1)[..., None]
    a = np.clip(dens * 0.7, 0, 0.6)[..., None] * (~cover)[..., None]
    c[:] = c * (1 - a) + col * a


def ground_shadow(c, m, k=0.65):
    """What the props throw on the sand from the halo, high behind them: their masks pushed
    towards us and away from the middle, softened, with a dark contact line under each."""
    y, x = grid(H, W)
    s = np.zeros((H, W))
    for d in range(1, 9):
        sh = np.roll(m, d, 0)
        s = np.maximum(s, sh * (1 - d / 10))
    s = np.clip(blur(s, 2) * 1.5, 0, 1) * ~m
    contact = np.roll(m, 1, 0) & ~m
    s[contact] = 1
    c *= (1 - k * s)[..., None]


def empty_throne(p, cx, top):
    """His throne, the halo burning low (lost.EMBER); he is drawn after the night falls on the
    rest (dictator_hd.king)."""
    rests(p, cx, top, seat(p, cx, top, EMBER))


@with_masks
def conquest_lost():
    rnd = random.Random(11)
    # The intros' crowd: the near rows larger, a few fists still up, heads hung (a defeat), every
    # head's edge lit by the halo; graded to the night after.
    rim = np.zeros((H, W), bool)
    mood = {'bowed': 0.3, 'rim': (np.array([1.0, 0.72, 0.4]), 0.55), 'mask': rim}
    c = background(rnd, (), (144, 320), empty_throne, fists=lambda r: 0.03 if r < 3 else 0.22, mood=mood, grow=1.13)
    night(c, (434, 0, 527, 94), rim)
    # The sand's marks first, then the props over them, then the light on all.
    for cx, cy, r in ((70, 300, 30), (900, 320, 28), (150, 346, 18), (830, 262, 20)):
        crater(c, cx, cy, r, rnd)
    tracks(c, [(40, 262), (120, 270), (200, 268), (280, 262), (360, 254), (440, 250)])  # the last of them, walking off
    tracks(c, [(930, 268), (860, 262), (790, 268), (740, 262)])
    drag(c, [(120, 336), (190, 330), (260, 334), (330, 336)])  # where a body was dragged from the banner
    for cx, cy, n in ((260, 270, 10), (640, 262, 7), (820, 346, 9)):
        casings(c, cx, cy, n, rnd)
    props = helmet(c, 236, 316, 1.5) | rifle(c, 40, 6, 1.15) | banner(c, rnd)
    light(c)
    ground_shadow(c, props)
    smoke(c, rnd, props)
    his = king(c, CX * 2, 12, pose='bored', light='ember')
    return Picture(quantise(np.clip(c, 0, 1), keep=SKIN_KEEP + ROBES + tuple(EMBER[2:]), calm=(his, 0.4)))
