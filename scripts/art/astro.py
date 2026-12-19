"""The astronaut: white plates and breather under a green visor, the Earth behind him."""
from art import ALL, Pic, box, ell, poly
from trace import capture, clean, halo, trace, where

PAL = {
    'o': '#06060c',
    'n0': '#0a0818', 'n1': '#150f2e', 'n2': '#241848', 'n3': '#3a2464', 'n4': '#58347e',  # space, its nebula
    'q0': '#9ac8f4', 'q1': '#ffffff',  # stars
    'e0': '#0c2450', 'e1': '#1c5494', 'e2': '#3c92cc', 'e3': '#a8e4f8', 'l0': '#2c7048', 'l1': '#64a458',  # the Earth
    'a0': '#1a1c28', 'a1': '#343a4e', 'a2': '#58627c', 'a3': '#8a94ac', 'a4': '#bcc4d4', 'a5': '#e4e8ee', 'a6': '#ffffff',  # white plates
    'v0': '#04140e', 'v1': '#0a3022', 'v2': '#14604a', 'v3': '#3cb07c', 'v4': '#c0ffd8',  # the visor
    'g0': '#0c0d14', 'g1': '#1e212c', 'g2': '#383e4c', 'g3': '#5c6678', 'g4': '#8c9aac',  # under-suit, hose, gloves
    'r0': '#7c1420', 'r1': '#e0343c', 'r2': '#ff9c90',  # red trim, the pack's lights
}
WHITE = 'a0 a1 a2 a3 a4 a5 a6'
SUIT = 'g0 g1 g2 g3 g4'


