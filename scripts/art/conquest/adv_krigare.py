"""The Krigare advisor: the war band's old chief in his trophy hall, masked, his locks gone grey and
ringed with bone, tusks round his neck, a beast's skull on his raspberry pauldron. His claw (three
straight blades on his wrist) rests on the stone where the coast's map is carved, its grooves
filled with glowing raspberry pigment. Torches behind him."""
import math

import numpy as np

from scene import Scene, box, ell, poly, stroke

from .advisor import reduce
from .kit import GOLD, INK, IVORY, LIGHT, NIGHT, RASP, SAND, SILVER
from .krigare import skull
from .relief import Material, Relief

IW, IH = 480, 180
CX = 300
STONE = ['#0a0608', '#1a1012', '#2c1c1c', '#422a26', '#5c3c32', '#7a5444']
FIRE = ['#5a1a08', '#b8400c', '#f08a1c', '#ffd060', '#fff4c0']
HIDE = ['#140c08', '#2a1a10', '#46301c', '#64462a', '#86643c', '#a8865a']


def hall(p):
    """The hall: rough stone walls, two torches, hides stretched on frames, skulls on shelves."""
    wall = box(0, 0, IW - 1, IH - 1)
    p.tone(wall, STONE, lambda x, y: 0.55 - min(abs(x - 46), abs(x - 446)) / 260 - y / 500 + 0.08 * math.sin(x * 0.21 + math.sin(y * 0.13) * 2), 0.7)
    for k in range(60):  # the stones' joints
        x0, y0 = (k * 83) % IW, (k * 37) % 120
        p.line([(x0, y0), (x0 + 14 + k % 9, y0 + (k % 3) - 1)], STONE[0])
        p.line([(x0, y0 + 1), (x0 + 12 + k % 9, y0 + 1 + (k % 3) - 1)], STONE[3])
    for tx in (46, 446):  # the torches: an iron cage on a bracket, the flame, its light on the wall
        p.glow(tx, 40, 70, STONE[4], 0.35)
        p.glow(tx, 40, 34, '#8c4a2c', 0.45)
        p.line([(tx, 60), (tx, 82)], INK, 4)
        p.line([(tx - 6, 82), (tx + 6, 82)], INK, 3)
        cage = poly((tx - 6, 48), (tx + 6, 48), (tx + 4, 60), (tx - 4, 60))
        p.fill(cage, '#1a1010')
        for x in (tx - 4, tx, tx + 4):
            p.line([(x, 48), (x, 60)], '#3a2a2a')
        flame = poly((tx - 6, 48), (tx - 4, 36), (tx - 1, 40), (tx + 1, 26), (tx + 4, 38), (tx + 6, 34), (tx + 6, 48))
        p.tone(flame, FIRE, lambda x, y, tx=tx: 1.0 - abs(x - tx) / 9 - (48 - y) / 40, 0.5)
        p.fill(ell(tx - 2, 40, tx + 2, 47), FIRE[4])
    for hx in (130, 392):  # hides stretched on frames of bone
        hide = poly((hx - 26, 20), (hx + 24, 16), (hx + 30, 60), (hx + 18, 92), (hx - 22, 96), (hx - 32, 56))
        p.tone(hide, HIDE, lambda x, y, hx=hx: 0.5 - abs(x - hx) / 90 + 0.05 * math.sin(x * 0.15 + y * 0.1), 0.5)
        p.pxs([(x, y) for x, y in hide if (x * 3 + y * 5) % 23 == 0], HIDE[1])  # its spots
        edge = {(x, y) for x, y in hide if any((x + dx, y + dy) not in hide for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)))}
        p.pxs(edge, HIDE[1])
        glyph = [(hx + round(9 * math.cos(t / 3) * (1 - t / 40)), 56 + round(9 * math.sin(t / 3) * (1 - t / 40))) for t in range(40)]
        p.pxs(glyph, RASP[2])  # a spiral in the band's pigment, and three claw marks
        for k in range(3):
            p.line([(hx - 14 + k * 5, 26), (hx - 18 + k * 5, 40)], RASP[2])
        for a, b in (((hx - 34, 12), (hx + 32, 10)), ((hx - 34, 100), (hx + 30, 98)), ((hx - 34, 12), (hx - 34, 100)), ((hx + 32, 10), (hx + 32, 98))):
            p.line([a, b], IVORY[2], 3)
            p.line([a, b], IVORY[3])
        for x, y in ((hx - 26, 20), (hx + 24, 16), (hx + 18, 92), (hx - 22, 96)):
            p.line([(x, y), (x + (-6 if x < hx else 6), y + (-6 if y < 50 else 4))], SAND[2])
    for x in range(20, IW, 58):  # skulls on a shelf along the wall
        if abs(x - CX) > 70:
            skull(p, x, 104, 'man' if x % 3 else 'beast' if x < 400 else 'man')
    p.fill(box(0, 116, IW - 1, 119), STONE[0])
    p.line([(0, 116), (IW - 1, 116)], STONE[4])


