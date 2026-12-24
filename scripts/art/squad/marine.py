"""The marine's squads: Assault, the laser rifle across him; Scouts, the pistol out at a run; Heavy,
helmet on, the flak shotgun's two barrels at us."""
from marine import GUN, PAL as BASE, RED, SKIN
from squad.kit import ALL, Pic, blast, box, coat, ell, glare, light, outline, poly, seam, shot, where, wind

PAL = {**BASE, 'e0': '#3a1410', 'e1': '#7c2a14', 'e2': '#c85a1c', 'e3': '#f8a83c', 'e4': '#ffe49a',
       'q0': '#0e5a6c', 'q1': '#38c8d8', 'q2': '#d0ffff', 'v0': '#2c4850'}


def city(p, sky='k0 k1 k2 k3 k4 k5', dark=('u0', 'u1')):
    p.grad(ALL, sky, (0, 0), (0, 50), dither=0.9)
    for x0, x1, y0, u in ((0, 7, 26, 1), (6, 12, 34, 0), (12, 18, 22, 1), (30, 37, 30, 0), (44, 50, 18, 1), (49, 57, 30, 0), (56, 63, 22, 1)):
        p.fill(box(x0, y0, x1, 63), dark[u])
        p.line([(x0, y0), (x1, y0)], 'k2')
        for wy in range(y0 + 3, 60, 5):
            p.px(x0 + 2 + wy % 3, wy, 'uw')


def dress(p, cap, body, head, gun=frozenset()):
    """His suit: red plates over a black undersuit, their glare rounded, a line where they meet."""
    red = where(cap, lambda r, g, b: r > 85 and r > g * 1.25 or r > 190, body) - gun - head
    dark = body - red - head - gun
    coat(p, cap, dark, 'g0 g0 g1 g2', 0.03, 0.4)
    coat(p, cap, red, 'r0 r1 r2 r2 r3 r3 r4 r4', 0.08, 0.66, 1.0, 2)
    glare(p, {q for q in red if light(cap[q]) > 0.78}, ('r4', 'r5', 'r5', 'r6'))
    seam(p, red, dark, 'r1')
    coat(p, cap, head, SKIN, 0.1, 0.8)  # as brown as on his class tile
    outline(p, body)
    return red


def assault():
    p = Pic(PAL, [SKIN, RED, GUN])
    city(p)
    cap = shot('m0', 160, 118, 325)
    body = set(cap)
    head = poly([(12, 0), (30, 0), (31, 16), (27, 18), (25, 21), (17, 20), (14, 12)]) & body
    dress(p, cap, body, head)
    # The scalp's stubble, the ear, the jaw's shade on the neck.
    coat(p, cap, poly([(14, 2), (28, 2), (29, 6), (24, 6), (21, 8), (18, 8), (15, 10)]) & head, 'h1 h2 h2 h3', 0.25, 0.6)
    p.line([(18, 2), (22, 2)], 's5')
    p.rows(16, 9, """
.44
4k3
4k3
.44
""", {'4': 's5', '3': 's3', 'k': 's1'})
    p.line([(18, 18), (22, 18), (26, 17)], 's2')
    p.fill(box(22, 18, 26, 20) & head, 's1')
    # The face, turned right: brows, eyes, nose, teeth on the cigar.
    p.rows(22, 8, """
okkk..kk
..oooko.
..owio.o
...ss5..
.....5s.
....s4kk
..s.....
..kooooo
...wwwo.
...ls2..
""", {'o': 'o', 'k': 's0', 's': 's2', 'l': 's3', '2': 's2', '4': 's4', '5': 's5', 'w': 'w', 'i': 'i'})
    p.line([(28, 15), (33, 16)], 'c1', 2)
    p.line([(28, 16), (33, 17)], 'c0')
    p.fill(box(34, 15, 35, 17), 'f1')
    p.px(35, 16, 'f2')
    # The trigger hand under the stock, its fingers.
    p.fill(poly([(24, 36), (31, 38), (32, 43), (27, 43), (23, 40)]), 'g0')
    for x in (26, 28, 30):
        p.line([(x, 40), (x, 42)], 'g2')
    # The rifle: a pale shell with its hump, the charge line burning under it, a dark belly.
    gun = poly([(13, 27), (16, 23), (21, 25), (29, 28), (33, 28), (45, 36), (63, 50), (63, 54), (57, 53), (38, 45), (20, 36), (13, 32)])
    p.edge(gun, 'o')
    p.fill(gun, 'g1')
    p.fill(poly([(16, 24), (21, 26), (29, 28), (33, 28), (45, 36), (63, 51), (61, 51), (40, 40), (20, 31), (14, 28)]), 'g3')
    p.fill(poly([(20, 26), (29, 30), (45, 39), (60, 50), (40, 40), (22, 30)]), 'g4')
    p.line([(18, 25), (30, 31), (46, 40), (59, 49)], 'g5')
    p.line([(30, 28), (33, 28), (45, 36), (61, 49)], 'g5')
    p.line([(31, 30), (44, 38)], 'g2')
    p.line([(18, 32), (39, 43), (60, 53)], 'f0', 3)
    p.line([(20, 32), (39, 42), (60, 52)], 'f1', 2)
    p.line([(22, 33), (39, 42), (58, 51)], 'f3')
    p.pxs([(31, 29), (33, 30)], 'f1')
    p.pxs([(16, 27), (17, 28), (15, 29), (16, 30)], 'g0')
    p.fill(box(61, 51, 63, 54), 'f1')
    p.fill(box(62, 52, 63, 53), 'f3')
    # The left hand round the fore grip: its four fingers, the thumb along the belly.
    grip = poly([(34, 45), (38, 45), (49, 50), (48, 53), (43, 52), (35, 49)])
    p.edge(grip, 'o')
    p.fill(grip, 'g1')
    for x, y in ((36, 47), (39, 48), (42, 49), (45, 51)):
        p.line([(x, y), (x + 1, y)], 'g4')
        p.line([(x, y + 1), (x, y + 2)], 'g3')
        p.line([(x + 2, y), (x + 2, y + 2)], 'g0')
    return p


