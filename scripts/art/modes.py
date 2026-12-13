"""The game modes' pictures on the title page (the user, 2026-12-13): one clear idea each.

Needs: pip install pillow, and the captures scene.py reads. Run from this folder: python modes.py
[preview.png], which writes demo/mode-art.ts, or the three pictures into the given file.
"""
import gzip
import importlib
import math
import os
import random
import sys

from scene import H, W, Scene, box, ell, poly, stroke
from PIL import Image

ANY = lambda r, g, b, u, v: True
RED = ['#2c0810', '#5e101a', '#981c24', '#cc3430', '#f0605a', '#ffb0a0']
BLUE = ['#081030', '#10245e', '#1a439c', '#2c6cd8', '#5ca0f4', '#b4dcff']
WHITE = ['#23262e', '#474c58', '#787e8a', '#acb0b6', '#dcdcd8', '#ffffff']
BLACK = ['#0a0a12', '#151620', '#262836', '#40465a']
SKIN = ['#3a1c14', '#6c3a24', '#a06440', '#d0946a', '#f0c090']
STEEL = ['#10141c', '#26303e', '#46566a', '#7488a0', '#b4c8d8']
HOT = ['#b8341a', '#ff7a20', '#ffd050', '#fffbe0']


def marine(armour):
    """How a marine's capture is inked, his plates along `armour`."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, HOT, 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, armour, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, STEEL, 0.2, 0.8),
        (ANY, BLACK, 0.02, 0.36),
    ]


def xeno(chitin, dome):
    return [
        (lambda r, g, b, u, v: r > 150 and g < 140, ['#58d040', '#c8ff80'], 0.2, 0.8),
        (lambda r, g, b, u, v: v < 0.2 and b < g * 1.12, dome, 0.05, 0.85),
        (ANY, chitin, 0.06, 0.66),
    ]


def towers(p, rnd, y, low, high, body, edge, lamp, share, wide=(10, 24)):
    """A row of towers standing on y, their windows lit here and there."""
    x = -4
    while x < W:
        w, h = rnd.randint(*wide), rnd.randint(low, high)
        p.fill(box(x, y - h, x + w, H), body)
        p.line([(x, y - h), (x + w, y - h)], edge)
        p.line([(x, y - h), (x, H)], edge)
        if rnd.random() < 0.4:
            p.line([(x + w // 2, y - h - 7), (x + w // 2, y - h)], body)
        for wy in range(y - h + 4, y + 30, 4):
            for wx in range(x + 3, x + w - 1, 3):
                if rnd.random() < share:
                    p.px(wx, wy, lamp)
                    p.px(wx, wy + 1, lamp)
        x += w + 1


def cloth(p, x, y, w, h, ramp, phase=0.0, sag=0.0, edge='#07060a'):
    """A flag flying to the left of its pole at x: folds run along it, lit on their crests."""
    at = {}
    for i in range(w):
        t = i / w
        lift = math.sin(t * 7.2 + phase) * 3.4 * min(1, t * 2.5) + sag * t * t * 10
        tall = h * (1 - 0.12 * t)
        light = 0.52 + 0.4 * math.cos(t * 7.2 + phase + 0.5) * min(1, 0.3 + t * 2)
        for j in range(int(tall)):
            at[(x - i, round(y + lift + j + (h - tall) / 2))] = (light - 0.16 * j / tall, t, j / tall)
    for (a, b) in at:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (a + dx, b + dy) not in at:
                p.px(a + dx, b + dy, edge)
    for q, (v, t, u) in at.items():
        p.px(*q, ramp[max(0, min(len(ramp) - 1, int(v * len(ramp))))])
    return at


def ctf():
    """Capture the flag: a red runner brings the great blue flag home, blue's crew at his heels."""
    p, rnd = Scene(), random.Random(7)
    p.grad(box(0, 0, W, 92), ['#1a1038', '#2e1650', '#54205e', '#8a2e60', '#c44a54', '#ee7a44', '#ffb050', '#ffd878'], (0, -6), (0, 88), 0.9)
    for _ in range(46):
        p.px(rnd.randrange(W), rnd.randrange(30), rnd.choice(['#ffffff', '#b090d8', '#7a5aa8']))
    # The sun, low behind the runner, cut by bars of cloud.
    sun = ell(98, 24, 168, 94)
    p.grad(sun, ['#fffbe0', '#fff0a8', '#ffdc70', '#ffbe50'], (0, 26), (0, 90), 0.8)
    for y, t in ((62, 1), (69, 2), (76, 2), (83, 3)):
        p.fill({q for q in sun if y <= q[1] < y + t}, '#f08a48')
    for x, y, w in ((14, 40, 40), (30, 43, 46), (176, 34, 44), (192, 37, 48), (70, 52, 24)):
        p.line([(x, y), (x + w, y)], '#ff9a60')
        p.line([(x + 6, y + 1), (x + w - 8, y + 1)], '#a83c58')
    towers(p, rnd, 92, 10, 34, '#7a2c58', '#a84460', '#ffc060', 0.10)
    towers(p, rnd, 104, 4, 30, '#3c1840', '#642850', '#ffcf6a', 0.16, (14, 30))

    # Blue's roof behind on the left, its empty pole in the light of its pad.
    p.fill(box(0, 92, 66, H), '#1c1028')
    p.fill(box(0, 92, 68, 94), '#7c4a6c')
    p.fill(box(0, 95, 68, 95), '#0e0816')
    for y in range(100, H, 7):
        for x in range(4, 62, 8):
            p.fill(box(x, y, x + 3, y + 3), '#ffb85a' if rnd.random() < 0.35 else '#32203e')
    p.glow(14, 80, 22, '#3a6cd0', 0.8)
    p.line([(14, 56), (14, 91)], '#d8e4f4')
    p.line([(15, 56), (15, 91)], '#6c7ca0')
    p.fill(box(6, 90, 23, 91), '#5cb4ff')
    p.fill(box(9, 89, 20, 89), '#c8f0ff')
    # The near roof he runs on, red's, with its lit parapet.
    roof = poly((82, 114), (W, 108), (W, H), (82, H))
    p.fill(roof, '#241430')
    p.line([(82, 114), (W, 108)], '#ffc890')
    p.line([(82, 115), (W, 109)], '#c86c58')
    p.line([(82, 116), (W, 110)], '#6c3450')
    p.line([(82, 117), (W, 111)], '#100818')
    p.line([(82, 114), (82, H)], '#6c3450')
    for k in range(4):
        x = 92 + k * 38
        p.fill(box(x, 122 - k, x + 20, 128 - k), '#120a1c')
        p.fill(box(x + 2, 124 - k, x + 18, 124 - k), '#3c2248')
        p.fill(box(x + 2, 126 - k, x + 18, 126 - k), '#3c2248')
    # Red's base: the pad, its column of light, its own flag at home.
    p.fill({q for q in box(198, 0, 230, 108) if (q[0] + q[1]) % 2 == 0 and (q[0] * 3 + q[1]) % 4 < 2}, '#ff6a58')
    p.glow(214, 104, 34, '#ff5044', 0.9, flat=0.5)
    p.fill(box(198, 107, 231, 110), '#ff4438')
    p.fill(box(202, 106, 227, 107), '#ffd0c0')
    p.line([(221, 44), (221, 106)], '#f4f4f4', 2)
    p.line([(222, 44), (222, 106)], '#8c8498')
    p.fill(box(219, 41, 223, 44), '#ffe080')
    home = cloth(p, 219, 47, 30, 22, ['#6c0c18', '#a81820', '#e02c2c', '#ff5444', '#ff9078'], 2.4)

    # The chase: two of blue's crew, firing as they run.
    blue = marine(BLUE)
    p.figure('mode-art/chaser1', 8, 45, 48, blue, rim='#ffc890')
    p.figure('mode-art/chaser2', 64, 74, 42, blue, rim='#ffc890')
    flash(p, 55, 56, 5)
    flash(p, 105, 82, 4)
    for x0, y0, x1, y1 in ((62, 55, 88, 51), (64, 60, 100, 66)):
        p.line([(x0, y0), (x1, y1)], '#ffe680')
        p.line([(x0 + 10, y0 + (y1 - y0) * 10 // (x1 - x0)), (x1, y1)], '#ffffff')

    # The runner, as big as the picture allows, the flag's pole on his shoulder.
    pole = [(150, 62), (126, 4)]
    p.line(pole, '#07060a', 4)
    flag = cloth(p, 128, 8, 74, 38, ['#10308c', '#1a50c4', '#2c7cf0', '#58a8ff', '#a8dcff'], 0.4, 0.3)
    # Its emblem: a white star in a ring, bent with the cloth.
    for i in range(22, 48):
        for j in range(38):
            dx, dy = i - 35, (j - 18) * 1.05
            r = (dx * dx + dy * dy) ** 0.5
            bolt = abs(dx) + abs(dy) < 5.6 or abs(dx) < 1.2 and abs(dy) < 9 or abs(dy) < 1.2 and abs(dx) < 9
            if 10.4 < r < 12.8 or bolt:
                t = i / 74
                lift = math.sin(t * 7.2 + 0.4) * 3.4 * min(1, t * 2.5) + 0.3 * t * t * 10
                p.px(128 - i, round(8 + lift + j + 38 * 0.06 * t), '#ffffff' if math.cos(t * 7.2 + 0.9) > -0.3 else '#b8d4f8')
    p.line(pole, '#c8ccd8', 2)
    p.line([(151, 62), (127, 4)], '#ffffff')
    p.fill(ell(123, 0, 129, 5), '#ffd860')
    body = p.figure('mode-art/runner', 112, 26, 88, marine(RED), rim='#ffd8a0', side=(-1, 0))
    for x, y, w in ((110, 52, 18), (104, 60, 26), (112, 68, 14)):  # the wind of his run
        p.line([(x, y), (x + w, y)], '#fff0c8')
    p.pxs([(156, 35), (157, 35), (158, 35)], '#3a1c14')  # his brow, his eye, his jaw set
    p.pxs([(157, 36)], '#ffffff')
    p.pxs([(158, 36)], '#1c1018')
    p.pxs([(156, 41), (157, 41), (158, 41)], '#3a1c14')
    for x, y in ((118, 112), (113, 109), (122, 110), (109, 113), (115, 106)):  # dust at his heel
        p.fill(ell(x, y, x + 3, y + 2), '#e8a878')
    return p


def flash(p, x, y, r):
    """A muzzle flash: a star, white at its heart."""
    for dx, dy, k in ((1, 0, 1.7), (-1, 0, 0.7), (0, 1, 1), (0, -1, 1), (0.7, 0.7, 0.8), (0.7, -0.7, 0.8)):
        p.line([(x, y), (round(x + dx * r * k), round(y + dy * r * k))], '#ff9a30', 2)
    p.fill(ell(x - r // 2, y - r // 2, x + r // 2, y + r // 2), '#ffe070')
    p.fill(ell(x - r // 4, y - r // 4, x + r // 4, y + r // 4), '#ffffff')


def survival():
    """Survival: a last stand, back to back in the lamplight, the hive closing in from every side."""
    p, rnd = Scene(), random.Random(13)
    # The hall, its far gate open on an acid haze.
    p.tone(box(0, 0, W, H), ['#030808', '#06120f', '#0b211a', '#133a28', '#1f5c34', '#3c8c40', '#7cc850'],
           lambda x, y: 1.16 - (((x - 120) / 124) ** 2 + ((y - 62) / 78) ** 2) ** 0.5, 0.9)
    for k, x in enumerate((4, 34, 60)):  # ribs of the hall, smaller towards the gate, a red lamp on each
        w, top = 9 - k * 2, 0
        for s in (x, W - 1 - x - w):
            p.fill(box(s, top, s + w, 100 - k * 5), '#050c0c')
            p.line([(s + (w if s < 120 else 0), 0), (s + (w if s < 120 else 0), 100 - k * 5)], '#1c4430')
            p.fill(box(s + 2, 26 + k * 5, s + w - 2, 30 + k * 4), '#ff3828')
            p.px(s + w // 2, 27 + k * 5, '#ffd0b0')
            p.glow(s + w // 2, 28 + k * 5, 11 - k * 2, '#a82420', 0.6)
    for x0, x1, y in ((0, 80, 0), (160, W, 0)):  # resin hanging from the roof
        for x in range(x0, x1, 3):
            p.line([(x, 0), (x + rnd.randint(-1, 1), rnd.randint(3, 15))], '#030808', 2)
    # The floor, a disc of lamplight on its plates.
    floor = poly((0, 112), (60, 92), (180, 92), (W, 112), (W, H), (0, H))
    p.tone(floor, ['#060d0e', '#0d191a', '#1a2c2a', '#30463c', '#587058', '#94a070'],
           lambda x, y: 0.95 - (((x - 120) / 104) ** 2 + ((y - 118) / 30) ** 2) ** 0.5, 0.9)
    for i in range(-7, 8):
        p.line([(120 + i * 9, 93), (120 + i * 26, H)], '#0a1414')
    for y in (97, 104, 114, 127):
        p.line([(0, y), (W, y)], '#0a1414')

    # The horde in the haze: black shapes against it, rank behind rank, one along the roof.
    far, mid = [(ANY, ['#1c5430'], 0, 1)], [(lambda r, g, b, u, v: v < 0.2 and min(r, g, b) > 120, ['#3c7c44'], 0, 1), (ANY, ['#071a12'], 0, 1)]
    for ref, x, fl in (('xeno1', 66, False), ('xeno2', 92, False), ('xeno0', 122, True), ('xeno1', 146, True)):
        p.figure('mode-art/' + ref, x, 48, 34, far, flip=fl, o=None)
    for ref, x, y, h, fl in (('xeno2', 34, 40, 54, False), ('xeno2', 164, 40, 54, True), ('xeno0', 62, 46, 48, False), ('xeno0', 136, 46, 48, True)):
        p.figure('mode-art/' + ref, x, y, h, mid, flip=fl, o=None)

    # The squad, back to back, lit by their own fire.
    rifle = lambda r, g, b, u, v: 0.1 < v < 0.235 and u > 0.5 and not (r > 200 and g < 170)
    armour = [(rifle, STEEL[:-1], 0.15, 1.1), (lambda r, g, b, u, v: v > 0.135 and min(r, g, b) > 150, WHITE, -0.2, 1.08)] + marine(WHITE[:-1])
    p.figure('mode-art/aim_f', 107, 46, 70, marine(WHITE), rim='#fff4c0', side=(0, -1))
    p.figure('mode-art/aim_r', 71, 54, 70, armour, flip=True, rim='#fff4c0', side=(0, -1))
    p.figure('mode-art/aim_r', 123, 54, 70, armour, rim='#fff4c0', side=(0, -1))
    for s, x in ((-1, 119), (1, 120)):  # the charge line along each rifle, the faces' brow, eye and jaw
        p.line([(x + s * 26, 67), (x + s * 43, 67)], '#ff8a30')
        p.line([(x + s * 30, 67), (x + s * 38, 67)], '#ffe080')
        p.pxs([(x + s * 15, 58), (x + s * 16, 58), (x + s * 17, 58), (x + s * 16, 62)], '#3a1c14')
        p.px(x + s * 16, 59, '#ffffff')
        p.px(x + s * 17, 59, '#1c1018')

    # The nearest of the hive, leaping in from both sides, acid light on their backs.
    chitin = ['#050810', '#0c1430', '#182654', '#2c4684', '#5478b8', '#a8ccf0']
    dome = ['#040606', '#0c1214', '#1c2826', '#40543e', '#8ca470', '#f4ffe0']
    p.figure('mode-art/xeno0', -52, 24, 110, xeno(chitin, dome), rim='#a0ff68', side=(0, -1))
    p.figure('mode-art/xeno1', 188, 22, 112, xeno(chitin, dome), flip=True, rim='#a0ff68', side=(0, -1))
    for s, x, y in ((1, 27, 38), (-1, 212, 35)):  # their jaws, open on two rows of teeth
        for j, row in enumerate(('ttttttt.', 'omtmtmto', 'ommmmmmo', '.otmtmto', '..jjjjj.', '...ooo..')):
            for i, ch in enumerate(row):
                if ch != '.':
                    p.px(x + s * i, y + j, {'t': '#f4f4e0', 'm': '#8c1420', 'o': '#030408', 'j': '#5c7060'}[ch])
        p.line([(x + s * 4, y + 6), (x + s * 4, y + 10)], '#b8ff80')
    # Fire into them: the flashes, the bolts, the acid it draws.
    for s, x, hit in ((-1, 68, 36), (1, 171, 203)):
        flash(p, x, 67, 6)
        p.line([(x + s * 8, 67), (hit, 64)], '#ffb040', 3)
        p.line([(x + s * 8, 67), (hit, 64)], '#fff8d0')
        for dx, dy, r in ((0, 0, 3), (-5, -5, 1), (4, -7, 1), (-7, 3, 1), (6, 5, 1), (1, -10, 0), (-3, 8, 1), (8, -2, 0), (-10, -2, 0)):
            p.fill(ell(hit + dx - r, 64 + dy - r, hit + dx + r, 64 + dy + r), '#90f040')
            p.px(hit + dx, 64 + dy, '#f0ffc0')
    flash(p, 119, 60, 6)
    for x, y, w in ((84, 126, 12), (150, 129, 16), (112, 130, 7)):  # acid eating the floor
        p.fill(ell(x, y, x + w, y + 3), '#2c7020')
        p.fill(ell(x + 1, y, x + w - 2, y + 2), '#80e838')
        p.line([(x + 3, y), (x + w // 2, y)], '#e0ffa0')
    return p


def skull(p, cx, cy):
    """The mode's sign: a skull 45 pixels wide, red light in its sockets."""
    bone = ['#6c5a58', '#a08c80', '#d4c4ac', '#f4ead0', '#ffffff']
    head = ell(cx - 22, cy - 26, cx + 22, cy + 13)
    jaw = poly((cx - 13, cy + 8), (cx + 13, cy + 8), (cx + 11, cy + 25), (cx - 11, cy + 25))
    cheek = poly((cx - 20, cy), (cx + 20, cy), (cx + 14, cy + 14), (cx - 14, cy + 14))
    m = head | jaw | cheek
    for k, c in ((4, '#07060a'), (2, '#ffffff'), (1, '#07060a')):
        p.fill({(x + dx, y + dy) for x, y in m for dx in range(-k, k + 1) for dy in range(-k, k + 1) if abs(dx) + abs(dy) <= k + 1}, c)
    p.tone(m, bone, lambda x, y: 1.08 - (((x - cx + 7) / 36) ** 2 + ((y - cy + 14) / 46) ** 2) ** 0.5, 0.5)
    for s in (-1, 1):
        socket = poly((cx + s * 4, cy + 1), (cx + s * 6, cy - 7), (cx + s * 16, cy - 9), (cx + s * 18, cy - 1), (cx + s * 13, cy + 5), (cx + s * 6, cy + 5))
        p.fill(socket, '#12060a')
        p.fill(ell(cx + s * 10 - 3, cy - 4, cx + s * 10 + 3, cy + 2), '#8c0c10')
        p.fill(ell(cx + s * 10 - 2, cy - 3, cx + s * 10 + 2, cy + 1), '#ff3020')
        p.fill(ell(cx + s * 10 - 1, cy - 2, cx + s * 10, cy - 1), '#ffd8a0')
        p.line([(cx + s * 4, cy - 8), (cx + s * 16, cy - 12)], '#a08c80', 2)  # the brow
        p.line([(cx + s * 17, cy + 8), (cx + s * 13, cy + 13)], '#6c5a58')
    p.fill(poly((cx, cy + 3), (cx - 3, cy + 10), (cx - 1, cy + 10), (cx, cy + 8), (cx + 1, cy + 10), (cx + 3, cy + 10)), '#12060a')
    p.line([(cx - 11, cy + 17), (cx + 11, cy + 17)], '#12060a')
    for x in range(cx - 10, cx + 11, 4):
        p.line([(x, cy + 13), (x, cy + 22)], '#12060a')
    p.line([(cx + 8, cy - 24), (cx + 5, cy - 18), (cx + 9, cy - 15)], '#6c5a58')  # a crack


def deathmatch():
    """Deathmatch: four fighters, a colour each, closing on one another round a skull: frags count."""
    p = Scene()
    up = lambda y: 126 - round(y * 12 / H)  # the slash between left and right
    grounds = (
        ['#24040a', '#50080f', '#8c121e', '#d02838', '#ff5c5c'],
        ['#1c0f02', '#4c2e04', '#8c5c08', '#d09a10', '#ffd838'],
        ['#040c2c', '#081c58', '#10388c', '#2468d0', '#58a4ff'],
        ['#03180a', '#083014', '#105c24', '#22a038', '#6cf068'],
    )
    for k, ground in enumerate(grounds):
        right, low = k % 2, k // 2
        q = {(x, y) for y in range(H) for x in range(W) if (x > up(y)) == bool(right) and (y > 67) == bool(low)}
        p.tone(q, ground, lambda x, y: 1.0 - math.hypot((x - 120) / 130, (y - 67) / 74) * 0.95, 0.9)
        for a in range(0, 360, 9):  # rays out of the middle
            r = math.radians(a + 2)
            p.fill({(x, y) for x, y in stroke([(120, 67), (round(120 + 160 * math.cos(r)), round(67 + 160 * math.sin(r)))]) if (x, y) in q and (x + y) % 2}, ground[1])
    # The fighters of the character screen's tiles, turned to the middle.
    for name, flip, y in (('marine', False, 4), ('hunter', True, 4), ('ninja', False, 71), ('xeno', True, 71)):
        im = importlib.import_module(name).draw(backdrop=False).im
        for j in range(64):
            for i in range(64):
                r, g, b, a = im.getpixel((i, j))
                if a:
                    p.a[W - 1 - i if flip else i, y + j] = (r, g, b)
    # Each strikes: the rifle's beam, the cannon's bolt, the acid.
    p.line([(62, 59), (112, 66)], '#c83a14', 5)
    p.line([(62, 59), (112, 66)], '#ffa030', 3)
    p.line([(62, 59), (112, 66)], '#fffbe0')
    p.line([(181, 27), (134, 56)], '#8c0c10', 4)
    p.line([(181, 27), (134, 56)], '#ff4030', 2)
    p.line([(180, 27), (134, 55)], '#ffe0c0')
    for x, y, r in ((170, 118, 2), (163, 112, 3), (154, 106, 2), (147, 99, 3), (166, 105, 1), (152, 114, 1), (140, 95, 2)):
        p.fill(ell(x - r - 1, y - r - 1, x + r + 1, y + r + 1), '#1c5c10')
        p.fill(ell(x - r, y - r, x + r, y + r), '#8cf040')
        p.px(x - 1, y - 1, '#f4ffd0')
    # The slashes that part them, white hot.
    for y in range(H):
        for dx, c in ((-2, '#07060a'), (2, '#07060a'), (-1, '#ffffff'), (0, '#ffffff'), (1, '#ffe8a0')):
            p.px(up(y) + dx, y, c)
    for x in range(W):
        for dy, c in ((-1, '#07060a'), (3, '#07060a'), (0, '#ffffff'), (1, '#ffffff'), (2, '#ffe8a0')):
            p.px(x, 67 + dy, c)
    p.glow(120, 68, 46, '#ffffff', 0.55)
    skull(p, 120, 68)
    return p


PICTURES = (('ctf', ctf), ('survival', survival), ('deathmatch', deathmatch))

# One character a pixel: printable ones that need no escape in a quoted string.
KEYS = ''.join(chr(c) for c in range(35, 127) if chr(c) not in "'\\")


def coded(im):
    """A picture as its palette and a character a pixel, its rarest colours merged into their nearest past KEYS' length."""
    seen = sorted(im.getcolors(W * H), reverse=True)
    kept = [c for _, c in seen[:len(KEYS)]]
    near = {c: min(range(len(kept)), key=lambda k: sum((a - b) ** 2 for a, b in zip(c, kept[k]))) for _, c in seen}
    a = im.load()
    return ''.join('%02x%02x%02x' % c for c in kept), ''.join(KEYS[near[a[x, y]]] for y in range(H) for x in range(W))


def export(path):
    ts = """// Generated by scripts/art/modes.py (the user, 2026-12-13): the game modes' pictures on the title page,
// ART_W x ART_H pixels. A palette of #rrggbb colours, then one character a pixel, row by row from the
// top: the palette's colour at the character's place in MODE_KEYS.
export const ART_W = %d;
export const ART_H = %d;
export const MODE_KEYS =
  '%s';
export type ModePicture = readonly [palette: string, pixels: string];
""" % (W, H, KEYS)
    for name, paint in PICTURES:
        palette, pixels = coded(paint().im)
        ts += "export const %s: ModePicture = [\n  '%s',\n  '%s',\n];\n" % (name.upper(), palette, pixels)
    with open(path, 'w') as f:
        f.write(ts)
    print('gzip', len(gzip.compress(ts.encode(), 9)))


if __name__ == '__main__':
    if len(sys.argv) > 1:
        out = Image.new('RGB', (W * 4, (H * 4 + 8) * 3))
        for i, (name, paint) in enumerate(PICTURES):
            out.paste(paint().im.resize((W * 4, H * 4), Image.NEAREST), (0, i * (H * 4 + 8)))
        out.save(sys.argv[1])
    else:
        export(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'demo', 'mode-art.ts'))
