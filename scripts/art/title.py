"""The demo's opening screen: one full-screen key art, 960 x 540 (the user, 2026-12-21: "un menu
d'intro du jeu qui donne envie quand on le lance, mettre une image pixel art qui résume le jeu").

One idea: the five heroes stand together on a broken rooftop against the Dictator, whose bust looms
over the planet in the red dusk. The page draws the logo and the prompt, so there is no text here:
the top quarter stays calm for the logo, the last 12 % dark for "press any key"; it crops the
picture to its window, down to a phone, so the marine and the Dictator stay in the middle 300 px.

- The heroes are traced from the game's captures (cameras posterl and posterr of
  scripts/shots/cameras/model.mjs), each pose rendered four times under a sun turned round it
  (~/dev/tiny-fps-refs/title-art/: all.sh, cut4.py). `hero` adds those renders as lights: the warm
  dusk behind them is the key, a dim cool sky fills their fronts. So the shading is the models' own.
- The marine wears the blue team's plates, not the capture's red: he has to stand out from the red
  dusk behind him.
- The Dictator is dictator_hd.py's design drawn at nearly five times its size, sunk into the haze: he is
  atmosphere, never sharper than the heroes.
- Far off, faint: Highline's towers on the left, Landfall's crashed ship and its smoke on the right,
  the moon, one of Seraphfall's chains.

The first version is approved as it is, the marine's blue with it (the user, 2026-12-21: "wow
parfait ton image !!!"): do not change a pixel without asking.

Usage: python title.py [out.png] draws it, python title.py --export writes demo/title/art.ts (the
venv of ~/dev/tiny-fps-refs)."""
import gzip
import os
import random
import sys

import numpy as np
from PIL import Image

from conquest import dictator_hd as king
from conquest.lost_hd import noise, ramp
from conquest.realism import B4, PALETTE, blur, edge, figure, grid, hexf, paste, selout
from scene import REFS, coded

W, H = 960, 540
CX = 480
HORIZON = 432
BACK, FRONT = 456, 494  # the roof's far and near edges
WARM = np.array([1.0, 0.56, 0.30])  # the dusk behind them: the key light
COOL = np.array([0.42, 0.55, 1.0])  # the sky in front: the fill
SKY = ('#0b0a1c', '#1c1230', '#43183a', '#86263a', '#cf4a34', '#f59a4e')
HAZE = hexf('#8a2c3c')
CLAWS = ((47, 94), (73, 94))  # where the blades leave his fist, on the capture
BLADE = ('#1f8fd0', '#7fe4ff', '#f2ffff')


def soft(c, m, col, a):
    """Mix `col` into c by the array m (0..1) times a."""
    k = np.clip(m * a, 0, 1)[..., None]
    c[:] = c * (1 - k) + np.array(col) * k


def sky(rnd):
    y, x = grid(H, W)
    n = noise(H, W, 6, rnd, 4)
    streak = noise(H * 1, W, 5, rnd, 4)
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
        c[sy, sx] += np.array([0.5, 0.48, 0.6]) * rnd.uniform(0.2, 1) * (1 - sy / 200)
    return c


def moon(c, mx, my, r, rnd):
    y, x = grid(H, W)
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


def chain(c, x0, y0, x1, y1, size, a):
    """One of Seraphfall's great chains, far off: links in turn face on and edge on."""
    y, x = grid(H, W)
    n = int(np.hypot(x1 - x0, y1 - y0) / (size * 1.5))
    ux, uy = np.array([x1 - x0, y1 - y0]) / np.hypot(x1 - x0, y1 - y0)
    m = np.zeros((H, W), bool)
    for k in range(n + 1):
        px, py = x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n
        u, v = (x - px) * ux + (y - py) * uy, -(x - px) * uy + (y - py) * ux
        if k % 2:
            m |= (np.abs(u) < size) & (np.abs(v) < size * 0.17)
        else:
            e = np.hypot(u / size, v / (size * 0.58))
            m |= (e < 1) & (np.hypot(u / (size * 0.66), v / (size * 0.27)) > 1)
    soft(c, m, hexf('#160c20'), a)
    lit = edge(m, 1, 0, 1)
    soft(c, lit, hexf('#a84a4a'), 0.5)


