"""The ninja: hood and plate mask, lacquered shoulder plates, the katana raised before him."""
from art import ALL, Pic, box, ell, poly, stroke
from trace import capture, clean, halo, trace

PAL = {
    'o': '#04040a',
    'n0': '#07071c', 'n1': '#0c0c2e', 'n2': '#141644', 'n3': '#1e2462', 'n4': '#2c3884',  # night sky
    'q0': '#7c88b0', 'q1': '#b8c2dc', 'q2': '#eef2fa',  # the moon
    'h0': '#0a0a12', 'h1': '#14151f', 'h2': '#20222f', 'h3': '#313546', 'h4': '#4a5064', 'h5': '#717a90', 'h6': '#a8b4c8',  # hood, mask and scales
    's0': '#2e1610', 's1': '#6a3a26', 's2': '#a8663f', 's3': '#d8935f', 's4': '#f6c493',  # skin round the eyes
    'p0': '#0e1220', 'p1': '#1e2740', 'p2': '#33405e', 'p3': '#52627f', 'p4': '#8090aa', 'p5': '#c4d0de',  # shoulder plates
    'l0': '#5c2c0c', 'l1': '#a85a1c', 'l2': '#e08c38',  # the leather collar
    'r0': '#7c1620', 'r1': '#e03c3c',  # the lacing
    'b0': '#0a348c', 'b1': '#1a86e0', 'b2': '#68dcff', 'b3': '#f0ffff',  # the blade's light
    'y0': '#8a5c14', 'y1': '#e0ac38',  # the mark on his chest, the guard
    'w': '#f6f2ea', 'i': '#54601e',
}
HOOD = 'h0 h1 h2 h3 h4 h5 h6'
PLATE = 'p0 p1 p2 p3 p4 p5'