def scouts():
    p = Pic(PAL, [SKIN, RED, GUN])
    city(p)
    wind(p, 'k5', ((45, 11, 18), (55, 22, 8), (57, 37, 6), (0, 47, 15), (3, 57, 12)))
    cap = shot('m1', 22, 72, 330, 16)
    # Not the skyline the cut-out left between his limbs.
    sky = where(cap, lambda r, g, b: b > r + 4 and r > 60, box(20, 31, 29, 42) | box(48, 25, 54, 36) | box(30, 48, 51, 63))
    cap = {q: c for q, c in cap.items() if q not in sky}
    body = set(cap)
    head = poly([(27, 0), (44, 0), (45, 14), (28, 15)]) & where(cap, lambda r, g, b: r < 215)
    dress(p, cap, body, head)
    coat(p, cap, box(31, 0, 43, 5) & head, 'h1 h2 h2 h3', 0.2, 0.55)
    p.rows(31, 5, """
.kkkk...
oswio...
4s.ss.45
54.s..k4
4..s..4.
.koo....
..wk....
""", {'o': 'o', 'k': 's0', 's': 's2', '4': 's4', '5': 's5', 'w': 'w', 'i': 'i'})
    p.line([(28, 11), (32, 11)], 'c1')
    p.px(27, 11, 'f1')
    p.px(26, 11, 'f2')
    # The seams of the breastplate and the belly's plate.
    p.line([(35, 31), (39, 34), (43, 33), (47, 29)], 'r0')
    p.line([(35, 32), (39, 35), (43, 34), (47, 30)], 'r4')
    for x, y in ((51, 37), (51, 39), (52, 41)):  # the other fist at his hip
        p.line([(x, y), (x + 2, y)], 'g3')
    # The pistol out ahead of him: chrome over a dark frame, its cell's light, the guard's loop.
    loop = [(3, 31), (5, 35), (8, 39), (12, 40)]
    p.line(loop, 'o', 4)
    p.line(loop, 'q0', 2)
    p.line(loop, 'q1')
    gun = poly([(1, 24), (4, 22), (17, 26), (18, 31), (15, 32), (3, 29)])
    p.edge(gun, 'o')
    p.fill(gun, 'g2')
    p.fill(poly([(2, 24), (4, 23), (17, 27), (17, 28), (3, 26)]), 'g4')
    p.line([(4, 23), (16, 26)], 'g5')
    p.line([(5, 28), (13, 30)], 'q1')
    p.line([(6, 27), (12, 29)], 'g0')
    p.fill(box(12, 23, 14, 24), 'g3')
    p.fill(box(0, 23, 2, 28), 'q1')
    p.fill(box(0, 24, 1, 27), 'q2')
    # The fist round its grip, the four fingers one under the other.
    fist = poly([(10, 31), (16, 32), (17, 38), (13, 40), (10, 39)])
    p.edge(fist, 'o')
    p.fill(fist, 'g1')
    for y in (32, 34, 36, 38):
        p.line([(10, y), (12, y)], 'g4')
        p.px(13, y, 'g2')
        p.line([(10, y + 1), (13, y + 1)], 'g0')
    return p


