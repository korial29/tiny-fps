"""The marine: shaved head, a cigar in his teeth, red plates, the laser rifle across his chest."""
from art import ALL, Pic, box, poly
from trace import capture, clean, halo, model, trace, where

PAL = {
    'o': '#07060a',
    'k0': '#081014', 'k1': '#0c1a1e', 'k2': '#12282a', 'k3': '#1c3c38', 'k4': '#2e5a48', 'k5': '#58844e',  # night sky to the glow on the skyline
    'u0': '#050a0c', 'u1': '#0a1416', 'uw': '#e0c060',  # buildings against it, a lit window
    's0': '#2a1210', 's1': '#52291c', 's2': '#80482c', 's3': '#ac6c42', 's4': '#d49660', 's5': '#f2c08a',  # skin
    'h0': '#4a342c', 'h1': '#6e5040', 'h2': '#927058', 'h3': '#b49070',  # the stubble over the scalp
    'r0': '#2c0810', 'r1': '#5e101a', 'r2': '#981c24', 'r3': '#cc3430', 'r4': '#f0605a', 'r5': '#ffa89a', 'r6': '#fff2ea',  # red plates
    'g0': '#0c0e14', 'g1': '#1c222e', 'g2': '#34404f', 'g3': '#566679', 'g4': '#7f93a8', 'g5': '#b4c8d8',  # rifle, gloves
    'f0': '#b8341a', 'f1': '#ff7a20', 'f2': '#ffd050', 'f3': '#fffbe0',  # the charge line, the ember
    'sr': '#7e9a6c', 'sR': '#b4cc90',  # the skyline's green glow on the skin's far edge
    'w': '#f4efe4', 'i': '#3c5a34', 'c0': '#3a2014', 'c1': '#6c4022',  # the eyes, the cigar
}
SKIN = 's0 s1 s2 s3 s4 s5'
RED = 'r0 r1 r2 r3 r4 r5 r6'
GUN = 'g0 g1 g2 g3 g4 g5'


