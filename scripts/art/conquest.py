"""The solo conquest's story pictures (the user, 2026-12-16): the Dictator, and each faction's intro.

Needs: pip install pillow, and the captures scene.py reads. Run from this folder:
python conquest.py <folder>, which writes the pictures there as PNG, at 1x and 4x, with a sheet.

The Dictator is an original design: a calm grey-bearded philosopher-king in pale ceremonial
armour, a tall flared collar behind his head. His signs are the teleporter's gold light: a ring
of it behind his head like a saint's halo, which is the very ring that snatches soldiers, a mote
of it held in his open palm, and a pinprick of it in each pale eye. His smile is a shade too gentle.
"""
import math
import os
import random
import sys

from PIL import Image

from scene import BAYER, SIDES, Scene, box, ell, poly, stroke

ANY = lambda r, g, b, u, v: True
INK = '#08060c'
# The teleporter's light: white at its heart, gold, then a violet fringe.
LIGHT = ['#3c2266', '#7a4a8c', '#c8903c', '#ffd27a', '#fff2c8', '#ffffff']
SKIN = ['#3a2028', '#6e4440', '#a87660', '#d8a888', '#f4d4b8']
SILVER = ['#2c2c3c', '#5c5c70', '#9494a4', '#c8c8d0', '#f0f0f4']
IVORY = ['#2a2630', '#5a5258', '#968a80', '#cec0a8', '#f0e6d0', '#fffaf0']
GOLD = ['#3c2410', '#7c5418', '#c8902c', '#f4cc60']
PLUM = ['#12081a', '#2a1230', '#4a1e48', '#6c3060']
NIGHT = ['#06050c', '#0c0a18', '#151228', '#211a3c', '#2e2250']
COBALT = ['#060c30', '#0c1a66', '#1c32a8', '#3a5cff', '#7c94ff', '#d4ddff']


def mirror(m, cx):
    """Mask m mirrored about the column between cx and cx + 1 (cx + 0.5)."""
    return {(2 * cx + 1 - x, y) for x, y in m}


def outline(p, m, c=INK, keep=()):
    """Ink round mask m: the pixels next to it that are neither in it nor in `keep`."""
    for x, y in m:
        for dx, dy in SIDES:
            q = (x + dx, y + dy)
            if q not in m and q not in keep:
                p.px(*q, c)


def lit(p, m, ramp, lx, ly, r, base=0.0, dither=0.8):
    """Mask m along ramp, brightest at (lx, ly), falling off over r pixels."""
    p.tone(m, ramp, lambda x, y: base + 1.0 - math.hypot(x - lx, y - ly) / r, dither)


def ring(p, cx, cy, r, w, ramp, nodes=0, flat=1.0, only=None):
    """A ring of the teleporter's light, its heart on the middle of its width, `nodes` beads on it."""
    for y in range(int(cy - r * flat) - 2, int(cy + r * flat) + 3):
        for x in range(int(cx - r) - 2, int(cx + r) + 3):
            d = math.hypot(x - cx, (y - cy) / flat)
            t = 1 - abs(d - r) / (w / 2)
            if t > 0 and (only is None or (x, y) in only):
                p.px(x, y, ramp[min(len(ramp) - 1, int(t * len(ramp)))])
    for k in range(nodes):
        a = 2 * math.pi * k / nodes - math.pi / 2
        x, y = round(cx + r * math.cos(a)), round(cy + r * flat * math.sin(a))
        if only is None or (x, y) in only:
            p.pxs([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], ramp[-2])
            p.px(x, y, ramp[-1])


# The Dictator ------------------------------------------------------------------------------------

DW, DH = 80, 90


def face(p, x, y, half, keys):
    """Rows of art given by their left half, mirrored onto the right: a face seen square on."""
    for j, row in enumerate(half.strip('\n').split('\n')):
        for i, ch in enumerate(row):
            if ch in keys:
                p.px(x + i, y + j, keys[ch])
                p.px(x + 2 * len(row) - 1 - i, y + j, keys[ch])


def plates(p, lames, light, keep=frozenset(), ridge=None, ramp=IVORY, trim=GOLD):
    """Lames of armour stacked downwards: the top one bevelled with a ridge of light, each trimmed with
    gold along its lower edge, riveted, and shaded under the one above. `light` (0..1 by x) says how
    much of the key light each column gets. Returns their union."""
    every = set()
    for k, m in enumerate(lames):
        y0 = min(q[1] for q in m)
        p.tone(m, ramp, lambda x, y: light(x) - 0.12 * k + 0.2 - (y - y0) / 16, 0.3)
        every |= m
    p.pxs([q for q in lames[0] if (q[0], q[1] - 1) not in lames[0]], ramp[-1])
    if ridge:
        p.pxs([q for q in stroke(ridge) if q in lames[0]], ramp[-1])
        p.pxs([(x, y + 1) for x, y in stroke(ridge) if (x, y + 1) in lames[0]], ramp[2])
    for k, m in enumerate(lames):
        low = {q for q in m if (q[0], q[1] + 1) not in m}
        p.pxs(low, trim[2] if k in (0, len(lames) - 1) else trim[1])
        if k:  # the lame above shades the top of this one
            p.pxs([(x, y) for x, y in m if (x, y - 1) in lames[k - 1]], ramp[1])
        xs = sorted({x for x, y in low})
        for x in xs[3:-3:6]:
            y = min(y for q, y in low if q == x)
            p.px(x, y, trim[3])
    outline(p, every, keep=keep)
    return every


