"""The Hunter's squads: Assault, the harpoon across him; Scouts, his wrist blades raised at a run;
Heavy, the shoulder cannon charged at us."""
from math import cos, radians, sin

from hunter import PAL as BASE, STEEL, lock
from squad.kit import ALL, Pic, blast, box, coat, ell, glare, light, outline, poly, shot, stroke, where, wind

PAL = {**BASE, 'e0': '#2a1a10', 'e1': '#6a2c14', 'e2': '#b4501c', 'e3': '#f0983c', 'e4': '#ffe49a'}
STEEL_IN = 'b0 b1 b1 b2 b3 b4 b5'  # the capture's steel; its white (b6) is for the glints alone


def jungle(p, cx=48, cy=30, r=46):
    p.ball(ALL, cx, cy, r, r, 'k0 k1 k2 k3 k4', (0, 0, 1), 0.0, dither=0.9)
    for base, tip, w in (((0, 0), (14, 12), 5), ((0, 14), (10, 20), 4), ((63, 0), (50, 8), 5), ((56, 0), (54, 12), 3), ((63, 52), (56, 40), 5), ((0, 30), (5, 22), 4)):
        (x0, y0), (x1, y1) = base, tip
        p.fill(poly([(x0 - w, y0), (x1, y1), (x0, y0 + w), (x0 + w // 2, y0)]), 'k0')
        p.line([base, tip], 'k2')


def dress(p, cap, body, net=6):
    """His hide in its net, the steel of the armour, the leather of the kilt."""
    hide = where(cap, lambda r, g, b: g > b * 1.18 and r > b * 1.18 and g > 30, body)
    skin = where(cap, lambda r, g, b: r > b * 1.3 and r > g * 1.22, body) - hide
    coat(p, cap, body, STEEL_IN, 0.04, 0.8, 0.85, 2)
    glare(p, {q for q in body - hide if light(cap[q]) > 0.86}, ('b4', 'b5', 'b6'))
    coat(p, cap, hide, 'h0 h1 h2 h2 h3', 0.08, 0.6, 1.0, 2)
    for x, y in hide:
        if (x + y) % net == 0 or (x - y) % net == 0:
            p.px(x, y, 'h0' if light(cap[(x, y)]) > 0.3 else 'n0')
    coat(p, cap, skin, 'n0 n1 n2 n2', 0.05, 0.5)
    outline(p, body)
    return hide


def cord(p, pts, ramp, rings):
    """A dreadlock two pixels wide, outlined; a copper ring at each share of its length."""
    m = stroke(pts, 2)
    p.edge(m, 'o')
    lo, hi = ramp.split()
    for x, y in m:
        p.px(x, y, hi if (x - 1, y) not in m else lo)
    y0, y1 = pts[0][1], pts[-1][1]
    for r in rings:
        at = round(y0 + r * (y1 - y0))
        for y in range(at, at + 3):
            for k, x in enumerate(sorted(x for x, j in m if j == y)):
                p.px(x, y, 'y2' if k == 0 and y < at + 2 else 'y1' if y < at + 2 else 'y0')


TEAL, BROWN = 'd2 d3', 'n1 n2'


def assault():
    p = Pic(PAL, [STEEL])
    jungle(p, 48, 8, 40)  # the sun high, the dark under it: the harpoon's green stands off it
    cap = shot('h0', 142, 46, 345)
    body = {q for q in cap if q[0] < 40 and not (q[0] > 33 and q[1] < 14)}
    dress(p, cap, body)
    # The locks behind the mask, then the mask itself.
    for pts, ramp, rings in (
        ([(31, 13), (35, 21), (37, 33)], BROWN, (0.05, 0.5)), ([(30, 16), (33, 24), (34, 30)], TEAL, ()),
        ([(12, 11), (9, 16), (8, 22)], TEAL, (0.1,)), ([(15, 11), (12, 17), (11, 23)], BROWN, (0.5,)),
        ([(18, 12), (15, 19), (15, 26)], TEAL, (0.1,)), ([(18, 11), (18, 20), (22, 32)], BROWN, (0.1, 0.4)),
        ([(21, 13), (22, 21), (26, 29)], TEAL, (0.35,))):
        cord(p, pts, ramp, rings)
    crest = poly([(12, 3), (15, 3), (18, 1), (23, 2), (28, 5), (31, 10), (30, 14), (25, 11), (19, 10), (15, 7)])
    face = poly([(18, 9), (24, 11), (30, 14), (30, 19), (28, 21), (24, 19), (20, 14)])
    p.edge(crest | face, 'o')
    p.ball(crest, 20, 6, 12, 7, 'b1 b2 b3 b4 b5 b6', amb=0.08)
    p.rim(crest, 'b5', ((0, -1),))
    p.rim(crest, 'k5', ((1, 0),), box(24, 0, 40, 14))
    p.grad(face, 'b2 b3 b4 b5', (19, 12), (28, 17))
    p.line([(20, 10), (25, 12), (30, 15)], 'o', 2)
    p.pxs([(24, 12), (25, 13), (26, 13)], 'r1')
    p.px(25, 12, 'r2')
    p.px(29, 14, 'r1')
    p.line([(27, 15), (27, 20)], 'b6')
    p.line([(29, 16), (29, 20)], 'b2')
    p.line([(22, 15), (26, 19)], 'b2')
    # The shoulder's plate, the gauntlets' lips.
    pad = poly([(7, 23), (12, 21), (14, 25), (13, 29), (7, 27)])
    p.edge(pad, 'o')
    p.bevel(pad, 'b2 b3 b4 b5', 2)
    # The harpoon: a ribbed green stock with its sight, a chrome shaft, the thorned head and its fork.
    p.line([(9, 37), (24, 42)], 'o', 8)
    p.line([(9, 37), (24, 42)], 'x1', 6)
    p.line([(9, 35), (24, 40)], 'x2', 2)
    p.line([(9, 34), (24, 39)], 'k5')
    for x in (11, 14, 17, 20):
        p.line([(x, 35 + (x - 9) // 3), (x + 1, 40 + (x - 9) // 3)], 'x0')
    p.line([(14, 32), (26, 36)], 'o', 4)
    p.line([(14, 32), (26, 36)], 'b3', 2)
    p.line([(14, 32), (26, 36)], 'b5')
    p.line([(24, 42), (44, 48)], 'o', 7)
    p.line([(24, 42), (44, 48)], 'b3', 5)
    p.line([(24, 41), (44, 47)], 'b5', 3)
    p.line([(24, 41), (44, 47)], 'b6')
    p.line([(24, 44), (44, 50)], 'b1')
    # The head whole in the frame, foreshortened (the coordinator, 2026-12-24): the thorned bulb, then
    # the barrel with its pale slot, down to a square muzzle.
    for x, y in ((44, 44), (48, 45), (52, 47)):
        thorn = poly([(x - 1, y), (x - 3, y - 6), (x + 2, y + 1)])
        p.edge(thorn, 'o')
        p.fill(thorn, 'b3')
        p.line([(x - 1, y), (x - 3, y - 6)], 'b5')
    barrel = poly([(50, 47), (60, 50), (59, 56), (49, 54)])
    head = poly([(41, 46), (43, 44), (49, 45), (53, 48), (52, 54), (47, 55), (42, 52)])
    p.edge(barrel | head, 'o')
    p.grad(barrel, 'k4 x2 x1 x0', (55, 48), (53, 56))
    p.grad(head, 'k5 k4 x2 x1 x0', (49, 44), (46, 55))
    for x, y in ((44, 45), (48, 46)):
        p.line([(x, y), (x + 2, y + 5), (x, y + 9)], 'x0')
        p.line([(x + 1, y), (x + 3, y + 5)], 'k5')
    p.line([(52, 50), (58, 52)], 'b6', 2)
    p.line([(60, 50), (59, 56)], 'b5')
    p.line([(59, 50), (58, 56)], 'o')
    # His hands: the right at the stock, the left under the shaft, four fingers each over its near
    # side, the weapon seen above them.
    for x, y in ((16, 42), (31, 46)):
        m = {(x + i, y + i // 4 + j) for i in range(8) for j in range(6)}
        p.edge(m, 'o')
        for i in range(4):
            top = y + i // 2
            p.line([(x + 2 * i, top), (x + 2 * i, top + 4)], 'h3')
            p.px(x + 2 * i, top, 'k5')
            p.px(x + 2 * i, top + 5, 'h1')
            p.line([(x + 2 * i + 1, top), (x + 2 * i + 1, top + 5)], 'h0')
    cuff = poly([(4, 39), (8, 37), (14, 41), (14, 46), (8, 45)])
    p.edge(cuff, 'o')
    p.bevel(cuff, 'b2 b3 b4 b5 b6', 2)
    return p


def scouts():
    p = Pic(PAL, [STEEL])
    p.ball(ALL, 30, 26, 46, 46, 'k0 k1 k2 k3 k4', (0, 0, 1), 0.0, dither=0.9)
    for base, tip, w in (((63, 0), (52, 9), 5), ((63, 60), (56, 46), 5), ((0, 44), (6, 34), 4), ((0, 63), (12, 54), 5)):
        (x0, y0), (x1, y1) = base, tip
        p.fill(poly([(x0 - w, y0), (x1, y1), (x0, y0 + w), (x0 + w // 2, y0)]), 'k0')
        p.line([base, tip], 'k2')
    wind(p, 'k5', ((44, 14, 14), (50, 27, 13), (56, 42, 7), (2, 40, 14), (6, 52, 12)))
    x0, y0, side, lean = 62, 8, 345, 15
    cap = shot('h1', x0, y0, side, lean)

    def z(*pts):
        """From the frame the details were placed on (72, 15, 330 wide, leant 6) to this one."""
        out = []
        for x, y in pts:
            u, v, c, d = 72 + x * 330 / 64 - 237, 15 + y * 330 / 64 - 180, x0 + side / 2, y0 + side / 2
            t = radians(6)
            u, v = u * cos(t) - v * sin(t) + 237 - c, u * sin(t) + v * cos(t) + 180 - d
            t = radians(-lean)
            out.append((round((u * cos(t) - v * sin(t) + side / 2) * 64 / side), round((u * sin(t) + v * cos(t) + side / 2) * 64 / side)))
        return out
    # Not the skyline between his legs, nor the thin blades: those are drawn.
    sky = where(cap, lambda r, g, b: b > r + 18 and r > 95, box(0, 50, 63, 63))
    body = set(cap) - sky - poly(z((3, 0), (13, 0), (12, 15), (5, 15)))
    dress(p, cap, body, 4)
    # The gauntlets and the kilt's plate, steel; the belt.
    for m in (poly(z((8, 24), (13, 22), (15, 28), (16, 32), (12, 34), (9, 29))), poly(z((46, 37), (50, 37), (53, 48), (50, 49)))):
        p.edge(m, 'o')
        p.bevel(m, 'b2 b3 b4 b5 b6', 3, flat=0.45)
    p.line(z((29, 48), (44, 48)), 'o', 5)
    p.line(z((29, 48), (44, 48)), 'd2', 3)
    p.line(z((29, 47), (44, 47)), 'd3')
    p.line(z((37, 48), (40, 48)), 'b5', 3)
    plate = poly(z((37, 51), (41, 51), (42, 60), (40, 64), (37, 60)))
    p.edge(plate, 'o')
    p.fill(plate, 'w1')
    p.line(z((37, 51), (37, 60)), 'w2')
    for y in (54, 57, 60):
        p.line(z((38, y), (41, y)), 'd1')
    for pts, ramp, rings in (
        ([(29, 20), (26, 28), (26, 40)], BROWN, (0.05, 0.5)), ([(31, 23), (29, 31), (30, 38)], TEAL, (0.2,)),
        ([(40, 19), (43, 28), (43, 42)], BROWN, (0.05, 0.4)), ([(38, 22), (40, 30), (40, 38)], TEAL, (0.2,))):
        cord(p, z(*pts), ramp, rings)
    # The mask: the shell with its horns, the slot, the muzzle.
    crest = poly(z((28, 14), (31, 15), (33, 12), (35, 11), (38, 12), (41, 14), (41, 19), (38, 23), (34, 23), (29, 20)))
    face = poly(z((29, 20), (34, 23), (40, 21), (39, 27), (36, 30), (32, 29), (30, 25)))
    (cx, cy), = z((35, 17))
    p.edge(crest | face, 'o')
    p.ball(crest, cx, cy, 8.5, 8, 'b1 b2 b3 b3 b4 b5 b6', amb=0.05)
    p.rim(crest, 'k5', ((1, 0),))
    p.fill(face, 'b3')
    p.fill(face & poly(z((36, 20), (44, 20), (44, 32), (36, 32))), 'b2')
    jaw = poly(z((33, 24), (37, 24), (37, 28), (35, 29), (33, 28)))
    p.fill(jaw, 'b5')
    p.line(z((33, 24), (37, 24)), 'b6')
    p.line(z((29, 20), (34, 23), (40, 20)), 'o', 3)
    p.line(z((30, 19), (34, 21), (39, 19)), 'b5')
    for a, b in (((31, 21), (33, 23)), ((38, 21), (36, 23))):
        p.line(z(a, b), 'r1')
        p.pxs(z(b), 'r2')
    # The raised fist: the wrist, four fingers folded at us, the thumb across them.
    (fx, fy), = z((9, 18))
    fist = box(fx - 4, fy - 3, fx + 3, fy + 4) - {(fx - 4, fy + 4), (fx + 3, fy + 4)}
    # The two blades out of the gauntlet, over the back of the hand and far past the knuckles.
    for a in (fx - 3, fx + 2):
        blade = stroke([(a, fy - 3), (a - 5, fy - 20)], 2)
        p.edge(blade, 'o')
        p.fill(blade, 'w2')
        p.line([(a, fy - 3), (a - 5, fy - 20)], 'w3')
    p.edge(fist, 'o')
    p.fill(fist, 'h1')
    for x in range(fx - 4, fx + 4, 2):
        p.line([(x, fy - 2), (x, fy + 1)], 'h3')
        p.line([(x + 1, fy - 2), (x + 1, fy + 1)], 'h0')
        p.px(x, fy - 2, 'k5')
    p.line([(fx - 2, fy + 3), (fx + 3, fy + 2)], 'h3')
    return p


def heavy():
    p = Pic(PAL, [STEEL])
    jungle(p)
    blast(p, 'e0 e0 e1 e1 e2 e2', 30, 40, 44)
    p.pxs([(4, 22), (10, 12), (17, 8), (60, 34), (7, 33), (59, 4)], 'e3')
    cap = shot('h2', 95, 46, 370)
    body = {q for q in cap if not (q[0] > 46 and q[1] < 32) and not (q[0] < 8 and q[1] > 55)}
    dress(p, cap, body)
    # The locks, thick, each side of the mask.
    for pts, ramp, rings in (
        ([(22, 18), (17, 27), (14, 43)], 'd0 d1 d2 d3', (0.05,)), ([(20, 16), (13, 28), (8, 44)], 'n0 n1 n2', (0.05, 0.5)),
        ([(21, 17), (16, 30), (12, 49)], 'n0 n1 n2', (0.1, 0.55)),
        ([(42, 20), (41, 32), (38, 46)], 'd0 d1 d2 d3', (0.1,)), ([(46, 16), (47, 30), (45, 56)], 'n0 n1 n2', (0.05, 0.35)),
        ([(43, 17), (43, 32), (41, 52)], 'n0 n1 n2', (0.1, 0.45))):
        lock(p, pts, ramp, rings)
    # The helmet: the crest's shell with its two horns, the slot, the muzzle's planes.
    crest = poly([(22, 4), (27, 6), (32, 2), (37, 1), (42, 4), (43, 7), (46, 5), (45, 12), (42, 16), (34, 18), (27, 17), (22, 13)])
    face = poly([(22, 14), (28, 18), (35, 18), (43, 15), (43, 23), (38, 29), (31, 31), (25, 28), (22, 21)])
    p.edge(crest | face, 'o')
    p.ball(crest, 34, 10, 13, 10, 'b1 b2 b3 b3 b4 b5 b6', amb=0.08)
    p.fill(poly([(22, 5), (26, 7), (24, 11)]), 'b2')
    p.rim(crest, 'b5', ((0, -1),))
    p.rim(crest, 'e3', ((1, 0),), box(41, 3, 50, 16))
    p.line([(23, 12), (28, 16), (35, 17), (42, 14)], 'b5')
    p.grad(face, 'b1 b2 b2 b3 b4', (43, 28), (23, 18))
    jaw = poly([(28, 20), (34, 20), (35, 27), (33, 31), (28, 29), (27, 24)])
    p.edge(jaw, 'b1')
    p.grad(jaw, 'b3 b4 b5', (34, 30), (28, 20))
    p.line([(28, 20), (34, 20)], 'b6')
    p.line([(28, 21), (27, 27)], 'b6')
    p.line([(37, 24), (42, 21)], 'b4')
    p.line([(37, 27), (41, 24)], 'b4')
    for eye in ([(23, 16), (28, 19), (28, 21), (24, 19)], [(35, 19), (42, 16), (41, 19), (36, 21)]):
        p.fill(poly(eye), 'o')
    p.pxs([(24, 17), (25, 18), (26, 18), (26, 19), (27, 19), (27, 20), (40, 17), (39, 18), (38, 18), (38, 19), (37, 19), (36, 20)], 'r1')
    p.pxs([(26, 19), (37, 19)], 'r2')
    # The bone necklace and its medal.
    p.line([(19, 37), (22, 43), (26, 46), (30, 44), (34, 38)], 'o')
    for x, y in ((20, 41), (23, 45), (30, 45), (33, 41)):
        p.line([(x, y), (x, y + 2)], 'b5')
    p.fill(ell(24, 46, 28, 50), 'y0')
    p.fill(ell(25, 47, 27, 49), 'y2')
    # The cannon on its arm over his left shoulder, its muzzle charged, at us.
    p.edge(box(53, 22, 57, 33), 'o')
    p.fill(box(53, 22, 57, 33), 'b3')
    p.line([(53, 22), (53, 33)], 'b5')
    for y in (25, 29):
        p.line([(53, y), (57, y)], 'o')
        p.line([(53, y + 1), (57, y + 1)], 'b5')
    house = poly([(51, 6), (60, 5), (62, 8), (62, 20), (58, 23), (51, 22)])
    p.edge(house, 'o')
    p.bevel(house, 'b1 b2 b3 b4 b5 b6', 3)
    p.line([(55, 8), (60, 8)], 'b1')
    p.line([(55, 10), (60, 10)], 'b1')
    p.fill(box(60, 14, 61, 16), 'r1')
    for r, k in ((7, 'o'), (6, 'b4'), (5, 'b1'), (4, 'r0'), (3, 'r1'), (2, 'r2'), (1, 'b6')):
        p.fill(ell(52 - r, 15 - r, 52 + r, 15 + r), k)
    p.line([(47, 12), (50, 9)], 'b6')
    return p