def draw(backdrop=True):
    p = Pic(PAL, [SKIN, RED, GUN, 'h0 h1 h2 h3'])
    # Night over the rooftops: a green glow along the skyline, towers against it.
    p.grad(ALL, 'k0 k1 k2 k3 k4 k5', (0, 0), (0, 46), dither=0.9)
    for x, y in ((4, 5), (6, 14), (36, 3), (45, 6), (52, 2), (60, 8), (40, 13), (2, 24)):
        p.px(x, y, 'k5')
    for x0, x1, y0, u in ((0, 6, 22, 'u1'), (5, 9, 28, 'u0'), (33, 39, 20, 'u1'), (38, 46, 27, 'u0'), (45, 51, 15, 'u1'), (50, 57, 25, 'u0'), (56, 63, 18, 'u1')):
        p.fill(box(x0, y0, x1, 63), u)
        p.line([(x0, y0), (x1, y0)], 'k2')
        for wy in range(y0 + 3, 44, 4):
            p.px(x0 + 2 + wy % 3, wy, 'uw')
    p.line([(48, 8), (48, 15)], 'u1')  # an aerial

    if not backdrop:
        p.g.clear()  # the figure alone (modes.py)
    cap = capture('marine', 270, 100, 680)
    body = {q for q in cap if q[0] < 50} - {(11, 22), (11, 21), (11, 32), (11, 31), (10, 21)}
    gun = poly([(0, 43), (8, 42), (10, 38), (16, 38), (40, 42), (57, 48), (59, 53), (50, 55), (40, 57), (0, 56)])
    head = poly([(13, 4), (19, 2), (25, 3), (30, 7), (31, 12), (31, 24), (29, 29), (27, 34), (12, 33), (12, 22), (9, 20), (9, 15), (10, 8)]) & body
    red = where(cap, lambda r, g, b: r > 90 and r > g * 1.25 or r > 190, body) - gun - head - box(0, 0, 63, 33)
    p.fill(body - gun - head - red, 'g0')
    trace(p, cap, body - gun - head - red, 'g0 g1 g2 g3 g4', 0.04, 0.6)
    trace(p, cap, red, RED, 0.1, 0.98, 0.9)
    # The head modelled (the user, 2026-12-19: realistic tiles): the capture's features over a
    # rounded skull lit from the upper left, the far cheek and the jaw's underside in the shade.
    model(p, cap, head, SKIN, (18, 16), (14, 19), 0.06, 0.68, mix=0.55, dither=0.6)
    clean(p, red | head, 2)
    halo(p, body, 'o')
    # The scalp's stubble, down to a hairline.
    scalp = poly([(13, 4), (19, 2), (25, 3), (30, 7), (29, 9), (23, 8), (18, 10), (16, 15), (14, 15), (10, 15), (10, 8)]) & head
    trace(p, cap, scalp, 'h0 h1 h2 h3', 0.2, 0.6)
    clean(p, scalp, 2)
    p.line([(14, 5), (19, 3), (23, 4)], 'h3')
    p.pxs([(15, 5), (16, 4), (17, 4), (16, 5)], 's5')
    p.shift(head & box(0, 31, 63, 34), -1)  # the jaw's underside, turned from the light  # the shaved scalp's shine
    # The green of the skyline behind him, along the back of his skull.
    p.rim(head, 'sr', ((1, 0), (0, -1)), box(25, 3, 40, 13))
    p.rim(head, 'sR', ((1, 0),), box(27, 6, 40, 10))
    # The face, three quarters right: the light on its left, the far cheek in the shade.
    p.rows(17, 12, '''
..kkk......kkk
.oooooo..kooo.
..kkooooloook.
..owiiwk.owio.
..skkkk4.kkko.
.......45k....
.......45k....
.......4ok....
''', {'o': 'o', 'k': 's0', 's': 's1', 'l': 's1', 'w': 'w', 'i': 'i', '4': 's4', '5': 's5'})
    p.line([(17, 18), (20, 20)], 's4')
    p.line([(19, 21), (21, 24)], 's1')  # the cheek's crease
    # Teeth clenched on the cigar, the ember ahead of him, its smoke going up.
    p.rows(21, 23, '''
.kooooook
kowwwwcc.
.kooooocc
..klllk..
''', {'o': 'o', 'k': 's0', 'w': 'w', 'c': 'c1', 'l': 's3'})
    p.line([(27, 24), (34, 26)], 'c1', 2)
    p.line([(28, 26), (34, 27)], 'c0')
    p.fill(box(35, 25, 36, 27), 'f1')
    p.pxs([(36, 26), (37, 26)], 'f2')
    p.pxs([(35, 24), (37, 25), (37, 27), (36, 28)], 'f0')
    for x, y, k in ((37, 22, 'g3'), (38, 20, 'g3'), (38, 19, 'g4'), (37, 17, 'g3'), (36, 15, 'g4'), (36, 14, 'g3'), (37, 12, 'g2'), (38, 10, 'g3'), (38, 9, 'g2'), (37, 7, 'g2')):
        p.px(x, y, k)
    # The ear.
    p.rows(9, 15, '''
.43
434
4k3
4k3
43k
.4k
''', {'4': 's4', '3': 's3', 'k': 's1'})
    # The plates over the dark suit: both shoulders round and lit from the left, the chest between.
    chest = poly([(8, 38), (14, 37), (21, 39), (28, 38), (37, 36), (41, 40), (42, 63), (6, 63)])
    p.edge(chest, 'o')
    p.ball(chest, 22, 46, 24, 16, 'r1 r2 r2 r3 r3 r4 r5', amb=0.1)
    p.line([(12, 41), (20, 43), (29, 42), (37, 39)], 'r1')
    p.line([(12, 42), (20, 44), (29, 43), (37, 40)], 'r4')
    # Shoulder plates in flat facets, not balls: a top that catches the light, a side, and a second
    # plate lapped under it, its edge cut straight.
    for low, side, top, inks in (
        ([(0, 44), (12, 42), (11, 50), (0, 51)], [(0, 39), (12, 39), (13, 43), (0, 46)], [(0, 35), (8, 34), (13, 37), (13, 40), (0, 41)], ('r2', 'r4', 'r5')),
        ([(42, 44), (54, 46), (54, 52), (43, 49)], [(40, 39), (54, 40), (56, 46), (41, 44)], [(40, 36), (46, 35), (52, 37), (55, 41), (40, 40)], ('r1', 'r2', 'r4')),
    ):
        plates = [poly(m) for m in (low, side, top)]
        for m in (plates[0], plates[1] | plates[2]):
            p.edge(m, 'o')
        for m, k in zip(plates, inks):
            p.fill(m, k)
    p.line([(0, 35), (8, 34), (13, 37)], 'r6')
    p.line([(0, 45), (13, 42)], 'r5')  # the lips of the plates
    p.line([(0, 44), (13, 41)], 'r3')
    p.line([(0, 41), (13, 40)], 'r4')
    p.line([(40, 36), (46, 35), (52, 37)], 'r5')
    p.line([(41, 43), (56, 45)], 'r3')
    p.line([(52, 38), (55, 41)], 'r3')
    p.line([(9, 47), (11, 47)], 'r1')
    p.pxs([(6, 38), (7, 38), (3, 42), (45, 38), (49, 42), (26, 41)], 'r0')  # chips in the paint
    # The rifle: a pale upper shell, a dark belly, the charge line burning between.
    gun = poly([(0, 49), (8, 48), (11, 44), (18, 44), (40, 47), (57, 52), (59, 57), (50, 60), (40, 62), (0, 62)])
    p.shift({(x, y - 3) for x, y in gun} - gun, -1)
    p.edge(gun, 'o')
    p.fill(gun, 'g1')
    p.fill(poly([(0, 49), (8, 48), (11, 44), (18, 44), (40, 47), (57, 52), (0, 52)]), 'g3')
    p.fill(poly([(11, 45), (18, 45), (40, 48), (50, 50), (9, 49)]), 'g4')
    p.line([(11, 44), (18, 44), (40, 47), (57, 52)], 'g5')
    p.line([(0, 49), (8, 48), (11, 44)], 'g5')
    p.line([(18, 47), (36, 49)], 'g2')
    p.line([(0, 53), (57, 53)], 'g2')
    p.fill(box(12, 46, 15, 47), 'o')
    for x, k in ((12, 'f1'), (13, 'f2'), (14, 'g5')):
        p.px(x, 46, k)
    p.fill(box(0, 55, 50, 58), 'f0')
    p.fill(box(0, 56, 51, 57), 'f1')
    p.fill(box(0, 56, 50, 56), 'f2')
    p.fill(box(6, 56, 44, 56), 'f3')
    # The muzzle's lens, its flare.
    p.fill(box(57, 52, 61, 58), 'f0')
    p.fill(box(58, 51, 60, 59), 'f0')
    p.fill(box(58, 53, 61, 57), 'f1')
    p.fill(box(59, 54, 61, 56), 'f3')
    p.pxs([(58, 55), (60, 53), (60, 57), (62, 55), (63, 55)], 'f2')
    p.pxs([(63, 51), (63, 59), (62, 49), (62, 61)], 'f1')
    # The gloved fingers round the fore grip.
    for x in (20, 24, 28, 32):
        p.fill(box(x - 1, 59, x + 3, 63), 'o')
        p.fill(box(x, 60, x + 2, 63), 'g1')
        p.line([(x, 60), (x + 1, 60)], 'g3')
        p.line([(x, 61), (x, 62)], 'g2')
    return p