def dictator(c):
    """His head and shoulders, nearly five times dictator_hd.py's size, then sunk into the haze."""
    y, x = grid(H, W)
    S, hy = 4.8, 144
    L = dict(king.LIGHTS['halo'], to=(-0.3, -0.35, 1.0), rim=np.array([1.0, 0.62, 0.34]), fill=np.array([1.0, 0.72, 0.66]))
    b = c.copy()
    X, Y = (x - CX) / S, (y - hy) / S  # his own units, the head's centre at 0
    sh, foot = 27, 90
    body = king.robe(b, X, Y, 0, sh, foot, L) | king.armour(b, X, Y, 0, sh, foot, L)
    rx, ry = 11.2 * S, 13.4 * S
    hd = king.Head(x, y, CX, hy, rx, ry)
    HX, HY, F = hd.X, hd.Y, hd.F
    neck = (np.abs(HX) < 0.62) & (HY > 0.5) & (HY < 2)
    b[neck] = hexf('#2e1618')
    shape = (np.hypot(HX, (HY + 0.15) / 1.12) < 1) | ((np.abs(HX) < 0.82 - np.clip(HY - 0.35, 0, 9) * 0.55) & (HY > -0.2) & (HY < 1.0))
    ears = np.zeros((H, W), bool)
    for s in (-1, 1):
        ears |= (np.hypot((HX - s * 1.0) / 0.15, (HY - 0.08) / 0.27) < 1) & ~shape
    h = king.dome(HX, HY) + king.face(F, HY)
    for fy in (-0.68, -0.54, -0.40):  # the forehead's lines
        h -= 0.03 * np.exp(-((HY - fy - 0.04 * np.cos(F * 3)) / 0.022) ** 2) * (np.abs(F) < 0.55)
    fill, back = king.lit(h, L, 9.0 * S)
    ao = np.clip(1 + (h - blur(h, 12)) * 1.6, 0.6, 1.1)
    skin = ramp(np.clip((0.05 + 0.6 * fill ** 1.6) * ao, 0, 1), king.SKIN) + L['rim'] * (0.4 * back ** 3)[..., None]
    b[shape] = skin[shape]
    b[ears] = ramp(np.full((H, W), 0.4), king.SKIN)[ears]
    for s in (-1, 1):  # the eyes: a heavy lid over a pale iris, the gold pinprick burning in it
        u, v = (s * F - 0.36) / 0.18, (HY - 0.05) / 0.09
        lid = -0.75 + 0.55 * u ** 2 + 0.25 * u
        ball = (v > lid) & (v < 1.1 - 1.1 * u ** 2) & (np.abs(u) < 1)
        b[(np.abs(v - lid + 0.25) < 0.32) & (np.abs(u) < 1.15)] = hexf(king.SKIN[0])
        b[ball] = hexf('#a89a92') * 0.8
        r = np.hypot((F - s * 0.35) * rx, (HY - 0.045) * ry)
        b[ball & (r < 5)] = hexf('#1a1016')
        b[r < 1.9] = hexf(king.PINPRICK)
        b += hexf('#ff9a40') * (0.22 * np.exp(-(r / 6) ** 2))[..., None]
        # The brow: white hair, low over the inner corner (he frowns).
        by = -0.17 - 0.05 * u + 0.05 * u ** 2
        brow = (np.abs(HY - by) < 0.055 * (1.15 - 0.5 * np.abs(u))) & (np.abs(u) < 1.35)
        b[brow] = ramp(0.55 + 0.3 * np.sin(F * 70 + HY * 40), king.BEARD)[brow]
        hair = shape & (np.abs(F - s * 0.93) < 0.1) & (HY > -0.45) & (HY < 0.1)
        b[hair] = ramp(0.42 + 0.2 * np.sin(F * 90 + HY * 7), king.BEARD)[hair]
        b[np.hypot((F - s * 0.10) / 0.045, (HY - 0.415) / 0.025) < 1] = hexf(king.SKIN[0])
    beard = king.beard(b, x, y, hd, L, length=2.9)
    fig = body | neck | shape | ears | beard
    for reach, k in ((2, 0.55), (4, 0.3)):  # the dusk behind rims him
        out = edge(fig, 0, -1, reach) | edge(fig, 1, 0, reach) | edge(fig, -1, 0, reach)
        out &= y < 330
        b[out] = b[out] * (1 - k) + L['rim'] * k
    # The air between: his contrast falls, more so towards the horizon.
    for k in range(3):
        b[..., k] = blur(b[..., k], 1)
    sunk = np.clip(0.36 + 0.55 * np.clip((y - 215) / 190, 0, 1) ** 1.3, 0, 0.95)[..., None]
    low = np.clip((y - 90) / 200, 0, 1)[..., None]
    veil = c * 0.6 + (hexf('#4a1836') * (1 - low) + HAZE * low) * 0.4
    f = blur(fig.astype(float), 1)[..., None]
    c[:] = c * (1 - f) + (b * (1 - sunk) + veil * sunk) * f