def slab(p):
    """The stone table and the coast carved in it: deep grooves for the shore and the borders, the
    pigment in them glowing, bone pegs on the band's holdings."""
    top = poly((0, 134), (IW - 1, 134), (IW - 1, 160), (0, 160))
    p.tone(top, STONE, lambda x, y: 0.62 - abs(x - CX) / 700 + 0.06 * math.sin(x * 0.7 + y * 1.3), 0.6)
    front = box(0, 161, IW - 1, IH - 1)
    p.tone(front, STONE, lambda x, y: 0.32 - (y - 161) / 60 + 0.05 * math.sin(x * 0.3), 0.5)
    p.line([(0, 134), (IW - 1, 134)], STONE[5])
    p.line([(0, 160), (IW - 1, 160)], STONE[4])
    p.line([(0, 161), (IW - 1, 161)], INK)
    for k in range(9):  # chisel marks on the front
        x = 18 + k * 53
        p.line([(x, 166), (x + 8, 174)], STONE[0])
    coast = [(40, 156), (70, 146), (110, 150), (150, 140), (200, 144), (250, 138), (300, 142), (350, 138), (400, 146), (440, 142)]
    rivers = [[(110, 150), (118, 157)], [(250, 138), (246, 150), (258, 157)], [(350, 138), (356, 148)]]
    for line in [coast] + rivers:
        groove = stroke(line, 2)
        p.pxs(groove, RASP[1])
        p.pxs([(x, y) for x, y in stroke(line)], RASP[4])
        p.pxs([(x, y - 2) for x, y in stroke(line)], STONE[0])
        p.pxs([(x, y + 2) for x, y in stroke(line)], STONE[5])
    for x, y in ((130, 145), (226, 141), (380, 141)):  # bone pegs on the holdings
        p.line([(x, y), (x, y - 7)], IVORY[3], 2)
        p.px(x, y - 8, IVORY[5])
        p.px(x + 1, y, INK)
    p.glow(250, 150, 110, RASP[1], 0.18)


