"""The Hunter: battered steel mask and crest, ringed dreadlocks, his wrist blades raised."""
from art import ALL, Pic, box, ell, poly, stroke
from trace import capture, chrome, clean, halo, trace

PAL = {
    'o': '#050608',
    'k0': '#0a1410', 'k1': '#12241a', 'k2': '#1e3a24', 'k3': '#345a2c', 'k4': '#6a8a38', 'k5': '#d0cc70',  # the jungle, the sun through it
    'b0': '#121416', 'b1': '#292c2e', 'b2': '#484b4a', 'b3': '#6e706a', 'b4': '#9c9b90', 'b5': '#ceccc0', 'b6': '#ffffff',  # steel
    'd0': '#0b1216', 'd1': '#182830', 'd2': '#2c4650', 'd3': '#4a6c74',  # dreadlocks
    'n0': '#170f0c', 'n1': '#33221a', 'n2': '#54382a',  # the brown ones
    'y0': '#6a3c1c', 'y1': '#b87444', 'y2': '#eab488', 'y3': '#fff0d8',  # copper rings
    'r0': '#7a1008', 'r1': '#f03c18', 'r2': '#ffb070',  # the eyes, the cannon's light
    'h0': '#33280f', 'h1': '#5e4c24', 'h2': '#8c753c', 'h3': '#bca45e',  # his hand
    'x0': '#1a2418', 'x1': '#34442c', 'x2': '#58684a',  # the jungle mirrored in the steel
    'w1': '#7890a2', 'w2': '#c0d4e0', 'w3': '#ffffff',  # wrist blades
}
STEEL = 'b0 b1 b2 b3 b4 b5 b6'


MASK = [(12, 4), (16, 6), (20, 2), (27, 0), (33, 4), (41, 8), (46, 16), (46, 24), (42, 36), (42, 50), (34, 50), (27, 47), (21, 40), (19, 30), (16, 20)]


def lock(p, pts, ramp, rings):
    """A dreadlock: an outlined cord lit on its left, a copper ring at each share of its length."""
    cord = stroke(pts, 3)
    p.edge(cord, 'o')
    steps = ramp.split()
    for x, y in cord:
        p.px(x, y, steps[-1] if (x - 1, y) not in cord else steps[-3] if (x + 1, y) not in cord else steps[-2])
    top, length = pts[0][1], pts[-1][1] - pts[0][1]
    for r in rings:
        y0 = round(top + r * length)
        for y in range(y0, y0 + 5):
            row = sorted(x for x, j in cord if j == y)
            for k, x in enumerate(row):
                p.px(x, y, 'y0' if y == y0 + 4 else ('y2', 'y3', 'y1', 'y0')[min(3, k)] if y > y0 else 'y1')


