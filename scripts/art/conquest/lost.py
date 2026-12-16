"""The conquest lost (one picture for every faction): the arena at night after the battle. A banner
with no crest lies torn in the sand beside a broken rifle, the near rows roar with their fists up,
and high on his throne the Dictator does not even look: turned aside, his chin on his fist, bored.
Cold grey-violet; his halo burns low."""
import math
import random

from scene import BAYER, SIDES, Scene, box, ell, poly, rgb, stroke

from .arena import CX, IH, IW, RAIL, SANDY, arena, rests, seat
from .advisor import step
from .kit import GOLD, INK, IVORY, LIGHT, NIGHT, PLUM, SAND, SILVER, SKIN, mirror, outline, ring

# The halo burning low: violet, a dull gold, no white.
EMBER = [LIGHT[0], LIGHT[1], LIGHT[2], '#e0b060']
# The night's grade: every colour of the arena is carried to this cold grey-violet at its own
# lightness, keeping a share of its hue.
ASH = ['#060510', '#0e0c1a', '#181628', '#24213a', '#34304c', '#4a4562', '#66607c', '#8a849c', '#b4aec2', '#dcd8e4']
KEEP = 0.28


def graded(c):
    """Colour c (r, g, b) at night: the ASH step of its lightness, with KEEP of its own hue."""
    r, g, b = c
    lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
    v = min(len(ASH) - 1.0001, max(0.0, lum * 1.15 * (len(ASH) - 1)))
    lo, t = int(v), v - int(v)
    a, z = rgb(ASH[lo]), rgb(ASH[lo + 1])
    cold = [a[i] + (z[i] - a[i]) * t for i in range(3)]
    return tuple(round(cold[i] * (1 - KEEP) + c[i] * KEEP * 0.85) for i in range(3))


def night(p, spare=()):
    """The whole picture graded cold, but for the colours in `spare`."""
    keep = {rgb(c) for c in spare}
    done = {}
    for y in range(p.h):
        for x in range(p.w):
            c = p.a[x, y]
            if c not in keep:
                if c not in done:
                    done[c] = graded(c)
                p.a[x, y] = done[c]


def empty_throne(p, cx, top):
    """His throne, the halo burning low; he is drawn after the night falls on the rest (bored())."""
    rests(p, cx, top, seat(p, cx, top, EMBER))