def dictator():
    """A half-figure on a dark ground: halo of light, flared collar, grey beard, a mote in his palm."""
    p = Scene(DW, DH)
    every = box(0, 0, DW - 1, DH - 1)
    p.tone(every, NIGHT, lambda x, y: 1.0 - math.hypot((x - 40) / 46, (y - 28) / 50), 0.6)
    p.glow(40, 28, 26, LIGHT[0], 0.45)
    ring(p, 39.5, 28, 25, 3.2, LIGHT[1:], nodes=12)

    # The mantle: dark plum falling from the shoulders in deep folds.
    mantle = poly((0, 64), (14, 54), (65, 54), (79, 64), (79, 89), (0, 89))
    p.tone(mantle, PLUM, lambda x, y: 0.55 + 0.45 * math.sin(x * 0.75 + y * 0.08) - abs(x - 40) / 90, 0.3)
    p.pxs([(x, y) for x, y in mantle if math.sin(x * 0.75 + y * 0.08) > 0.93], PLUM[3])
    outline(p, mantle)

    # The collar: two tall fluted wings standing behind the head, lined in plum, edged with gold.
    wing = poly((18, 64), (11, 30), (13, 22), (21, 30), (29, 44), (30, 64))
    right = mirror(wing, 39)
    wings = wing | right
    p.tone(wing, IVORY, lambda x, y: 0.35 + (x - 11) / 26 - (y - 30) / 90, 0.35)
    p.tone(right, IVORY, lambda x, y: 0.8 - (x - 50) / 24 - (y - 30) / 90, 0.35)
    for a, b in (((14, 28), (21, 62)), ((18, 34), (25, 62))):  # the flutes, a ridge of light beside a groove
        for side, m in ((False, wing), (True, right)):
            pa_, pb_ = (a, b) if not side else ((79 - a[0], a[1]), (79 - b[0], b[1]))
            groove = [q for q in stroke([pa_, pb_]) if q in m]
            p.pxs(groove, IVORY[1])
            p.pxs([(x + (1 if not side else -1), y) for x, y in groove if (x + 1, y) in m], IVORY[4] if not side else IVORY[3])
    lining = {(x, y) for x, y in wings if (x >= 26 and x < 40 or x > 39 and x <= 53) and (x + 3 * (1 if x < 40 else -1), y) not in wings}
    p.tone(lining, PLUM, lambda x, y: 0.9 - (y - 30) / 40, 0.3)
    trim = {q for q in wings if any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)}
    p.fill(trim, GOLD[2])
    p.pxs([q for q in trim if q[1] < 40], GOLD[3])
    outline(p, wings, keep=mantle)

    # The breastplate: a ridge down its middle, the medallion, belly lames trimmed with gold.
    chest = poly((27, 56), (52, 56), (54, 89), (25, 89))
    p.tone(chest, IVORY, lambda x, y: 0.95 - abs(x - 35) / 26 - (y - 58) / 80, 0.35)
    p.line([(39, 57), (39, 70)], IVORY[5])
    p.line([(40, 57), (40, 70)], IVORY[2])
    for y in (75, 83):  # the belly lames, curved like the body under them
        arc = [(x, y + round(((x - 39.5) / 14) ** 2 * 2)) for x in range(25, 55)]
        p.pxs(arc, GOLD[2])
        p.pxs([(x, y + 1) for x, y in arc], IVORY[1])
        p.pxs([(x, y - 1) for x, y in arc], IVORY[4])
    for x0, x1 in ((28, 33), (46, 51)):  # filigree down the plate's flanks
        p.pxs([(x, y) for y in range(58, 71) for x in (x0 + (y - 58) // 6, x1 - (y - 58) // 6) if (x, y) in chest and y % 3], GOLD[1])
    outline(p, chest, keep=mantle)
    ring(p, 39.5, 64, 4.3, 2.4, GOLD[1:])
    p.fill(ell(38, 63, 41, 66), LIGHT[3])
    p.pxs([(39, 64), (40, 64)], LIGHT[5])

    # The pauldrons: three angled lames a side, sloping down and out from the collar.
    lames = [
        poly((30, 54), (20, 53), (10, 56), (4, 62), (3, 68), (9, 66), (18, 62), (30, 60)),
        poly((30, 60), (18, 62), (9, 66), (3, 68), (2, 74), (8, 72), (18, 67), (29, 66)),
        poly((29, 66), (18, 67), (8, 72), (2, 74), (2, 80), (8, 78), (18, 73), (27, 72)),
    ]
    lames = [lames[0]] + [lames[k] - lames[k - 1] for k in (1, 2)]
    pas = plates(p, lames, lambda x: 0.9 - abs(x - 16) / 30, mantle, [(28, 56), (6, 63)])
    pas |= plates(p, [mirror(m, 39) for m in lames], lambda x: 0.55 - (x - 48) / 50, mantle, [(51, 56), (73, 63)])
    # The beard: a short imperial one, squared and parted at its end, the moustache swept down into it.
    beard = poly((28, 37), (32, 38), (35, 33), (44, 33), (47, 38), (51, 37), (50, 44), (47, 49), (45, 53), (34, 53), (32, 49), (29, 44))
    beard -= {(39, 53), (40, 53)}
    p.tone(beard, SILVER, lambda x, y: 0.98 - abs(x - 36) / 18 - (y - 38) / 40, 0.3)
    for k, x0 in enumerate(range(31, 49, 2)):  # combed waves
        x1 = round(39.5 + (x0 - 39.5) * 0.7)
        line = [q for q in stroke([(x0, 43 + k % 2 * 2), (x1, 53)]) if q in beard]
        p.pxs(line, SILVER[1] if k % 2 else SILVER[2])
        p.pxs([(x + 1, y) for x, y in line if (x + 1, y) in beard and x < 42], SILVER[4])
    outline(p, beard, keep=chest)

    # The head: an old man's face, bald, the hair swept back over the ears.
    head = ell(27, 11, 52, 46) - beard
    p.tone(head, SKIN, lambda x, y: 1.05 - math.hypot((x - 35) / 18, (y - 18) / 28), 0.5)
    hair = poly((26, 25), (28, 20), (30, 24), (31, 34), (29, 39), (26, 36))
    hair |= mirror(hair, 39)
    p.tone(hair, SILVER, lambda x, y: 0.95 - (y - 22) / 22, 0.4)
    outline(p, head | hair | beard, keep=chest | wings | pas)
    face(p, 27, 18, '''
.............
.....rrrrrrrr
.............
.......aab...
...aaaab.....
...ooo...o...
..OOOOOO.....
..ociigOr..h.
...rhhhr...h.
..o.r...o..h.
.o.......o.h.
.......o..oh.
........ooOO.
..r....mmmmmm
..o..mmmMMMMM
....mMMMMt...
....mM....ttt
....m......cc
''', {'a': SILVER[4], 'b': SILVER[2], 'o': SKIN[1], 'O': SKIN[0], 'r': SKIN[2], 'h': SKIN[4],
      'c': SKIN[3], 'i': '#d8eef8', 'g': LIGHT[3], 'm': SILVER[3], 'M': SILVER[2], 't': SKIN[0]})

    # His open hand, palm up before the breastplate, the mote of light above it.
    arm = poly((50, 89), (52, 84), (62, 83), (66, 89))
    p.tone(arm, PLUM, lambda x, y: 1.0 - (y - 83) / 8, 0.4)
    outline(p, arm)
    p.rows(51, 76, '''
..k.k.k.k...
.kfkfkfkfk..
.kfhfhfhfkkk
kshhhhhhhhhk
ksssssssssk.
.kooooooook.
..kGGGGGGk..
''', {'f': SKIN[3], 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'k': INK, 'G': GOLD[2]})
    mote = ell(52, 65, 62, 75)
    p.fill(mote, LIGHT[0])
    outline(p, mote)
    p.glow(57, 70, 6, LIGHT[1], 0.9, only=mote)
    ring(p, 57, 70, 4.0, 1.8, LIGHT[3:])
    p.pxs([(57, 69), (57, 70), (57, 71)], COBALT[4])  # a soldier, caught: the one held in the light
    p.px(57, 68, SKIN[3])
    return p


# The Terran intro --------------------------------------------------------------------------------

IW, IH = 240, 90


SAND = ['#1c1220', '#3a2430', '#5e3c3c', '#8c6048', '#c49060', '#f0c888']
CROWD = [NIGHT[3], PLUM[1], PLUM[2], PLUM[3]]
STONE = NIGHT[:4]


def wedge(top, foot, w0, w1):
    """A beam from `top` to `foot`, w0 wide at the top and w1 at the foot: its mask and its place across."""
    (tx, ty), (fx, fy) = top, foot
    at = {}
    for y in range(int(ty), int(fy) + 1):
        t = (y - ty) / (fy - ty)
        cx, hw = tx + (fx - tx) * t, (w0 + (w1 - w0) * t) / 2
        for x in range(int(cx - hw), int(cx + hw) + 1):
            at[(x, y)] = 1 - abs(x - cx) / hw
    return at


def beam(p, at):
    """Light falling along a wedge: white along its heart, two flat bands of gold beside it."""
    for (x, y), u in at.items():
        if u > 0.9:
            p.px(x, y, LIGHT[5] if u > 0.96 else LIGHT[4])
        elif u > 0.72:
            p.px(x, y, LIGHT[3])
        elif u > 0.5 and (x + y) % 3:
            p.px(x, y, LIGHT[2])


def landing(p, cx, y, r, rnd):
    """Where the light strikes the sand: a hot flat core, its ring, scorch rays, thrown sparks and dust."""
    for k in range(14):  # scorch rays
        a = math.pi * k / 7 + rnd.uniform(-0.15, 0.15)
        p.line([(round(cx + math.cos(a) * r * 0.9), round(y + math.sin(a) * r * 0.27)),
                (round(cx + math.cos(a) * r * 1.5), round(y + math.sin(a) * r * 0.45))], SAND[1])
    for dx in (-r - 3, r + 1):  # dust kicked up on both sides
        p.fill(ell(cx + dx - 2, y - 4, cx + dx + 3, y), SAND[3])
        p.fill(ell(cx + dx - 1, y - 5, cx + dx + 2, y - 2), SAND[4])
    p.fill(ell(cx - r * 0.7, y - 2, cx + r * 0.7, y + 2), LIGHT[3])
    p.fill(ell(cx - r * 0.45, y - 1, cx + r * 0.45, y + 1), LIGHT[4])
    ring(p, cx, y, r, 2.2, LIGHT[2:], flat=0.28)
    for _ in range(10):  # sparks
        a = rnd.uniform(math.pi * 1.05, math.pi * 1.95)
        d = rnd.uniform(r * 0.6, r * 1.3)
        p.px(round(cx + math.cos(a) * d), round(y + math.sin(a) * d * 0.5), LIGHT[5])


def throne(p, cx, top):
    """The Dictator, small, high on his throne: the sheet's figure, its halo the teleporter itself."""
    back = poly((cx - 10, top + 19), (cx - 10, top + 2), (cx - 6, top - 2), (cx + 5, top - 2), (cx + 9, top + 2), (cx + 9, top + 19))
    p.tone(back, PLUM, lambda x, y: 1 - abs(x - cx) / 11, 0.5)
    outline(p, back)
    ring(p, cx - 0.5, top + 6, 10, 2.4, LIGHT[1:], nodes=8)
    p.pxs([q for q in back if any((q[0] + dx, q[1] + dy) not in back for dx, dy in SIDES)], GOLD[1])
    for fx in (cx - 10, cx + 9):  # finials
        p.pxs([(fx, top - 1), (fx, top), (fx, top + 1)], GOLD[3])
        p.px(fx, top - 2, LIGHT[4])
    for ax in (cx - 11, cx + 8):  # armrests
        p.fill(box(ax, top + 14, ax + 2, top + 19), GOLD[2])
        p.px(ax + 1, top + 14, GOLD[3])
    face(p, cx - 7, top, '''
....kkk
...khhh
W..khhh
WW.kaas
WW.ksco
WW.kssh
WW.kamm
WWkaamt
WWkaaam
WIkaaam
WIIkaaa
kIIIkaa
kIIIIka
kIIIIIk
kIIIIGG
khhIIII
kPIIIII
kPPIIII
kPPPIII
kkkkkkk
''', {'k': INK, 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'c': LIGHT[4], 'a': SILVER[4], 'm': SILVER[3],
       't': SILVER[1], 'G': GOLD[3], 'I': IVORY[4], 'P': PLUM[3], 'W': IVORY[3]})
    p.pxs([(cx - 7 + 3, top + 2), (cx + 6 - 3, top + 2)], GOLD[3])  # the wings' gold tips
    p.fill(box(cx - 11, top + 20, cx + 10, top + 20), GOLD[2])


def arena(p, rnd, feet, banners=(72, 160)):
    """The arena every intro shares: the stands and their crowd, the front rail, the sand, the
    Dictator's balcony and throne, and his halo's beams falling to `feet`, [(x, width at the foot)]."""
    every = box(0, 0, IW - 1, IH - 1)
    p.tone(every, NIGHT, lambda x, y: 0.9 - y / 70, 0.6)
    # The stands: tiers rising to the sky, a crowd on every one, brighter where the light falls.
    cx, ring_y = 120, 9
    beams = [wedge((cx, ring_y), (x, 80), 4, w) for x, w in feet]
    lit_at = {}
    for at in beams:
        for q, u in at.items():
            lit_at[q] = max(lit_at.get(q, 0), u)
    for k, y in enumerate(range(8, 52, 5)):
        p.fill(box(0, y + 3, IW, y + 4), STONE[1 + (k > 4)])
        p.fill(box(0, y + 3, IW, y + 3), STONE[2 + (k > 4)])
        for x in range(rnd.randint(0, 3), IW, 4):
            if rnd.random() < 0.12:
                continue
            near = max((lit_at.get((x + dx, y), 0) for dx in (-6, 0, 6)), default=0)
            depth = k / 8
            body = CROWD[min(3, int(depth * 2.2 + near * 2))]
            head = SKIN[min(4, int(1.6 + depth * 1.2 + near * 2.4))]
            p.fill(box(x - 1, y + 2, x + 2, y + 2), body)
            p.fill(box(x, y, x + 1, y + 1), head)
            p.px(x + 1, y + 1, SKIN[max(0, SKIN.index(head) - 1)])
            if rnd.random() < 0.08 + near * 0.3:
                p.px(x + (rnd.random() < 0.5) * 1, y - 1, head)  # an arm up, cheering
                p.px(x + (rnd.random() < 0.5) * 1, y - 2, head)
    # The arena wall and its gold band, the sand under it.
    # The front rail: a gilt cap on balusters, a plinth of panels, the Dictator's banners hung over it.
    p.fill(box(0, 50, IW, 59), STONE[0])
    for x in range(1, IW, 4):
        p.fill(box(x, 52, x + 1, 55), STONE[3])
        p.px(x, 52, NIGHT[4])
        p.px(x + 1, 55, STONE[2])
    p.fill(box(0, 49, IW, 49), GOLD[3])
    p.fill(box(0, 50, IW, 50), GOLD[2])
    p.fill(box(0, 51, IW, 51), GOLD[0])
    p.fill(box(0, 56, IW, 56), GOLD[1])
    for x in range(3, IW, 12):
        p.fill(box(x, 57, x + 9, 59), STONE[1])
        p.line([(x, 57), (x + 9, 57)], STONE[2])
    for bx in banners:
        flag = box(bx, 49, bx + 6, 60) - {(bx + i, 60 - abs(i - 3) // 2) for i in range(7)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - 49) / 16, 0.3)
        p.px(bx + 3, 54, GOLD[3])
        p.pxs([(bx + 2, 54), (bx + 4, 54), (bx + 3, 53), (bx + 3, 55)], GOLD[2])
        outline(p, flag)
    sand = box(0, 60, IW, IH)
    p.tone(sand, SAND, lambda x, y: 0.05 + (y - 60) / 120 + max(0.0, 0.55 - min(abs(x - fx) for fx, w in feet) / 50), 0.45)
    p.fill(box(0, 60, IW, 60), INK)
    # His balcony high over the crowd, his banners hanging from it.
    for bx in (cx - 30, cx + 22):
        flag = box(bx, 28, bx + 7, 44) - {(bx + i, 44 - abs(i - 3) // 2) for i in range(8)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - 28) / 30, 0.4)
        outline(p, flag)
        ring(p, bx + 3.5, 35, 2.4, 1.6, GOLD[2:])
    bal = box(cx - 26, 23, cx + 25, 29)
    p.fill(bal, PLUM[0])
    for x in range(cx - 25, cx + 25, 3):
        p.fill(box(x, 25, x + 1, 27), IVORY[3])
        p.px(x, 25, IVORY[5])
        p.px(x + 1, 27, IVORY[1])
    p.fill(box(cx - 26, 23, cx + 25, 23), GOLD[3])
    p.fill(box(cx - 26, 24, cx + 25, 24), GOLD[1])
    p.fill(box(cx - 26, 28, cx + 25, 29), IVORY[2])
    p.fill(box(cx - 26, 28, cx + 25, 28), IVORY[4])
    outline(p, bal)
    # The beams fan out of his halo to the sand.
    for at in beams:
        beam(p, at)
    throne(p, cx, 3)


def intro_terran():
    """The Terran soldiers, snatched from their fleet, set down in the arena by the Dictator's light."""
    p, rnd = Scene(IW, IH), random.Random(5)
    arena(p, rnd, ((38, 40), (120, 30), (202, 40)))
    for fx in (38, 120, 202):
        landing(p, fx, 79, 16, rnd)
    # The soldiers: two set down, one still forming out of the light.
    rim = LIGHT[4]
    blue = terran()
    face_on(p, p.figure('mode-art/aim_r', 24, 15, 66, blue, rim=rim, side=(0, -1)), 1)
    pauldron(p, [((26, 24), (31, 21), (37, 22), (39, 26), (33, 27), (26, 28)),
                 ((26, 28), (33, 27), (39, 26), (39, 30), (33, 31), (27, 32))], 0.5)
    looking_up(p, 120, 80)
    behind = p.im.copy()
    body = p.figure('mode-art/chaser2', 172, 22, 60, blue, flip=True, rim=rim, side=(0, -1))
    face_on(p, body, -1)
    pauldron(p, [((197, 31), (202, 28), (209, 29), (211, 33), (204, 34), (197, 35)),
                 ((197, 35), (204, 34), (211, 33), (211, 37), (204, 38), (198, 39))], 0.4)
    forming(p, body, behind, 22, 36, rnd)
    return p


def terran():
    """How a marine's capture is inked here, his plates cobalt: modes.marine on this picture's ramps."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, LIGHT[2:], 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, COBALT, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, SILVER[:4], 0.2, 0.8),
        (ANY, STONE, 0.02, 0.36),
    ]


ARMOUR_TRIM = (INK, STONE[2], STONE[1], COBALT[5])


def pauldron(p, lames, light):
    """A marine's shoulder plate: angled lames, the top one bevelled, dark seams, a bright rivet."""
    plates(p, [poly(*m) for m in lames], lambda x: light, ridge=None, ramp=COBALT[1:], trim=ARMOUR_TRIM)


def looking_up(p, cx, foot):
    """A marine seen from behind, just set down, his head tipped back to the throne: drawn, as no
    capture shows a back. Plates cobalt, undersuit black, the rifle hanging from his right hand."""
    top = foot - 47
    t = lambda y: (y - top) / 47
    parts = []
    legs = poly((cx - 6, foot - 23), (cx - 1, foot - 23), (cx - 2, foot - 11), (cx - 7, foot - 11))
    boots = poly((cx - 7, foot - 11), (cx - 2, foot - 11), (cx - 2, foot), (cx - 9, foot))
    legs, boots = legs | mirror(legs, cx - 1), boots | mirror(boots, cx - 1)
    hips = box(cx - 6, foot - 26, cx + 5, foot - 23)
    back = poly((cx - 7, top + 10), (cx + 6, top + 10), (cx + 5, foot - 26), (cx - 6, foot - 26))
    arm = poly((cx - 11, top + 13), (cx - 7, top + 12), (cx - 7, top + 27), (cx - 10, top + 27))
    arm = mirror(arm, cx - 1)
    # His left arm up, the glove shading his eyes against the light as he looks up.
    raised = stroke([(cx - 10, top + 14), (cx - 13, top + 6)], 3) | stroke([(cx - 12, top + 6), (cx - 6, top + 2)], 3)
    arms = arm | raised
    gloves = box(cx - 6, top, cx - 3, top + 3) | box(cx + 6, top + 28, cx + 9, top + 30)
    neck = box(cx - 1, top + 6, cx, top + 10)
    head = ell(cx - 4, top - 1, cx + 3, top + 7)
    rifle = stroke([(cx + 7, top + 20), (cx + 13, foot - 4)], 2)
    every = legs | boots | hips | back | arms | gloves | neck | head | rifle
    p.tone(boots | hips | gloves, STONE, lambda x, y: 0.75 - t(y) * 0.4, 0.3)
    p.tone(rifle, SILVER[:4], lambda x, y: 0.9 - t(y) * 0.5, 0.2)
    p.line([(cx + 8, top + 22), (cx + 13, foot - 6)], LIGHT[3])
    p.tone(legs | back | arms, COBALT, lambda x, y: 1.0 - t(y) * 0.75 - abs(x - cx + 3) / 40, 0.35)
    p.line([(cx - 1, top + 13), (cx - 1, foot - 24)], COBALT[5])  # the spine's ridge
    p.line([(cx, top + 13), (cx, foot - 24)], COBALT[1])
    p.pxs([(x, foot - 15) for x in range(cx - 8, cx + 8) if (x, foot - 15) in legs], STONE[1])  # the knees
    p.tone(head | neck, SKIN, lambda x, y: 0.95 - (y - top) / 12, 0.3)
    p.pxs([(cx - 4, top + 4), (cx - 4, top + 5), (cx + 3, top + 4), (cx + 3, top + 5)], SKIN[2])  # his ears
    p.pxs([(x, top + 7) for x in range(cx - 2, cx + 2)], SKIN[1])  # the skull's crease over the neck
    outline(p, every | {(cx - 4, top + 4), (cx - 4, top + 5), (cx + 3, top + 4), (cx + 3, top + 5)})
    for m in (arm, raised):  # the arms apart from the back
        p.pxs([(x, y) for x, y in m if (x + 1, y) in back or (x - 1, y) in back], INK)
    for x, y in every:  # the light of the column on his top edges
        if (x, y - 1) not in every:
            p.px(x, y, LIGHT[4] if y < foot - 12 else LIGHT[3])
    l0 = ((cx - 2, top + 10), (cx - 8, top + 10), (cx - 11, top + 12), (cx - 11, top + 15), (cx - 7, top + 14), (cx - 2, top + 13))
    l1 = ((cx - 7, top + 15), (cx - 11, top + 16), (cx - 11, top + 19), (cx - 7, top + 18))
    pauldron(p, [l0, l1], 0.7)
    pauldron(p, [tuple((2 * cx - 1 - x, y) for x, y in l) for l in (l0, l1)], 0.5)


def face_on(p, body, facing):
    """A brow and an eye on a marine's head, on the side he faces: the head is the top rows of skin."""
    a = p.a
    skin = {rgb for rgb in (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in SKIN)}
    head = [q for q in body if a[q] in skin]
    top = min(y for x, y in head)
    row = [x for x, y in head if y == top + 4]
    x = (max(row) - 2) if facing > 0 else (min(row) + 2)
    p.pxs([(x - 1, top + 3), (x, top + 3), (x + 1, top + 3)], SKIN[0])
    p.px(x, top + 4, '#ffffff')
    p.px(x + facing, top + 4, SKIN[0])


def forming(p, body, behind, top, cut, rnd):
    """A soldier still being set down: above `cut` he is bands of light, the arena still seen between them."""
    was = behind.load()
    for x, y in body | {(x + dx, y + dy) for x, y in body for dx, dy in SIDES}:
        if y < cut:
            t = (y - top) / (cut - top)
            band = (y - top) % 3
            if band == 0:
                p.px(x, y, LIGHT[5])
            elif band == 1 and rnd.random() < 0.3 + t:
                p.px(x, y, LIGHT[3])
            elif 0 <= x < p.w and 0 <= y < p.h:
                p.a[x, y] = was[x, y]
    for _ in range(30):  # motes still falling into him
        x, y = rnd.choice(sorted(body))
        if y < cut + 4:
            p.px(x + rnd.randint(-4, 4), y - rnd.randint(1, 7), LIGHT[5])


# The Hyōkō intro ---------------------------------------------------------------------------------

ICE = ['#06202c', '#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff']


def hyoko():
    """How a ninja's capture is inked: black suit, his plates in the clan's ice, the blade alight."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 140 and b > r + 25, ICE[2:] + [LIGHT[5]], 0.45, 0.95),
        (lambda r, g, b, u, v: v < 0.2 and r > 90 and r > g * 1.1 and r > b * 1.25, SKIN[1:], 0.15, 0.6),
        (lambda r, g, b, u, v: r > 40 and r > g * 1.25 and r > b * 1.5, GOLD[1:], 0.04, 0.3),
        (lambda r, g, b, u, v: max(r, g, b) > 44, ICE[1:], 0.08, 0.32),
        (ANY, [NIGHT[1], NIGHT[2], ICE[0], NIGHT[4]], 0.01, 0.11),
    ]


def chapel(p, rnd):
    """What the light took with the clan: a broken gothic arch of their chapel, its pillars and a
    fallen block, pale stone lit gold from above, frost in its joints."""
    left = box(27, 26, 38, 79) | box(25, 74, 40, 79)
    right = box(84, 50, 93, 79) - {(84 + i, 50 + (i * 7) % 4) for i in range(10)} - {(84 + i, 51) for i in range(0, 10, 3)}
    # A pointed arch: two arcs, each struck from the other's springing, flattened; the right one
    # broken off just past the crown.
    arch, arc = set(), {}
    for side, (sx, ox) in enumerate(((93, 27), (27, 93))):
        for t in range(0, 61):
            a = math.radians(t)
            for r in range(54, 67):
                x = round(sx + (r * math.cos(a)) * (1 if side else -1))
                y = round(28 - r * 0.47 * math.sin(a))
                if (x <= 60) if not side else (60 <= x <= (66 if r < 61 else 69)):
                    arch.add((x, y))
                    arc[(x, y)] = r
    block = poly((42, 68), (76, 66), (79, 80), (40, 80))
    stone = left | right | arch | block
    p.tone(stone, IVORY, lambda x, y: 0.95 - (y - 10) / 110 - abs(x - 62) / 140, 0.35)
    for y in range(28, 80, 6):  # courses of the pillars
        p.line([(28, y), (37, y)], IVORY[1])
        p.line([(84, y + 2), (93, y + 2)], IVORY[1])
    for x0 in (30, 34):
        p.pxs([(x0 + (y // 6) % 2 * 2, y) for y in range(26, 80) if y % 6 in (1, 2, 3)], IVORY[2])
    for (x, y), r in arc.items():  # the voussoirs' joints, the moulding of the inner face in shade
        if r in (54, 55):
            p.px(x, y, IVORY[1] if r == 54 else IVORY[2])
        elif r == 61 and x % 2:
            p.px(x, y, IVORY[2])
        elif x % 7 == 0 and r < 66:
            p.px(x, y, IVORY[1])
    p.line([(26, 25), (39, 25)], IVORY[5])  # the capitals
    p.line([(82, 49), (95, 49)], IVORY[5])
    p.line([(26, 26), (39, 26)], IVORY[2])
    p.line([(82, 50), (95, 50)], IVORY[2])
    for bx, by, tilt in ((71, 6, 1), (74, 16, -1), (76, 26, 1)):  # the missing stones, still adrift in the beam
        piece = poly((bx, by + tilt), (bx + 6, by), (bx + 6 - tilt, by + 5), (bx, by + 5 + tilt))
        p.tone(piece, IVORY, lambda x, y: 0.9 - (y - by) / 6, 0.3)
        outline(p, piece)
        p.px(bx + 1, by, LIGHT[4])
        p.px(bx + 2, by, LIGHT[4])
    p.line([(44, 73), (60, 72)], IVORY[2])
    p.line([(60, 72), (66, 76)], IVORY[1])
    for _ in range(40):  # frost in the joints, the clan's cold
        x, y = rnd.choice(sorted(stone))
        if (x, y - 1) not in stone or rnd.random() < 0.3:
            p.px(x, y, ICE[4] if (x, y - 1) not in stone else ICE[3])
    outline(p, stone)
    for x, y in stone:  # the beam's gold on the tops
        if (x, y - 1) not in stone:
            p.px(x, y, LIGHT[4])
    for _ in range(14):  # grit still falling with it
        x, y = rnd.randint(30, 94), rnd.randint(30, 64)
        if (x, y) not in stone:
            p.px(x, y, IVORY[3])
    return stone


def bow(p):
    """The yumi the archer draws, drawn again over the capture, too thin at this size: the long upper
    limb, the string to his cheek, the arrow laid on the throne, its head the clan's ice."""
    limb = [(round(101 + 4 * math.sin(math.pi * t / 30)), 2 + t) for t in range(31)]
    p.line([(101, 2), (89, 14), (101, 32)], ICE[3])
    for x, y in limb:
        p.pxs([(x - 1, y), (x + 2, y)], INK)
        p.px(x, y, GOLD[2])
        p.px(x + 1, y, GOLD[1])
    p.pxs([(101, 1), (101, 33)], INK)
    p.line([(89, 15), (111, 15)], IVORY[4])
    p.pxs([(112, 15), (113, 15), (112, 14), (112, 16)], ICE[4])
    p.pxs([(89, 14), (90, 14), (89, 16)], ICE[2])  # the fletching


def intro_hyoko():
    """The Hyōkō clan taken from its ruined chapel: a broken arch came with them, and they stand in
    it as they stood at home, an archer on its pillar drawing on the throne."""
    p, rnd = Scene(IW, IH), random.Random(11)
    arena(p, rnd, ((62, 74), (190, 36)), banners=(112, 226))
    landing(p, 62, 80, 30, rnd)
    landing(p, 190, 82, 18, rnd)
    chapel(p, rnd)
    rim, kinds = LIGHT[4], hyoko()
    p.figure('conquest-art/ninja_bow', 82, 10, 40, kinds, flip=True, rim=rim, side=(0, -1), stable=True)
    bow(p)
    p.figure('conquest-art/ninja_guard', 51, 24, 44, kinds, rim=rim, side=(0, -1), stable=True)
    p.figure('conquest-art/ninja_katana', 158, 18, 66, kinds, rim=rim, side=(0, -1), stable=True)
    return p


# The Krigare intro -------------------------------------------------------------------------------

RASP = ['#2a0614', '#6a0a28', '#b01a4a', '#ff2f6e', '#ffd0de']


def krigare():
    """How a hunter's capture is inked: steel in silver, his hide in the sand's browns, his dark cloth
    and locks in the band's raspberry, the claw's light raspberry too."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 150 and b > r + 30, RASP[2:] + [LIGHT[5]], 0.4, 0.9),
        (lambda r, g, b, u, v: v > 0.42 and 0.3 * r + 0.59 * g + 0.11 * b < 34, RASP[:4], 0.02, 0.13),
        (lambda r, g, b, u, v: 0.3 * r + 0.59 * g + 0.11 * b < 34, [NIGHT[1], NIGHT[2], SILVER[0], SILVER[1]], 0.02, 0.13),
        (lambda r, g, b, u, v: r > b * 1.12 and r >= g * 0.9, SAND[1:], 0.08, 0.42),
        (ANY, SILVER, 0.12, 0.7),
    ]


def skull(p, x, y, kind):
    """A trophy: a man's skull (5 x 6), or a xenomorph's long domed one (10 x 5), at (x, y) its top left."""
    if kind == 'xeno':  # a horned beast's skull: a long muzzle, two horns curling back
        horns = stroke([(x + 1, y + 2), (x - 1, y - 2), (x + 1, y - 4)], 1) | stroke([(x + 6, y + 2), (x + 8, y - 2), (x + 6, y - 4)], 1)
        head = poly((x, y + 1), (x + 7, y + 1), (x + 6, y + 5), (x + 5, y + 9), (x + 2, y + 9), (x + 1, y + 5))
        outline(p, horns | head)
        p.fill(horns, IVORY[3])
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 11, 0.3)
        p.pxs([(x + 2, y + 3), (x + 5, y + 3)], INK)
        p.pxs([(x + 3, y + 7), (x + 4, y + 7)], IVORY[1])
    else:
        head = ell(x, y, x + 4, y + 4) | box(x + 1, y + 4, x + 3, y + 5)
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 7, 0.3)
        p.pxs([(x + 1, y + 2), (x + 3, y + 2)], INK)
        p.px(x + 2, y + 5, IVORY[1])
        outline(p, head)


def pole(p, foot, top, rnd, hang):
    """A trophy pole, landed askew: a shaft with a crossbar, skulls and strips of raspberry hide on it."""
    (fx, fy), (tx, ty) = foot, top
    p.line([foot, top], INK, 4)
    p.line([foot, top], SAND[2], 2)
    p.line([(fx - 1, fy), (tx - 1, ty)], SAND[3])
    bx, by = tx + (fx - tx) // 5, ty + (fy - ty) // 5
    p.line([(bx - 7, by + 1), (bx + 7, by - 1)], INK, 3)
    p.line([(bx - 7, by + 1), (bx + 7, by - 1)], SAND[3])
    for k, kind in enumerate(hang):
        hx = bx - 7 + k * 6
        p.line([(hx, by), (hx, by + 3)], SAND[1])
        if kind == 'hide':
            p.line([(hx, by + 1), (hx + rnd.randint(-1, 1), by + 9)], RASP[2], 2)
            p.px(hx, by + 2, RASP[3])
        else:
            skull(p, hx - 2, by + 3, kind)
    skull(p, tx - 3 if hang[:1] == ['xeno'] else tx - 2, ty - 9 if hang[:1] == ['xeno'] else ty - 5, 'xeno' if hang[:1] == ['xeno'] else 'man')
    for _ in range(3):  # copper rings round the shaft
        t = rnd.uniform(0.35, 0.8)
        cx, cy = round(tx + (fx - tx) * t), round(ty + (fy - ty) * t)
        p.pxs([(cx - 1, cy), (cx, cy), (cx + 1, cy)], GOLD[3])


def claw(p, body, way=-1):
    """The chief's wrist blades, out of his raised fist and pointed at the throne (`way` -1 to the
    left, 1 to the right), raspberry hot."""
    top = min(y for x, y in body)
    xs = [x for x, y in body if y <= top + 2]
    fx = (min(xs) + max(xs)) // 2
    blades = [((fx - way * 2 + way * k, top + 1), (fx + way * (9 - k * 3), top - 9 + k)) for k in range(3)]
    for a, b in blades:
        p.line([a, b], RASP[1], 3)
    for a, b in blades:
        p.line([a, b], SILVER[4])
        p.px(*b, RASP[4])
        p.px(b[0] - way, b[1] + 1, RASP[3])


def mask(p, x, y):
    """The chief's steel mask, drawn over the capture (lost under his arm at this size): its crest,
    the slits of its eyes alight in raspberry, the locks with their copper rings either side."""
    p.rows(x, y, '''
...kkkkk...
..kWWwWWk..
.kWWWwWWSk.
kWWWWwWWSSk
kWWWWwWSSSk
kWkkWwSkkSk
kWrrkwkrrSk
kSWWWwWSSSk
dkSWWwWSSkd
dgkSSwSSkgd
dd.kSSSk.dd
gd..kkk..dg
dd.......dd
d.........d
''', {'k': INK, 'W': SILVER[3], 'w': SILVER[4], 'S': SILVER[2], 'r': RASP[3], 'd': NIGHT[3], 'g': GOLD[3]})


FRONT_MASK = '''
.kkkkk.
kWWwWSk
kWkwkSk
krkwkrk
kSWwWSk
dkSSSkd
g.kkk.g
d.....d
'''
SIDE_MASK = '''
.kkkk..
kSWWWk.
kSSWWWk
dkSkrWk
dkSSWWk
g.kSSk.
d..kk..
'''


def small_mask(p, body, art):
    """A hunter's mask at the top of his figure: the capture's is a blur at this size."""
    top = min(y for x, y in body)
    xs = [x for x, y in body if y <= top + 4]
    width = len(art.strip().split('\n')[0])
    p.rows((min(xs) + max(xs) + 1) // 2 - width // 2, top, art,
           {'k': INK, 'W': SILVER[3], 'w': SILVER[4], 'S': SILVER[2], 'r': RASP[3], 'd': NIGHT[3], 'g': GOLD[3]})


def intro_krigare():
    """The Krigare war band snatched whole, trophies and all: their poles came down with them, and
    their chief raises his claw at the throne."""
    p, rnd = Scene(IW, IH), random.Random(17)
    arena(p, rnd, ((52, 50), (184, 84)), banners=(104, 140))
    landing(p, 184, 78, 34, rnd)
    landing(p, 52, 84, 22, rnd)
    rim, kinds = LIGHT[4], krigare()
    # The band behind, in the wide beam with its trophy poles, smaller for the distance.
    pole(p, (156, 78), (160, 36), rnd, ['xeno', 'hide', 'man'])
    small_mask(p, p.figure('conquest-art/hunter_side', 164, 38, 40, kinds, flip=True, rim=rim, side=(0, -1), stable=True), SIDE_MASK)
    pole(p, (214, 79), (208, 34), rnd, ['man', 'hide', 'xeno'])
    small_mask(p, p.figure('conquest-art/hunter_front', 190, 37, 42, kinds, rim=rim, side=(0, -1), stable=True), FRONT_MASK)
    pole(p, (186, 82), (182, 44), rnd, ['hide', 'man', 'hide'])
    # A pole that came down on its side on the sand between them and their chief, a skull rolled off it.
    p.line([(98, 82), (136, 76)], INK, 4)
    p.line([(98, 82), (136, 76)], SAND[2], 2)
    p.line([(98, 81), (136, 75)], SAND[3])
    skull(p, 137, 72, 'xeno')
    skull(p, 118, 81, 'man')
    # The chief, foreground, his claw raised at the throne.
    chief = p.figure('conquest-art/hunter_claw', 34, 11, 80, kinds, flip=True, rim=rim, side=(0, -1), stable=True)
    claw(p, chief, 1)
    mask(p, 45, 19)
    return p


PICTURES = (('dictator', dictator), ('intro-terran', intro_terran), ('intro-hyoko', intro_hyoko), ('intro-krigare', intro_krigare))


def save(folder, names=()):
    """The pictures named (all without names) as PNG in `folder`, at 1x and 4x; then sheet.png (the
    Dictator beside the Terran intro) and intros.png (the intros at 4x, stacked) from what is there."""
    os.makedirs(folder, exist_ok=True)
    for name, paint in PICTURES:
        if names and name not in names:
            continue
        im = paint().im
        print(name, im.size, len(im.getcolors(1 << 16)), 'colours')
        im.save(os.path.join(folder, name + '.png'))
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(os.path.join(folder, name + '@4.png'))
    pad = 16
    for out, row, parts in (('sheet.png', True, ('dictator', 'intro-terran')), ('intros.png', False, ('intro-terran', 'intro-hyoko', 'intro-krigare'))):
        paths = [os.path.join(folder, n + '@4.png') for n in parts]
        if not all(os.path.exists(q) for q in paths):
            continue
        big = [Image.open(q) for q in paths]
        if row:
            size = (sum(b.width for b in big) + pad * (len(big) + 1), max(b.height for b in big) + 2 * pad)
        else:
            size = (max(b.width for b in big) + 2 * pad, sum(b.height for b in big) + pad * (len(big) + 1))
        sheet = Image.new('RGB', size, (14, 12, 20))
        at = pad
        for b in big:
            sheet.paste(b, (at, pad) if row else (pad, at))
            at += (b.width if row else b.height) + pad
        sheet.save(os.path.join(folder, out))


if __name__ == '__main__':
    save(sys.argv[1] if len(sys.argv) > 1 else '.', sys.argv[2:])
