"""The ninja's squads: Assault, the yumi drawn; Scouts, the katana at a run; Heavy, a lit bomb held out at us."""
from ninja import HOOD, PAL as BASE, PLATE
from squad.kit import ALL, Pic, blast, bleed, box, coat, ell, outline, poly, shot, stroke, where, wind

PAL = {**BASE, 'e0': '#2a1230', 'e1': '#6c1f34', 'e2': '#b8482a', 'e3': '#f09038', 'e4': '#ffe08a'}


def night(p, moon=None):
    p.grad(ALL, 'n0 n1 n2 n3 n4', (0, 0), (0, 56), dither=0.9)
    for i, (x, y) in enumerate(((3, 5), (9, 13), (14, 3), (5, 22), (60, 34), (2, 34), (61, 3), (12, 30), (57, 10))):
        p.px(x, y, 'q2' if i % 2 else 'q0')
    if moon:
        m = ell(*moon)
        x0, y0, x1, y1 = moon
        p.edge(m, 'n4')
        p.ball(m, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 'q0 q1 q1 q2 q2', (-0.3, -0.4, 0.86), 0.3)


def dress(p, cap, body, plates=frozenset()):
    """His suit: black cloth, the steel of the pads and bracers, the leather of the belt and collar."""
    leather = where(cap, lambda r, g, b: r > 45 and r > b * 1.5 and r > g * 1.25, body)
    coat(p, cap, body, HOOD, 0.015, 0.5, 0.75, 2)
    coat(p, cap, plates & body, PLATE, 0.03, 0.4, 0.8, 2)
    coat(p, cap, leather, 'l0 l0 l1 l1 l2', 0.05, 0.42)
    outline(p, body)


def scales(p, m, k='h5', dark='h0', n=4):
    """The vest's lozenges, light on their upper left."""
    for x, y in m:
        if (x + y) % n == 0 or (x - y) % n == 0:
            p.px(x, y, dark)
        elif (x + y) % n == 1 and (x - y) % n == n - 1:
            p.px(x, y, k)


def belt(p, pts, w, bombs):
    """The sash, its three small bombs hung in it."""
    p.line(pts, 'o', w + 2)
    p.line(pts, 'l0', w)
    p.line(pts, 'l1', max(1, w - 2))
    for x, y in bombs:
        p.line([(x, y), (x, y + 2)], 'h6')
        p.px(x, y + 2, 'h4')


def assault():
    p = Pic(PAL, [HOOD, PLATE])
    night(p, (2, 4, 48, 50))
    cap = shot('n0', 118, 85, 290)
    body = {q for q in bleed(cap) if q[0] < 49 and not (q[1] in (31, 32) and q[0] > 35) and not (q[0] > 38 and q[1] > 42)}
    arms = box(13, 26, 20, 34) | box(42, 33, 48, 40) | box(30, 34, 36, 37)
    vest = poly([(20, 37), (27, 35), (31, 38), (37, 38), (39, 42), (37, 54), (22, 54), (18, 42)]) & body
    dress(p, cap, body, arms)
    scales(p, vest)
    p.rim(body, 'h5', ((0, -1),), box(8, 20, 48, 40))
    p.edge(body, 'o', ((0, -1),))
    for x in (14, 17, 20):
        p.line([(x, 28), (x, 33)], 'p1')
        p.line([(x + 1, 28), (x + 1, 32)], 'p4')
    for x in (43, 46):
        p.line([(x, 35), (x + 1, 39)], 'p4')
    belt(p, [(22, 56), (37, 56)], 4, ((25, 55), (28, 55), (31, 55)))
    # The hood, its eyes along the arrow, the steel of the mask.
    p.rows(27, 26, """
.kkkkkk.
.3oo3oo4
.4wi4wio
..444442
6.......
.66.666.
""", {'k': 's0', 'o': 'o', '3': 's3', '4': 's4', '2': 's2', 'w': 'w', 'i': 'i', '6': 'h6'})
    # The yumi: white lacquer at the tips, a red binding, a brown grip, higher than he is.
    limb = [(43, 0), (46, 5), (50, 11), (52, 18), (52, 34), (52, 50), (51, 57), (48, 63)]
    p.line(limb, 'o', 5)
    p.line(limb, 'l1', 3)
    for part, k, hi in ((limb[:4], 'q1', 'q2'), (limb[5:], 'q0', 'q1')):
        p.line(part, k, 3)
        p.line(part, hi)
    p.line([(51, 19), (51, 49)], 'l2')
    p.line([(53, 19), (53, 49)], 'l0')
    p.fill(box(49, 11, 52, 14) & stroke(limb, 3), 'r1')
    p.fill(box(50, 47, 54, 49), 'r0')
    # The string drawn to his cheek: dark across the moon, pale across the night.
    for a, b in (((42, 1), (29, 31)), ((29, 33), (47, 63))):
        for q in stroke([a, b]):
            if q not in body or q[1] > 33:
                p.px(*q, 'n3' if p.g.get(q) in ('q0', 'q1', 'q2') else 'q0')
    # The arrow, its steel point past the bow; the draw hand at the string, the fist on the grip.
    p.line([(27, 32), (55, 32)], 'o', 3)
    p.line([(27, 32), (55, 32)], 'q2')
    p.pxs([(24, 31), (25, 31), (26, 31), (24, 33), (25, 33), (26, 33)], 'r1')
    p.fill(poly([(55, 30), (60, 32), (55, 34)]), 'q2')
    p.pxs([(55, 34), (56, 33), (57, 33)], 'q0')
    hand = box(27, 31, 30, 35)
    p.edge(hand, 'o')
    p.fill(hand, 'h2')
    for y in (31, 33, 35):
        p.line([(28, y), (30, y)], 'h4')
    fist = box(49, 34, 54, 41)
    p.edge(fist, 'o')
    p.fill(fist, 'h1')
    for y in (34, 36, 38, 40):
        p.line([(50, y), (54, y)], 'h4')
        p.px(50, y, 'h5')
    return p