def towers(c, rnd):
    """Highline's towers on the left, two depths, a few windows lit."""
    y, x = grid(H, W)
    for depth, (col, lit, spots) in enumerate((
            ('#6e2438', 0.45, ((8, 250, 44), (70, 285, 36), (120, 232, 34), (172, 300, 40), (226, 330, 32), (270, 352, 26))),
            ('#35142c', 0.9, ((-14, 196, 50), (44, 262, 40), (98, 304, 36), (150, 348, 44), (208, 378, 34))))):
        for x0, top, w in spots:
            m = (x >= x0) & (x < x0 + w) & (y >= top) & (y < HORIZON + 40)
            crown = (x >= x0 + w * 0.25) & (x < x0 + w * 0.7) & (y >= top - 9) & (y < top)
            mast = (np.abs(x - x0 - w * 0.5) < 1) & (y >= top - 34) & (y < top) & bool(depth)
            t = np.clip((y - top) / (HORIZON - top), 0, 1)[..., None]
            wall = hexf(col) * (1 - 0.45 * t) + HAZE * 0.9 * 0.45 * t
            side = (x > x0 + w * 0.72)[..., None]
            wall = wall * np.where(side, 1.35, 1.0)
            c[m | crown | mast] = wall[m | crown | mast]
            rim = (m & (x >= x0 + w - 1)) | (m & (y < top + 1))
            c[rim] = c[rim] * 0.4 + hexf('#ff8c50') * 0.6
            for wy in range(top + 7, HORIZON + 10, 7):
                for wx in range(x0 + 5, x0 + w - 5, 5):
                    if rnd.random() < 0.2 and 0 <= wx < W:
                        c[wy:wy + 2, max(0, wx):wx + 2] = c[wy, max(0, wx)] * (1 - lit * 0.75) + hexf('#ffc070') * lit * 0.75


def wreck(c, rnd):
    """Landfall's crashed ship on the right: its hull nosed into the ground, its smoke."""
    y, x = grid(H, W)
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
        c[hull & (np.abs(u - seam) < 0.7)] *= 0.65
    top = edge(ship, 0, -1, 1) | edge(ship, -1, 0, 1)
    c[top] = c[top] * 0.3 + hexf('#ff9458') * 0.7
    fire = np.exp(-(np.hypot(x - 846, (y - 372) * 1.2) / 15) ** 2)
    c += hexf('#ff7a30') * (0.8 * fire)[..., None]


def ground(c, rnd):
    """The far plain in the haze, then the broken roof they stand on."""
    y, x = grid(H, W)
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
    lip = top & (y < back + 1.5)
    c[lip] = c[lip] * 0.4 + hexf('#ffa066') * 0.6
    for _ in range(9):  # cracks running to the broken edge
        cx, cy = rnd.uniform(30, 930), float(FRONT + 4)
        while cy > BACK + 8:
            cx += rnd.uniform(-2.6, 2.6)
            cy -= 1
            if 0 <= int(cx) < W - 1 and top[int(cy), int(cx)]:
                c[int(cy), int(cx)] *= 0.45
                c[int(cy), int(cx) + 1] = c[int(cy), int(cx) + 1] * 0.8 + hexf('#ffa066') * 0.12
    face = y >= near
    dep = np.clip((y - near) / 40, 0, 1)
    c[face] = ramp(np.clip(0.30 - 0.32 * dep + 0.06 * g, 0, 1), ('#050409', '#120c18', '#2c1c2a'))[face]
    edge_ = face & (y < near + 1)
    c[edge_] = hexf('#4a2a32')
    for bx in (64, 78, 300, 662, 676, 902):  # bent reinforcing bars out of the break
        ln = rnd.randint(9, 17)
        for k in range(ln):
            px, py = int(bx + k * 0.5 + (k / ln) ** 2 * 5), int(near[bx] + 3 + k * 0.7)
            if 0 <= px < W - 1 and py < H:
                c[py, px] = hexf('#6a3a34')
                c[py, px + 1] = hexf('#1a0e16')
    for _ in range(46):  # rubble, more of it at the sides
        rx = int(np.clip(CX + rnd.choice((-1, 1)) * rnd.uniform(60, 480), 4, W - 8))
        ry, s = rnd.uniform(BACK + 6, FRONT - 6), rnd.uniform(1.5, 5)
        q = np.abs(x - rx) / s + np.abs(y - ry) / (s * 0.7) + 0.12 * ((x + y) % 2) < 1.2
        c[q] = ramp(np.clip(0.42 - (y[q] - ry) / s * 0.42, 0, 1), slab)
    return near


