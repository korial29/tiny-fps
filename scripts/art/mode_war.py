"""The title page's pictures of the two wars (the user, 2026-12-22): TACTICS and LANDING, exported by modes.py.

The figures are captures of the game's marine in ~/dev/tiny-fps-refs/mode-art/ (tac_*, land*), made by
tac_cap.mjs and tac_cut2.py beside them.
"""
import math
import os
import random

from mode_kit import ANY, BLACK, BLUE, HOT, RED, SKIN, STEEL, flash, marine
from scene import H, REFS, W, Scene, box, ell, poly, rgb
from PIL import Image


def shade(p, ref, x, y, h, dark, flip=False, slant=0.62, lay=0.34):
    """The shadow a figure throws on the ground, up to the right: its shape laid down, each pixel put
    through `dark` (the ground's ramp a few steps down)."""
    src = Image.open(os.path.join(REFS, ref + '.png'))
    w = round(src.width * h / src.height)
    a = src.getchannel('A').resize((w, h), Image.BOX).load()
    m = set()
    for j in range(h):
        for i in range(w):
            if a[w - 1 - i if flip else i, j] > 127:
                up = h - 1 - j
                qx, qy = round(x + i + up * slant), round(y + h - 2 - up * lay)
                m |= {(qx, qy), (qx + 1, qy)}
    for q in m:
        if 0 <= q[0] < W and 0 <= q[1] < H:
            p.px(*q, dark(p.a[q]))
    return m