def scouts():
    p = Pic(PAL, [HOOD, PLATE])
    night(p, (18, 2, 58, 42))
    wind(p, 'n4', ((0, 14, 13), (0, 30, 7), (36, 50, 24), (40, 60, 20)))
    cap = shot('n1', 163, 75, 310, -8)
    body = {q for q in bleed(cap) if not (q[0] > 25 and 26 < q[1] < 36) and not (q[0] > 30 and q[1] < 40)}
    pads = poly([(7, 20), (16, 18), (17, 24), (17, 31), (8, 26)]) | poly([(26, 18), (31, 22), (30, 27), (26, 26)])
    dress(p, cap, body, pads)
    vest = poly([(17, 23), (21, 22), (25, 26), (25, 35), (13, 36), (14, 31), (18, 31)]) & body
    scales(p, vest, 'h4')
    # The moon behind him rims his back and his leading leg.
    p.rim(body, 'h6', ((0, -1), (1, 0)), box(17, 4, 31, 24))
    p.rim(body, 'h5', ((1, 0),), box(24, 38, 34, 63))
    p.rim(body, 'h4', ((0, -1), (-1, 0)), box(0, 14, 16, 63))
    p.line([(8, 21), (15, 20)], 'p5')
    p.line([(9, 26), (16, 30)], 'p4')
    p.line([(10, 24), (17, 28)], 'p5')
    belt(p, [(12, 38), (24, 40)], 3, ((13, 38), (16, 38), (19, 39)))
    p.line([(8, 53), (3, 57)], 'h3')
    for x, y in ((24, 57), (25, 60)):
        p.line([(x, y), (x + 5, y + 1)], 'p4')
    # The eyes in the slit of the hood, the steel under them.
    p.rows(19, 11, """
kkkkkkkk
3oo.3ook
4wi44wio
.344442k
66....66
..6666..
""", {'k': 's0', 'o': 'o', '.': 's3', '3': 's3', '4': 's4', '2': 's2', 'w': 'w', 'i': 'i', '6': 'h6'})
    p.line([(17, 17), (18, 21), (22, 23)], 'l2')
    # The katana, straight out ahead over his run, its light on the cloth under it.
    edge = [(27, 31), (61, 4)]
    p.shift((stroke(edge, 13)) & body, 1)
    p.line(edge, 'b0', 5)
    p.line(edge, 'b1', 4)
    p.line(edge, 'b2', 3)
    p.line(edge, 'b3')
    p.fill(poly([(60, 3), (63, 0), (63, 5)]), 'b2')
    # The guard, the hilt between his two fists.
    hilt = [(25, 32), (16, 37)]
    p.line(hilt, 'o', 5)
    p.line(hilt, 'l1', 2)
    p.line([(24, 29), (28, 35)], 'o', 4)
    p.line([(25, 29), (28, 34)], 'y1', 2)
    for x, y in ((20, 32), (15, 35)):
        m = box(x, y, x + 4, y + 4) - {(x, y), (x + 4, y + 4)}
        p.edge(m, 'o')
        p.fill(m, 'h3')
        p.line([(x + 1, y), (x + 3, y)], 'h6')
        for k in (0, 2, 4):
            p.line([(x + k, y + 1), (x + k, y + 3)], 'h1')
    return p


