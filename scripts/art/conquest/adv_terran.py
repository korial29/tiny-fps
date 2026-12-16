"""The Terran advisor: a veteran marine officer on his ship's bridge, scarred, grey crew cut, in
cobalt dress armour, both hands on the war table where the planet turns as a hologram."""
import math

import numpy as np

from scene import Scene, box, ell, poly, stroke

from .advisor import SKIN7, brows, eyes, hair, head, model, reduce
from .kit import COBALT, GOLD, ICE, INK, NIGHT, SAND, SILVER
from .relief import Material, Relief

IW, IH = 480, 180
GLOBE = (150, 84, 40)  # the hologram's centre and radius
HOLO = ['#0a2a6a', '#1c54c8', '#3a8cff', '#7cc8ff', '#d4f0ff']
NAVY = ['#050a24', '#0a1650', '#14288a', '#2440c8', '#4a6cff', '#a8b8ff']
WALL = ['#05070f', '#0a0e1c', '#111a2e', '#1a2742', '#25385a']


def bridge(p):
    """The bridge behind him: a long viewport on space and the planet's dawn rim, ribbed walls,
    consoles' lights."""
    p.fill(box(0, 0, IW - 1, IH - 1), WALL[1])
    port = poly((14, 14), (300, 8), (300, 104), (14, 98))
    p.fill(port, '#03030a')
    for k in range(140):  # the stars
        x, y = (k * 97) % 300 + 14, (k * 61) % 96 + 8
        if (x, y) in port:
            p.px(x, y, SILVER[2 + (k % 3 == 0) + (k % 11 == 0)])
    planet = ell(-120, 70, 330, 330)
    p.tone({q for q in planet if q in port}, ['#120a14', '#2a1418', '#4e2a20'] + SAND[3:5],
           lambda x, y: 1.25 - math.hypot(x - 105, y - 200) / 135 + (x - 300) / 900, 0.5)
    rim = {(x, y) for x, y in planet if (x, y - 1) not in planet and (x, y) in port}
    p.pxs(rim, SAND[5])
    p.pxs([(x, y + 1) for x, y in rim], '#ffb070')
    for x0 in (14, 110, 205, 300):  # the viewport's ribs
        rib = poly((x0 - 5, 8), (x0 + 5, 8), (x0 + 4, 106), (x0 - 4, 106))
        p.tone(rib, WALL, lambda x, y, x0=x0: 0.55 - abs(x - x0) / 14 + (y < 60) * 0.1, 0.3)
        p.pxs([(x0 - 1, y) for y in range(10, 104)], WALL[4])
    sill = box(0, 100, IW - 1, 112)
    p.tone(sill, WALL, lambda x, y: 0.7 - (y - 100) / 18, 0.2)
    p.line([(0, 100), (IW - 1, 100)], COBALT[2])
    # The wall on the right: panels, a door's frame, screens.
    for x0 in range(304, IW, 44):
        panel = box(x0 + 2, 6, x0 + 40, 98)
        p.tone(panel, WALL, lambda x, y, x0=x0: 0.45 + (x - x0) / 160 - y / 400, 0.3)
        p.line([(x0 + 2, 6), (x0 + 2, 98)], WALL[0])
        p.line([(x0 + 3, 6), (x0 + 3, 98)], WALL[3])
        for k in range(3):
            y = 20 + k * 26 + (x0 % 3) * 4
            p.fill(box(x0 + 10, y, x0 + 30, y + 3), COBALT[1])
            p.pxs([(x0 + 10 + j, y + 1) for j in range(0, 18, 3)], COBALT[3 + (k + x0) % 2])
    for x in range(0, IW, 9):  # the strip lights along the sill
        p.px(x, 104, COBALT[4] if x % 27 else ICE[4])


