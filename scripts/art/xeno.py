"""The xenomorph: the long black dome, teeth bared under it, blue chitin and back spines."""
from art import ALL, Pic, box, ell, poly
from trace import capture, clean, halo, trace

PAL = {
    'o': '#030308',
    'k0': '#040c0c', 'k1': '#0a1c18', 'k2': '#123428', 'k3': '#20583a', 'k4': '#48904c', 'k5': '#a0d468',  # the hive's acid haze
    'b0': '#080a18', 'b1': '#121834', 'b2': '#202c5a', 'b3': '#364a88', 'b4': '#5a78b8', 'b5': '#94b4e0', 'b6': '#dcecff',  # blue chitin
    'd0': '#050709', 'd1': '#0f1514', 'd2': '#1e2824', 'd3': '#3a473c', 'd4': '#6c7a60', 'd5': '#b0b898', 'd6': '#fdfff0',  # the dome's gloss
    'm0': '#200810', 'm1': '#5c1822', 't0': '#8c8878', 't1': '#f4f0e0',  # the maw, its teeth
    'a': '#c0f8a0',  # drool
}
CHITIN = 'b0 b1 b2 b3 b4 b5 b6'
DOME = 'd0 d1 d2 d3 d4 d5 d6'


def draw(backdrop=True):
    p = Pic(PAL, [CHITIN, DOME, 'k0 k1 k2 k3 k4 k5'])
    # The hive: an acid haze glowing behind its back, ribs of resin closing overhead.
    p.ball(ALL, 46, 48, 60, 52, 'k0 k1 k2 k3 k4', (0, 0, 1), 0.0, dither=0.9)
    for pts in ([(0, 26), (4, 12), (14, 0)], [(63, 44), (61, 22), (50, 0)], [(63, 14), (58, 0)], [(0, 9), (5, 0)]):
        p.line(pts, 'k0', 4)
        p.line([(x + 1, y + 1) for x, y in pts], 'k1')

    if not backdrop:
        p.g.clear()  # the figure alone (modes.py)
    cap = capture('xeno', 200, 115, 680)
    body = set(cap)
    dome = poly([(18, 11), (18, 6), (21, 2), (26, 2), (31, 3), (38, 10), (43, 15), (47, 23), (50, 30), (51, 37), (50, 43), (47, 47), (43, 48), (38, 44), (33, 36), (32, 28), (31, 20), (27, 13), (24, 11)]) & body
    trace(p, cap, body, CHITIN, 0.04, 0.72, 0.8)
    trace(p, cap, dome, DOME, 0.02, 0.9, 0.75)
    clean(p, body, 2)
    halo(p, body, 'o')
    p.edge(dome, 'o')
    # The hive's acid haze behind it rims the chitin's edges turned to it (the user, 2026-12-19:
    # realistic tiles, a rim light from the backdrop).
    open_ = {q for q in body - dome if (q[0] + 1, q[1]) not in body or (q[0], q[1] - 1) not in body}
    p.fill(open_ & box(0, 0, 63, 63), 'k4')
    p.fill({q for q in open_ if (q[0] + 1, q[1]) not in body and q[0] > 30}, 'k5')
    # The back spines, thick and ringed, curving off the frame.
    for pts in ([(16, 41), (8, 38), (0, 31)], [(12, 50), (6, 47), (0, 43)]):
        p.tube(pts, 5, 'b1 b2 b3 b4 b5 b6', amb=0.2)
        for x, y in pts[1:2]:
            p.line([(x - 1, y - 2), (x - 2, y + 2)], 'b1')
            p.line([(x + 3, y - 1), (x + 2, y + 3)], 'b1')
    # The chest: ribs swept back from the breastbone, shade under each.
    chest = poly([(20, 46), (33, 47), (40, 57), (49, 52), (50, 63), (18, 63)]) & body
    p.fill(chest, 'b1')
    for k in range(5):
        y = 48 + k * 4
        rib = [(18, y + 3), (23, y), (30, y + 1), (37, y + 6)]
        p.line([(x, j + 1) for x, j in rib], 'b3', 2)
        p.line(rib, 'b4')
        p.line(rib[1:3], 'b5')
        p.line([(x, j + 3) for x, j in rib], 'b0')
    for k in range(3):
        y = 55 + k * 4
        p.line([(41, y + 4), (46, y + 1), (50, y - 2)], 'b3')
        p.line([(41, y + 5), (46, y + 2), (50, y - 1)], 'b0')
    p.line([(39, 58), (39, 63)], 'b4')
    # The shoulder's ball and the arm under it.
    p.form(poly([(10, 55), (19, 55), (18, 63), (10, 63)]), 'b0 b1 b2 b3 b4 b5', amb=0.1)
    p.form(ell(9, 43, 20, 57), 'b0 b1 b2 b3 b4 b5 b6', amb=0.12)
    p.line([(13, 50), (15, 55)], 'b2')
    p.line([(17, 48), (17, 54)], 'b1')
    # The dome's far edge catches the haze, and a second thin light runs inside it.
    p.line([(32, 4), (43, 15), (48, 25), (51, 36), (50, 42)], 'k3')
    p.line([(38, 12), (44, 22), (47, 33)], 'd3')
    # The ribbed tubes under the dome.
    for k, (a, b) in enumerate((((20, 14), (28, 26)), ((22, 13), (29, 24)), ((25, 13), (31, 24)))):
        p.line([a, b], ('b1', 'b3', 'b5')[k])
    for y in range(14, 35, 2):
        x = 27 + min(4, (y - 12) // 2)
        p.px(x, y, 'b1')
        p.px(x, y + 1, 'b5')
        p.px(x - 1, y + 1, 'b4')
    # The maw, open under the dome: lips drawn back, long teeth, drool.
    maw = poly([(31, 38), (35, 42), (39, 46), (44, 49), (48, 48), (47, 53), (43, 57), (38, 55), (34, 48), (31, 43)])
    p.edge(maw, 'o')
    p.fill(maw, 'd3')
    p.rim(maw, 'd5', ((-1, 0),))
    p.fill(poly([(36, 45), (40, 48), (44, 50), (47, 49), (46, 53), (42, 54), (38, 51)]), 'm0')
    p.fill(poly([(39, 50), (43, 52), (45, 52), (42, 53)]), 'm1')
    for x, y, h in ((37, 46, 2), (39, 48, 3), (41, 49, 2), (43, 50, 3), (45, 50, 2), (47, 49, 2)):
        p.line([(x, y), (x, y + h - 1)], 't1')
    for x, y in ((38, 51), (40, 53), (42, 54), (44, 54), (46, 52)):
        p.px(x, y, 't1')
        p.px(x, y + 1, 't0')
    p.line([(43, 56), (43, 61)], 'a')
    p.line([(39, 55), (39, 58)], 'a')
    p.px(43, 63, 'a')
    return p