def draw(backdrop=True):
    p = Pic(PAL, [HOOD, PLATE, 's0 s1 s2 s3 s4', 'n0 n1 n2 n3 n4'])
    # Night, a great moon behind his head.
    p.grad(ALL, 'n0 n1 n2 n3 n4', (0, 0), (0, 56), dither=0.9)
    for i, (x, y) in enumerate(((3, 5), (9, 13), (14, 3), (5, 22), (60, 34), (2, 34), (61, 3), (12, 30), (57, 10))):
        p.px(x, y, 'q2' if i % 2 else 'q0')
    moon = ell(13, -4, 51, 34)
    p.edge(moon, 'n4')
    p.ball(moon, 32, 15, 19, 19, 'q0 q1 q1 q2 q2', (-0.3, -0.4, 0.86), 0.3)
    for x0, y0, x1, y1 in ((15, 12, 18, 16), (47, 20, 49, 23), (18, 22, 19, 24), (46, 6, 48, 8)):
        p.fill(ell(x0, y0, x1, y1), 'q0')

    if not backdrop:
        p.g.clear()  # the figure alone (modes.py)
    cap = capture('ninja', 230, 50, 600)
    # Not the sky left along the hood's edge by the cut-out.
    body = {q for q, c in cap.items() if c[2] < 70 or q[1] > 14}
    left = poly([(0, 47), (5, 41), (12, 38), (20, 38), (25, 42), (25, 60), (20, 59), (10, 53), (0, 53)]) & body
    right = poly([(46, 37), (50, 38), (58, 43), (61, 52), (60, 61), (56, 58), (50, 46)]) & body
    trace(p, cap, body, HOOD, 0.02, 0.42, 0.75)
    trace(p, cap, left | right, PLATE, 0.04, 0.62, 0.8)
    clean(p, body, 2)
    halo(p, body, 'o')
    # The hood: its cloth smooth, lit from the upper left, a seam down the middle.
    hood = poly([(23, 8), (28, 4), (33, 3), (38, 4), (43, 8), (45, 15), (45, 20), (42, 14), (35, 14), (29, 17), (25, 16), (25, 36), (22, 30), (20, 20), (20, 13)]) & body
    p.ball(hood, 31, 16, 14, 16, 'h0 h1 h1 h2 h3 h4', amb=0.05)
    # The moon behind him rims the hood (the user, 2026-12-19: realistic tiles, a rim light on
    # the edge turned to the backdrop's light).
    up = box(0, 0, 63, 22)
    p.rim(hood, 'h4', ((0, -2), (2, 0), (-2, 0)), up)
    p.rim(hood, 'q1', ((0, -1), (1, 0), (-1, 0)), up)
    p.rim(hood, 'q2', ((0, -1),), box(26, 0, 40, 6))
    p.line([(34, 4), (38, 8), (40, 13)], 'h0')
    p.line([(29, 17), (35, 14), (42, 14), (45, 18)], 'h0')
    # The eyes in the slit of the hood.
    slit = poly([(28, 18), (32, 15), (43, 15), (45, 19), (44, 22), (39, 20), (35, 22), (31, 22), (28, 20)])
    p.fill(slit, 's2')
    p.fill(slit & box(26, 18, 38, 22), 's3')
    p.fill(slit & box(39, 14, 46, 22), 's1')
    p.rows(28, 15, '''
....kk1111kk.....
...kooookkooook..
..1.kooooo2oook..
.4.owiiowk.owiok.
.44.kkkk33.kkk1..
..444433321111...
''', {'o': 'o', 'k': 's0', '1': 's1', '2': 's2', '3': 's3', '4': 's4', 'w': 'w', 'i': 'i'})
    # The mask: a steel muzzle, a bright edge under the eyes, a grille at the cheek.
    mask = poly([(25, 17), (28, 21), (32, 23), (36, 22), (39, 20), (42, 23), (45, 22), (44, 34), (36, 35), (30, 33), (27, 27)])
    p.tone(mask, 'h1 h2 h3 h4 h5', lambda x, y: 0.75 - abs(x - 35) / 16 - (y - 20) / 34)
    grille = poly([(27, 22), (33, 25), (34, 30), (31, 33), (29, 31)])
    p.grad(grille, 'h4 h3 h2 h1', (28, 23), (33, 32))
    for x, y in grille:
        if (x + y) % 2 and x % 2:
            p.px(x, y, 'h0')  # its holes
    p.line([(25, 16), (28, 21), (32, 23), (36, 23), (39, 21), (42, 23), (45, 22)], 'h6')
    p.line([(25, 17), (26, 24), (29, 32), (32, 34)], 'h5')
    p.line([(39, 23), (39, 27)], 'h1')
    p.pxs([(38, 24), (38, 25), (40, 24), (40, 25)], 'h2')
    for x in (37, 39, 41):
        p.line([(x, 29), (x, 32)], 'h0')
    p.line([(36, 35), (44, 34)], 'h0')
    # The collar, leather, standing open round his neck.
    p.fill(poly([(17, 31), (21, 30), (23, 34), (24, 38), (20, 36)]), 'l0')
    p.line([(17, 31), (18, 36), (23, 39), (28, 42)], 'l1', 2)
    p.line([(17, 31), (21, 30)], 'l2')
    p.line([(18, 35), (23, 38), (28, 41)], 'l2')
    p.line([(44, 35), (46, 38), (44, 42)], 'l1', 2)
    p.line([(45, 36), (46, 39)], 'l2')
    # The shoulder plates: three lapped lames each, laced in red.
    for pts in ([(0, 47), (6, 43), (14, 42), (19, 46), (24, 46)], [(0, 51), (8, 48), (14, 49), (19, 52), (25, 52)]):
        p.line([(x, y + 1) for x, y in pts], 'p0')
        p.line(pts, 'p4')
    p.line([(0, 53), (9, 53), (16, 57), (22, 60)], 'p5')
    for x, y in ((5, 42), (11, 41), (15, 42)):
        p.line([(x, y), (x - 3, y + 8)], 'r1')
        p.line([(x + 1, y), (x - 2, y + 8)], 'r0')
    p.line([(49, 39), (52, 46), (57, 53), (59, 53)], 'p4')
    p.line([(47, 41), (51, 49), (56, 57)], 'p3')
    p.line([(57, 43), (60, 49)], 'r1')
    # The scale vest: lozenges, open down the middle.
    for m in (poly([(28, 48), (36, 48), (40, 63), (25, 63), (26, 54)]), poly([(43, 48), (49, 48), (56, 58), (56, 63), (41, 63)])):
        p.fill(m, 'h2')
        for x, y in m:
            u, v = (x + y) % 4, (x - y) % 4
            if u == 0 or v == 0:
                p.px(x, y, 'h0')
            elif u == 1 and v == 3 or u == 1 and v == 1:
                p.px(x, y, 'h5' if y < 56 else 'h4')
        p.rim(m, 'h5', ((-1, 0), (0, -1)))
    return blade(p, body)


def blade(p, body):
    """The katana held up before his far shoulder, its light on what it passes."""
    edge = [(44, 63), (59, 12)]
    p.shift((stroke(edge, 13) - stroke(edge, 9)) & body, 1)
    p.shift(stroke(edge, 9) & body, 2)
    p.line(edge, 'b0', 6)
    p.line(edge, 'b1', 4)
    p.line(edge, 'b2', 3)
    p.line([(44, 63), (58, 15)], 'b3')
    p.line([(45, 63), (59, 15)], 'b3')
    p.fill(poly([(57, 14), (61, 14), (62, 6)]), 'b2')
    p.line([(60, 13), (62, 6)], 'b3')
    return p
