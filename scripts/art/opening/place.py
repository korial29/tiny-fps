"""The opening screen's scenery: the dusk, the moon, Highline's towers, Landfall's crashed ship, the
broken roof. Drawn in the picture's units, one sample a pixel (grid.py): a line is 2 units wide, or it
falls between two pixels."""
import random

import numpy as np

from conquest.lost_hd import ramp
from conquest.realism import blur, edge, hexf, selout

from .grid import BACK, COLS, CX, FRONT, H, HORIZON, ROWS, U, W, at, noise

SKY = ('#0b0a1c', '#1c1230', '#43183a', '#86263a', '#cf4a34', '#f59a4e')
HAZE = hexf('#8a2c3c')


def sky(rnd):
    y, x = at()
    n = noise(H, W, 6, rnd, 4)
    streak = noise(H, W, 5, rnd, 4)
    t = (y / HORIZON) ** 1.25
    c = ramp(np.clip(t * 0.93 + 0.02 * n, 0, 1), SKY)
    # The low sun is behind the Dictator: the sky burns round his shoulders.
    c += hexf('#ff8a48') * (0.40 * np.exp(-((x - CX) / 300) ** 2 - ((y - 350) / 150) ** 2))[..., None]
    c *= (1 - 0.30 * np.clip(np.abs(x - CX) / 480, 0, 1) ** 2)[..., None]
    # Long low clouds, lit from below; none over the logo's place.
    for cy, th, k in ((236, 9, 0.5), (282, 12, 0.6), (330, 10, 0.5), (372, 8, 0.45)):
        d = np.exp(-((y - cy - 14 * streak) / th) ** 2) * np.clip(0.4 + 1.3 * noise(1, W, 5, rnd, 3)[0], 0, 1)[None, :]
        under = np.clip((y - cy - 14 * streak) / th * 0.6 + 0.5, 0, 1)[..., None]
        k_ = np.clip(d * k, 0, 1)[..., None]
        c = c * (1 - k_) + (hexf('#3a1634') * (1 - under) + hexf('#ff9a5c') * under) * k_
    for _ in range(90):
        sx, sy = rnd.randrange(W), rnd.randrange(190)
        c[sy // U, sx // U] += np.array([0.5, 0.48, 0.6]) * rnd.uniform(0.2, 1) * (1 - sy / 200)
    return np.maximum(c, hexf('#0d0a1a'))  # no black corner: the roof alone is black


def moon(c, mx, my, r, rnd):
    y, x = at()
    d = np.hypot(x - mx, y - my) / r
    disc = d < 1
    n = noise(H, W, 40, rnd, 4)
    z = np.sqrt(np.clip(1 - d ** 2, 0, 1))
    light = np.clip(0.75 * z + 0.45 * ((x - mx) * -0.5 + (y - my) * 0.75) / r, 0, 1)
    s = np.clip(0.15 + 0.8 * light + 0.28 * np.clip(n, -0.25, 0.1), 0, 1)
    for a, b, q in ((-0.35, -0.2, 0.2), (0.3, 0.35, 0.26), (0.1, -0.5, 0.13), (-0.2, 0.5, 0.15)):  # its seas
        s -= 0.13 * np.exp(-(np.hypot((x - mx) / r - a, (y - my) / r - b) / q) ** 2)
    c[disc] = c[disc] * 0.3 + ramp(s, ('#2a1a3a', '#7c5468', '#d8a698', '#ffe6c8'))[disc] * 0.7
    c += hexf('#e8a088') * (0.14 * np.exp(-(np.clip(d - 1, 0, 9) / 0.5) ** 2) * ~disc)[..., None]


def towers(c, rnd):
    """Highline's towers on the left, two depths, a few windows lit. Returns the windows' mask."""
    panes = np.zeros((ROWS, COLS), bool)
    own = random.Random(5)
    y, x = at()
    for depth, (col, lit, spots) in enumerate((
            ('#6e2438', 0.45, ((8, 250, 44), (70, 285, 36), (120, 232, 34), (172, 300, 40), (226, 330, 32), (270, 352, 26))),
            ('#35142c', 0.9, ((-14, 196, 50), (44, 262, 40), (98, 304, 36), (150, 348, 44), (208, 378, 34))))):
        for x0, top, w in spots:
            m = (x >= x0) & (x < x0 + w) & (y >= top) & (y < HORIZON + 40)
            crown = (x >= x0 + w * 0.25) & (x < x0 + w * 0.7) & (y >= top - 9) & (y < top)
            mast = (np.abs(x - x0 - w // 2 - 1) < 1) & (y >= top - 34) & (y < top) & bool(depth)
            t = np.clip((y - top) / (HORIZON - top), 0, 1)[..., None]
            wall = hexf(col) * (1 - 0.45 * t) + HAZE * 0.9 * 0.45 * t
            side = (x > x0 + w * 0.72)[..., None]
            wall = wall * np.where(side, 1.35, 1.0)
            c[m | crown | mast] = wall[m | crown | mast]
            # What stands on the roofs and runs down the walls, a step from the wall and no more.
            tank = (np.abs(x - x0 - w * 0.86) < 3) & (y >= top - 7) & (y < top)
            shed = (x >= x0 + 2) & (x < x0 + w * 0.18) & (y >= top - 4) & (y < top)
            c[tank | shed] = wall[tank | shed] * 0.8
            c[m & (((y - top) // U) % 16 == 13) & (x < x0 + w * 0.72)] *= 0.78  # a ledge every four floors
            c[m & (np.abs(x - x0 - w * 0.72) < 1.1)] *= 0.72  # the corner
            rim = m & ((x >= x0 + w - 2) | (y < top + 2))
            c[rim] = c[rim] * 0.4 + hexf('#ff8c50') * 0.6
            for _ in range(len(range(top + 7, HORIZON + 10, 7)) * len(range(x0 + 5, x0 + w - 5, 5))):
                rnd.random()  # the first grid's draws, kept: everything after them stays in its place
            # The windows: a pixel each, two high on the near towers, every third column and fourth row.
            for wy in range(top // U + 4, HORIZON // U + 4, 4):
                for wx in range(x0 // U + 2, (x0 + w) // U - 2, 3):
                    if own.random() < 0.26 and 0 <= wx < COLS:
                        c[wy:wy + 1 + depth, wx] = c[wy, wx] * (1 - lit * 0.75) + hexf('#ffc070') * lit * 0.75
                        panes[wy:wy + 1 + depth, wx] = True
                    elif 0 <= wx < COLS and (wx * 7 + wy * 5) % 11 < 4:  # some of the unlit ones
                        c[wy:wy + 1 + depth, wx] *= 0.62
                        panes[wy:wy + 1 + depth, wx] = True
    return panes


def wreck(c, rnd):
    """Landfall's crashed ship on the right: its hull nosed into the ground, its smoke."""
    y, x = at()
    n = noise(H, W, 14, rnd, 4)
    # The smoke first, from the hull's broken back, leaning away, lit from the sun's side.
    base = 366
    rise = np.clip((base - y) / 230, 0, 1)
    cx = 838 + 62 * rise ** 1.3 + 20 * n
    wide = 13 + 42 * rise
    d = np.exp(-((x - cx) / wide) ** 2) * (y < base) * (1 - rise ** 2) * np.clip(0.9 + 0.6 * n, 0, 1)
    shade = np.clip(0.35 - (x - cx) / wide * 0.4 + 0.5 * n, 0, 1)[..., None]
    k = np.clip(d * 0.95, 0, 0.85)[..., None]
    c[:] = c * (1 - k) + (hexf('#2a1228') * (1 - shade) + hexf('#a8443e') * shade) * k
    a = np.radians(17)
    u, v = (x - 830) * np.cos(a) - (y - 396) * np.sin(a), (x - 830) * np.sin(a) + (y - 396) * np.cos(a)
    half = 25 * np.sqrt(np.clip(1 - (u / 122) ** 2, 0, 1)) * np.where(u < 0, 0.85, 1.1)
    hull = (np.abs(v) < half) & ~((np.abs(u - 14 + 5 * n) < 6) & (v < -4))
    fin = (u > 62) & (u < 100) & (v < 0) & (v > -20 - (u - 62) * 0.95)
    tower = (u > -34) & (u < -2) & (v < 0) & (v > -35 + np.abs(u + 18) * 0.35)
    ship = (hull | fin | tower) & (y < HORIZON + 30)
    t = np.clip(0.42 - v / 60 - u / 420 + 0.05 * n, 0, 1)
    c[ship] = ramp(t, ('#1e0e22', '#3e1a30', '#7a2e3a'))[ship]
    for seam in (-78, -48, 44, 78):
        c[hull & (np.abs(u - seam) < 1.1)] *= 0.65
    top = edge(ship, 0, -1, 1) | edge(ship, -1, 0, 1)
    c[top] = c[top] * 0.3 + hexf('#ff9458') * 0.7
    fire = np.exp(-(np.hypot(x - 846, (y - 372) * 1.2) / 15) ** 2)
    c += hexf('#ff7a30') * (0.8 * fire)[..., None]


def ground(c, rnd):
    """The far plain in the haze, then the broken roof they stand on."""
    y, x = at()
    crest = HORIZON - 8 + 9 * noise(1, W, 8, rnd, 4)[0] + 5 * np.abs(x[0] - CX) / 480
    m = y >= crest
    far = ramp(np.clip((y - crest) / 50, 0, 1), ('#a03a3a', '#54203a', '#241026'))
    c[m] = far[m]
    c += hexf('#ff8048') * (0.35 * np.exp(-((y - HORIZON) / 26) ** 2 - ((x - CX) / 330) ** 2))[..., None]
    # The roof: a slab whose near edge has broken away, its top raked by the light from behind.
    back = BACK + 3 * noise(1, W, 14, rnd, 3)[0]
    jag = np.array([rnd.uniform(-7, 7) for _ in range(49)])
    near = FRONT + np.interp(x[0], np.linspace(0, W, 49), jag) + 4 * noise(1, W, 60, rnd, 2)[0]
    top = (y >= back) & (y < near)
    g = noise(H, W, 34, rnd, 4)
    slope = g - np.roll(g, 1, 0)
    t = 0.50 - 0.42 * np.clip((y - BACK) / (FRONT - BACK), 0, 1) - 0.18 * (np.abs(x - CX) / 480) ** 1.5 + 0.35 * slope + 0.05 * g
    slab = ('#0a0812', '#241824', '#5c3436', '#b8624a', '#ffb07a')
    c[top] = ramp(np.clip(t, 0, 1), slab)[top]
    lip = top & (y < back + 2)
    c[lip] = c[lip] * 0.4 + hexf('#ffa066') * 0.6
    crack = np.zeros((ROWS, COLS), bool)
    for _ in range(9):  # cracks running to the broken edge
        cx, cy = rnd.uniform(30, 930), float(FRONT + 4)
        while cy > BACK + 8:
            cx += rnd.uniform(-2.6, 2.6)
            cy -= 1
            if 0 <= int(cx) < W - 1 and top[int(cy) // U, int(cx) // U]:
                crack[int(cy) // U, int(cx) // U] = True
    c[crack] *= 0.4
    face = y >= near
    dep = np.clip((y - near) / 40, 0, 1)
    c[face] = ramp(np.clip(0.30 - 0.32 * dep + 0.06 * g, 0, 1), ('#050409', '#120c18', '#2c1c2a'))[face]
    edge_ = face & (y < near + 2)
    c[edge_] = hexf('#4a2a32')


def bar(c, pts):
    """A reinforcing bar bent through pts: a lit pixel towards the dusk, a dark one behind it."""
    P = np.array(pts, dtype=float) / U
    t = np.linspace(0, len(P) - 1, 200)
    k = np.clip(t.astype(int), 0, len(P) - 2)
    f = (t - k)
    f = f * f * (3 - 2 * f) * 0.4 + f * 0.6
    q = np.round(P[k] * (1 - f)[:, None] + P[k + 1] * f[:, None]).astype(int)
    away = 1 if P[:, 0].mean() < CX / U else -1
    c[q[:, 1], q[:, 0] - away] = hexf('#140a14')
    c[q[:, 1], q[:, 0]] = hexf('#d06a48')


def stone(c, cx, cy, w, h, lean, rnd):
    """A lump of broken concrete: a lit top facet, a dark face, a side in half light."""
    y, x = at()
    a = np.radians(lean)
    u, v = ((x - cx) * np.cos(a) + (y - cy) * np.sin(a)) / w, (-(x - cx) * np.sin(a) + (y - cy) * np.cos(a)) / h
    n = noise(H, W, 90, rnd, 2) * 0.10
    m = (np.abs(u + 0.12 * v) + n < 1) & (v + n > -1) & (v < 1.6) & (np.abs(u) + np.maximum(0, -v - 0.45) * 0.9 < 1.1)
    top = m & (v + n < -0.45)
    turned = m & ~top & (u * (1 if cx < CX else -1) > 0.45)  # the face towards the glow
    c[m] = ramp(np.clip(0.42 - 0.25 * v + n, 0, 1), ('#07050c', '#1c121e', '#38222e'))[m]
    c[turned] = ramp(np.clip(0.6 - 0.35 * v + n, 0, 1), ('#1a1018', '#4a2830', '#94503f'))[turned]
    c[top] = ramp(np.clip(0.65 + n * 2, 0, 1), ('#5c3436', '#a85c48', '#f0a070'))[top]
    selout(c, m, 0.15)


def ruins(c, rnd):
    """What is left of the parapet at both ends of the roof, its bars bent out of the break."""
    y, x = at()
    for side, pts in ((-1, ((0, 414), (26, 411), (38, 423), (61, 420), (73, 436), (96, 439), (108, 452), (132, 455), (140, 470))),
                      (1, ((960, 408), (934, 412), (922, 426), (897, 424), (886, 441), (862, 446), (850, 461), (838, 470)))):
        pts = sorted(pts)
        prof = np.interp(x[0], [p[0] for p in pts], [p[1] for p in pts], left=999 if side > 0 else pts[0][1], right=999 if side < 0 else pts[-1][1])
        prof = prof + 1.5 * noise(1, W, 160, rnd, 2)[0]
        m = (y > prof) & (y < 486)
        g = noise(H, W, 60, rnd, 3)
        c[m] = ramp(np.clip(0.62 - (y - prof) / 70 + 0.14 * g, 0, 1), ('#0a0812', '#22141f', '#4a2a32'))[m]
        for k in (442, 460):  # the blocks' courses
            c[m & (np.abs(y - k - side * 0.02 * (x - CX)) < 1)] *= 0.55
        lit = m & (y < prof + 2)
        c[lit] = c[lit] * 0.25 + hexf('#ff9a60') * 0.75
        face = m & ~np.roll(m, side, 1)
        c[face] = hexf('#d06a48')
    bar(c, ((40, 424), (42, 404), (50, 390), (64, 384)))
    bar(c, ((68, 432), (72, 414), (69, 400)))
    bar(c, ((104, 450), (112, 432), (126, 425), (134, 429)))
    bar(c, ((918, 426), (914, 402), (902, 388), (889, 388)))
    bar(c, ((890, 436), (886, 418), (890, 404)))
    bar(c, ((856, 455), (846, 440), (834, 437)))


def ledge(c, rnd):
    """The roof's near edge, in front of them all: broken into teeth, lumps of concrete on it, black
    below for the prompt. The marine stands down in its break, so it hides his boots."""
    y, x = at()
    pts = ((0, 484), (44, 480), (58, 491), (110, 488), (128, 497), (190, 494), (214, 499), (318, 498), (336, 492), (384, 490), (398, 499),
           (452, 503), (520, 502), (560, 498), (574, 491), (628, 493), (640, 500), (742, 503), (820, 499), (836, 489), (896, 486), (908, 477), (960, 474))
    prof = np.interp(x[0], [p[0] for p in pts], [p[1] for p in pts]) + 1.6 * noise(1, W, 120, rnd, 3)[0]
    m = y >= prof
    g = noise(H, W, 50, rnd, 3)
    c[m] = ramp(np.clip(0.55 - (y - prof) / 34 + 0.10 * g, 0, 1), ('#050409', '#110b16', '#2a1a26', '#4a2a32'))[m]
    lit = m & (y < prof + 2)
    glow = 0.35 + 0.45 * np.exp(-((x - CX) / 330) ** 2)
    k = (glow * lit)[..., None]
    c[:] = c * (1 - k) + hexf('#ff9a60') * k
    for cx, cy, w, h, lean in ((36, 474, 26, 12, -9), (150, 487, 17, 8, 12), (356, 487, 15, 7, -8), (410, 495, 9, 5, 14), (566, 493, 11, 6, -12),
                               (603, 488, 17, 8, 7), (894, 486, 16, 8, 8), (932, 468, 28, 13, -6), (822, 494, 10, 5, -10), (196, 492, 8, 4, -14),
                               (462, 505, 15, 8, 9), (490, 510, 11, 6, -10), (541, 505, 16, 9, -7)):
        stone(c, cx, cy, w, h, lean, rnd)
    bar(c, ((170, 492), (176, 476), (188, 468), (198, 470)))
    return m


def cast(c, bodies):
    """Their shadows, thrown towards us by the light behind; the dark under their soles."""
    y, x = at()
    s = np.zeros((ROWS, COLS))
    for body, foot in bodies:
        ys, xs = np.nonzero(body & (y > foot - 150))
        up = foot - ys * U
        sx = np.round(xs + (xs - CX / U) * up * 0.0016).astype(int)
        sy = np.round((foot - 5 + up * 0.22) / U).astype(int)
        ok = (sx >= 0) & (sx < COLS) & (sy < ROWS)
        s[sy[ok], sx[ok]] = 1
        fy, fx = np.nonzero(body & (y > foot - 14))
        s[np.clip(fy + 2, 0, ROWS - 1), fx] = 1
    s = np.clip(blur(s, 1) * 1.3, 0, 1)
    s[(y < BACK + 4)] = 0
    c *= (1 - 0.72 * s)[..., None]
