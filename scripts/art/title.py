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
  the moon.

The first version (875249f9) was approved, the marine's blue with it (the user, 2026-12-21: "wow
parfait ton image !!!"). The second pass on its defects (the Dictator under the logo, lit from below,
the marine forward, the depth staggered, a broken roof, the Hunter's blades turned, no chain) is the
one the user chose the same day ("parfait !"), with the Dictator's collar given its folds (title-v3.png,
what demo/title/art.ts holds): do not change a pixel without asking.

Usage: python title.py [out.png] draws it, python title.py --export writes demo/title/art.ts and
backdrop.ts (the venv of ~/dev/tiny-fps-refs)."""
import gzip
import os
import random
import sys

import numpy as np
from PIL import Image

from conquest import dictator_hd as king
from conquest.lost_hd import noise, ramp
from conquest.realism import B4, blur, edge, figure, grid, hexf, paste, selout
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
# The approved picture's colours (title-v2.png's), frozen: a retouch moves its own pixels alone.
PAL = '''
010102 020204 030306 040307 060509 090816 0a080c 0b0919 0c0911 0c0a1c 0e0b1d 0f0d0d 100c20 110c15
121317 130d22 141111 160f25 161518 180f1a 18181c 182146 1b1129 1b1b1f 1d1e24 1e1714 1e3181 1f2e60
1f8fd0 20131f 22152e 221e1e 222228 233ca6 27282f 281f18 2a1426 2c1832 2d2e37 2f2821 333542 35150d
36162b 381d36 383028 3a3737 3a3e50 3a4b8a 3c4562 3e5cbb 411a2e 434042 482239 4b3b2e 4d4a52 4d5267
501e2f 551e10 5a253e 5c5e73 5f4939 602530 6c5856 6e2839 6f6d7f 7c2e32 7f3543 7fe4ff 886a65 8d8eba
905f41 927d86 953938 9f3e44 af7553 b2948a b84b41 bdf2fd ca8b5f cab0a9 d89a70 d95f48 eea96d f2c098
f2ffff fb7d53 ffb060 ffd27a
'''.split()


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


def collar(b, X, Y):
    """His collar, a thick stiff cloth standing from the shoulders and flaring behind his head (the
    user's second pass approved, 2026-12-21, but for this: it read as two flat wings). Its inside
    faces us, pleated, lit red from below; its border rolls outward, its outer face in the dark; the
    fold between them and the cut along the top catch the light. (X, Y): his units, the shoulders at
    27. Returns its mask."""
    out = np.zeros(X.shape, bool)
    for s in (-1, 1):
        t = np.clip((30 - Y) / 26, 0, 1)
        inner, outer = 5 + 14 * t ** 2.8, 21 + 3 * t + 10 * t ** 2.2
        p = (s * X - inner) / (outer - inner)  # 0 at the neck, 1 at the outer edge
        q = np.clip(p, 0, 1)
        brim = 5.5 - 5.5 * q ** 1.3 + 2.2 * np.sin(np.pi * q)  # the top, dipping, up to the point
        plates = (np.hypot((X - s * 23) / 15, (Y - 32 - s * (X - s * 23) * 0.25) / 6.5) < 1) & (Y >= 25) | (np.abs(X) < 13) & (Y >= 27)
        m = (p > 0) & (p < 1) & (Y > brim) & (Y < 30) & ~plates
        roll = 0.80 - 0.10 * t  # where it folds over
        pleat = np.sin(q / roll * np.pi * 4.5 + 0.8 * t)
        light = 0.62 - 0.34 * t + 0.17 * pleat * (0.4 + 0.6 * t)
        light *= np.clip(0.30 + q * 2.6, 0, 1)  # his head's and neck's shade
        light *= np.clip((30 - Y) / 5, 0.35, 1)  # the crease at its root, on the shoulders
        light -= 0.16 * np.exp(-((q - roll) / 0.05) ** 2) * (q < roll)
        inside = ramp(np.clip(light, 0, 1), ('#16081a', '#4e1628', '#9c3432', '#e06a44'))
        back = ramp(np.clip(0.42 - 0.35 * (q - roll) / (1 - roll) - 0.15 * t, 0, 1), ('#200a1c', '#3a1428', '#742634'))
        b[m] = np.where((q < roll)[..., None], inside, back)[m]
        fold = m & (np.abs((q - roll) * (outer - inner)) < 0.22)
        b[fold] = ramp(np.clip(0.9 - 0.4 * t, 0, 1), ('#6a2030', '#c04c38', '#ff9a66'))[fold]
        lip = m & (Y - brim < 0.9)  # the cloth's thickness along the top
        b[lip] = ramp(np.clip(0.75 - 0.5 * (Y - brim) / 0.9 - 0.3 * (q > roll), 0, 1), ('#4e1628', '#a83c34', '#e87850'))[lip]
        out |= m
        under = plates & (np.abs(s * X - 20) < 9) & (Y < 28)  # its shade on the plate it stands on
        b[under] *= 0.7
    return out


def dictator(c):
    """His head and shoulders sunk into the haze, lit red from below by the burning horizon: the
    crown lost in the night, the eyes two sparks in black sockets (second pass, 2026-12-21: he read
    as a floating bald head). Nothing of him above y 82, the logo's foot."""
    y, x = grid(H, W)
    S, hy = 4.9, 162  # his head's scale and centre
    B, sy = 5.9, 296  # his body's, wider than life, and his shoulders' line
    fire = np.array([1.0, 0.42, 0.22])
    L = dict(king.LIGHTS['halo'], to=(-0.25, 0.75, 0.6), rim=np.array([1.0, 0.45, 0.28]), fill=np.array([1.0, 0.5, 0.42]), rim_k=0.55)
    b = c.copy()
    X, Y = (x - CX) / B, (y - sy) / B + 27  # his own units: the shoulders at 27
    body = king.robe(b, X, Y, 0, 27, 90, L) | king.armour(b, X, Y, 0, 27, 90, L)
    # The collar's and the plates' ivory and gold, in his own shadow but where the fire reaches.
    lum = (b @ np.array([0.3, 0.59, 0.11]))[..., None]
    up = np.clip((y - 130) / 200, 0, 1)[..., None]
    b = np.where(body[..., None], (hexf('#1a0a1c') + lum * fire * (0.35 + 0.75 * up)), b)
    body &= Y >= 25  # dictator_hd.py's own collar goes: flat at this size
    body |= collar(b, X, Y)
    rx, ry = 11.4 * S, 12.9 * S
    hd = king.Head(x, y, CX, hy, rx, ry)
    HX, HY, F = hd.X, hd.Y, hd.F
    neck = (np.abs(HX) < 0.7) & (HY > 0.5) & (HY < 2.4)
    b[neck] = hexf('#1c0a16')
    shape = (np.hypot(HX, (HY + 0.15) / 1.12) < 1) | ((np.abs(HX) < 0.82 - np.clip(HY - 0.35, 0, 9) * 0.55) & (HY > -0.2) & (HY < 1.0))
    ears = np.zeros((H, W), bool)
    for s in (-1, 1):
        ears |= (np.hypot((HX - s * 0.99) / 0.13, (HY - 0.08) / 0.25) < 1) & ~shape
    h = king.dome(HX, HY) + king.face(F, HY) * 1.25
    for fy in (-0.62, -0.49, -0.37):  # the forehead's lines
        h -= 0.022 * np.exp(-((HY - fy - 0.07 * np.cos(F * 4 + fy * 3)) / 0.028) ** 2) * np.clip(1.5 - np.abs(F) / 0.36, 0, 1)
    fill, _ = king.lit(h, L, 9.0 * S)
    side, _ = king.lit(h, dict(L, to=(-0.8, 0.1, 0.45)), 9.0 * S)
    ao = np.clip(1 + (h - blur(h, 12)) * 2.2, 0.45, 1.15)
    high = np.clip((HY + 1.45) / 1.35, 0.2, 1)  # the light dies towards the crown
    t = (0.10 + 0.60 * fill ** 1.4 + 0.30 * side ** 2) * ao * high
    socket = sum(np.exp(-((F - s * 0.35) / 0.21) ** 2 - ((HY - 0.0) / 0.15) ** 2) for s in (-1, 1))
    t *= 1 - 0.92 * np.clip(socket, 0, 1)
    flesh = ('#140816', '#4a1626', '#a83a34', '#f08458')
    b[shape] = ramp(np.clip(t, 0, 1), flesh)[shape]
    b[ears] = ramp(np.clip(0.16 + 0.3 * (HY - 0.0), 0, 1), flesh)[ears]
    silver = ('#2a1826', '#6a4450', '#b08088', '#f4ccc0')
    for s in (-1, 1):
        u = (s * F - 0.36) / 0.18
        r = np.hypot((F - s * 0.33) * rx, (HY - 0.045) * ry)
        b += hexf('#ff7a30') * (0.45 * np.exp(-(r / 5) ** 2))[..., None]
        b[r < 2.1] = hexf(king.PINPRICK)
        # The brow: white hair, low over the inner corner (he frowns), lit from under.
        by = -0.15 - 0.07 * u + 0.04 * u ** 2
        brow = (np.abs(HY - by) < 0.058 * (1.15 - 0.5 * np.abs(u))) & (np.abs(u) < 1.35)
        b[brow] = ramp(np.clip(0.52 + 0.14 * np.sin(F * 46 + s * HY * 60) * np.sin(F * 23) + 5 * (HY - by), 0, 1), silver)[brow]
        hair = shape & (np.abs(F) > 0.86) & (s * F > 0) & (HY > -0.42) & (HY < 0.15)
        b[hair] = ramp(0.28 + 0.16 * np.sin(F * 90 + HY * 7), silver)[hair]
        b[np.hypot((F - s * 0.10) / 0.045, (HY - 0.415) / 0.025) < 1] = hexf(flesh[0])
    beard = king.beard(b, x, y, hd, L, length=3.1)
    # The beard in its own steps of silver, dark in the middle behind the marine's head.
    lum = b @ np.array([0.3, 0.59, 0.11])
    shade = 1.0 - 0.5 * np.exp(-((x - CX - 14) / 30) ** 2) * np.clip((y - 196) / 14, 0, 1)
    lum = lum * 0.75 + 0.25 * blur(lum, 2)
    b[beard] = ramp(np.clip(0.08 + 0.9 * lum * shade, 0, 1), silver)[beard]
    lip = shape & ~beard & (HY > 0.5)
    b[lip] = b[lip] * 0.55
    fig = body | neck | shape | ears | beard
    for reach, k in ((1, 0.55), (2, 0.3)):  # the dusk behind rims him, the crown least
        out = edge(fig, 1, 0, reach) | edge(fig, -1, 0, reach) | edge(fig, 0, -1, reach)
        a = (k * np.clip((y - 84) / 90, 0.12, 1) * (y < 360))[..., None]
        b = np.where(out[..., None], b * (1 - a) + L['rim'] * a, b)
    # The air between: his contrast falls, and his chest melts into the glow.
    sunk = np.clip(0.20 + 0.66 * np.clip((y - 250) / 170, 0, 1) ** 1.2, 0, 0.92)[..., None]
    low = np.clip((y - 90) / 200, 0, 1)[..., None]
    veil = c * 0.6 + (hexf('#3a1230') * (1 - low) + HAZE * low) * 0.4
    soft_ = np.stack([blur(b[..., k], 1) for k in range(3)], -1)
    b = b * 0.6 + soft_ * 0.4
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


def bar(c, pts, w=1.5):
    """A reinforcing bar bent through pts, its lit side towards the dusk."""
    y, x = grid(H, W)
    P = np.array(pts, dtype=float)
    t = np.linspace(0, len(P) - 1, 90)
    k = np.clip(t.astype(int), 0, len(P) - 2)
    f = (t - k)
    f = f * f * (3 - 2 * f) * 0.4 + f * 0.6
    q = P[k] * (1 - f)[:, None] + P[k + 1] * f[:, None]
    d = np.min([np.hypot(x - a, y - b) for a, b in q], 0)
    m = d < w
    c[m] = hexf('#140a14')
    lit = m & (~np.roll(m, 1 if P[:, 0].mean() > CX else -1, 1) | ~np.roll(m, 1, 0))
    c[lit] = hexf('#d06a48')


def stone(c, cx, cy, w, h, lean, rnd):
    """A lump of broken concrete: a lit top facet, a dark face, a side in half light."""
    y, x = grid(H, W)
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
    y, x = grid(H, W)
    for side, pts in ((-1, ((0, 414), (26, 411), (38, 423), (61, 420), (73, 436), (96, 439), (108, 452), (132, 455), (140, 470))),
                      (1, ((960, 408), (934, 412), (922, 426), (897, 424), (886, 441), (862, 446), (850, 461), (838, 470)))):
        pts = sorted(pts)
        prof = np.interp(x[0], [p[0] for p in pts], [p[1] for p in pts], left=999 if side > 0 else pts[0][1], right=999 if side < 0 else pts[-1][1])
        prof = prof + 1.5 * noise(1, W, 160, rnd, 2)[0]
        m = (y > prof) & (y < 486)
        g = noise(H, W, 60, rnd, 3)
        c[m] = ramp(np.clip(0.62 - (y - prof) / 70 + 0.14 * g, 0, 1), ('#0a0812', '#22141f', '#4a2a32'))[m]
        for k in (442, 460):  # the blocks' courses
            c[m & (np.abs(y - k - side * 0.02 * (x - CX)) < 0.6)] *= 0.55
        lit = m & (y < prof + 1.6)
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
    y, x = grid(H, W)
    pts = ((0, 484), (44, 480), (58, 491), (110, 488), (128, 497), (190, 494), (214, 499), (318, 498), (336, 492), (384, 490), (398, 499),
           (452, 503), (520, 502), (560, 498), (574, 491), (628, 493), (640, 500), (742, 503), (820, 499), (836, 489), (896, 486), (908, 477), (960, 474))
    prof = np.interp(x[0], [p[0] for p in pts], [p[1] for p in pts]) + 1.6 * noise(1, W, 120, rnd, 3)[0]
    m = y >= prof
    g = noise(H, W, 50, rnd, 3)
    c[m] = ramp(np.clip(0.55 - (y - prof) / 34 + 0.10 * g, 0, 1), ('#050409', '#110b16', '#2a1a26', '#4a2a32'))[m]
    lit = m & (y < prof + 1.3)
    glow = 0.35 + 0.45 * np.exp(-((x - CX) / 330) ** 2)
    k = (glow * lit)[..., None]
    c[:] = c * (1 - k) + hexf('#ff9a60') * k
    for cx, cy, w, h, lean in ((36, 474, 26, 12, -9), (150, 487, 17, 8, 12), (356, 487, 15, 7, -8), (410, 495, 9, 5, 14), (566, 493, 11, 6, -12),
                               (603, 488, 17, 8, 7), (866, 480, 22, 10, 8), (932, 468, 28, 13, -6), (822, 494, 10, 5, -10), (196, 492, 8, 4, -14),
                               (462, 505, 15, 8, 9), (490, 510, 11, 6, -10), (541, 505, 16, 9, -7)):
        stone(c, cx, cy, w, h, lean, rnd)
    bar(c, ((170, 492), (176, 476), (188, 468), (198, 470)))
    return m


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
    row = c[0].copy()  # selout wraps: feet past the bottom edge would outline the top one
    selout(c, body, 0.18)
    c[0] = row
    cover |= body
    return body, (X, Y)


def cast(c, bodies):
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
    the steel's flat, the edge lit by the dusk. They curve in towards his head, no longer away from it
    (the user, 2026-12-21: "la griffe du hunter doit être courbée dans l'autre sens"), the way the
    model's own blades lean from this camera."""
    y, x = grid(H, W)
    every = np.zeros((H, W), bool)
    for rx, ry in CLAWS:
        px, py = x0 + rx * s, y0 + ry * s
        t = (py - y) / 40
        u = x - px - 5 * t ** 2
        half = 2.3 * np.clip((1 - t) * 1.6, 0, 1)
        m = (t > -0.12) & (t < 0.97) & (np.abs(u) < half)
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
    head = (v < 0.135) & ~plate
    out[head] = np.clip(f[head] * np.array([1.25, 1.16, 1.03]), 0, 1)  # his face lifted, to read at half size
    out[plate] = np.stack([g * 0.55, g * 0.62 + r * 0.16, r * 1.1], -1)[plate]
    return out


def embers(c, cover, rnd):
    for _ in range(70):
        ex, ey = rnd.randrange(W), rnd.randrange(200, 470)
        if not cover[ey, ex]:
            k = rnd.uniform(0.3, 0.9)
            c[ey, ex] = c[ey, ex] * (1 - k) + hexf('#ffb060') * k


def cut(c, cover):
    """The canvas in PAL's colours, the heroes dithered less than the sky."""
    y, x = grid(H, W)
    pal = np.array([hexf('#' + p) for p in PAL]) * 255
    src = c * 255 + (B4[y.astype(int) & 3, x.astype(int) & 3] * np.where(cover, 5, 11))[..., None]
    d = np.stack([((src - p) ** 2 * np.array([0.9, 1.77, 0.33])).sum(-1) for p in pal])
    return Image.fromarray(pal[d.argmin(0)].round().astype(np.uint8))


def few(c, n, keep=('#4e3a48', '#6e5a62', '#92786f', '#b0937f')):
    """The canvas in n colours of its own, dithered: the scenery alone, shown dimmed. `keep`: the
    moon's greys, too few pixels for the median cut."""
    n -= len(keep)
    y, x = grid(H, W)
    q = Image.fromarray((c * 255 + 0.5).astype(np.uint8)).quantize(colors=n, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    pal = np.unique(np.vstack([np.array(q.getpalette()[:3 * n], dtype=float).reshape(-1, 3)] + [hexf(k)[None] * 255 for k in keep]).round(), axis=0)
    src = c * 255 + (B4[y.astype(int) & 3, x.astype(int) & 3] * 13)[..., None]
    d = np.stack([((src - p) ** 2 * np.array([0.9, 1.77, 0.33])).sum(-1) for p in pal])
    return Image.fromarray(pal[d.argmin(0)].astype(np.uint8))


def title(scenery=False):
    """The key art; `scenery`: its place alone, no hero, no Dictator, no shadow of theirs, everything
    else where the key art has it, so the opening screen fades into the menus' background (the user,
    2026-12-21: "un léger fond sur ce thème dans les écrans de menu")."""
    rnd = random.Random(21)
    c = sky(rnd)
    moon(c, 806, 118, 40, rnd)
    towers(c, rnd)
    wreck(c, rnd)
    if not scenery:
        dictator(c)
    ground(c, rnd)
    ruins(c, rnd)
    cover = np.zeros((H, W), bool)

    def mix(**k):
        return {s: col * w for s, (col, w) in k.items()}
    places = dict(hunter=(382, 468, 0.312), astro=(628, 470, 0.330), ninja=(256, 485, 0.350), xeno=(754, 495, 0.440), marine=(492, 562, 0.435))
    place = c.copy() if scenery else None  # the figures are still drawn, on c, for the embers they hide
    # Soles first: the shadows lie on the slab before any figure stands on it.
    shapes = []
    for n, (x, foot, s) in places.items():
        h = round(Image.open(os.path.join(REFS, f'title-art/cut/{n}_back.png')).height * s)
        _, _, m = figure(f'title-art/cut/{n}_back', h)
        body = np.zeros((H, W), bool)
        paste(np.zeros((H, W, 3)), body, np.zeros(m.shape + (3,)), m, round(x - m.shape[1] / 2), foot - h)
        shapes.append((body, foot))
    cast(c, shapes)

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
    d = np.hypot(x - mx - 279 * s, y - my - 250 * s)  # the rifle's tip, warm: it does not fire
    c += hexf('#ff7a30') * (0.35 * np.exp(-(d / 4) ** 2))[..., None]
    if scenery:
        c = place
    ledge(c, rnd)
    embers(c, cover, rnd)
    c *= (1 - 0.6 * np.clip((y - 500) / 26, 0, 1))[..., None]
    c = np.clip(c, 0, 1)
    return few(c, 32) if scenery else cut(c, cover)


def write(path, head, name, im):
    palette, pixels = coded(im)
    ts = head + "export const %s: ModePicture = [\n  '%s',\n  '%s',\n];\n" % (name, palette, pixels)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(ts)
    print(path, len(palette) // 6, 'colours', len(gzip.compress(ts.encode(), 9)), 'B gzip')


def export(folder):
    write(os.path.join(folder, 'art.ts'), """// Generated by scripts/art/title.py --export: the opening screen's key art, approved by the user on
// 2026-12-21, TITLE_W x TITLE_H pixels. A palette of #rrggbb colours, then one character a pixel, row
// by row from the top: the palette's colour at the character's place in MODE_KEYS (../mode-art).
import type { ModePicture } from '../mode-art';

export const TITLE_W = %d;
export const TITLE_H = %d;
""" % (W, H), 'TITLE', title())
    write(os.path.join(folder, 'backdrop.ts'), """// Generated by scripts/art/title.py --export: the key art's scenery alone, behind the menus (the user,
// 2026-12-21), TITLE_W x TITLE_H pixels, coded as TITLE (art.ts).
import type { ModePicture } from '../mode-art';

""", 'BACKDROP', title(scenery=True))


if __name__ == '__main__':
    if sys.argv[1:] == ['--export']:
        export(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'demo', 'title')))
    elif len(sys.argv) > 1:
        title().save(sys.argv[1])
    else:
        for name, scenery in (('title-v3', False), ('backdrop', True)):
            out = os.path.join(REFS, 'title-art', name + '.png')
            title(scenery).save(out)
            print(out)
