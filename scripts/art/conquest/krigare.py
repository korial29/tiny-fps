"""The Krigare intro: the war band snatched whole, trophies and all. Their poles came down with them,
and their chief raises his claw at the throne. Laid out at 320 x 120 (Z() scales it).

Since the realistic pilot (the user, 2026-12-19) the game shows krigare_hd.py's picture, drawn on
this layout at 960 x 360; intro_krigare() here stays the 480 x 180 version to compare against or
fall back to, and its pole() and skull() draw that picture's trophies."""
import math
import random

from scene import Scene, box, ell, poly, rgb, stroke

from .arena import HALO, IH, IW, SANDY, arena, landing
from .kit import (ANY, GOLD, INK, IVORY, LIGHT, NIGHT, RASP, SAND, SILVER, Z, cast, outline, plates, rimlight, z)

RASP_TRIM = (INK, RASP[1], RASP[0], SILVER[4])
STEEL = {'k': INK, 'W': SILVER[3], 'w': SILVER[4], 'S': SILVER[2], 's': SILVER[1], 'H': LIGHT[5], 'r': RASP[4],
         'R': RASP[5], 'd': NIGHT[3], 'g': GOLD[3], 't': IVORY[4]}


def krigare():
    """How a hunter's capture is inked: his armour lacquered in the band's raspberry, his netted hide
    in the sand's browns, his dark cloth and locks in night, the claw's light raspberry."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 150 and b > r + 30, RASP[3:] + [LIGHT[5]], 0.4, 0.9),
        (lambda r, g, b, u, v: 0.3 * r + 0.59 * g + 0.11 * b < 34, [NIGHT[1], NIGHT[2], RASP[0], RASP[1]], 0.02, 0.13),
        (lambda r, g, b, u, v: r > b * 1.12 and r >= g * 0.9, SAND[1:], 0.08, 0.42),
        (ANY, RASP[1:], 0.1, 0.62),
    ]


def hunter(p, ref, x, y, h, flip=False):
    """A hunter traced, lit gold on top by the beam and raspberry on his far side."""
    body = p.figure('conquest-art/' + ref, x, y, h, krigare(), flip=flip, rim=LIGHT[4], side=(0, -1), stable=True, o=INK)
    rimlight(p, {q for q in body if q[1] > y + h * 0.15}, RASP[4], (1, 0) if not flip else (-1, 0))
    return body


def lacquer(p, *lames, light=0.6, spec=None, ridge=None):
    """A hunter's plate of shaped lames (layout points), lacquered raspberry, steel rivets on its
    trim, the lacquer's hard highlight on the side of the light."""
    return plates(p, [poly(*Z(*m)) for m in lames], lambda x: light, ridge=Z(*ridge) if ridge else None, ramp=RASP,
                  trim=RASP_TRIM, spec=spec)


def net(p, body):
    """The diamond mesh over a hunter's hide: darker cords across the sand-brown of his figure, a
    knot lit where they cross."""
    hide = {rgb(c) for c in SAND[2:]}
    on = [(x, y) for x, y in body if p.a[x, y] in hide]
    p.pxs([(x, y) for x, y in on if (x + y) % 5 == 0 or (x - y) % 5 == 0], SAND[1])
    p.pxs([(x, y) for x, y in on if (x + y) % 10 == 0 and (x - y) % 10 == 0], SAND[4])