def barrel(p, cx, cy):
    """One of the flak's six-sided barrels, straight at us."""
    r = 6
    six = [(cx - r, cy), (cx - 3, cy - 5), (cx + 3, cy - 5), (cx + r, cy), (cx + 3, cy + 5), (cx - 3, cy + 5)]
    m = poly(six)
    p.edge(m, 'o')
    p.bevel(m, 'g1 g2 g3 g4 g5', 2, flat=0.5)
    p.fill(ell(cx - 4, cy - 3, cx + 4, cy + 4), 'g1')
    p.fill(ell(cx - 3, cy - 2, cx + 3, cy + 3), 'o')
    p.line([(cx - 1, cy + 3), (cx + 2, cy + 2)], 'g2')
    p.pxs([(cx - 4, cy - 2), (cx - 3, cy - 3), (cx - 2, cy - 4)], 'q2')


def heavy():
    p = Pic(PAL, [SKIN, RED, GUN])
    city(p)
    blast(p, 'e0 e0 e1 e1 e2 e2', 30, 44, 44)
    p.pxs([(4, 22), (12, 13), (23, 11), (58, 20), (61, 33), (6, 36), (27, 6)], 'e3')
    p.pxs([(9, 18), (55, 12), (3, 29)], 'e4')
    cap = shot('m2', 4, 110, 384)
    body = set(cap)
    face = poly([(37, 8), (48, 8), (49, 13), (47, 18), (39, 18), (36, 14)])
    neck = poly([(35, 19), (47, 19), (47, 22), (35, 22)])
    dress(p, cap, body, (face | neck) & body)
    # The fire is not seen through the seams of the breastplate.
    p.fill({q for q in poly([(16, 26), (56, 26), (58, 44), (28, 44), (28, 38), (14, 34)]) if p.g[q][0] == 'e' and q[0] > 24}, 'g0')
    # The helmet: its shell red over a grey band, the cups at the ears, the bar at the chin.
    band = where(cap, lambda r, g, b: abs(r - g) < 25, box(30, 3, 51, 21)) - face - neck
    coat(p, cap, band, 'g0 g1 g2 g3 g4', 0.05, 0.6)
    p.line([(36, 8), (48, 8)], 'o')
    p.line([(33, 4), (40, 3), (49, 5)], 'g4')
    p.line([(35, 9), (35, 14), (38, 18)], 'g4')
    p.line([(38, 19), (47, 19), (49, 14)], 'g3')
    p.fill(neck, 's1')
    p.line([(36, 20), (38, 22)], 's3')
    # The face, square on: brows down, the cigar's ember at the middle of the mouth.
    p.rows(37, 9, """
.kkkk.kkkk.
.oowo.owoo.
..ki...ik..
45.s.54.s3.
45..s54.s3.
.4..kk4ks2.
..k.....k..
..kowwwok..
.3.koook.2.
..3.444.2..
""", {'o': 'o', 'k': 's0', 's': 's2', '2': 's1', '3': 's3', '4': 's4', '5': 's5', 'w': 'w', 'i': 'i'})
    p.fill(box(42, 16, 43, 17), 'f1')
    p.px(42, 16, 'f3')
    # Under his forearm the dirt had eaten the cut-out: the plate is whole.
    worn = {q for q in poly([(43, 45), (51, 43), (54, 52), (52, 63), (42, 63)]) if p.g[q][0] in 'eku'}
    p.fill(worn, 'r2')
    # The flak: the receiver running back from us, the sight, two barrels at the player.
    top = poly([(23, 44), (35, 44), (42, 55), (16, 55)])
    p.edge(top, 'o')
    p.grad(top, 'g3 g4 g5 g4 g3 g2', (17, 50), (41, 50))
    p.fill(poly([(26, 48), (32, 48), (34, 55), (24, 55)]), 'g2')
    p.line([(26, 48), (32, 48)], 'g1')
    p.line([(24, 45), (18, 54)], 'g5')
    p.edge(box(27, 41, 31, 44), 'o')
    p.fill(box(27, 41, 31, 44), 'g3')
    p.line([(27, 41), (31, 41)], 'g5')
    p.fill(box(29, 42, 29, 43), 'f1')
    p.fill(box(22, 56, 36, 63), 'g0')
    for cx in (21, 37):
        barrel(p, cx, 57)
    return p