def rock(p, x, y, r, ramp, dark):
    """A boulder on the sand, lit from the upper left, `r` its half width."""
    for q in ell(x - r + 3, y - r // 3, x + r + r // 2 + 2, y + r // 2 + 1):
        if 0 <= q[0] < W and 0 <= q[1] < H:
            p.px(*q, dark(p.a[q]))
    m = poly((x - r, y + r // 3), (x - r + 2, y - r // 3), (x - r // 3, y - r * 2 // 3), (x + r // 2, y - r // 2), (x + r, y + r // 4), (x + r // 2, y + r // 2), (x - r // 2, y + r // 2))
    p.fill({(a + dx, b + dy) for a, b in m for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}, '#1c1018')
    p.tone(m, ramp, lambda a, b: 0.6 - (a - x) / r * 0.32 - (b - y) / r * 0.62, 0.3)


def ribbon(p, pts, w0, w1, c):
    """A way on the ground along a smooth curve through `pts`, w0 to w1 wide, flattened by the view."""
    for k in range(121):
        t = k / 120
        a = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
        x, y = (sum(u * q[i] for u, q in zip(a, pts)) for i in (0, 1))
        r = (w0 + (w1 - w0) * t) / 2
        p.fill(ell(x - r, y - r * 0.66, x + r, y + r * 0.66), c)


def ring(p, x, y, r, c, light, back=True):
    """A selection ring on the ground round a fighter's feet; `back` its far half, else the near one."""
    disc = lambda k: ell(x - r - k, y - round((r + k) * 0.56), x + r + k, y + round((r + k) * 0.56))
    half = lambda m: {q for q in m if (q[1] < y) == back}
    p.fill(half(disc(1) - disc(-3)), '#14161c')
    p.fill(half(disc(0) - disc(-2)), c)
    p.fill(half(disc(0) - disc(-1)), light)


def rifle(x0, y0, x1, y1, t=0.05):
    """The rifle lies along a line of its capture, (x0, y0) to (x1, y1): steel, its charge line glowing."""
    on = lambda u, v: min(x0, x1) <= u <= max(x0, x1) and -t < v - y0 - (u - x0) * (y1 - y0) / (x1 - x0) < t
    return [(lambda r, g, b, u, v: on(u, v) and r > g * 1.5 and r > 110, ['#c8481c', '#ff9a30'], 0.2, 0.6),
            (lambda r, g, b, u, v: on(u, v), STEEL, 0.05, 0.62)]


def tactics():
    """Tactics (the user, 2026-12-22): the commander's view from above. His squad, ringed, the hero
    under his gold diamond, and one bold order on the ground, to the point red holds."""
    p = Scene()
    sand = ['#35253a', '#523a44', '#74544c', '#967254', '#b8925f', '#d2b077', '#e6cc96']
    step = {rgb(c): sand[max(0, i - 3)] for i, c in enumerate(sand)}
    dark = lambda c: step.get(c, '#2a1c2c')
    dune = lambda x, y: 0.07 * math.sin(x * 0.045 + y * 0.09) + 0.05 * math.sin(x * 0.02 - y * 0.13 + 2)
    p.tone(box(0, 0, W, H), sand, lambda x, y: 0.93 - (((x - 112) / 175) ** 2 + ((y - 66) / 112) ** 2) ** 0.5 * 0.62 + dune(x, y), 0.8)
    for x, y, r in ((222, 116, 11), (203, 125, 5), (75, 10, 7), (62, 16, 3)):
        rock(p, x, y, r, ['#3c2c3c', '#5c4850', '#86706a', '#b49c86', '#dcc8a4'], dark)

    # The point: a round slab, red's light in its rim, its letter over it on a mast.
    PX, PY, PR = 196, 58, 38
    slab = lambda k, d=0: ell(PX - PR - k, PY + d - round((PR + k) * 0.56), PX + PR + k, PY + d + round((PR + k) * 0.56))
    p.glow(PX, PY, 66, '#e84438', 0.85, flat=0.6)
    for d in range(6, 0, -1):
        p.fill(slab(0, d), '#1c1220')
    p.tone(slab(0), ['#38303e', '#52485a', '#706472', '#92868a'], lambda x, y: 0.66 - (x - PX) / 100 - (y - PY) / 90, 0.5)
    p.fill(slab(-1) - slab(-6), '#7c1018')
    p.fill(slab(-2) - slab(-5), '#ff4436')
    p.fill(slab(-3) - slab(-4), '#ffb8a0')
    p.fill(box(PX - 1, 24, PX + 1, PY), '#14161c')
    p.line([(PX, 24), (PX, PY - 1)], '#d8d4d0')
    p.fill(box(PX - 4, PY - 1, PX + 4, PY + 1), '#14161c')
    p.fill(box(PX - 3, PY - 1, PX + 3, PY), '#8c8490')
    plate = lambda k: box(PX - 9 - k, 5 - k, PX + 9 + k, 23 + k) - {(PX + a * (9 + k), b) for a in (-1, 1) for b in (5 - k, 23 + k)}
    p.fill(plate(2), '#14161c')
    p.fill(plate(1), '#ffb8a0')
    p.fill(plate(0), '#d82c28')
    p.fill(box(PX - 9, 17, PX + 9, 22), '#a81c24')
    for j, row in enumerate(('.111.', '11.11', '11.11', '11111', '11.11', '11.11')):
        for i, ch in enumerate(row):
            if ch == '1':
                p.fill(box(PX - 5 + i * 2, 8 + j * 2, PX - 4 + i * 2, 9 + j * 2), '#ffffff')

    red = [(lambda r, g, b, u, v: v < 0.16 and r > g * 1.12 and r < 190 and g > 45 and u > 0.3, SKIN, 0.02, 0.5)] + marine(RED)[1:2] + [
        (lambda r, g, b, u, v: r > 48 and r > g * 1.45 or min(r, g, b) > 170, RED, 0.06, 0.56),
        (lambda r, g, b, u, v: max(r, g, b) > 80, STEEL, 0.1, 0.7), (ANY, BLACK, 0.02, 0.36)]
    foes = (('mode-art/tac_redh', 200, 20, 48), ('mode-art/tac_red', 157, 26, 50))
    for ref, x, y, h in foes:
        shade(p, ref, x, y, h, lambda c: '#38303e')
        p.figure(ref, x, y, h, rifle(0, 0.43, 0.56, 0.12) + red, rim='#ffd8b0', side=(-1, 0), stable=True)

    blue = [(marine(BLUE)[0][0], SKIN, 0.2, 0.68), marine(BLUE)[1], (marine(BLUE)[2][0], BLUE, 0.16, 1.12)] + marine(BLUE)[3:]
    men = (  # capture, left, top, height, the ring's centre
        ('mode-art/tac_run1', 5, 3, 60, 22, 55),
        ('mode-art/tac_run2', 99, 11, 62, 119, 67),
        ('mode-art/tac_run3', 34, 66, 67, 59, 124),
    )
    for ref, x, y, h, rx, ry in men:
        ring(p, rx, ry, 21, '#e8f4ff', '#ffffff')
        shade(p, ref, x, y, h, dark)
    # The order, from the squad to the point.
    way = [(94, 119), (124, 126), (148, 116), (158, 96)]
    ribbon(p, [(x, y + 2) for x, y in way], 10, 10, '#14261a')
    ribbon(p, way, 9, 9, '#14261a')
    head = lambda k: poly((171, 77 - k), (175 + k, 99 + k), (161, 95 + k), (144 - k, 97 + k))
    p.fill({(x, y + d) for x, y in head(2) for d in (0, 1, 2)}, '#14261a')
    ribbon(p, way, 6, 6, '#58dc48')
    ribbon(p, [(x, y - 1) for x, y in way], 3, 3, '#b8ff98')
    p.fill(head(0), '#58dc48')
    p.fill(poly((169, 81), (162, 92), (149, 94)), '#b8ff98')

    for ref, x, y, h, rx, ry in men:
        ring(p, rx, ry, 21, '#e8f4ff', '#ffffff')
        ring(p, rx, ry, 21, '#e8f4ff', '#ffffff', False)
        p.figure(ref, x, y, h, rifle(0.5, 0.185, 1, 0.01) + blue, rim='#e8f4ff', side=(-1, 0), stable=True)
        w = round(h * {60: 0.833, 62: 0.954, 67: 0.901}[h])
        at = lambda u, v: (x + round(u * w), y + round(v * h))
        a, b = {60: ((0.47, 0.25), (0.49, 0.35)), 62: ((0.49, 0.25), (0.50, 0.33)), 67: ((0.49, 0.25), (0.505, 0.35))}[h]
        p.line([at(*a), at(*b)], '#1a439c')  # the fold of his elbow, between the arm and the forearm
        ex, ey = at({60: 0.40, 62: 0.42, 67: 0.41}[h], 0.075)  # his ear
        p.pxs([(ex, ey), (ex, ey + 1)], '#8a5034')
    # The hero's mark.
    for k, c in ((6, '#14161c'), (5, '#ffd23f'), (2, '#fff0a0')):
        p.fill({(116 + a, 5 + b) for a in range(-k, k + 1) for b in range(-k, k + 1) if abs(a) + abs(b) <= k}, c)
    return p


def landing():
    """The landing (the user, 2026-12-22): from inside the barge at dawn, the ramp just down, the
    squad runs out under the fire of the bunker over the beach. Seen from behind, their rifles up at
    its slit (the user's review, 2026-12-22: in profile they aimed at each other), each his stride."""
    p, rnd = Scene(), random.Random(6)
    p.grad(box(0, 0, W, 66), ['#1c3c54', '#2c5a6c', '#4c8084', '#84a894', '#c4cc9c', '#f4e4a4', '#fff8d0'], (0, -4), (0, 60), 0.9)
    for x, y, w in ((8, 12, 40), (20, 15, 46), (176, 9, 50), (190, 12, 44), (0, 27, 30), (206, 25, 34)):
        p.line([(x, y), (x + w, y)], '#c4cc9c')
        p.line([(x + 5, y + 1), (x + w - 7, y + 1)], '#2c5a6c')
    p.glow(196, 44, 66, '#f4e4a4', 0.75, flat=0.7)
    # The cliffs far off on both sides, the hill between them, the command post on its summit.
    for pts in (((0, 38), (14, 33), (30, 36), (44, 46), (58, 50), (66, 64), (0, 64)), ((W, 34), (222, 31), (206, 37), (196, 46), (184, 50), (174, 64), (W, 64))):
        p.fill(poly(*pts), '#4c6c70')
        p.line(pts[:-2], '#a8b890')
    hill = poly((34, 66), (50, 50), (58, 40), (70, 32), (92, 26), (112, 20), (146, 22), (160, 15), (178, 14), (190, 24), (204, 44), (222, 66))
    p.tone(hill, ['#241c2c', '#342a38', '#4a3e44', '#685850'], lambda x, y: (y - 22) / 60 + 0.12 * math.sin(x * 0.3 + y * 0.5), 0.7)
    # The bunker: its slab, its two horns of concrete, the long slit.
    p.fill(poly((66, 25), (76, 15), (148, 15), (158, 25), (162, 47), (62, 47)), '#0c0e14')
    p.tone(poly((68, 25), (77, 16), (147, 16), (156, 25)), ['#3c4448', '#586468', '#808c88'], lambda x, y: 1.0 - (y - 16) / 10, 0.4)
    p.line([(77, 16), (147, 16)], '#fff0b8')
    p.line([(68, 25), (77, 16)], '#d4d0a4')
    p.line([(147, 16), (156, 25)], '#d4d0a4')
    p.tone(box(68, 26, 156, 46), ['#1c2228', '#2a3238', '#3a4448'], lambda x, y: 0.9 - (y - 26) / 24, 0.5)
    p.fill(box(78, 29, 146, 37), '#07060a')
    p.fill(box(78, 38, 146, 39), '#586468')
    p.line([(78, 38), (146, 38)], '#a8a888')
    for s in (-1, 1):
        x = 112 + s * 40
        p.tone(poly((x - 7, 47), (x - 5, 26), (x, 21), (x + 5, 26), (x + 7, 47)), ['#1c2228', '#2a3238', '#3a4448', '#586468'], lambda a, b: 0.6 - s * (a - x) / 14 - (b - 26) / 50, 0.4)
        p.line([(x - 5, 26), (x, 21), (x + 5, 26)], '#d4d0a4')
    # The command post on the summit, its aerial.
    p.fill(box(161, 5, 178, 14), '#1c2228')
    p.fill(box(161, 5, 163, 14), '#586468')
    p.line([(159, 4), (180, 4)], '#fff0b8')
    p.line([(159, 5), (180, 5)], '#3a4448')
    p.fill(box(165, 8, 176, 9), '#07060a')
    p.line([(175, 0), (175, 3)], '#1c2228')
    # The beach, the surf, the sea.
    p.grad(box(0, 60, W, 70), ['#5c4a48', '#8c7460', '#c4a47c'], (0, 58), (0, 70), 0.8)
    for x, y in ((92, 62), (152, 63)):  # the obstacles on the sand
        p.line([(x - 4, y + 4), (x + 4, y - 4)], '#1c1a24', 2)
        p.line([(x - 4, y - 4), (x + 4, y + 4)], '#1c1a24', 2)
    p.grad(box(0, 70, W, 106), ['#5ca094', '#3c8488', '#246878', '#184c64'], (0, 68), (0, 100), 0.9)
    for y, n in ((70, 60), (71, 60), (73, 26), (76, 20), (80, 18), (85, 14), (90, 14), (94, 12)):
        for _ in range(n):
            x = rnd.randrange(50, 190)
            p.line([(x, y), (x + rnd.randint(2, 9), y)], '#ffffff' if y < 74 else rnd.choice(['#d8f0e0', '#9cd0c0']))

    # The barge: its deck, the ramp down in the water, its two sides.
    deck = poly((66, 103), (174, 103), (208, H), (32, H))
    p.tone(deck, ['#14161a', '#20242a', '#30363a', '#444c4c'], lambda x, y: 0.95 - (y - 103) / 44 - abs(x - 120) / 200, 0.5)
    ramp = poly((68, 95), (172, 95), (174, 104), (66, 104))
    p.tone(ramp, ['#30363a', '#444c4c', '#687068', '#a0a488'], lambda x, y: 0.95 - (y - 95) / 13 - abs(x - 120) / 160, 0.5)
    for y in (98, 101, 104, 109, 115, 123, 132):
        p.line([(71 - (y - 95) * 0.9, y), (169 + (y - 95) * 0.9, y)], '#0c0e12')
    for s in (-1, 1):
        m = lambda x: x if s < 0 else W - 1 - x
        side = poly((m(0), 34), (m(66), 66), (m(66), 104), (m(32), H), (m(0), H))
        p.tone(side, ['#10160f', '#1c2618', '#2c3a24', '#42522f'], lambda x, y: 0.1 + (66 - abs(x - 120) + 54) / 110 - (y - 60) / 150, 0.6)
        for x in (12, 28, 42, 54):  # its ribs
            t = 34 + x * 32 / 66
            p.line([(m(x), t), (m(x), 104 + (66 - x) * 31 / 34)], '#0a0e0a')
            p.line([(m(x + 1), t), (m(x + 1), 104 + (65 - x) * 31 / 34)], '#546840')
        p.line([(m(0), 34), (m(66), 66)], '#0a0e0a', 5)
        p.line([(m(0), 33), (m(66), 65)], '#6c7c4c', 2)
        p.line([(m(0), 32), (m(66), 64)], '#f4e4a4')
        p.line([(m(66), 66), (m(66), 104)], '#c4cc9c')
        p.line([(m(66), 66), (m(75), 96)], '#1c1a24')  # the ramp's cable

    # The bunker's fire: flashes in the slit, tracers past the men, a shell's column in the sea.
    for x, ends in ((100, ((28, 0), (92, 88))), (133, ((222, 2), (153, 91)))):
        for ex, ey in ends:
            p.line([(x, 33), (ex, ey)], '#ff7a20', 2)
            p.line([(x, 33), (ex, ey)], '#fff8d0')
        p.glow(x, 33, 15, '#ff9a30', 0.9)
        flash(p, x, 33, 6)

    for x, y in ((92, 88), (153, 91)):  # where they strike the water
        for dx, h in ((-3, 4), (-1, 9), (1, 7), (3, 3)):
            p.line([(x + dx, y - h), (x + dx, y)], '#ffffff' if dx < 2 else '#9cd0c0')
        p.line([(x - 5, y + 1), (x + 5, y + 1)], '#d8f0e0')

    navy = ['#0c1838', '#142a60', '#1f468c', '#3c74bc', '#8cb8e0']
    suit = ['#0a0e1c', '#161e34', '#28344e', '#465a78']
    men = lambda hi: [
        (lambda r, g, b, u, v: 0.165 < v < 0.2 and 0.35 < u < 0.62 and r > b * 1.2 and g > r * 0.5, SKIN, 0.2, 0.9),
        (lambda r, g, b, u, v: r > 60 and r > g * 1.3 or min(r, g, b) > 170, navy, 0.05, hi),
        (lambda r, g, b, u, v: max(r, g, b) > 80, STEEL, 0.1, 0.7), (ANY, suit, 0.02, 0.24)]
    # The first man, in the sea to his knees, the flashes' light on both his sides.
    sea = 90
    m = p.figure('mode-art/land8', 104, 40, 72, rifle(0.62, 0.2, 1, 0, 0.045) + men(0.5), rim='#fff0b8', side=(1, 0), clip=box(0, 0, W, sea), stable=True)
    p.fill({(x, y) for x, y in m if (x - 1, y) not in m and y < 80}, '#ffc070')
    p.fill(ell(98, sea - 3, 135, sea + 5) - ell(102, sea - 4, 131, sea + 2), '#9cd0c0')
    p.fill(ell(102, sea - 3, 131, sea + 2) - ell(105, sea - 5, 128, sea), '#ffffff')
    for x, y in ((102, -4), (105, -7), (130, -6), (132, -3), (127, -4), (99, -2)):
        p.fill(box(x, sea + y, x + 1, sea + y), '#ffffff')
    p.figure('mode-art/land6', 32, 32, 103, rifle(0.62, 0.2, 1, 0, 0.045) + men(0.7), rim='#fff0b8', side=(1, 0), stable=True)
    p.figure('mode-art/land7', 156, 35, 96, rifle(0.1, 0, 0.44, 0.17, 0.05) + men(0.55), rim='#fff0b8', side=(-1, 0), stable=True)
    # Their own fire, into the slit.
    for x, y, hit in ((83, 31, 91), (156, 34, 144)):
        p.line([(x, y), (hit, 32)], '#ffe070')
        flash(p, x, y, 4)
    return p