def skull(p, x, y, kind):
    """A trophy: a man's skull (10 x 12), or a horned beast's (13 x 19, its horns curling back), at
    (x, y) its top left."""
    if kind == 'beast':
        horns = stroke([(x + 2, y + 7), (x - 3, y), (x - 2, y - 4), (x + 1, y - 6)], 2) | \
            stroke([(x + 11, y + 7), (x + 16, y), (x + 15, y - 4), (x + 12, y - 6)], 2)
        head = poly((x, y + 4), (x + 13, y + 4), (x + 11, y + 12), (x + 9, y + 18), (x + 4, y + 18), (x + 2, y + 12))
        outline(p, horns | head)
        p.tone(horns, IVORY, lambda i, j: 0.75 - (j - y) / 20, 0.3)
        p.pxs([q for q in horns if (q[0] + q[1]) % 3 == 0], IVORY[2])  # the horns' rings
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 20 - (i - x) / 40, 0.3)
        for ex in (x + 3, x + 8):  # the sockets, deep
            p.fill(ell(ex, y + 6, ex + 2, y + 9), INK)
            p.px(ex + 1, y + 9, IVORY[1])
        p.pxs([(x + 5, y + 14), (x + 7, y + 14), (x + 6, y + 15)], INK)
        p.pxs([(x + 5, y + 17), (x + 7, y + 17)], IVORY[1])
        p.pxs([(x + 6, y + 5), (x + 5, y + 5)], IVORY[5])
    else:
        head = ell(x, y, x + 9, y + 8) | box(x + 2, y + 7, x + 7, y + 11)
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 13 - (i - x) / 30, 0.3)
        for ex in (x + 1, x + 5):
            p.fill(box(ex, y + 4, ex + 2, y + 6), INK)
        p.pxs([(x + 4, y + 8), (x + 5, y + 8)], INK)
        p.pxs([(x + 3, y + 11), (x + 5, y + 11), (x + 7, y + 11)], IVORY[1])
        p.pxs([(x + 2, y + 1), (x + 3, y + 1), (x + 2, y + 2)], IVORY[5])
        outline(p, head)


def pole(p, foot, top, rnd, hang):
    """A trophy pole, landed askew: a shaft with a crossbar, skulls and strips of raspberry hide on it."""
    (fx, fy), (tx, ty) = foot, top
    p.line([foot, top], INK, 6)
    p.line([foot, top], SAND[2], 4)
    p.line([(fx - 1, fy), (tx - 1, ty)], SAND[3])
    p.line([(fx + 1, fy), (tx + 1, ty)], SAND[1])
    bx, by = tx + (fx - tx) // 5, ty + (fy - ty) // 5
    p.line([(bx - 14, by + 1), (bx + 14, by - 1)], INK, 4)
    p.line([(bx - 14, by + 1), (bx + 14, by - 1)], SAND[3], 2)
    p.line([(bx - 14, by), (bx + 14, by - 2)], SAND[4])
    for k, kind in enumerate(hang[1:]):
        hx = bx - 12 + k * 24 // max(1, len(hang) - 2)
        p.line([(hx, by), (hx, by + 4)], SAND[1])
        if kind == 'hide':
            strip = stroke([(hx, by + 1), (hx + rnd.randint(-2, 2), by + 18)], 3)
            p.tone(strip, RASP, lambda x, y: 0.85 - (y - by) / 30, 0.3)
            outline(p, strip)
        else:
            skull(p, hx - 4, by + 4, kind)
    skull(p, tx - 6, ty - 18 if hang[0] == 'beast' else ty - 11, hang[0])
    for _ in range(3):  # copper rings round the shaft
        t = rnd.uniform(0.35, 0.8)
        cx, cy = round(tx + (fx - tx) * t), round(ty + (fy - ty) * t)
        p.pxs([(cx - 2, cy), (cx - 1, cy), (cx, cy), (cx + 1, cy), (cx + 2, cy)], GOLD[2])
        p.pxs([(cx - 1, cy - 1), (cx, cy - 1)], GOLD[3])
        p.pxs([(cx - 2, cy + 1), (cx + 2, cy + 1)], GOLD[0])