def bored(p, cx, top):
    """The Dictator slumped to his left on the throne, his elbow on its armrest, his chin on his fist,
    his face turned aside and his eyes half shut: he does not even look. Dim, lit by his halo
    from behind and by the night from our right."""
    d = 2  # he leans: his collar and shoulders shift towards the elbow he props himself on
    wing = poly((cx - 15 + d, top + 34), (cx - 16 + d, top + 11), (cx - 14 + d, top + 6), (cx - 10 + d, top + 13), (cx - 6 + d, top + 23),
                (cx - 5 + d, top + 34))
    wings = wing | mirror(wing, cx - 1 + d)
    p.tone(wings, IVORY[:4], lambda x, y: 0.85 - abs(x - cx - d) / 30 - (y - top) / 60, 0.3)
    p.pxs([q for q in wings if any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)], GOLD[1])
    p.pxs([q for q in wings if q[1] < top + 12 and any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)], EMBER[3])
    body = poly((cx - 18, top + 40), (cx - 16, top + 32), (cx - 6, top + 29), (cx + 8, top + 27), (cx + 17, top + 28), (cx + 19, top + 40))
    p.tone(body, IVORY[:5], lambda x, y: 0.85 - abs(x - cx - 6) / 24 - (y - top - 27) / 22, 0.35)
    for y0 in (top + 33, top + 37):  # the lames, tilted with his shoulders
        p.pxs([(x, y0 - (x - cx) // 12) for x in range(cx - 17, cx + 18) if (x, y0 - (x - cx) // 12) in body], GOLD[1])
    outline(p, wings | body)
    # The arm he leans on: the pauldron down to the elbow on the armrest's front, the forearm in its
    # bracer rising past his shoulder to the fist under his jaw.
    upper = stroke([(cx + 15, top + 30), (cx + 20, top + 34)], 5)
    fore = stroke([(cx + 18, top + 33), (cx + 12, top + 26)], 3)
    p.tone(upper, IVORY[:5], lambda x, y: 0.8 - (y - top - 29) / 12, 0.3)
    p.fill(stroke([(cx + 18, top + 34), (cx + 20, top + 33)], 3), PLUM[2])  # the sleeve at the elbow
    p.tone(fore, IVORY, lambda x, y: 0.85 - (y - top - 26) / 14 - (x - cx - 12) / 30, 0.3)
    p.pxs([q for q in fore if q[1] == top + 27], GOLD[2])  # the bracer's gilt cuff
    outline(p, upper | fore | stroke([(cx + 18, top + 34), (cx + 20, top + 33)], 3))
    p.pxs([q for q in upper if (q[0], q[1] - 1) not in upper], IVORY[4])
    # His head, bald, tipped onto the fist and turned to our right: the ear on the left, the brow, the
    # half-shut eyes and the nose on the right, the beard spilling past the fist.
    head = ell(cx - 4, top + 7, cx + 8, top + 22)
    beard = poly((cx - 1, top + 17), (cx + 3, top + 18), (cx + 8, top + 18), (cx + 8, top + 21), (cx + 5, top + 23), (cx + 4, top + 27),
                 (cx + 1, top + 28), (cx - 1, top + 23))
    head -= beard
    p.tone(head, SKIN, lambda x, y: 0.95 - math.hypot((x - cx - 6) / 11, (y - top - 11) / 15), 0.4)
    p.tone(beard, SILVER, lambda x, y: 0.85 - abs(x - cx - 6) / 12 - (y - top - 17) / 22, 0.3)
    p.pxs([(cx + 2, top + 24), (cx + 2, top + 25), (cx + 1, top + 21)], SILVER[1])  # its strands
    hair = {(x, y) for x, y in head if x <= cx and top + 12 <= y <= top + 18}
    p.tone(hair, SILVER, lambda x, y: 0.75 - (y - top - 12) / 14, 0.3)
    outline(p, head | beard, keep=wings | body)
    p.pxs([q for q in head if (q[0] - 1, q[1]) not in head and q[1] < top + 13], EMBER[2])  # the halo's light on his skull
    p.rows(cx - 2, top + 13, '''
oc
oc
co
.o
''', {'o': SKIN[1], 'c': SKIN[2]})  # the ear
    p.pxs([(cx + 3, top + 13), (cx + 4, top + 13), (cx + 5, top + 13), (cx + 7, top + 13), (cx + 8, top + 13)], SILVER[3])  # brows
    p.pxs([(cx + 3, top + 14), (cx + 4, top + 14), (cx + 7, top + 14)], SKIN[0])  # the heavy lids
    p.pxs([(cx + 4, top + 15), (cx + 8, top + 15)], EMBER[3])  # the gold of his eyes under them
    p.pxs([(cx + 3, top + 15), (cx + 7, top + 15)], SKIN[2])
    p.pxs([(cx + 9, top + 15), (cx + 9, top + 16)], SKIN[3])  # the nose, past the cheek
    p.pxs([(cx + 10, top + 16), (cx + 10, top + 17)], SKIN[2])
    p.px(cx + 9, top + 17, SKIN[1])
    p.pxs([(cx + 6, top + 16), (cx + 6, top + 17)], SKIN[1])  # the cheek's fold
    p.pxs([(cx + 5, top + 19), (cx + 6, top + 19), (cx + 7, top + 19), (cx + 8, top + 19)], SILVER[3])  # the moustache
    p.pxs([(cx + 6, top + 20), (cx + 7, top + 20)], SKIN[0])  # a flat mouth
    # The fist: knuckles up under his jaw, the fingers curled towards us, the thumb across them.
    p.rows(cx + 6, top + 20, '''
..kkkk.
.k5454k
k54343k
k43432k
k3222k.
.k211k.
..kkk..
''', {'k': INK, '1': SKIN[0], '2': SKIN[1], '3': SKIN[2], '4': SKIN[3], '5': SKIN[4]})


def banner(p, rnd):
    """The fallen banner, lying in the sand: its pole snapped in two, the crossbar at its head and the
    cloth along it, crumpled, no crest on it, its swallowtail end shredded and a long rip up its middle."""
    a, b = (330, 137), (336, 165)  # the crossbar, its far end and its near end
    L, W, slope = 150, 28, 0.06  # the cloth's length along the pole and its width across
    on = lambda u, dv=0: (round(a[0] - u), round(a[1] + slope * u - 3 + dv))  # along the pole, behind the cloth
    shaft = stroke([on(-12), on(112)], 5)
    butt = stroke([on(121, 1), on(255, 2)], 5)
    pole = butt | shaft
    p.tone(pole, GOLD[:3], lambda x, y: 0.9 - (y - 137) / 26, 0.3)
    p.pxs([q for q in pole if (q[0], q[1] - 1) not in pole], GOLD[3])
    (sx, sy), (bx, by) = on(112), on(121, 1)
    p.pxs([(sx - 1, sy - 2), (sx - 2, sy - 1), (sx - 1, sy + 2), (sx - 3, sy + 1)], GOLD[3])  # the splinters of the break
    p.pxs([(bx + 1, by - 2), (bx + 2, by), (bx + 1, by + 2)], GOLD[3])
    fx, fy = on(-16)
    finial = ell(fx - 4, fy - 4, fx + 3, fy + 3)
    p.fill(finial, GOLD[2])
    p.pxs([(fx - 1, fy - 3), (fx - 2, fy - 2)], GOLD[3])
    p.line([(fx + 3, fy - 1), (fx + 9, fy - 2)], GOLD[2])
    outline(p, pole | finial)
    # The cloth: (u, v) on it, u from the crossbar along the pole, v across, laid on the sand.
    rip = lambda u, v: u > 52 and abs(v - W * 0.52 - math.sin(u * 0.27) * 1.3) < 0.5 + (u - 52) / (L - 52) * 2.6
    fold = lambda u, v: u * 0.17 + math.sin(u * 0.05) * 2.4 + math.sin(v * 0.1 + u * 0.03) * 0.9
    cloth, at = set(), {}
    for i in range(int(L * 2)):
        u = i / 2
        for j in range(int(W * 2) + 1):
            v = j / 2
            if u > L - 22 * (1 - abs(2 * v / W - 1)) + math.sin(v * 1.7) * 2.5:  # the swallowtail, torn
                continue
            if rip(u, v):
                continue
            x = a[0] + (b[0] - a[0]) * v / W - u
            y = a[1] + (b[1] - a[1]) * v / W + u * slope + math.sin(fold(u, v)) * 1.8
            q = (round(x), round(y))
            cloth.add(q)
            at[q] = (u, v)
    lit = lambda q: 0.6 + 0.32 * math.cos(fold(*at[q])) - at[q][0] / 600
    p.tone(cloth, IVORY, lambda x, y: lit((x, y)), 0.4)
    band = {q for q in cloth if at[q][1] < 4 or at[q][1] > W - 4 or at[q][0] < 5}
    p.tone(band, PLUM, lambda x, y: 0.35 + 0.6 * lit((x, y)), 0.3)
    p.pxs([q for q in cloth if at[q][1] in (4.5, W - 4.5) and at[q][0] > 5], GOLD[1])
    p.pxs([q for q in cloth if at[q][0] > 52 and (rip(at[q][0], at[q][1] + 1) or rip(at[q][0], at[q][1] - 1))], IVORY[1])  # its frayed lips
    outline(p, cloth, keep=pole)
    tips = sorted(q for q in cloth if at[q][0] > L - 25 and (q[0] - 1, q[1]) not in cloth)
    for _ in range(12):  # threads frayed off the torn end
        x, y = rnd.choice(tips)
        p.line([(x - 1, y), (x - rnd.randint(2, 5), y + rnd.randint(-1, 2))], IVORY[2])
    return pole | cloth


def rifle(p):
    """A rifle snapped in two beside it: the stock and receiver, the barrel apart."""
    stock = poly((362, 168), (382, 162), (386, 167), (366, 173))
    recv = poly((382, 161), (402, 157), (404, 163), (386, 167))
    barrel = stroke([(412, 159), (440, 155)], 3)
    mag = poly((392, 164), (397, 163), (399, 171), (394, 172))
    p.tone(stock, PLUM, lambda x, y: 0.7 - (y - 166) / 14, 0.3)
    p.tone(recv | mag, SILVER, lambda x, y: 0.6 - (y - 161) / 16, 0.3)
    p.tone(barrel, SILVER, lambda x, y: 0.75 - (y - 158) / 8, 0.2)
    outline(p, stock | recv | barrel | mag)
    p.pxs([q for q in recv | barrel if (q[0], q[1] - 1) not in recv | barrel], SILVER[4])
    p.pxs([(403, 158), (404, 160), (411, 159), (410, 161)], SILVER[3])  # the torn ends
    return stock | recv | barrel | mag


def roar(p, rnd):
    """The front rows behind the rail, on their feet: open mouths, fists punched up."""
    rail = p.im.crop((0, RAIL, IW, IH))
    x = 3
    while x < IW:
        y = 84 + rnd.randint(-1, 2)
        if abs(x - CX) > 56:  # not in front of his balcony's piers
            cloth, skin = rnd.choice((PLUM[2], PLUM[3], NIGHT[3], NIGHT[4])), rnd.choice((SKIN[2], SKIN[3], SKIN[3]))
            body = ell(x - 6, y + 4, x + 6, y + 16)
            head = ell(x - 3, y - 3, x + 3, y + 4)
            arms = set()
            for side in (-1, 1):
                if rnd.random() < 0.6:
                    sh, el, fi = (x + side * 5, y + 6), (x + side * rnd.randint(7, 9), y), (x + side * rnd.randint(5, 8), y - rnd.randint(7, 10))
                    arm = stroke([sh, el, fi], 2)
                    p.fill(arm, cloth)
                    fist = box(fi[0] - 1, fi[1] - 2, fi[0] + 1, fi[1])
                    p.fill(fist, skin)
                    p.px(fi[0] - side, fi[1] - 2, SKIN[4])
                    arms |= arm | fist
            p.fill(body, cloth)
            p.pxs([q for q in body if (q[0], q[1] - 1) not in body and q[0] < x], PLUM[3])
            p.fill(head, skin)
            p.pxs([q for q in head if q[1] <= y - 2], rnd.choice((NIGHT[1], SKIN[0], SILVER[1])))
            p.pxs([q for q in head if q[0] > x + 1 and q[1] > y - 2], SKIN[1])
            if rnd.random() < 0.7:  # roaring
                p.pxs([(x - 1, y + 1), (x, y + 1), (x - 1, y + 2), (x, y + 2)], INK)
            fan = body | head | arms
            outline(p, fan, NIGHT[1])
        x += rnd.randint(10, 14)
    p.im.paste(rail, (0, RAIL))  # the rail hides them from the waist down


def crater(p, cx, cy, r, rnd):
    """A shell's crater in the sand: a dark bowl, its far lip in shade and its near lip lit, the
    sand thrown out round it in scorched rays."""
    for k in range(18):
        a = 2 * math.pi * k / 18 + rnd.uniform(-0.15, 0.15)
        d = r * rnd.uniform(1.4, 2.0)
        p.line([(round(cx + math.cos(a) * r * 1.1), round(cy + math.sin(a) * r * 0.38)),
                (round(cx + math.cos(a) * d), round(cy + math.sin(a) * d * 0.36))], SAND[3] if k % 3 else SAND[0])
    lip = ell(cx - r - 2, cy - r * 0.35 - 1, cx + r + 2, cy + r * 0.35 + 2)
    p.tone(lip, SAND, lambda x, y: 0.55 + (y - cy) / (r * 1.2), 0.5)
    bowl = ell(cx - r, cy - r * 0.35, cx + r, cy + r * 0.35)
    p.tone(bowl, SAND, lambda x, y: 0.02 + (y - cy + r * 0.35) / (r * 0.7) * 0.35, 0.5)
    p.pxs([q for q in lip if q not in bowl and (q[0], q[1] - 1) in bowl], SAND[5])  # the near lip, lit
    p.pxs([q for q in bowl if (q[0], q[1] - 1) not in bowl], INK)


def tracks(p, pts, rnd):
    """Boot prints along a path: left, right, each a dark heel and toe with a lit back edge."""
    for k in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / 5))
        for i in range(n):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            side = 1 if (k * 31 + i) % 2 else -1
            fx, fy = round(x), round(y + side * 1.2)
            p.pxs([(fx, fy), (fx + 1, fy), (fx + 2, fy)], SAND[0])
            p.pxs([(fx, fy + 1), (fx + 2, fy + 1)], SAND[4])


def drag(p, pts):
    """Two grooves where a body was dragged: the far edge in shade, the near edge lit."""
    for off in (0, 4):
        line = [(x, y + off) for x, y in pts]
        p.line(line, SAND[1])
        p.line([(x, y + 1) for x, y in line], SAND[3])


def casings(p, cx, cy, n, rnd):
    """Spent brass round a firing place, catching the moon."""
    for _ in range(n):
        x, y = cx + rnd.randint(-14, 14), cy + rnd.randint(-3, 3)
        p.px(x, y, GOLD[3])
        p.px(x + 1, y, GOLD[1])


def helmet(p, cx, cy):
    """A helmet fallen on its side: a shell with a dark visor, its rim and its shadow on the sand."""
    p.fill(ell(cx - 9, cy + 2, cx + 10, cy + 7), SAND[0])
    shell = ell(cx - 8, cy - 7, cx + 8, cy + 5)
    p.tone(shell, SILVER, lambda x, y: 0.8 - math.hypot(x - cx + 3, y - cy + 4) / 14, 0.4)
    visor = poly((cx - 1, cy - 2), (cx + 7, cy - 3), (cx + 8, cy + 1), (cx, cy + 2))
    p.fill(visor, NIGHT[1])
    p.pxs([(cx + 1, cy - 2), (cx + 2, cy - 2)], SILVER[4])
    p.pxs([q for q in shell if (q[0], q[1] + 1) not in shell], SILVER[1])  # the rim
    outline(p, shell)
    p.px(cx - 4, cy - 4, SILVER[4])


def conquest_lost():
    p, rnd = Scene(IW, IH), random.Random(11)
    arena(p, rnd, (), sitter=empty_throne, glow=0.45)
    roar(p, rnd)
    for k in range(5):  # the smoke of the battle, drifting low over the sand
        p.glow(rnd.randint(40, 440), SANDY + 6 + k * 5, rnd.randint(50, 90), NIGHT[3], 0.35, flat=0.12)
    for x, y, r in ((62, 146, 22), (420, 142, 20), (150, 131, 14)):  # where his light set them down, cold now
        ring(p, x, y, r, 3.0, SAND[:2], flat=0.28)
    moon = [(x, y) for y in range(SANDY + 3, IH) for x in range(IW)
            if 1 - math.hypot((x - 250) / 190, (y - 162) / 34) > BAYER[y & 3][x & 3] / 16 * 0.9]
    step(p, moon, SAND, 1)  # the moon's light where the banner fell
    # What the battle left on the sand, kept clear of the banner.
    tracks(p, [(4, 131), (40, 134), (78, 133), (120, 138)], rnd)
    tracks(p, [(470, 129), (430, 133), (395, 131)], rnd)
    drag(p, [(160, 124), (200, 128), (250, 127), (300, 130)])
    for cx, cy, r in ((34, 154, 15), (192, 127, 10), (356, 127, 11), (446, 162, 14), (96, 170, 9)):
        crater(p, cx, cy, r, rnd)
    for cx, cy, n in ((70, 142, 9), (300, 126, 6), (440, 140, 8)):
        casings(p, cx, cy, n, rnd)
    helmet(p, 404, 142)
    banner(p, rnd)
    rifle(p)
    night(p, EMBER)
    bored(p, CX, 6)
    return p