def draw(backdrop=True):
    p = Pic(PAL, [WHITE, SUIT, 'v0 v1 v2 v3 v4'])
    p.grad(ALL, 'n0 n1 n2 n3 n4', (6, 0), (60, 70), dither=0.9)
    for i, (x, y) in enumerate(((4, 4), (11, 10), (20, 3), (3, 18), (9, 25), (54, 3), (61, 34), (56, 38), (14, 17), (48, 2), (62, 2), (2, 31))):
        p.px(x, y, 'q1' if i % 3 == 0 else 'q0')
    p.pxs([(11, 9), (11, 11), (10, 10), (12, 10)], 'q0')
    # The Earth over his shoulder.
    earth = ell(45, 7, 71, 33)
    p.ball(earth, 58, 20, 13, 13, 'e0 e1 e1 e2 e2 e3', (0.3, -0.6, 0.74), 0.05)
    p.fill((ell(53, 12, 62, 18) | ell(58, 16, 64, 25)) & earth, 'l0')
    p.fill((ell(55, 12, 61, 15) | ell(60, 17, 63, 21)) & earth, 'l1')
    p.line([(52, 21), (57, 22)], 'q1')
    p.line([(56, 10), (61, 10)], 'q1')
    p.edge(earth, 'e2', ((1, 0), (0, -1)))

    if not backdrop:
        p.g.clear()  # the figure alone (modes.py)
    cap = capture('astro', 230, 140, 620)
    body = set(cap)
    red = where(cap, lambda r, g, b: r > 60 and r > g * 1.5)
    hose = ell(7, 30, 20, 38)
    dark = where(cap, lambda r, g, b: max(r, g, b) < 34) | (hose & body)
    trace(p, cap, body, WHITE, 0.02, 1.0, 0.6)
    trace(p, cap, dark, SUIT, 0.0, 0.45)
    trace(p, cap, red, 'r0 r1', 0.05, 0.35)
    clean(p, body, 2)
    halo(p, body, 'o')
    # Helmet: crest, shell, the side of the jaw.
    p.line([(32, 2), (42, 5)], 'a6')
    p.fill(box(35, 4, 43, 6), 'a2')
    for x in (36, 38, 40, 42):
        p.px(x, 5, 'a0')
    p.line([(34, 7), (44, 8), (48, 12)], 'a4')
    p.line([(29, 11), (34, 11), (49, 14)], 'a6')
    p.line([(30, 12), (34, 12), (49, 15)], 'a3')
    # The visor: deep green, a band of light across it.
    visor = poly([(28, 13), (34, 13), (48, 16), (48, 22), (45, 21), (42, 19), (36, 19), (33, 21), (28, 17)])
    p.edge(visor, 'o')
    p.grad(visor, 'v2 v1 v1 v0', (28, 14), (48, 20))
    p.fill(poly([(31, 13), (34, 13), (31, 19), (29, 18)]) & visor, 'v3')
    p.line([(32, 14), (30, 17)], 'v4')
    p.line([(37, 14), (35, 18)], 'v3')
    p.line([(42, 16), (47, 17)], 'v2')
    # The Earth mirrored small in the visor's curve, and its blue light on the edges turned to it
    # (the user, 2026-12-19: realistic tiles, a rim light from the backdrop).
    p.pxs([(44, 18), (45, 18), (46, 19)], 'e2')
    p.pxs([(45, 19), (44, 19)], 'l0')
    p.px(46, 18, 'e3')
    lit = {q for q in body if (q[0] + 1, q[1]) not in body and q[0] > 30 and q[1] < 48}
    p.fill(lit, 'e3')
    p.fill({(x - 1, y) for x, y in lit if (x - 1, y) in body and y < 40}, 'a4')
    # The breather: a lit cheek, a grille of dark slots.
    nose = poly([(36, 22), (40, 20), (45, 22), (47, 25), (47, 34), (44, 37), (33, 36), (34, 27)])
    p.edge(nose, 'a0')
    p.grad(nose, 'a6 a6 a5 a4 a3', (34, 28), (48, 30))
    for y in (25, 28, 31, 34):
        p.line([(40, y), (46, y)], 'o')
        p.line([(40, y + 1), (46, y + 1)], 'a5')
    p.line([(19, 22), (19, 32), (23, 35)], 'a2')
    p.line([(24, 25), (24, 29), (30, 29)], 'a2')
    p.line([(26, 13), (26, 18)], 'a2')
    p.fill(box(20, 15, 21, 21), 'a1')
    p.fill(box(48, 25, 49, 32), 'a2')
    p.line([(49, 25), (49, 32)], 'a4')
    # The lamp at the back of the helmet, and its glow.
    p.fill(box(14, 19, 15, 30), 'r1')
    p.line([(15, 20), (15, 29)], 'r2')
    # The breathing hose.
    p.tube([(9, 36), (10, 33), (14, 33), (19, 34)], 4, SUIT)
    # Neck and the yoke's dark bands.
    p.line([(20, 38), (34, 39), (47, 40)], 'o', 2)
    # The near side: pack, shoulder plate and upper arm parted, the sun on their left.
    pack = poly([(0, 44), (3, 38), (8, 38), (6, 50), (4, 63), (0, 63)])
    p.form(pack, 'a2 a3 a4 a5 a6', amb=0.25)
    p.line([(1, 50), (0, 62)], 'r1')
    arm = poly([(5, 52), (12, 49), (18, 51), (21, 58), (20, 63), (3, 63)])
    p.form(arm, 'a1 a2 a3 a4 a5 a6 a6', amb=0.12)
    pad = poly([(4, 44), (8, 39), (14, 39), (18, 43), (19, 48), (13, 50), (6, 53), (4, 50)])
    p.form(pad, 'a1 a2 a3 a4 a5 a6 a6', amb=0.12)
    p.line([(6, 50), (12, 47), (18, 46)], 'r1')
    p.line([(6, 51), (12, 48), (18, 47)], 'r0')
    p.pxs([(8, 42), (12, 44), (11, 56), (15, 58), (14, 55), (8, 60)], 'a1')  # chips in the paint
    # The chest: its marks, the red stripe on the far shoulder.
    for x in (25, 27, 29, 31):
        p.line([(x, 53), (x, 54)], 'a0')
    for y in (56, 58, 60):
        p.line([(47, y), (50, y)], 'r1')
    p.line([(52, 49), (60, 53)], 'r1')
    p.line([(52, 50), (60, 54)], 'r0')
    return p