def lin(a):
    return np.clip(a, 0, 1) ** 2.2


def hero(c, cover, name, x, foot, scale, lights, lift=1.0, dye=None, glow=None):
    """A hero from his four relit captures: `lights` weighs each sun (left, back, right, front) with
    its colour. (x, foot): his middle and his soles; `scale` a capture's pixel. Returns his mask."""
    cut = 'title-art/cut/' + name + '_'
    h = round(Image.open(os.path.join(REFS, cut + 'back.png')).height * scale)
    total = 0
    for sun, col in lights.items():
        f, _, m = figure(cut + sun, h)
        if dye:
            f = dye(f, m)
        total = total + lin(f) * np.array(col)
    base, _, _ = figure(cut + 'back', h)
    col = total * lift
    col = (col / (1 + 0.35 * col)) ** (1 / 2.2)  # the shoulder of a film's curve: shines do not clip
    if glow is not None:
        g = glow(base) & m
        col[g] = np.maximum(col[g], base[g])
    w = m.shape[1]
    X, Y = round(x - w / 2), foot - h
    # The rim: the dusk behind on every edge towards it, wider at the top; a cool edge on the other.
    v = np.arange(h)[:, None] / h
    side = 1 if x < CX - 20 else -1 if x > CX + 20 else 0
    hot = edge(m, 0, -1, 1) | (edge(m, side, 0, 1) if side else edge(m, 1, 0, 1) | edge(m, -1, 0, 1))
    wide = edge(m, side, -1, 2) & ~hot if side else np.zeros_like(hot)
    lum = blur(base @ np.array([0.3, 0.59, 0.11]), 1)
    for r, k in ((hot, 0.62 + 0.9 * np.clip(lum, 0, 0.35)), (wide, 0.4)):
        k = (k * np.clip(1.15 - 0.5 * v, 0, 1) * np.ones_like(col[..., 0]))[r][:, None]
        col[r] = col[r] * (1 - k) + np.array([1.0, 0.68, 0.40]) * k
    if side:
        cold = edge(m, -side, 0, 1) & ~hot
        col[cold] = col[cold] * 0.6 + np.array([0.24, 0.32, 0.55]) * 0.55
    body = np.zeros((H, W), bool)
    paste(c, body, col, m, X, Y)
    selout(c, body, 0.18)
    cover |= body
    return body, (X, Y)


def cast(c, bodies, near):
    """Their shadows, thrown towards us by the light behind; the dark under their soles."""
    y, x = grid(H, W)
    s = np.zeros((H, W))
    for body, foot in bodies:
        ys, xs = np.nonzero(body & (y > foot - 150))
        up = foot - ys
        sx = np.round(xs + (xs - CX) * up * 0.0016).astype(int)
        sy = np.round(foot - 5 + up * 0.22).astype(int)
        ok = (sx >= 0) & (sx < W) & (sy < H)
        s[sy[ok], sx[ok]] = 1
        fy, fx = np.nonzero(body & (y > foot - 14))
        s[np.clip(fy + 3, 0, H - 1), fx] = 1
    s = np.clip(blur(s, 2) * 1.3, 0, 1)
    s[(y < BACK + 4)] = 0
    c *= (1 - 0.72 * s)[..., None]