def draw(backdrop=True):
    p = Pic(PAL, [STEEL, 'd0 d1 d2 d3', 'n0 n1 n2', 'y0 y1 y2 y3', 'k0 k1 k2 k3 k4 k5'])
    # The jungle: sun through the mist behind him, dark leaves across the corners.
    p.ball(ALL, 48, 30, 46, 46, 'k0 k1 k2 k3 k4', (0, 0, 1), 0.0, dither=0.9)
    for base, tip, w in (((0, 0), (14, 12), 5), ((0, 14), (10, 20), 4), ((63, 0), (50, 8), 5), ((56, 0), (54, 12), 3), ((63, 52), (56, 40), 5), ((0, 30), (5, 22), 4)):
        (x0, y0), (x1, y1) = base, tip
        leaf = poly([(x0 - w, y0), (x1, y1), (x0, y0 + w), (x0 + w // 2, y0)])
        p.fill(leaf, 'k0')
        p.line([base, tip], 'k2')

    if not backdrop:
        p.g.clear()  # the figure alone (modes.py)
    cap = capture('hunter', 270, 0, 680)
    body = set(cap)
    trace(p, cap, body, STEEL, 0.05, 0.92, 0.8)
    clean(p, body, 2)
    # The crest as polished steel (the user, 2026-12-19: realistic tiles): it mirrors the sky on
    # top, the jungle in a dark band across, the ground under, with the sun's hard spot.
    crest = poly(MASK) & body
    chrome(p, cap, crest, (29, 19), (18, 21), 'b3 b4 b4 b5', 'b1 x0 x1 x2', 'b2 b3 b3 b4', 'b5 b6', wear=0.9, band=(-0.8, -0.3))
    p.rim(crest, 'k5', ((1, 0),), box(30, 0, 63, 30))  # the sun behind catches its far edge
    # Behind the mask: the dark of his neck and hood of hair, which the locks hang from.
    back = poly([(2, 30), (8, 22), (16, 19), (20, 34), (28, 48), (42, 50), (46, 28), (52, 36), (55, 63), (12, 63), (14, 46), (2, 46)]) - poly(MASK)
    p.fill(back, 'd0')
    halo(p, body | back, 'o')
    # The shoulder plate.
    pad = poly([(0, 47), (7, 46), (14, 48), (17, 54), (17, 63), (0, 63)])
    p.form(pad, STEEL, amb=0.18)
    p.line([(0, 55), (7, 52), (16, 56)], 'b2')
    p.line([(0, 56), (7, 53), (16, 57)], 'b5')
    # The far shoulder's plate, in the shade.
    far = poly([(45, 49), (52, 46), (59, 49), (63, 56), (63, 63), (46, 63)])
    p.edge(far, 'o')
    p.bevel(far, 'b1 b2 b2 b3 b4 b5', 3, flat=0.4)
    p.line([(47, 55), (54, 53), (62, 58)], 'b1')
    p.line([(47, 56), (54, 54), (62, 59)], 'b4')
    # The net over his chest, a bone on its cord.
    skin = poly([(26, 57), (42, 57), (44, 63), (25, 63)])
    p.fill(skin, 'n1')
    for x, y in skin:
        if (x + y) % 4 == 0 or (x - y) % 4 == 0:
            p.px(x, y, 'o')
    # The dreadlocks, one by one, each with its copper rings.
    for pts, ramp, rings in (
        ([(14, 21), (7, 26), (3, 36), (2, 46)], 'd0 d1 d2 d3', (0.22, 0.75)),
        ([(46, 28), (52, 36), (54, 46), (56, 63)], 'n0 n1 n2', (0.2, 0.72)),
        ([(15, 22), (9, 30), (7, 40), (6, 47)], 'n0 n1 n2', (0.3,)),
        ([(44, 30), (47, 38), (49, 50), (49, 63)], 'd0 d1 d2 d3', (0.18,)),
        ([(17, 23), (12, 32), (13, 44), (16, 63)], 'n0 n1 n2', (0.24, 0.75)),
        ([(19, 25), (18, 36), (21, 48), (25, 63)], 'd0 d1 d2 d3', (0.26, 0.34)),
    ):
        lock(p, pts, ramp, rings)
    # The crest's rim, lit, and the line where it meets the mask.
    p.line([(16, 8), (17, 18), (22, 26), (30, 33), (38, 35)], 'b1')
    p.line([(17, 6), (21, 2), (27, 1)], 'b5')
    p.line([(37, 8), (42, 16), (43, 24)], 'b0')
    p.line([(38, 8), (43, 12), (46, 19)], 'b4')
    for pts in ([(28, 7), (32, 6)], [(31, 11), (35, 14)], [(26, 22), (32, 25)], [(33, 19), (36, 23)]):
        p.line(pts, 'b5')
    # The eyes, burning in the slot under the crest.
    # The two on one line, the same slant either side of the mask's ridge (x = 37).
    slot = poly([(25, 29), (31, 33), (36, 34), (40, 34), (43, 32), (43, 36), (37, 38), (30, 37)])
    p.fill(slot, 'o')
    p.pxs([(29, 34), (30, 34), (31, 35), (34, 36), (43, 34), (38, 36)], 'r0')
    p.pxs([(30, 35), (31, 35), (32, 35), (33, 35), (32, 36), (33, 36), (42, 34), (41, 35), (40, 35), (40, 36), (39, 36)], 'r1')
    p.pxs([(32, 35), (33, 36), (40, 35)], 'r2')
    # The muzzle of the mask: a plane lit, a plane in the shade, a ridge between.
    jaw = poly([(21, 32), (25, 31), (30, 37), (36, 39), (35, 49), (28, 46), (22, 40)])
    p.grad(jaw, 'b2 b3 b4 b5', (22, 46), (36, 36), dither=0.3)
    p.fill(poly([(36, 39), (42, 38), (42, 49), (35, 49)]), 'b2')
    p.line([(36, 39), (42, 38)], 'b4')
    p.line([(36, 39), (35, 48)], 'b6')
    p.line([(22, 33), (30, 41), (31, 46)], 'b2')
    p.line([(23, 33), (31, 41), (32, 46)], 'b5')
    p.line([(37, 42), (42, 41)], 'b1')
    p.line([(37, 45), (42, 44)], 'b1')
    p.line([(22, 41), (28, 47), (34, 50), (42, 50)], 'o')
    p.pxs([(26, 40), (27, 43), (33, 43), (25, 37), (39, 40)], 'b1')  # battered
    p.form(ell(19, 23, 22, 26), 'b1 b3 b5 b6')  # the hinge
    # The cannon's light over his shoulder.
    p.tube([(47, 20), (55, 23)], 4, STEEL)
    p.fill(box(56, 22, 57, 24), 'r1')
    p.px(57, 23, 'r2')
    return claws(p)


def claws(p):
    """His right fist raised, on the left of the picture: two thin blades out of the cuff, over the
    back of the hand and far past the knuckles."""
    # The forearm's cuff, flared at the elbow.
    cuff = poly([(1, 54), (16, 54), (19, 63), (0, 63)])
    p.edge(cuff, 'o')
    p.grad(cuff, 'b5 b4 b3 b3 b2 b1', (1, 58), (19, 60))
    p.line([(1, 59), (17, 59)], 'b1')
    p.line([(1, 60), (17, 60)], 'b4')
    # The fist: the back of the hand, then four fingers closed towards us, the thumb across them.
    fist = poly([(9, 43), (11, 41), (17, 41), (20, 43), (20, 50), (17, 53), (9, 53)])
    p.edge(fist, 'o')
    p.grad(fist, 'h0 h1 h1 h2', (20, 47), (9, 45))
    # The back of the hand turned to the key light, the four curled fingers each a rounded knuckle
    # (the user, 2026-12-19: volume on the tiles), the thumb laid across the two lower ones.
    p.grad(box(9, 42, 12, 52) & fist, 'h1 h2 h3', (12, 52), (9, 43))
    for y in (41, 44, 47, 50):
        p.grad(box(13, y, 20, y + 1) & fist, 'h3 h2 h2 h1 h0', (13, y), (21, y + 1))
        p.line([(12, y + 2), (20, y + 2)], 'h0')
        p.px(13, y, 'k5')  # the knuckle's shine
    p.line([(10, 49), (16, 48)], 'h3')
    p.line([(10, 50), (16, 49)], 'h2')
    p.line([(10, 51), (16, 50)], 'h0')
    # The blades: two pixels wide, parallel, tapered to a point.
    for x, top in ((1, 14), (5, 9)):
        m = box(x, top + 4, x + 1, 53) | {(x + 1, top + k) for k in range(4)}
        p.edge(m, 'o')
        p.fill(m, 'w2')
        p.line([(x, top + 4), (x, 53)], 'w3')
        p.line([(x + 1, 30), (x + 1, 53)], 'w1')
        p.px(x + 1, top, 'w3')
    p.fill(box(0, 51, 7, 53), 'b1')  # their housing on the cuff
    p.line([(0, 51), (7, 51)], 'b4')
    p.line([(1, 54), (16, 54)], 'b6')  # the cuff's lip
    return p