def heavy():
    p = Pic(PAL, [HOOD, PLATE])
    night(p)
    blast(p, 'e0 e0 e1 e1 e1 e2', 38, 40, 46)
    p.pxs([(4, 16), (12, 10), (23, 8), (58, 14), (30, 14), (22, 20)], 'e3')
    cap = shot('n2', 16, 106, 390)
    body = bleed(cap, 0.5)
    left = poly([(24, 31), (28, 23), (35, 22), (38, 26), (30, 30), (25, 34)])
    right = poly([(50, 24), (54, 22), (60, 25), (63, 30), (62, 35), (57, 38), (53, 32)])
    cuff = poly([(6, 41), (16, 41), (18, 44), (14, 50), (7, 48)]) | poly([(55, 54), (63, 50), (63, 63), (57, 63)])
    dress(p, cap, body, left | right | cuff)
    vest = (poly([(28, 34), (33, 29), (41, 29), (44, 40), (48, 29), (53, 34), (55, 40), (53, 51), (31, 51)])) & body
    coat(p, cap, vest, 'h1 h2 h3 h4 h5', 0.02, 0.4, 0.7, 2)
    scales(p, vest, 'h6', 'h1', 6)
    p.line([(41, 29), (44, 40), (48, 29)], 'h0')
    # The pads' lapped lames, laced in red.
    for m in (left, right):
        p.edge(m & body, 'o')
        p.rim(m & body, 'p5', ((0, -1),))
    for a, b in (((26, 32), (34, 26)), ((52, 28), (59, 31)), ((55, 34), (61, 30))):
        p.line([a, b], 'p4')
        p.line([(a[0], a[1] + 1), (b[0], b[1] + 1)], 'p0')
    for x, y in ((29, 25), (32, 24), (57, 25), (59, 27)):
        p.line([(x, y), (x - 1, y + 4)], 'r1')
    # The hood, the steel plate on his brow, the eyes, the muzzle of the mask.
    hood = poly([(38, 10), (39, 5), (44, 1), (49, 4), (52, 10), (51, 19), (45, 22), (39, 19)]) & body
    p.ball(hood, 44, 11, 9, 12, 'h0 h1 h1 h2 h3 h4', amb=0.05)
    p.rim(hood, 'e2', ((1, 0),), box(48, 3, 63, 16))
    p.fill(box(40, 6, 50, 8), 'h5')
    p.line([(40, 6), (49, 6)], 'q2')
    p.line([(40, 9), (50, 9)], 'o')
    p.rows(39, 10, """
kooookooook
3owio3owio2
44kk4442kk2
.4443334422
""", {'k': 's0', 'o': 'o', '3': 's3', '4': 's4', '2': 's2', 'w': 'w', 'i': 'i'})
    mask = poly([(39, 13), (43, 14), (45, 12), (47, 14), (51, 13), (50, 19), (45, 22), (40, 19)])
    p.tone(mask, 'h2 h3 h4 h5', lambda x, y: 0.9 - abs(x - 43) / 10 - (y - 13) / 16)
    p.line([(39, 13), (43, 14), (45, 12), (47, 14), (51, 13)], 'h6')
    p.line([(45, 13), (45, 16)], 'h6')
    for x in (43, 45, 47):
        p.line([(x, 18), (x, 20)], 'h0')
    p.pxs([(40, 15), (41, 17), (50, 15), (49, 17)], 'h0')
    p.line([(36, 16), (36, 20), (39, 24)], 'l1', 2)
    p.line([(35, 17), (36, 21)], 'l2')
    p.line([(52, 17), (52, 20), (50, 23)], 'l1', 2)
    p.line([(53, 17), (52, 21)], 'l2')
    p.line([(50, 32), (52, 35), (50, 38), (53, 39)], 'y1')
    belt(p, [(30, 56), (52, 56)], 6, ((32, 55), (36, 55), (40, 55)))
    p.edge(box(44, 54, 48, 58), 'l0')
    p.fill(box(44, 54, 48, 58), 'h5')
    p.fill(box(45, 55, 47, 57), 'l0')
    # The bomb held out at us: a copper ball in its brass straps, its fuse burning.
    ball = ell(4, 28, 20, 44)
    p.edge(ball, 'o')
    p.ball(ball, 12, 36, 8.5, 8.5, 'l0 l0 l1 l1 l2 l2')
    p.line([(11, 41), (16, 39), (19, 36)], 'y0')
    p.line([(11, 40), (16, 38), (20, 35)], 'y1')
    p.line([(14, 29), (15, 34), (14, 43)], 'y1')
    p.line([(15, 29), (16, 34), (15, 43)], 'y0')
    p.line([(18, 30), (20, 27), (22, 26)], 'o', 3)
    p.line([(18, 30), (20, 27), (22, 26)], 'l2')
    p.fill(ell(21, 23, 25, 27), 'e3')
    p.fill(box(22, 24, 24, 26), 'e4')
    p.px(23, 25, 'q2')
    p.pxs([(23, 20), (27, 25), (26, 21), (20, 22), (26, 29)], 'e4')
    p.pxs([(23, 21), (26, 25), (19, 21), (28, 28)], 'e3')
    # The hand under and round it: the thumb over the top, the four fingers from the far side.
    p.line([(3, 31), (6, 28), (10, 28)], 'o', 5)
    p.line([(3, 31), (6, 28), (10, 28)], 'h2', 3)
    p.line([(4, 29), (6, 27), (10, 27)], 'h5')
    for y, n in ((33, 9), (36, 9), (39, 8), (42, 7)):
        p.line([(1, y), (n, y)], 'o', 4)
        p.line([(1, y), (n, y)], 'h2', 2)
        p.line([(2, y - 1), (n - 1, y - 1)], 'h5')
        p.px(4, y - 1, 'h6')
    return p