def streak(c, a, b, r, cols, reach, k):
    """A bar of light from a to b, its glow over what is round it."""
    y, x = grid(H, W)
    (ax, ay), (bx, by) = a, b
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    d = np.hypot(x - ax - t * vx, y - ay - t * vy)
    c += hexf(cols[0]) * (k * np.exp(-(d / reach) ** 1.3))[..., None]
    rr = r * np.clip((1.02 - t) * 9, 0.25, 1)
    for lim, col in ((1.0, cols[1]), (0.55, cols[2])):
        c[d < rr * lim] = hexf(col)


def claws(c, x0, y0, s):
    """The Hunter's two wrist blades past the capture's stubs, up from his raised fist: a dark back,
    the steel's flat, the edge lit by the dusk."""
    y, x = grid(H, W)
    every = np.zeros((H, W), bool)
    for rx, ry in CLAWS:
        px, py = x0 + rx * s, y0 + ry * s
        t = (py - y) / 40
        u = x - px + 5 * t ** 2  # they curve in towards his head
        half = 2.3 * np.clip((1 - t) * 1.6, 0, 1)
        m = (t > -0.12) & (t < 1) & (np.abs(u) < half)
        c[m] = ramp(np.clip(0.5 + u / 4.6, 0, 1), ('#2c3044', '#8a90a8', '#fff0dc'))[m]
        every |= m
    selout(c, every, 0.18)


def dull(f, m):
    """The xenomorph without the team's red ring on its tail."""
    out = f.copy()
    red = f[..., 0] > f[..., 1] * 1.25 + 0.05
    out[red] = (f[..., 1:2] * np.array([0.5, 0.52, 0.6]))[red]
    return out


def sting(c, x0, y0):
    """The blade that ends its tail."""
    y, x = grid(H, W)
    t = (y0 + 3 - y) / 26
    u = x - x0 + 9 * np.clip(t, 0, 1) ** 1.6
    m = (t >= 0) & (t < 1) & (np.abs(u) < 3.4 * np.sin(np.clip(0.25 + t * 0.75, 0, 1) * np.pi) ** 0.8 + 0.3)
    c[m] = ramp(np.clip(0.55 - u / 6, 0, 1), ('#0c0c16', '#3c4054', '#ffb47c'))[m]
    selout(c, m, 0.18)


def blue(f, m):
    """The marine's red plates in the blue team's colour; skin, suit and the rifle's glow kept."""
    out = f.copy()
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    v = np.arange(f.shape[0])[:, None] / f.shape[0]
    plate = (r > g * 1.25) & (b > g * 0.72) & (v > 0.125)
    out[plate] = np.stack([g * 0.55, g * 0.62 + r * 0.16, r * 1.1], -1)[plate]
    return out


def embers(c, cover, rnd):
    for _ in range(70):
        ex, ey = rnd.randrange(W), rnd.randrange(200, 470)
        if not cover[ey, ex]:
            k = rnd.uniform(0.3, 0.9)
            c[ey, ex] = c[ey, ex] * (1 - k) + hexf('#ffb060') * k


def cut(c, cover, keep):
    """The canvas in 88 colours. The heroes count four times in the palette's choice (the sky's wide
    gradients would take it all) and are dithered less."""
    y, x = grid(H, W)
    rgb8 = (c * 255 + 0.5).astype(np.uint8)
    pts = np.concatenate([rgb8.reshape(-1, 3)] + [rgb8[cover]] * 4)
    pts = pts[:len(pts) // 1000 * 1000].reshape(1000, -1, 3)
    n = PALETTE - len(keep)
    q = Image.fromarray(pts).quantize(colors=n, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * n], dtype=float).reshape(-1, 3)
    pal = np.unique(np.vstack([pal] + [hexf(k)[None] * 255 for k in keep]), axis=0).round()
    src = c * 255 + (B4[y.astype(int) & 3, x.astype(int) & 3] * np.where(cover, 5, 11))[..., None]
    d = np.stack([((src - p) ** 2 * np.array([0.9, 1.77, 0.33])).sum(-1) for p in pal])
    return Image.fromarray(pal[d.argmin(0)].astype(np.uint8))