def claw(p, elbow, wrist, fist):
    """The chief's raised arm and its wrist blades: a lacquered bracer from elbow to wrist, the
    gauntleted fist, and three straight steel blades in parallel, set along the bracer and running
    on past the knuckles, each with its bright edge and a glint."""
    (ex, ey), (wx, wy), (fx, fy) = elbow, wrist, fist
    length = math.hypot(fx - ex, fy - ey)
    dx, dy = (fx - ex) / length, (fy - ey) / length
    nx, ny = -dy, dx
    bracer = stroke([elbow, wrist], 10)
    p.tone(bracer, RASP, lambda x, y: 0.95 - math.hypot(x - wx, y - wy) / 30 - (x - wx) / 40, 0.3)
    p.line([(ex - 4, ey - 1), (wx - 4, wy)], RASP[5])  # the bracer's lit edge
    for t in (0.3, 0.7):  # its straps
        sx, sy = ex + (wx - ex) * t, ey + (wy - ey) * t
        p.line([(round(sx - nx * 5), round(sy - ny * 5)), (round(sx + nx * 5), round(sy + ny * 5))], RASP[1])
    outline(p, bracer)
    blades = []
    for off in (-5, 0, 5):
        root = (round(wx + nx * off), round(wy + ny * off))
        tip = (round(fx + nx * off + dx * 28), round(fy + ny * off + dy * 28))
        blades.append((root, tip))
    for root, tip in blades:
        p.line([root, tip], INK, 5)
    for root, tip in blades:
        p.line([root, tip], SILVER[2], 3)
        p.line([(root[0] - 1, root[1]), (tip[0] - 1, tip[1])], SILVER[4])  # the edge in the light
        p.line([(root[0] + 1, root[1]), (tip[0] + 1, tip[1])], SILVER[1])
        mx, my = round(tip[0] - dx * 9), round(tip[1] - dy * 9)
        p.pxs([(mx - 1, my), (mx - 1, my + 1)], LIGHT[5])  # the polish's glint
        p.px(*tip, RASP[4])
    # The gauntleted fist over the blades' roots, so they run out from under its knuckles.
    hand = ell(fx - 5, fy - 4, fx + 5, fy + 5)
    p.tone(hand, RASP, lambda x, y: 0.95 - (y - fy + 5) / 16 - (x - fx + 6) / 30, 0.3)
    for k in (-3, 0, 3):  # the knuckle plates and the blades' rivets
        p.pxs([(fx + k, fy - 3), (fx + k + 1, fy - 3)], RASP[5])
        p.px(fx + k, fy - 2, RASP[1])
        p.px(fx + k, fy + 2, SILVER[4])
    outline(p, hand, keep=bracer)


MASK = '''
......kkkkkkkkk......
....kkWWWWwWWSSkk....
...kWWWHWWwWWSSSSk...
..kWWWWWWWwWWWSSSSk..
..kWWWWWWWwWWWSSSSk..
.kWWWWWWWWwWWWWSSSSk.
.kWkkkkWWWwWWWkkkkSk.
.kkrrrRkkkwkkkRrrrkk.
.kSWWWWWWWwWWWWWSSSk.
dkSSWWWWWWwWWWWWSSSkd
dgkSSWWWWWwWWWWSSSkgd
dd.kSSWWWkwkWWWSSk.dd
gd.kSSkkkkwkkkkSSk.dg
dd..kSttSkkkSttSk..dd
dd..kS.tS...St.Sk..dd
gd...kk.k...k.kk...dg
dd.................dd
d...................d
g...................g
d...................d
'''
FRONT_MASK = '''
...kkkkkkk...
.kkWWWwWSSkk.
.kWHWWwWWSSk.
kWWWWWwWWWSSk
kWkkkWwWkkkSk
kkrrRkwkRrrkk
kSWWWWwWWWSSk
dkSSWWwWWSSkd
gdkSkkwkkSkdg
d.kStkkkStk.d
g..kk...kk..g
d...........d
'''
SIDE_MASK = '''
.kkkkkkk.....
kSWWWWWWkk...
kSSWWWHWWWk..
kSSSWWWWWWWk.
dkSSSkkkrRWWk
dkSSSWWWWWWWk
gdkSSSWWWWWk.
ddkSSSttStk..
d..kkkkkkk...
g............
d............
'''