def chief(p):
    r = Relief(IW, IH)
    rim = ((0.85, -0.35, 0.2), lambda x, y: 1.0 if x > CX + 24 else 0.0)  # the torch on his left, on his edges
    hide = Material(HIDE, gloss=0.2, shine=12, amb=0.12, rough=0.03, glow=FIRE[:3])
    lac = Material(RASP[:5], gloss=0.7, shine=26, amb=0.06, glow=FIRE[1:4], deep=RASP[0])
    steel = Material(SILVER, gloss=0.9, shine=34, amb=0.1, glow=FIRE[2:5], deep=SILVER[0])
    leather = Material(['#0e0806', '#20120c', '#381e12', '#54301a'], gloss=0.25, shine=10, amb=0.15, rough=0.04, glow=FIRE[:2])
    locks = Material(['#0a0808', '#1c1816', '#34302c', '#5a544c', '#8a8478', '#bcb6a8'], gloss=0.3, shine=14, amb=0.12, rough=0.05,
                     glow=FIRE[1:4])
    fur = Material(['#0a0604', '#1a100a', '#2e1e12', '#4a3220', '#6a4c30'], amb=0.15, rough=0.25, glow=FIRE[:3],
                   grain=lambda x, y: 0.18 * math.sin(x * 1.7 + y * 0.9) * math.sin(x * 0.5 - y * 1.3))
    bone = Material(IVORY, gloss=0.3, shine=14, amb=0.2, glow=FIRE[2:])
    cx = CX
    # The fur mantle on his shoulders, behind everything else.
    mantle = r.arr(poly((cx - 84, 108), (cx - 78, 80), (cx - 40, 60), (cx + 40, 60), (cx + 78, 80), (cx + 84, 108),
                        (cx + 50, 100), (cx - 50, 100)))
    r.lay(mantle, 16 + 4 * np.sin(r.X * 0.9) * np.cos(r.Y * 0.7), fur)
    # Locks behind the head, falling to his shoulders.
    for k in range(-6, 7):
        x0 = cx + k * 3.6
        r.limb([(x0, 26), (x0 + k * 2.4, 50), (x0 + k * 2.8, 74 + abs(k) * 2)], [3.2, 3.2, 2.8], locks)
    # The arms: his left hand flat on the stone, his right forward on the map with the claw.
    for side, wr in ((-1, (cx - 40, 146)), (1, (cx + 60, 144))):
        sh, el = (cx + side * 56, 92), (cx + side * 74, 126)
        r.limb([sh, el, wr], [17, 14, 11], hide)
        r.bump(sh[0] + side * 4, sh[1] + 12, 10, 14, 6, r.layer == r.n)  # the biceps
        r.limb([(el[0], el[1] + 2), (wr[0], wr[1] - 3)], [13, 11], leather)  # the bracer
        for t0, t1 in ((0.1, 0.5), (0.55, 0.9)):  # its two plates
            a = (el[0] + (wr[0] - el[0]) * t0, el[1] + (wr[1] - el[1]) * t0 + 2)
            b = (el[0] + (wr[0] - el[0]) * t1, el[1] + (wr[1] - el[1]) * t1 - 1)
            r.limb([a, b], [8.5, 7.5], lac, flat=0.8)
    r.limb([(cx, 50), (cx, 78)], [16, 19], hide)  # the neck, thick
    chest = r.arr(poly((cx - 54, 84), (cx - 18, 72), (cx + 18, 72), (cx + 54, 84), (cx + 46, 134), (cx - 46, 134)))
    r.lay(chest, 14 * np.sqrt(np.clip(1 - ((r.X - cx) / 62) ** 2, 0, 1)), hide)
    for side in (-1, 1):
        r.bump(cx + side * 22, 97, 19, 11, 7, chest)  # the pectorals
        r.bump(cx + side * 9, 122, 7, 6, 3, chest)  # the upper abdominals
    r.bump(cx, 108, 2, 30, -2.5, chest)  # the sternum's groove
    # His chest plate: two lacquered lames over the upper chest, cut away at the arms.
    r.slab(poly((cx - 40, 80), (cx - 16, 75), (cx + 16, 75), (cx + 40, 80), (cx + 38, 92), (cx, 96), (cx - 38, 92)), lac, hgt=20,
           bevel=2, bulge=8)
    r.slab(poly((cx - 36, 93), (cx, 97), (cx + 36, 93), (cx + 32, 102), (cx, 106), (cx - 32, 102)), lac, hgt=19, bevel=2, bulge=7)
    # The pauldron on his left (our right): four lacquered lames under a ridged cap.
    x0 = cx + 56
    for k in (3, 2, 1):
        y0 = 84 + k * 8
        r.slab(poly((x0 - 16, y0), (x0 + 4, y0 - 3), (x0 + 24, y0 + 2), (x0 + 28, y0 + 10), (x0 + 6, y0 + 7), (x0 - 16, y0 + 9)),
               lac, hgt=24 - k, bevel=2, bulge=3)
    cap = poly((x0 - 22, 86), (x0 - 8, 76), (x0 + 10, 76), (x0 + 24, 84), (x0 + 30, 96), (x0 + 6, 92), (x0 - 20, 94))
    r.bump(x0 + 4, 84, 4, 12, 3, r.slab(cap, lac, hgt=28, bevel=2, bulge=5), angle=1.1)
    strap = r.limb([(x0 - 8, 90), (cx - 48, 134)], [3, 3], leather, flat=0.5)  # across his chest
    # The locks that fall in front of his shoulders.
    for side in (-1, 1):
        for k in range(3):
            x0 = cx + side * (18 + k * 4)
            r.limb([(x0, 46), (x0 + side * (6 + k * 3), 70), (x0 + side * (8 + k * 3), 96 - k * 4)], [3.2, 3.1, 2.6], locks)
    # His mask: a broad steel brow, a ridge down its middle, eye slits under it, flared cheek guards,
    # a narrow jaw with a grille, and the tubes from the cheeks into the locks.
    face = r.arr(poly((cx - 21, 30), (cx - 14, 18), (cx, 15), (cx + 14, 18), (cx + 21, 30), (cx + 22, 44), (cx + 15, 52),
                      (cx + 9, 64), (cx - 9, 64), (cx - 15, 52), (cx - 22, 44)))
    d = ((r.X - cx) / 26) ** 2 + ((r.Y - 38) / 30) ** 2
    r.lay(face, 30 + 12 * np.sqrt(np.clip(1 - d, 0, 1)), steel)
    r.bump(cx, 30, 19, 3, 3.5, face)  # the brow
    r.bump(cx, 24, 2.5, 9, 2.5, face)  # the ridge
    for side in (-1, 1):
        r.bump(cx + side * 10, 36, 7, 3, -4.5, face, angle=-side * 0.2)  # the eye hollows
        r.bump(cx + side * 16, 46, 5, 8, 2.5, face, angle=side * 0.4)  # the cheek guards
        r.limb([(cx + side * 18, 52), (cx + side * 22, 60), (cx + side * 21, 70)], [2.2, 2.2, 2], steel)  # the tubes
    r.bump(cx, 44, 2.5, 8, 2.5, face)  # the nose
    # Tusks round his neck.
    for k in range(-4, 5):
        a = k * 0.3
        bx, by = cx + 30 * math.sin(a), 68 + 10 * math.cos(a)
        r.limb([(bx, by), (bx + 3 * math.sin(a), by + 12 - abs(k))], [2.6, 1.0], bone)
    body = r.draw(p, key=(-0.5, -0.5, 0.6), expo=0.8, second=rim, crease=True)
    fringe = [(x, y) for x, y in body if r.layer[y, x] == 1 and (x * 7 + y * 3) % 5 == 0]
    for x, y in fringe:  # the fur's ragged edge
        if not r.figure[y - 2, x] or not r.figure[y, x + 2] or not r.figure[y, x - 2]:
            p.pxs([(x, y - 1), (x, y - 2)], '#2e1e12')
    return face, strap, body