def title():
    rnd = random.Random(21)
    c = sky(rnd)
    moon(c, 806, 118, 40, rnd)
    chain(c, 74, -14, 22, 222, 11, 0.8)
    towers(c, rnd)
    wreck(c, rnd)
    dictator(c)
    near = ground(c, rnd)
    cover = np.zeros((H, W), bool)

    def mix(**k):
        return {s: col * w for s, (col, w) in k.items()}
    places = dict(hunter=(374, 473, 0.318), astro=(584, 474, 0.335), ninja=(270, 482, 0.335), xeno=(706, 491, 0.420), marine=(480, 489, 0.358))
    # Soles first: the shadows lie on the slab before any figure stands on it.
    shapes = []
    for n, (x, foot, s) in places.items():
        h = round(Image.open(os.path.join(REFS, f'title-art/cut/{n}_back.png')).height * s)
        _, _, m = figure(f'title-art/cut/{n}_back', h)
        body = np.zeros((H, W), bool)
        paste(np.zeros((H, W, 3)), body, np.zeros(m.shape + (3,)), m, round(x - m.shape[1] / 2), foot - h)
        shapes.append((body, foot))
    cast(c, shapes, near)

    _, (qx, qy) = hero(c, cover, 'hunter', *places['hunter'], mix(right=(WARM, 0.75), back=(WARM, 0.35), front=(COOL, 0.16)))
    claws(c, qx, qy, places['hunter'][2])
    hero(c, cover, 'astro', *places['astro'], mix(left=(WARM + 0.1, 0.75), back=(WARM + 0.1, 0.6), front=(COOL, 0.17)),
         glow=lambda f: (f[..., 0] > 0.75) & (f[..., 0] > f[..., 1] * 1.3))

    _, (nx, ny) = hero(c, cover, 'ninja', *places['ninja'], mix(right=(WARM, 1.4), back=(WARM, 0.8), front=(COOL, 0.8), left=(COOL, 0.35)),
                       lift=1.3)
    s = places['ninja'][2]
    grip, tip = (nx + 80 * s, ny + 341 * s), (nx - 205 * s, ny + 22 * s)
    streak(c, grip, tip, 3.0, BLADE, 9, 0.5)
    xeno, _ = hero(c, cover, 'xeno', *places['xeno'], mix(left=(WARM, 0.7), back=(WARM, 0.7), right=(COOL, 0.35), front=(COOL, 0.3)), dye=dull)
    ty, tx = np.nonzero(xeno)
    sting(c, tx[ty == ty.min()].mean(), ty.min())
    _, (mx, my) = hero(c, cover, 'marine', *places['marine'], mix(left=(WARM, 0.35), right=(WARM, 0.45), back=(WARM + 0.2, 0.4), front=(COOL + 0.25, 0.42)), dye=blue, glow=lambda f: (f[..., 0] > 0.8) & (f[..., 1] > 0.3) & (f[..., 2] < 0.45))
    y, x = grid(H, W)
    s = places['marine'][2]
    d = np.hypot(x - mx - 280 * s, y - my - 251 * s)  # the rifle's muzzle, hot
    c += hexf('#ff7a30') * (0.8 * np.exp(-(d / 9) ** 1.4))[..., None]
    c[d < 3] = hexf('#fff2c8')
    embers(c, cover, rnd)
    c *= (1 - 0.55 * np.clip((y - 492) / 34, 0, 1))[..., None]
    return cut(np.clip(c, 0, 1), cover, BLADE + (king.PINPRICK, '#ffb060'))


def export(path):
    palette, pixels = coded(title())
    ts = """// Generated by scripts/art/title.py --export: the opening screen's key art, approved by the user on
// 2026-12-21, TITLE_W x TITLE_H pixels. A palette of #rrggbb colours, then one character a pixel, row
// by row from the top: the palette's colour at the character's place in MODE_KEYS (../mode-art).
import type { ModePicture } from '../mode-art';

export const TITLE_W = %d;
export const TITLE_H = %d;
export const TITLE: ModePicture = [
  '%s',
  '%s',
];
""" % (W, H, palette, pixels)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(ts)
    print(path, len(palette) // 6, 'colours', len(gzip.compress(ts.encode(), 9)), 'B gzip')


if __name__ == '__main__':
    if sys.argv[1:] == ['--export']:
        export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'demo', 'title', 'art.ts'))
    else:
        out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REFS, 'title-art', 'title.png')
        title().save(out)
        print(out)