def table(p):
    """The war table: a slanted steel top with a lit edge, the projector set in it under the globe."""
    top = poly((0, 128), (IW - 1, 128), (IW - 1, 166), (0, 166))
    p.tone(top, ['#0a0e18', '#121a2a', '#1c2a40', '#2a3c58'], lambda x, y: 0.7 - math.hypot(x - GLOBE[0], y - 140) / 260, 0.4)
    for x in range(0, IW, 24):  # the table's grid
        p.line([(x, 129), (x + (x - 240) // 10, 165)], '#16233a')
    p.line([(0, 128), (IW - 1, 128)], COBALT[3])
    p.line([(0, 129), (IW - 1, 129)], COBALT[1])
    front = box(0, 167, IW - 1, IH - 1)
    p.tone(front, WALL, lambda x, y: 0.35 - (y - 167) / 30, 0.3)
    p.line([(0, 166), (IW - 1, 166)], SILVER[2])
    p.line([(0, 167), (IW - 1, 167)], INK)
    gx = GLOBE[0]
    pad = ell(gx - 22, 138, gx + 22, 150)
    p.tone(pad, SILVER, lambda x, y: 0.75 - (y - 138) / 20, 0.3)
    p.fill(ell(gx - 15, 141, gx + 15, 147), HOLO[1])
    p.fill(ell(gx - 9, 142, gx + 9, 146), HOLO[3])


def hologram(p):
    """The planet as light: a dithered beam up from the projector, the globe's lit half, its
    meridians and the territories' borders, scan lines."""
    gx, gy, R = GLOBE
    cone = poly((gx - 12, 144), (gx + 12, 144), (gx + R * 0.8, gy + 10), (gx - R * 0.8, gy + 10))
    p.pxs([(x, y) for x, y in cone if (x + 2 * y) % 4 == 0], HOLO[1])
    p.pxs([(x, y) for x, y in cone if (x + 2 * y) % 8 == 0 and abs(x - gx) < 6], HOLO[3])
    for y in range(gy - R, gy + R + 1):
        for x in range(gx - R, gx + R + 1):
            d = math.hypot(x - gx, y - gy) / R
            if d > 1:
                continue
            zz = math.sqrt(1 - d * d)
            lon = math.atan2(x - gx, zz * R) + 0.6
            lat = math.asin(max(-1, min(1, (y - gy) / R)))
            land = math.sin(lon * 3) * math.cos(lat * 2.4) + 0.6 * math.sin(lon * 5 + lat * 4) > 0.35
            edge = d > 0.93
            grid = abs(math.sin(lon * 6)) < 0.09 or abs(math.sin(lat * 6)) < 0.08
            scan = y % 3 == 0
            if edge:
                c = HOLO[4] if d > 0.97 else HOLO[3]
            elif land:
                border = abs(math.sin(lon * 3 + lat * 2)) < 0.12
                c = HOLO[4] if border else (HOLO[3] if not scan else HOLO[2])
            elif grid:
                c = HOLO[2]
            elif (x + y) % 2 == 0 and not scan:
                c = HOLO[1]
            else:
                continue
            p.px(x, y, c)
    for k, (a, b) in enumerate(((0.4, -0.3), (-0.5, 0.25), (0.15, 0.55))):  # the territories' markers
        x, y = round(gx + a * R), round(gy + b * R)
        mark = '#ff7a3a' if k == 0 else HOLO[4]
        p.pxs([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], mark)
        p.px(x, y, '#ffffff')
        p.line([(x, y), (x + 10, y - 8), (x + 22, y - 8)], HOLO[3])


CX, CY, HW, HH = 330, 38, 42, 52  # his head: centre, width, height
TURN = -0.12


def hand(r, wrist, side, skin, plate):
    """A hand laid flat on the table: the gauntlet's cuff, the back of the hand, four fingers spread
    a little towards us, the thumb along the inside."""
    wx, wy = wrist
    r.limb([(wx, wy - 6), (wx - side, wy + 1)], [8.5, 8], plate)
    back = r.slab(poly((wx - 7, wy), (wx + 7, wy), (wx + 8, wy + 8), (wx - 7, wy + 8)), skin, hgt=5, bevel=2, bulge=2)
    r.bump(wx, wy + 4, 5, 2, 1.0, back)
    for k in range(4):
        fx = wx + (k - 1.5) * 3.6
        r.limb([(fx, wy + 8), (fx - side * (k - 1.5) * 0.6, wy + 14), (fx - side * (k - 1.5) * 0.9, wy + 17 - abs(k - 1.5))],
               [2.0, 1.8, 1.5], skin, flat=0.8)
    tx = wx - side * 8
    r.limb([(wx - side * 5, wy + 3), (tx, wy + 9), (tx - side * 1, wy + 13)], [2.6, 2.2, 1.8], skin, flat=0.8)


def officer(p):
    r = Relief(IW, IH)
    skin = Material(SKIN7, gloss=0.18, shine=10, amb=0.2, rough=0.012)
    plate = Material(NAVY, gloss=0.8, shine=28, amb=0.08, glow=HOLO[1:], deep=COBALT[0])
    trim = Material(GOLD, gloss=0.7, shine=24, amb=0.2)
    suit = Material(['#06070e', '#0e1220', '#1a2236', '#28344e'], gloss=0.1, amb=0.15, rough=0.04,
                    grain=lambda x, y: 0.06 * ((x + y) % 3 == 0) - 0.03, glow=['#0e1a3a', '#1c3470', '#2c5aa8'])
    cx = CX
    # Arms first (behind the chest's sides), then the chest, the pauldrons over them, the head last.
    for side in (-1, 1):
        sh, el, wr = (cx + side * 44, 92), (cx + side * 60, 124), (cx + side * 46, 142)
        r.limb([sh, el], [13, 10.5], suit)
        r.limb([(sh[0] + side * 3, sh[1] + 12), (el[0], el[1] - 7)], [12, 10], plate)  # the rerebrace
        r.limb([el, wr], [10, 8.5], plate)  # the vambrace
        r.dome(el[0] + side * 1, el[1], 8.5, 7.5, 9, plate)  # the couter
        hand(r, wr, side, skin, plate)
    r.limb([(cx, 56), (cx, 78)], [13, 15], skin)  # the neck
    r.bump(cx - 4, 70, 2, 7, 1.2, r.layer == r.n, angle=0.4)  # its tendon
    r.slab(poly((cx - 12, 66), (cx + 12, 66), (cx + 46, 82), (cx + 46, 94), (cx - 46, 94), (cx - 46, 82)), suit, hgt=8, bevel=4, bulge=6)
    chest = r.slab(poly((cx - 36, 84), (cx - 18, 78), (cx + 18, 78), (cx + 36, 84), (cx + 42, 128), (cx - 42, 128)),
                   plate, hgt=12, bevel=4, bulge=18)
    r.bump(cx, 104, 3, 24, 2.0, chest)  # the breastplate's keel
    for side in (-1, 1):
        r.bump(cx + side * 18, 97, 15, 10, 4, chest)  # the pectorals under the plate
    r.slab(poly((cx - 13, 60), (cx + 13, 60), (cx + 15, 72), (cx - 15, 72)), suit, hgt=13, bevel=2, bulge=4)  # the suit's collar
    r.slab(poly((cx - 20, 72), (cx - 13, 68), (cx + 13, 68), (cx + 20, 72), (cx + 18, 82), (cx - 18, 82)),
           plate, hgt=15, bevel=2, bulge=3)  # the gorget
    for side in (-1, 1):  # the pauldrons: a ridged cap over two lames that flare down the arm
        x0 = cx + side * 46
        for k in (2, 1):
            dy = k * 8
            r.slab(poly((x0 - side * 6, 94 + dy), (x0 + side * 8, 92 + dy), (x0 + side * 22, 98 + dy), (x0 + side * 24, 106 + dy),
                        (x0 + side * 8, 102 + dy), (x0 - side * 6, 102 + dy)), plate, hgt=20 - k * 2, bevel=2, bulge=2)
        cap = poly((x0 - side * 16, 86), (x0 - side * 6, 79), (x0 + side * 8, 78), (x0 + side * 19, 84), (x0 + side * 24, 96),
                   (x0 + side * 23, 104), (x0 + side * 8, 99), (x0 - side * 10, 98))
        m = r.slab(cap, plate, hgt=22, bevel=2, bulge=4, axis=x0 + side * 4)
        r.bump(x0 + side * 4, 82, 3, 12, 2.5, m, angle=side * 1.1)  # the cap's ridge
    for side in (-1, 1):
        r.dome(cx + side * (HW / 2 + 2.5), CY + 3, 3, 6, 5, skin)  # the ears
    head(r, cx, CY, HW, HH, skin, turn=TURN, jaw=0.96, flat=0.1)
    r.draw(p, key=(-0.65, -0.7, 0.32), expo=0.95, second=((-0.9, 0.1, 0.45), lambda x, y: max(0, 1 - abs(x - GLOBE[0]) / 260)))


def details(p):
    cx, cy, u, v = CX, CY, HW / 30, HH / 38
    f = round(cx + TURN * HW / 2 * 0.25)  # the face's middle line, as head() puts it
    ey, by, my = round(cy - 0.6 * v), round(cy - 5 * v), round(cy + 13.6 * v)
    gap = round(13.2 * u)
    # The crew cut: grey stubble over the top and the sides, dark at its roots.
    top = ell(cx - HW // 2 - 1, cy - HH // 2 - 1, cx + HW // 2 + 1, cy + HH // 2)
    hairline = {(x, y) for x, y in top if y < by - 5 + abs(x - cx) * 0.3 and y < cy - 1}
    hair(p, hairline, ['#1c1c24', '#34343e', '#55555f', '#7c7c86', '#a4a4ac'], 0.35, gain=1.1)
    p.pxs([(x, y) for x, y in hairline if (x, y + 1) not in hairline and (x + y) % 2], SKIN7[2])
    model(p, f, cy, HW, HH, SKIN7)
    brows(p, f, by + 1, gap, '#3a3a44', frown=1)
    brows(p, f, by, gap, '#7c7c86', frown=1)
    eyes(p, f, ey, gap, '#5c7a8c', w=7, look=-1)
    for side in (-1, 1):  # the crow's feet and the bags of an old soldier
        ex = f + side * gap // 2
        p.pxs([(ex + side * 4, ey - 1), (ex + side * 5, ey + 1)], SKIN7[2])
        p.pxs([(ex - 1, ey + 2), (ex, ey + 2), (ex + 1, ey + 2)], SKIN7[3])
    p.pxs([(f + k, my + (abs(k) < 3)) for k in range(-4, 5)], SKIN7[1])  # the mouth, set hard
    p.pxs([(f - 5, my - 1), (f + 5, my - 1)], SKIN7[2])
    p.pxs([(f + k, by - 4 - (abs(k) > 5)) for k in range(-9, 10) if abs(k) > 1 and k % 4], SKIN7[3])  # forehead lines
    # The scar: from above the left brow, across the eye, down the cheek.
    scar = stroke([(f - gap // 2 - 2, by - 3), (f - gap // 2 + 1, ey + 2), (f - gap // 2 + 3, my - 4)])
    p.pxs([q for k, q in enumerate(sorted(scar, key=lambda q: q[1])) if k % 5 != 2], '#d89888')
    p.pxs([(x + 1, y) for x, y in scar if y % 3], SKIN7[2])
    # Gold on the dress armour: the gorget's edge, a ribbon bar, the rank's chevrons.
    p.pxs([(x, 82) for x in range(cx - 17, cx + 18)], GOLD[2])
    for k, c in enumerate(('#c41e30', COBALT[4], GOLD[3], '#2a8a4a', '#c41e30', COBALT[3])):
        x0, y0 = cx + 12 + (k % 3) * 5, 92 + (k // 3) * 3
        p.fill(box(x0, y0, x0 + 4, y0 + 1), c)
        p.px(x0, y0, '#ffffff' if k == 2 else c)
    # The breastplate's seams: a lame line across its lower part, panel lines down from the collar.
    seam = lambda pts: (p.pxs(stroke(pts), NAVY[0]), p.pxs([(x, y + 1) for x, y in stroke(pts)], NAVY[3]))
    seam([(cx - 40, 117), (cx - 12, 120), (cx + 12, 120), (cx + 40, 117)])
    for side in (-1, 1):
        seam([(cx + side * 12, 84), (cx + side * 16, 104), (cx + side * 12, 119)])
    # The aiguillette: two gold cords looped from the right pauldron to the chest's middle.
    for k, sag in enumerate((10, 15)):
        cord = [(cx - 44 + t, round(86 + 6 * t / 38 + sag * math.sin(math.pi * t / 38))) for t in range(0, 39)]
        p.pxs(cord, GOLD[1])
        p.pxs([(x, y - 1) for x, y in cord], GOLD[2])
        p.pxs([(x, y - 1) for x, y in cord[1::3]], GOLD[3])
    for k in range(3):
        y = 94 + k * 3
        p.pxs([(cx - 26 + j, y + abs(j - 4) // 2) for j in range(9)], GOLD[3] if k == 0 else GOLD[2])


def advisor_terran():
    p = Scene(IW, IH)
    bridge(p)
    table(p)
    officer(p)
    details(p)
    hologram(p)
    return reduce(p)