def claw(p):
    """His right hand on the stone, and on his wrist the three straight blades, parallel, their
    housing strapped to the bracer, running past his knuckles onto the map."""
    wx, wy = CX - 40, 146
    hand = poly((wx - 8, wy - 2), (wx + 8, wy - 2), (wx + 10, wy + 10), (wx - 8, wy + 12))
    p.tone(hand, HIDE, lambda x, y: 0.6 - (y - wy) / 30 - (x - wx) / 50, 0.4)
    for k in range(4):  # the fingers curled on the stone, nails dark
        fx = wx - 6 + k * 4
        f = box(fx, wy + 10, fx + 2, wy + 15 - int(abs(k - 1.5)))
        p.tone(f, HIDE, lambda x, y: 0.55 - (y - wy - 10) / 10, 0.3)
        p.px(fx + 1, wy + 15 - int(abs(k - 1.5)), INK)
    p.line([(wx - 8, wy - 2), (wx + 8, wy - 2)], INK)
    housing = box(wx - 9, wy - 10, wx + 9, wy - 3)
    p.tone(housing, SILVER, lambda x, y: 0.85 - (y - wy + 10) / 12 - (x - wx) / 60, 0.3)
    p.line([(wx - 9, wy - 10), (wx + 9, wy - 10)], SILVER[4])
    for x in (wx - 6, wx, wx + 6):
        p.px(x, wy - 6, INK)
    for off in (-6, 0, 6):  # the blades, laid along the stone towards the map's middle
        root, tip = (wx + off * 0.4 - 4, wy - 6 + off), (wx + off * 0.4 + 52, wy - 2 + off)
        p.line([root, tip], INK, 5)
    for off in (-6, 0, 6):
        root, tip = (wx + off * 0.4 - 4, wy - 6 + off), (wx + off * 0.4 + 52, wy - 2 + off)
        p.line([root, tip], SILVER[2], 3)
        p.line([(root[0], root[1] - 1), (tip[0], tip[1] - 1)], SILVER[4])
        p.line([(root[0], root[1] + 1), (tip[0], tip[1] + 1)], SILVER[1])
        p.px(tip[0] - 10, tip[1] - 4, LIGHT[5])
        p.px(*tip, RASP[4])