def small_mask(p, body, art):
    """A hunter's mask at the top of his figure: the capture's is a blur at this size."""
    top = min(y for x, y in body)
    xs = [x for x, y in body if y <= top + 7]
    width = len(art.strip().split('\n')[0])
    p.rows((min(xs) + max(xs) + 1) // 2 - width // 2, top, art, STEEL)


def intro_krigare():
    p, rnd = Scene(IW, IH), random.Random(17)
    arena(p, rnd, ((104, 100), (368, 168)), banners=(208, 280))
    landing(p, 368, 156, 68, rnd)
    # The chief's ring under his boots, not at his shins: his feet reach the frame's bottom row, and a
    # ring above them read as if he stood in front of it (review, 2026-12-19).
    landing(p, 104, 174, 44, rnd)
    # The band behind, in the wide beam with its trophy poles, smaller for the distance. Every pole
    # stands behind the two hunters: the middle one drawn over them crossed both chests with its
    # crossbar (review, 2026-12-19).
    pole(p, (312, 156), (320, 72), rnd, ['beast', 'hide', 'man'])
    pole(p, (372, 164), (364, 88), rnd, ['man', 'man', 'hide'])
    side = hunter(p, 'hunter_side', 328, 76, 80, flip=True)
    small_mask(p, side, SIDE_MASK)
    pole(p, (428, 158), (416, 68), rnd, ['man', 'hide', 'beast'])
    front = hunter(p, 'hunter_front', 380, 74, 84)
    small_mask(p, front, FRONT_MASK)
    net(p, side | front)
    # A pole that came down on its side on the sand between them and their chief, a skull rolled off it.
    p.line([(196, 165), (272, 151)], INK, 6)
    p.line([(196, 165), (272, 151)], SAND[2], 4)
    p.line([(196, 163), (272, 149)], SAND[3])
    skull(p, 274, 141, 'beast')
    skull(p, 232, 160, 'man')
    # The chief, foreground, his claw raised at the throne.
    chief = hunter(p, 'hunter_claw', 70, 32, 147, flip=True)
    net(p, chief)
    lacquer(p, ((53, 46), (59, 44), (63, 47), (62, 51), (54, 51)), ((54, 52), (62, 52), (61, 55), (55, 55)), light=0.5)
    lacquer(p, ((76, 34), (81, 32), (86, 35), (87, 40), (82, 39), (76, 38)), ((77, 39), (82, 40), (87, 41), (86, 45), (78, 43)),
            light=0.8, spec=-1)
    belt = chief & box(*Z((59, 67))[0], *Z((80, 70))[0])
    for k, c in enumerate((SILVER[4], SILVER[3], SILVER[2], SILVER[1], INK)):
        p.pxs([q for q in belt if q[1] == z(67) + k], c)
    p.fill(box(102, 100, 107, 104), GOLD[3])  # the buckle
    p.pxs([(104, 102), (105, 102)], GOLD[1])
    p.px(103, 101, LIGHT[5])
    lacquer(p, ((66, 71), (74, 71), (73, 83), (70, 87), (67, 83)), light=0.7, ridge=[(70, 72), (70, 85)], spec=-1)
    lacquer(p, ((58, 92), (66, 91), (67, 96), (59, 97)), ((59, 98), (67, 97), (67, 112), (60, 112)), light=0.6, spec=-1)
    lacquer(p, ((72, 93), (80, 93), (80, 98), (72, 98)), ((72, 99), (80, 99), (80, 113), (73, 113)), light=0.8, spec=-1)
    claw(p, (122, 58), (112, 44), (107, 37))
    p.rows(93, 49, MASK, STEEL)
    bodies = chief | side | front
    for body in (chief, side, front):
        cast(p, body, max(y for x, y in body), *HALO, SANDY, skip=bodies)
    return p