def mask_details(p, face):
    cx = CX
    for side in (-1, 1):  # the eye slits, lit raspberry from within
        slit = poly((cx + side * 4, 35), (cx + side * 14, 33), (cx + side * 15, 36), (cx + side * 5, 38))
        p.fill(slit, INK)
        p.pxs([(x, y) for x, y in slit if y == 36 and abs(x - cx - side * 9) < 4], RASP[4])
        p.px(cx + side * 9, 36, RASP[5])
    for k in range(4):  # the grille over the mouth
        y = 50 + k * 3
        p.line([(cx - 7 + k, y), (cx + 7 - k, y)], INK)
        p.line([(cx - 6 + k, y + 1), (cx + 6 - k, y + 1)], SILVER[3])
    for a, b in (((cx - 16, 28), (cx - 6, 44)), ((cx + 12, 24), (cx + 17, 34)), ((cx - 3, 54), (cx + 4, 60))):  # old scratches
        p.pxs([q for k, q in enumerate(sorted(stroke([a, b]))) if k % 4 != 3 and face[q[1], q[0]]], SILVER[1])
    for side in (-1, 1):  # bone rings on the locks in front of his shoulders
        for k in range(3):
            x0 = cx + side * (18 + k * 4)
            for t, (x, y) in ((0.5, (x0 + side * (6 + k * 3), 70)), (0.0, (x0 + side * (8 + k * 3), 92 - k * 4))):
                x = round(x - side * 1)
                p.pxs([(x - 2, y), (x - 1, y), (x, y), (x + 1, y), (x + 2, y)], IVORY[4])
                p.pxs([(x - 2, y + 1), (x - 1, y + 1), (x + 2, y + 1)], IVORY[2])
                p.px(x + side, y, IVORY[5])
    for k in range(5):  # teeth and rings hung on the strap
        t = 0.25 + k * 0.12
        x, y = round(CX + 48 + (-96) * t), round(90 + 44 * t)
        p.pxs([(x, y + 2), (x, y + 3), (x, y + 4)], IVORY[4] if k % 2 else IVORY[3])
        p.px(x, y + 5, IVORY[2])
        p.pxs([(x - 1, y), (x + 1, y)], GOLD[2])


def net(p, body):
    """The mesh over his hide: cords a shade darker across it, a knot lit where they cross."""
    from scene import rgb
    skin = {rgb(c) for c in HIDE[1:]}
    on = [(x, y) for x, y in body if p.a[x, y] in skin]
    p.pxs([(x, y) for x, y in on if (x + y) % 6 == 0 or (x - y) % 6 == 0], HIDE[1])
    p.pxs([(x, y) for x, y in on if (x + y) % 12 == 0 and (x - y) % 12 == 0], HIDE[4])


def advisor_krigare():
    p = Scene(IW, IH)
    hall(p)
    slab(p)
    face, strap, body = chief(p)
    net(p, body)
    mask_details(p, face)
    claw(p)
    return reduce(p)
