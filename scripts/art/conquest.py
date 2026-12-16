"""The solo conquest's story pictures (the user, 2026-12-16): the Dictator, and each faction's intro.

Needs: pip install pillow, and the captures scene.py reads. Run from this folder:
python conquest.py <folder>, which writes the pictures there as PNG, at 1x and enlarged, with sheets.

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


# The arena the intros share (the user, 2026-12-16: 320 x 120, more pixels than the first 240 x 90) --

IW, IH = 320, 120
CX = 160  # the throne's column
HALO = (CX, 13)  # where the beams leave his halo
RAIL = 65  # the top of the front rail; the sand starts at SANDY
SANDY = 80
FOOT = 107  # where the beams strike the sand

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
        if u > 0.92:
            p.px(x, y, LIGHT[5] if u > 0.97 else LIGHT[4])
        elif u > 0.76:
            p.px(x, y, LIGHT[3])
        elif u > 0.54 and (x + y) % 3:
            p.px(x, y, LIGHT[2])


def landing(p, cx, y, r, rnd):
    """Where the light strikes the sand: a hot flat core, its ring, scorch rays, thrown sparks and dust."""
    for k in range(18):  # scorch rays
        a = math.pi * k / 9 + rnd.uniform(-0.12, 0.12)
        p.line([(round(cx + math.cos(a) * r * 0.9), round(y + math.sin(a) * r * 0.27)),
                (round(cx + math.cos(a) * r * 1.5), round(y + math.sin(a) * r * 0.45))], SAND[1])
    for dx in (-r - 4, r + 1):  # dust kicked up on both sides
        p.fill(ell(cx + dx - 3, y - 5, cx + dx + 4, y), SAND[3])
        p.fill(ell(cx + dx - 1, y - 7, cx + dx + 3, y - 3), SAND[4])
        p.px(cx + dx, y - 6, SAND[5])
    p.fill(ell(cx - r * 0.7, y - 3, cx + r * 0.7, y + 3), LIGHT[3])
    p.fill(ell(cx - r * 0.45, y - 1, cx + r * 0.45, y + 1), LIGHT[4])
    p.line([(round(cx - r * 0.25), y), (round(cx + r * 0.25), y)], LIGHT[5])
    ring(p, cx, y, r, 2.6, LIGHT[2:], flat=0.28)
    for _ in range(14):  # sparks
        a = rnd.uniform(math.pi * 1.05, math.pi * 1.95)
        d = rnd.uniform(r * 0.6, r * 1.3)
        p.px(round(cx + math.cos(a) * d), round(y + math.sin(a) * d * 0.5), LIGHT[5])


def throne(p, cx, top):
    """The Dictator, small, high on his throne: the sheet's figure, its halo the teleporter itself."""
    back = poly((cx - 14, top + 27), (cx - 14, top + 3), (cx - 8, top - 3), (cx + 7, top - 3), (cx + 13, top + 3), (cx + 13, top + 27))
    p.tone(back, PLUM, lambda x, y: 1 - abs(x - cx) / 15, 0.5)
    outline(p, back)
    ring(p, cx - 0.5, top + 8, 14, 3.0, LIGHT[1:], nodes=8)
    p.pxs([q for q in back if any((q[0] + dx, q[1] + dy) not in back for dx, dy in SIDES)], GOLD[1])
    p.pxs([q for q in back if any((q[0] + dx, q[1] + dy) not in back for dx, dy in ((2, 0), (-2, 0), (0, -2)))
           and all((q[0] + dx, q[1] + dy) in back for dx, dy in SIDES)], GOLD[0])
    for fx in (cx - 14, cx + 13):  # finials
        p.pxs([(fx, top - 2), (fx, top - 1), (fx, top), (fx, top + 1)], GOLD[3])
        p.pxs([(fx - 1, top - 1), (fx + 1, top - 1)], GOLD[2])
        p.px(fx, top - 3, LIGHT[4])
    for ax in (cx - 15, cx + 11):  # armrests
        p.fill(box(ax, top + 19, ax + 3, top + 26), GOLD[2])
        p.fill(box(ax, top + 19, ax + 3, top + 19), GOLD[3])
        p.px(ax + 1, top + 26, GOLD[1])
    face(p, cx - 10, top, '''
......kkkk
....kkhhhh
...khhhhhh
W..khhhhhs
WW.khaaahs
WW.kscgsso
WW.ksssssh
WW.kasssoh
WWkaamsmmm
WWkaammmmM
WWkaaaaMtt
WLLkaaaaaa
LLLLkaaaaa
ggggIkaaaa
LLLIIIkkaa
LLIIIIIIkk
kIIIIIIIGG
kIIIIIIGcG
khhIIIIIGG
kIIIIIIIII
kPIIIIIIII
kPPIIIIIII
kPPPIIIIII
kPPPPIIIII
kkkkkkkkkk
''', {'k': INK, 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'c': LIGHT[4], 'g': GOLD[2], 'a': SILVER[4], 'm': SILVER[3],
       'M': SILVER[3], 't': SKIN[1], 'G': GOLD[3], 'I': IVORY[4], 'L': IVORY[5], 'P': PLUM[3], 'W': IVORY[3]})
    p.px(cx - 1, top + 5, LIGHT[3])  # the eyes' gold pinpoints
    p.px(cx, top + 5, LIGHT[3])
    p.pxs([(cx - 10, top + 3), (cx + 9, top + 3)], GOLD[3])  # the wings' gold tips
    p.fill(box(cx - 15, top + 27, cx + 14, top + 27), GOLD[2])


def arena(p, rnd, feet, banners=(96, 213)):
    """The arena every intro shares: the stands and their crowd, the front rail, the sand, the
    Dictator's balcony and throne, and his halo's beams falling to `feet`, [(x, width at the foot)]."""
    every = box(0, 0, IW - 1, IH - 1)
    p.tone(every, NIGHT, lambda x, y: 0.9 - y / 93, 0.6)
    # The stands: tiers rising to the sky, a crowd on every one, brighter where the light falls.
    beams = [wedge(HALO, (x, FOOT), 5, w) for x, w in feet]
    lit_at = {}
    for at in beams:
        for q, u in at.items():
            lit_at[q] = max(lit_at.get(q, 0), u)
    for k, y in enumerate(range(9, RAIL - 2, 6)):
        p.fill(box(0, y + 4, IW, y + 5), STONE[1 + (k > 5)])
        p.fill(box(0, y + 4, IW, y + 4), STONE[2 + (k > 5)])
        for x in range(rnd.randint(0, 3), IW, 4):
            if rnd.random() < 0.12:
                continue
            near = max((lit_at.get((x + dx, y), 0) for dx in (-8, 0, 8)), default=0)
            depth = k / 9
            body = CROWD[min(3, int(depth * 2.2 + near * 2))]
            head = SKIN[min(4, int(1.6 + depth * 1.2 + near * 2.4))]
            p.fill(box(x - 1, y + 2, x + 2, y + 3), body)
            p.px(x - 1, y + 3, CROWD[max(0, CROWD.index(body) - 1)])
            p.fill(box(x, y, x + 1, y + 1), head)
            p.px(x + 1, y + 1, SKIN[max(0, SKIN.index(head) - 1)])
            if rnd.random() < 0.08 + near * 0.3:  # an arm up, cheering
                side = rnd.choice((-1, 2))
                p.pxs([(side + x, y), (side + x, y - 1), (side + x, y - 2)], head)
    # The front rail: a gilt cap on turned balusters, a plinth of bevelled panels, banners over it.
    p.fill(box(0, RAIL, IW, SANDY - 1), STONE[0])
    for x in range(1, IW, 5):
        p.fill(box(x, RAIL + 3, x + 1, RAIL + 8), STONE[3])
        p.pxs([(x - 1, RAIL + 5), (x + 2, RAIL + 5)], STONE[2])  # the turned bulge
        p.px(x, RAIL + 3, NIGHT[4])
        p.px(x + 1, RAIL + 8, STONE[2])
    p.fill(box(0, RAIL, IW, RAIL), GOLD[3])
    p.fill(box(0, RAIL + 1, IW, RAIL + 1), GOLD[2])
    p.fill(box(0, RAIL + 2, IW, RAIL + 2), GOLD[0])
    p.fill(box(0, RAIL + 9, IW, RAIL + 9), GOLD[1])
    for x in range(3, IW, 16):
        p.fill(box(x, RAIL + 10, x + 12, SANDY - 2), STONE[1])
        p.line([(x, RAIL + 10), (x + 12, RAIL + 10)], STONE[2])
        p.line([(x, SANDY - 2), (x + 12, SANDY - 2)], STONE[0])
        p.px(x + 6, RAIL + 12, GOLD[1])
    for bx in banners:
        flag = box(bx, RAIL, bx + 8, SANDY) - {(bx + i, SANDY - abs(i - 4) // 2) for i in range(9)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - RAIL) / 20, 0.3)
        p.line([(bx, RAIL + 1), (bx + 8, RAIL + 1)], GOLD[2])
        ring(p, bx + 4, RAIL + 7, 2.4, 1.6, GOLD[2:])
        p.px(bx + 4, RAIL + 7, GOLD[3])
        outline(p, flag)
    sand = box(0, SANDY, IW, IH)
    p.tone(sand, SAND, lambda x, y: 0.05 + (y - SANDY) / 160 + max(0.0, 0.55 - min(abs(x - fx) for fx, w in feet) / 66), 0.45)
    p.fill(box(0, SANDY, IW, SANDY), INK)
    # His balcony high over the crowd, his banners hanging from it.
    for bx in (CX - 40, CX + 31):
        flag = box(bx, 37, bx + 9, 58) - {(bx + i, 58 - abs(i - 4) // 2) for i in range(10)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - 37) / 40, 0.4)
        p.line([(bx + 1, 39), (bx + 1, 55)], PLUM[3])
        outline(p, flag)
        ring(p, bx + 4.5, 46, 3.2, 1.8, GOLD[2:])
        p.px(bx + 4, 46, GOLD[3])
    bal = box(CX - 35, 31, CX + 34, 38)
    p.fill(bal, PLUM[0])
    for x in range(CX - 34, CX + 34, 4):
        p.fill(box(x, 33, x + 1, 36), IVORY[3])
        p.px(x, 33, IVORY[5])
        p.pxs([(x - 1, 34), (x + 2, 34)], IVORY[2])
        p.px(x + 1, 36, IVORY[1])
    p.fill(box(CX - 35, 31, CX + 34, 31), GOLD[3])
    p.fill(box(CX - 35, 32, CX + 34, 32), GOLD[1])
    p.fill(box(CX - 35, 37, CX + 34, 38), IVORY[2])
    p.fill(box(CX - 35, 37, CX + 34, 37), IVORY[4])
    outline(p, bal)
    # The beams fan out of his halo to the sand.
    for at in beams:
        beam(p, at)
    throne(p, CX, 4)


def rimlight(p, body, c, side):
    """Light on the edges of a figure that face `side`, as the glow of what is beside it."""
    for x, y in body:  # only the outer edge: no body within 4 px beyond it
        if all((x + side[0] * k, y + side[1] * k) not in body for k in range(1, 5)):
            p.px(x, y, c)


# The Terran intro --------------------------------------------------------------------------------


def intro_terran():
    """The Terran soldiers, snatched from their fleet, set down in the arena by the Dictator's light."""
    p, rnd = Scene(IW, IH), random.Random(5)
    arena(p, rnd, ((51, 53), (160, 40), (269, 53)))
    for fx in (51, 160, 269):
        landing(p, fx, 105, 21, rnd)
    # The soldiers: two set down, one still forming out of the light.
    rim = LIGHT[4]
    blue = terran()
    face_on(p, p.figure('mode-art/aim_r', 32, 20, 88, blue, rim=rim, side=(0, -1), stable=True, o=INK), 1, 88)
    pauldron(p, [((35, 32), (41, 28), (49, 29), (52, 35), (44, 36), (35, 37)),
                 ((35, 37), (44, 36), (52, 35), (52, 40), (44, 41), (36, 43))], 0.5)
    looking_up(p, CX, FOOT)
    behind = p.im.copy()
    body = p.figure('mode-art/chaser2', 229, 29, 80, blue, flip=True, rim=rim, side=(0, -1), stable=True, o=INK)
    face_on(p, body, -1, 80)
    pauldron(p, [((263, 41), (269, 37), (279, 39), (281, 44), (272, 45), (263, 47)),
                 ((263, 47), (272, 45), (281, 44), (281, 49), (272, 51), (264, 52))], 0.4)
    forming(p, body, behind, 29, 48, rnd)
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
    """A marine seen from behind, just set down, his head tipped back to the throne, a glove shading
    his eyes: drawn, as no capture shows a back. Plates cobalt, undersuit black, the rifle hanging
    from his right hand. Laid out at 3/4 of this size and scaled by Z."""
    z = 4 / 3
    q = lambda dx, dy: (cx + round(dx * z), top + round(dy * z))
    top = foot - round(47 * z)
    f = foot - top
    legs = poly(q(-6, 24), q(-1, 24), q(-2, 36), q(-7, 36))
    boots = poly(q(-7, 36), q(-2, 36), q(-2, 47), q(-9, 47))
    legs, boots = legs | mirror(legs, cx - 1), boots | mirror(boots, cx - 1)
    hips = box(*q(-6, 21), *q(5, 24))
    back = poly(q(-7, 10), q(6, 10), q(5, 21), q(-6, 21))
    arm = mirror(poly(q(-11, 13), q(-7, 12), q(-7, 27), q(-10, 27)), cx - 1)
    raised = stroke([q(-10, 14), q(-13, 6)], 4) | stroke([q(-12, 6), q(-6, 2)], 4)
    arms = arm | raised
    gloves = box(*q(-6, 0), *q(-3, 3)) | box(*q(6, 28), *q(9, 30))
    neck = box(*q(-1, 6), *q(0, 10))
    head = ell(*q(-4, -1), *q(3, 7))
    rifle = stroke([q(7, 20), q(13, 43)], 3)
    every = legs | boots | hips | back | arms | gloves | neck | head | rifle
    t = lambda y: (y - top) / f
    p.tone(boots | hips | gloves, STONE, lambda x, y: 0.75 - t(y) * 0.4, 0.3)
    p.tone(rifle, SILVER[:4], lambda x, y: 0.9 - t(y) * 0.5, 0.2)
    p.line([q(8, 22), q(13, 41)], LIGHT[3])
    p.tone(legs | back | arms, COBALT, lambda x, y: 1.0 - t(y) * 0.75 - abs(x - cx + 3) / 50, 0.35)
    p.line([q(-1, 13), q(-1, 20)], COBALT[5])  # the spine's ridge
    p.line([q(0, 13), q(0, 20)], COBALT[1])
    p.pxs([(x, y) for x, y in legs if y == q(0, 32)[1]], STONE[1])  # the knees
    p.pxs([(x, y) for x, y in back if y == q(0, 16)[1] and x % 3 == 0], COBALT[2])  # the back plate's seam
    p.tone(head | neck, SKIN, lambda x, y: 0.95 - (y - top) / 15, 0.3)
    ears = {q(-5, 4), q(-5, 5), q(4, 4), q(4, 5)}
    p.pxs(ears, SKIN[2])
    p.pxs([(x, q(0, 7)[1]) for x in range(q(-2, 0)[0], q(2, 0)[0])], SKIN[1])  # the skull's crease over the neck
    outline(p, every | ears)
    for m in (arm, raised):  # the arms apart from the back
        p.pxs([(x, y) for x, y in m if (x + 1, y) in back or (x - 1, y) in back], INK)
    for x, y in every:  # the light of the column on his top edges
        if (x, y - 1) not in every:
            p.px(x, y, LIGHT[4] if y < foot - 16 else LIGHT[3])
    l0 = (q(-2, 10), q(-8, 10), q(-11, 12), q(-11, 15), q(-7, 14), q(-2, 13))
    l1 = (q(-7, 15), q(-11, 16), q(-11, 19), q(-7, 18))
    pauldron(p, [l0, l1], 0.7)
    pauldron(p, [tuple((2 * cx - 1 - x, y) for x, y in l) for l in (l0, l1)], 0.5)


def face_on(p, body, facing, h):
    """A brow and an eye on a marine's head, on the side he faces: the head is the top rows of skin."""
    a = p.a
    skin = {tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in SKIN}
    head = [q for q in body if a[q] in skin]
    top = min(y for x, y in head)
    brow = top + round(h * 0.05)
    row = [x for x, y in head if y == brow + 1]
    x = (max(row) - 2) if facing > 0 else (min(row) + 2)
    p.pxs([(x - 1, brow), (x, brow), (x + 1, brow)], SKIN[0])
    p.px(x, brow + 1, '#ffffff')
    p.px(x + facing, brow + 1, SKIN[0])
    p.pxs([(x - facing, brow + 4), (x, brow + 4)], SKIN[1])  # the set of his mouth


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
    for _ in range(40):  # motes still falling into him
        x, y = rnd.choice(sorted(body))
        if y < cut + 5:
            p.px(x + rnd.randint(-5, 5), y - rnd.randint(1, 9), LIGHT[5])


# The Hyōkō intro ---------------------------------------------------------------------------------

ICE = ['#06202c', '#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff']
SLATE = [NIGHT[2], '#16263a', '#223e54', '#356278']


def hyoko():
    """How a ninja's capture is inked: a slate suit, light enough for his forms to read, his plates,
    sash and lacing in the clan's ice, the blade alight."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 140 and b > r + 25, ICE[2:] + [LIGHT[5]], 0.45, 0.95),
        (lambda r, g, b, u, v: v < 0.2 and r > 90 and r > g * 1.1 and r > b * 1.25, SKIN[1:], 0.15, 0.6),
        (lambda r, g, b, u, v: r > 40 and r > g * 1.25, ICE[2:], 0.04, 0.3),
        (lambda r, g, b, u, v: max(r, g, b) > 75, ICE[1:], 0.12, 0.5),
        (ANY, [NIGHT[1]] + SLATE[1:] + [ICE[2]], 0.03, 0.27),
    ]


def ninja(p, ref, x, y, h, flip=False, beam=1):
    """A ninja traced from his capture, its shadows lifted (lift.py) so his forms read: lit gold on
    top and on the side of the beam (`beam` 1 on his right), ice on the other side."""
    body = p.figure('conquest-art/' + ref + '_lift', x, y, h, hyoko(), flip=flip, rim=LIGHT[4], side=(0, -1), stable=True, o=INK)
    low = {q for q in body if q[1] > y + h * 0.12}
    rimlight(p, low, ICE[3], (-beam, 0))
    rimlight(p, low, LIGHT[3], (beam, 0))
    return body


ICE_TRIM = (INK, ICE[1], ICE[0], ICE[4])


def ice_plates(p, lames, light=0.6, dark=False):
    """A ninja's plate of shaped lames, lacquered in the clan's ice, or dark slate trimmed with ice."""
    ramp = SLATE + [ICE[2]] if dark else ICE
    return plates(p, [poly(*m) for m in lames], lambda x: light, ramp=ramp, trim=ICE_TRIM)


def hood(p, x0, x1, y, eyes):
    """The slit of a ninja's hood, from x0 to x1 on row y: skin, the eyes at `eyes` caught in ice."""
    p.line([(x0, y), (x1, y)], SKIN[3])
    p.line([(x0, y + 1), (x1, y + 1)], SKIN[1])
    p.line([(x0 - 1, y - 1), (x1 + 1, y - 1)], INK)
    for ex in eyes:
        p.px(ex, y, ICE[4])
        p.px(ex, y + 1, INK)


def sash(p, body, y, tail):
    """The clan's ice sash round a ninja's waist at row y, clipped to his figure, its knot's tail
    hanging along `tail`."""
    band = {q for q in body if y <= q[1] <= y + 2}
    p.pxs([q for q in band if q[1] == y], ICE[4])
    p.pxs([q for q in band if q[1] == y + 1], ICE[3])
    p.pxs([q for q in band if q[1] == y + 2], ICE[2])
    end = stroke(tail, 2)
    outline(p, end, keep=body)
    p.fill(end, ICE[2])
    p.line(tail, ICE[3])


def mail(p, body, area):
    """The fine mail of a ninja's jerkin: a dot of slate on every other stitch inside `area`."""
    p.pxs([(x, y) for x, y in body & area if x % 2 == 0 and (y + x // 2) % 2 == 0], SLATE[3])


def chapel(p, rnd):
    """What the light took with the clan: a broken gothic arch of their chapel, its pillars and a
    fallen block, pale stone lit gold from above, frost in its joints."""
    left = box(36, 35, 50, 106) | box(33, 99, 53, 106)
    right = box(112, 67, 124, 106) | box(109, 99, 127, 106)
    right -= {(112 + i, 67 + (i * 7) % 5) for i in range(13)} | {(112 + i, 68) for i in range(0, 13, 3)}
    # A pointed arch: two arcs, each struck from the other's springing, flattened; the right one
    # broken off just past the crown.
    arch, arc = set(), {}
    for side, sx in enumerate((124, 36)):
        for t in range(0, 61):
            a = math.radians(t * 0.98)
            for r in range(72, 89):
                for dr in (0, 0.5):
                    x = round(sx + ((r + dr) * math.cos(a)) * (1 if side else -1))
                    y = round(37 - (r + dr) * 0.47 * math.sin(a))
                    if (x <= 80) if not side else (80 <= x <= (88 if r < 81 else 92)):
                        arch.add((x, y))
                        arc[(x, y)] = r
    block = poly((56, 91), (101, 88), (105, 107), (53, 107))
    stone = left | right | arch | block
    p.tone(stone, IVORY, lambda x, y: 0.95 - (y - 10) / 140 - abs(x - 82) / 180, 0.35)
    for (x, y), r in arc.items():  # the voussoirs' joints, the moulding of the inner face in shade
        if r in (72, 73):
            p.px(x, y, IVORY[1] if r == 72 else IVORY[2])
        elif r == 79 and x % 2:
            p.px(x, y, IVORY[2])
        elif x % 9 == 0 and r < 88:
            p.px(x, y, IVORY[1])
    for y in range(37, 106, 8):  # courses of the pillars, their joints staggered
        p.line([(36, y), (50, y)], IVORY[1])
        p.line([(112, y + 2), (124, y + 2)], IVORY[1])
        for x0 in (39 + (y // 8) % 2 * 4, 46 + (y // 8) % 2 * 2):
            p.line([(x0, y + 1), (x0, y + 7)], IVORY[2])
    for px0 in (36, 112):  # a lancet groove down each pillar's face
        p.line([(px0 + 6, 40 if px0 == 36 else 72), (px0 + 6, 98)], IVORY[1])
        p.line([(px0 + 7, 40 if px0 == 36 else 72), (px0 + 7, 98)], IVORY[4])
    p.line([(34, 34), (52, 34)], IVORY[5])  # the capital
    p.line([(34, 35), (52, 35)], IVORY[2])
    p.line([(110, 98), (126, 98)], IVORY[4])  # the bases
    p.line([(31, 98), (55, 98)], IVORY[4])
    p.line([(58, 97), (80, 95)], IVORY[2])  # the fallen block's cracks
    p.line([(80, 95), (88, 101)], IVORY[1])
    p.line([(64, 92), (66, 97)], IVORY[1])
    for bx, by, tilt in ((95, 7, 1), (99, 20, -1), (101, 34, 1)):  # the missing stones, still adrift in the beam
        piece = poly((bx, by + tilt), (bx + 8, by), (bx + 8 - tilt, by + 6), (bx, by + 6 + tilt))
        p.tone(piece, IVORY, lambda x, y: 0.9 - (y - by) / 8, 0.3)
        outline(p, piece)
        p.line([(bx + 1, by + max(0, tilt)), (bx + 6, by)], LIGHT[4])
    for _ in range(60):  # frost in the joints, the clan's cold
        x, y = rnd.choice(sorted(stone))
        if (x, y - 1) not in stone or rnd.random() < 0.3:
            p.px(x, y, ICE[4] if (x, y - 1) not in stone else ICE[3])
    outline(p, stone)
    for x, y in stone:  # the beam's gold on the tops
        if (x, y - 1) not in stone:
            p.px(x, y, LIGHT[4])
    for _ in range(20):  # grit still falling with it
        x, y = rnd.randint(40, 125), rnd.randint(40, 85)
        if (x, y) not in stone:
            p.px(x, y, IVORY[3])
    return stone


def bow(p, x, y):
    """The yumi the archer draws, drawn again over the capture, too thin at this size: the long upper
    limb, the string to his cheek, the arrow laid on the throne, its head the clan's ice. (x, y) is
    the bow hand."""
    limb = [(round(x + 5 * math.sin(math.pi * t / 42)), y - 19 + t) for t in range(43)]
    p.line([(x, y - 19), (x - 16, y), (x, y + 23)], ICE[4])
    for lx, ly in limb:
        p.pxs([(lx - 1, ly), (lx + 2, ly)], INK)
        p.px(lx, ly, GOLD[2])
        p.px(lx + 1, ly, GOLD[1])
    p.pxs([(x, y - 20), (x, y + 24)], INK)
    p.pxs([(x + 1, y - 2), (x + 1, y + 2)], ICE[3])  # the grip's wrap
    p.line([(x - 16, y), (CX - 15, y)], IVORY[4])
    p.pxs([(CX - 14, y), (CX - 13, y), (CX - 14, y - 1), (CX - 14, y + 1)], ICE[4])
    p.pxs([(x - 16, y - 1), (x - 15, y - 1), (x - 16, y + 1), (x - 15, y + 1)], ICE[2])  # the fletching


def crouching(p, ox, oy):
    """A ninja crouched on one knee, facing right, his blade lowered: drawn, as the capture is a blur
    at this size. (ox, oy) is the tip of his back foot on the ground. Slate suit lit by the beam on
    his right, ice on his left, a shaped ice pauldron, sash, forearm and shin guards."""
    q = lambda dx, dy: (ox + dx, oy + dy)
    rear = stroke([q(15, -18), q(10, -6)], 6) | stroke([q(10, -4), q(3, -2)], 5) | poly(q(0, -5), q(5, -5), q(5, 0), q(0, 0))
    back_arm = stroke([q(17, -30), q(21, -22)], 3)
    torso = poly(q(13, -32), q(20, -36), q(28, -34), q(29, -27), q(25, -20), q(14, -19), q(11, -25))
    hips = poly(q(12, -23), q(24, -23), q(26, -17), q(13, -16))
    thigh = stroke([q(21, -19), q(30, -16)], 6)
    shin = stroke([q(30, -15), q(30, -3)], 6)
    foot = poly(q(27, -4), q(35, -4), q(38, 0), q(27, 0))
    head = ell(*q(25, -43), *q(33, -34))
    upper = stroke([q(26, -31), q(30, -24)], 5)
    fore = stroke([q(30, -23), q(36, -21)], 5)
    fist = ell(*q(35, -24), *q(39, -19))
    near = torso | hips | thigh | shin | foot | head | upper | fore | fist
    every = near | rear | back_arm
    lx = ox + 40
    shade = lambda base: (lambda x, y: base + 0.85 - (lx - x) / 45 - (y - oy + 44) / 120)
    p.tone(rear | back_arm, [NIGHT[1]] + SLATE[1:], shade(-0.35), 0.3)
    p.tone(torso | hips | thigh | shin | upper | fore, [NIGHT[1]] + SLATE[1:] + [ICE[2]], shade(0.0), 0.3)
    p.tone(head, [NIGHT[1]] + SLATE[1:] + [ICE[2]], shade(0.15), 0.3)
    p.tone(foot | fist, [NIGHT[1]] + SLATE[1:], shade(-0.1), 0.2)
    outline(p, every)
    arm = upper | fore | fist
    p.pxs([(x, y) for x, y in arm if (x - 1, y) in torso - arm or (x, y + 1) in torso - arm], INK)  # the arm before his chest
    p.pxs([(x, y) for x, y in hips - thigh if (x + 1, y + 1) in thigh and (x, y) not in torso], SLATE[0])
    p.pxs([v for v in rear if any((v[0] + dx, v[1] + dy) in near for dx, dy in SIDES)], INK)
    rimlight(p, every, LIGHT[3], (1, 0))
    rimlight(p, every - head, ICE[3], (-1, 0))
    for x, y in every:
        if (x, y - 1) not in every:
            p.px(x, y, LIGHT[4])
    # His gear: the clan's ice on the sash, pauldron and guards; the hood's slit.
    sash(p, (torso | hips) - arm, oy - 21, [q(19, -18), q(20, -12), q(19, -7)])
    ice_plates(p, [tuple(q(*v) for v in m) for m in (((28, -14), (33, -14), (33, -5), (29, -5)),)], 0.5, dark=True)
    ice_plates(p, [tuple(q(*v) for v in m) for m in (((31, -25), (36, -24), (36, -20), (32, -20)),)], 0.4)
    ice_plates(p, [tuple(q(*v) for v in m) for m in (((21, -35), (26, -37), (31, -34), (31, -30), (26, -31), (21, -32)),
                                                     ((22, -31), (31, -29), (30, -26), (23, -27)))], 0.45)
    hood(p, *q(29, -39)[:1], q(33, 0)[0], oy - 39, (q(30, 0)[0], q(32, 0)[0]))
    return every


def low_blade(p, body):
    """The crouching one's katana, its point lowered to the stone before him, its edge alight: drawn,
    from his fist, his foremost point at mid height."""
    ys = sorted(y for x, y in body)
    mid = [q for q in body if abs(q[1] - (ys[0] + ys[-1]) // 2) <= 3]
    hx, hy = max(mid)
    root, tip = (hx + 1, hy + 2), (hx + 10, hy + 17)
    p.line([root, tip], INK, 4)
    p.line([root, tip], ICE[3], 2)
    p.line([(root[0] + 1, root[1]), (tip[0] + 1, tip[1])], LIGHT[5])
    p.glow(tip[0] - 3, tip[1] - 6, 7, ICE[2], 0.3)
    p.pxs([(hx - 1, hy + 1), (hx, hy + 1), (hx + 1, hy + 1), (hx + 2, hy + 1)], GOLD[3])  # the tsuba
    p.pxs([(hx, hy - 1), (hx - 1, hy - 2)], ICE[1])  # the grip's end above his fist


def intro_hyoko():
    """The Hyōkō clan taken from its ruined chapel: a broken arch came with them, and they keep to it
    as they did at home, one crouched on its fallen block, an archer on its pillar drawing on the
    throne, a swordsman come forward with his blade drawn."""
    p, rnd = Scene(IW, IH), random.Random(11)
    arena(p, rnd, ((83, 64), (253, 48)), banners=(149, 301))
    landing(p, 83, 107, 30, rnd)
    landing(p, 253, 109, 24, rnd)
    chapel(p, rnd)
    archer = ninja(p, 'ninja_bow', 109, 13, 54, flip=True)
    hand = max(q for q in archer if q[1] < 13 + 54 * 0.3)
    sash(p, archer & box(110, 33, 124, 39), 35, [(113, 38), (112, 44), (113, 49)])
    ice_plates(p, [((111, 38), (120, 38), (120, 46), (112, 45))], 0.45, dark=True)
    ice_plates(p, [((110, 23), (115, 21), (118, 24), (117, 28), (111, 28)), ((111, 29), (117, 29), (116, 32), (112, 32))], 0.6)
    ice_plates(p, [((113, 54), (117, 54), (117, 61), (114, 61))], 0.4, dark=True)
    ice_plates(p, [((121, 52), (125, 52), (125, 59), (122, 59))], 0.5, dark=True)
    hood(p, 118, 122, 18, (119, 121))
    bow(p, hand[0] + 1, hand[1])
    low_blade(p, crouching(p, 58, 89))
    sword = ninja(p, 'ninja_katana', 211, 22, 88, beam=-1)
    mail(p, sword, box(254, 34, 266, 50))
    sash(p, sword, 53, [(268, 56), (270, 62), (269, 68)])
    ice_plates(p, [((253, 57), (261, 57), (261, 69), (254, 67)), ((263, 57), (272, 57), (273, 68), (264, 69))], 0.5, dark=True)
    ice_plates(p, [((262, 33), (267, 31), (272, 34), (273, 38), (267, 37), (262, 36)),
                   ((263, 37), (267, 38), (273, 39), (272, 42), (264, 41))], 0.7)
    ice_plates(p, [((250, 35), (255, 33), (256, 38), (251, 39))], 0.4)
    ice_plates(p, [((244, 47), (249, 46), (251, 50), (246, 51))], 0.6)
    ice_plates(p, [((256, 86), (261, 86), (261, 95), (257, 94))], 0.5)
    ice_plates(p, [((266, 85), (270, 84), (271, 93), (267, 93))], 0.4)
    hood(p, 258, 263, 27, (259, 262))
    p.pxs([(246, 50), (247, 51), (246, 52), (247, 53)], GOLD[3])  # the tsuba between blade and grip
    p.pxs([(245, 51), (246, 51), (245, 53)], GOLD[1])
    return p


# The Krigare intro -------------------------------------------------------------------------------

RASP = ['#2a0614', '#5a0a24', '#8c1238', '#c41e50', '#ff2f6e', '#ffa0bc']


def krigare():
    """How a hunter's capture is inked: his armour lacquered in the band's raspberry, his netted hide
    in the sand's browns, his dark cloth and locks in night, the claw's light raspberry."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 150 and b > r + 30, RASP[3:] + [LIGHT[5]], 0.4, 0.9),
        (lambda r, g, b, u, v: 0.3 * r + 0.59 * g + 0.11 * b < 34, [NIGHT[1], NIGHT[2], RASP[0], RASP[1]], 0.02, 0.13),
        (lambda r, g, b, u, v: r > b * 1.12 and r >= g * 0.9, SAND[1:], 0.08, 0.42),
        (ANY, RASP[1:], 0.1, 0.62),
    ]


def skull(p, x, y, kind):
    """A trophy: a man's skull (7 x 8), or a horned beast's (9 x 13, its horns curling back), at (x, y)
    its top left."""
    if kind == 'beast':
        horns = stroke([(x + 1, y + 5), (x - 2, y), (x - 1, y - 3), (x + 1, y - 4)], 1) | \
            stroke([(x + 7, y + 5), (x + 10, y), (x + 9, y - 3), (x + 7, y - 4)], 1)
        head = poly((x, y + 3), (x + 8, y + 3), (x + 7, y + 8), (x + 6, y + 12), (x + 2, y + 12), (x + 1, y + 8))
        outline(p, horns | head)
        p.fill(horns, IVORY[3])
        p.pxs([q for q in horns if q[1] < y], IVORY[4])
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 14, 0.3)
        p.pxs([(x + 2, y + 5), (x + 6, y + 5), (x + 2, y + 6), (x + 6, y + 6)], INK)
        p.pxs([(x + 3, y + 10), (x + 5, y + 10)], IVORY[1])
        p.px(x + 4, y + 4, IVORY[5])
    else:
        head = ell(x, y, x + 6, y + 5) | box(x + 1, y + 5, x + 5, y + 7)
        p.tone(head, IVORY, lambda i, j: 0.95 - (j - y) / 9, 0.3)
        p.pxs([(x + 1, y + 3), (x + 2, y + 3), (x + 4, y + 3), (x + 5, y + 3), (x + 2, y + 4), (x + 4, y + 4)], INK)
        p.px(x + 3, y + 5, IVORY[1])
        p.pxs([(x + 2, y + 7), (x + 4, y + 7)], IVORY[1])
        p.px(x + 2, y + 1, IVORY[5])
        outline(p, head)


def pole(p, foot, top, rnd, hang):
    """A trophy pole, landed askew: a shaft with a crossbar, skulls and strips of raspberry hide on it."""
    (fx, fy), (tx, ty) = foot, top
    p.line([foot, top], INK, 4)
    p.line([foot, top], SAND[2], 2)
    p.line([(fx - 1, fy), (tx - 1, ty)], SAND[3])
    bx, by = tx + (fx - tx) // 5, ty + (fy - ty) // 5
    p.line([(bx - 9, by + 1), (bx + 9, by - 1)], INK, 3)
    p.line([(bx - 9, by + 1), (bx + 9, by - 1)], SAND[3])
    for k, kind in enumerate(hang[1:]):
        hx = bx - 8 + k * 16 // max(1, len(hang) - 2)
        p.line([(hx, by), (hx, by + 3)], SAND[1])
        if kind == 'hide':
            p.line([(hx, by + 1), (hx + rnd.randint(-1, 1), by + 12)], RASP[3], 2)
            p.pxs([(hx, by + 3), (hx + 1, by + 6)], RASP[4])
        else:
            skull(p, hx - 3, by + 3, kind)
    skull(p, tx - 4, ty - 12 if hang[0] == 'beast' else ty - 7, hang[0])
    for _ in range(3):  # copper rings round the shaft
        t = rnd.uniform(0.35, 0.8)
        cx, cy = round(tx + (fx - tx) * t), round(ty + (fy - ty) * t)
        p.pxs([(cx - 1, cy), (cx, cy), (cx + 1, cy)], GOLD[3])
        p.pxs([(cx - 1, cy + 1), (cx + 1, cy + 1)], GOLD[1])


RASP_TRIM = (INK, RASP[1], RASP[0], SILVER[4])


def lacquer(p, lames, light, ridge=None):
    """A hunter's plate of shaped lames, lacquered raspberry, steel rivets on its trim."""
    return plates(p, [poly(*m) for m in lames], lambda x: light, ridge=ridge, ramp=RASP, trim=RASP_TRIM)


def net(p, body):
    """The diamond mesh over a hunter's hide: darker cords across the sand-brown of his figure."""
    hide = {tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in SAND[2:]}
    p.pxs([(x, y) for x, y in body if p.a[x, y] in hide and ((x + y) % 4 == 0 or (x - y) % 4 == 0)], SAND[1])


def claw(p, fx, top, way=1):
    """The chief's wrist blades out of his raised fist, reaching for the throne (`way` 1 to the right):
    three long blades apart, each hooked at its tip, steel with a bright edge and a raspberry glint,
    out of a raspberry gauntlet over his fist, its top middle at (fx, top)."""
    blades = []
    for k in range(3):
        root = (fx - way * 4 + way * k * 4, top + 1)
        length = (13, 18, 15)[k]  # the middle blade the longest, the hooks at three heights
        mid = (root[0] + way * 5, root[1] - length)
        tip = (mid[0] + way * 3, mid[1] + 2)
        blades.append((root, mid, tip))
    for root, mid, tip in blades:
        p.line([root, mid, tip], INK, 4)
    for root, mid, tip in blades:
        p.line([root, mid, tip], SILVER[2], 2)
        p.line([(root[0] - way, root[1]), (mid[0] - way, mid[1])], SILVER[4])  # the edge catching the light
        p.line([mid, tip], SILVER[3])
        p.px(*tip, RASP[4])
        p.px(mid[0], mid[1], '#ffffff')
    gauntlet = poly((fx - 5, top), (fx + 6, top), (fx + 5, top + 6), (fx - 3, top + 7))
    p.tone(gauntlet, RASP, lambda x, y: 0.9 - (y - top) / 8, 0.3)
    p.line([(fx - 5, top), (fx + 6, top)], RASP[5])
    p.pxs([(fx - 3, top + 2), (fx + 1, top + 2), (fx + 5, top + 2)], RASP[1])  # the knuckles' seams
    p.pxs([(fx - 1, top + 4), (fx + 3, top + 4)], SILVER[4])  # its rivets
    outline(p, gauntlet)


def mask(p, x, y):
    """The chief's steel mask, drawn over the capture (lost under his arm): its crest, the slits of
    its eyes alight in raspberry, the jaw's tusks, the locks with their copper rings either side."""
    p.rows(x, y, '''
....kkkkkk....
...kWWWwWWk...
..kWWWWwWWSk..
.kWWWWWwWWSSk.
.kWWWWWwWWSSk.
kWWWWWWwWWSSSk
kWkkkWWwWkkkSk
kWrrRkkwkkRrrk
kSWWWWWwWWSSSk
dkSWWWWwWWSSkd
dgkSSWWwWSSkgd
dd.kStSwStSk.dd
gd.kS.kkk.Sk.dg
dd..kk...kk..dd
d.............d
g.............g
''', {'k': INK, 'W': SILVER[3], 'w': SILVER[4], 'S': SILVER[2], 'r': RASP[4], 'R': RASP[5], 'd': NIGHT[3],
      'g': GOLD[3], 't': IVORY[4]})


FRONT_MASK = '''
..kkkkk..
.kWWwWSk.
kWWWwWSSk
kWkkwkkSk
kWrkwkrSk
kSWWwWSSk
dkStwtSkd
g.kkkkk.g
d.......d
'''
SIDE_MASK = '''
.kkkkk...
kSWWWWk..
kSSWWWWk.
dkSSkrWWk
dkSSWWWWk
gdkSStSk.
d..kkkk..
d........
'''


def small_mask(p, body, art):
    """A hunter's mask at the top of his figure: the capture's is a blur at this size."""
    top = min(y for x, y in body)
    xs = [x for x, y in body if y <= top + 5]
    width = len(art.strip().split('\n')[0])
    p.rows((min(xs) + max(xs) + 1) // 2 - width // 2, top, art,
           {'k': INK, 'W': SILVER[3], 'w': SILVER[4], 'S': SILVER[2], 'r': RASP[4], 'd': NIGHT[3], 'g': GOLD[3],
            't': IVORY[4]})


def hunter(p, ref, x, y, h, flip=False):
    """A hunter traced, lit gold on top by the beam and raspberry on his far side."""
    body = p.figure('conquest-art/' + ref, x, y, h, krigare(), flip=flip, rim=LIGHT[4], side=(0, -1), stable=True, o=INK)
    rimlight(p, {q for q in body if q[1] > y + h * 0.15}, RASP[4], (1, 0) if not flip else (-1, 0))
    return body


def intro_krigare():
    """The Krigare war band snatched whole, trophies and all: their poles came down with them, and
    their chief raises his claw at the throne."""
    p, rnd = Scene(IW, IH), random.Random(17)
    arena(p, rnd, ((69, 67), (245, 112)), banners=(139, 187))
    landing(p, 245, 104, 45, rnd)
    landing(p, 69, 112, 29, rnd)
    # The band behind, in the wide beam with its trophy poles, smaller for the distance.
    pole(p, (208, 104), (213, 48), rnd, ['beast', 'hide', 'man'])
    small_mask(p, hunter(p, 'hunter_side', 219, 51, 53, flip=True), SIDE_MASK)
    pole(p, (285, 105), (277, 45), rnd, ['man', 'hide', 'beast'])
    small_mask(p, hunter(p, 'hunter_front', 253, 49, 56), FRONT_MASK)
    pole(p, (248, 109), (243, 59), rnd, ['man', 'man', 'hide'])
    # A pole that came down on its side on the sand between them and their chief, a skull rolled off it.
    p.line([(131, 110), (181, 101)], INK, 4)
    p.line([(131, 110), (181, 101)], SAND[2], 2)
    p.line([(131, 109), (181, 100)], SAND[3])
    skull(p, 183, 94, 'beast')
    skull(p, 155, 108, 'man')
    # The chief, foreground, his claw raised at the throne.
    chief = hunter(p, 'hunter_claw', 47, 21, 98, flip=True)
    net(p, chief)
    lacquer(p, [((53, 46), (59, 44), (63, 47), (62, 51), (54, 51)), ((54, 52), (62, 52), (61, 55), (55, 55))], 0.5)
    lacquer(p, [((76, 34), (81, 32), (86, 35), (87, 40), (82, 39), (76, 38)), ((77, 39), (82, 40), (87, 41), (86, 45), (78, 43))], 0.8)
    p.fill(chief & box(59, 67, 80, 67), SILVER[3])  # the belt, its gold buckle
    p.fill(chief & box(59, 68, 80, 69), SILVER[2])
    p.fill(chief & box(59, 70, 80, 70), INK)
    p.fill(box(68, 67, 71, 69), GOLD[3])
    p.px(69, 68, GOLD[1])
    lacquer(p, [((66, 71), (74, 71), (73, 83), (70, 87), (67, 83))], 0.7, ridge=[(70, 72), (70, 85)])
    lacquer(p, [((58, 92), (66, 91), (67, 96), (59, 97)), ((59, 98), (67, 97), (67, 112), (60, 112))], 0.6)
    lacquer(p, [((72, 93), (80, 93), (80, 98), (72, 98)), ((72, 99), (80, 99), (80, 113), (73, 113))], 0.8)
    bracer = stroke([(72, 28), (80, 37)], 6)
    p.tone(bracer, RASP, lambda x, y: 0.95 - (y - 28) / 14 - (x - 72) / 30, 0.3)
    p.line([(70, 29), (77, 37)], RASP[5])
    p.pxs([(74, 31), (77, 34)], SILVER[4])
    outline(p, bracer, keep=chief)
    claw(p, 71, 22, 1)
    mask(p, 64, 31)
    return p


PICTURES = (('dictator', dictator), ('intro-terran', intro_terran), ('intro-hyoko', intro_hyoko), ('intro-krigare', intro_krigare))

ZOOM = {'dictator': 4, 'intro-terran': 3, 'intro-hyoko': 3, 'intro-krigare': 3}


def save(folder, names=()):
    """The pictures named (all without names) as PNG in `folder`, at 1x and enlarged (the Dictator 4x,
    the intros 3x, so both are 360 px tall); then sheet.png (the Dictator beside the Terran intro) and
    intros.png (the intros at 3x, stacked) from what is there."""
    os.makedirs(folder, exist_ok=True)
    for name, paint in PICTURES:
        if names and name not in names:
            continue
        im = paint().im
        print(name, im.size, len(im.getcolors(1 << 16)), 'colours')
        im.save(os.path.join(folder, name + '.png'))
        k = ZOOM[name]
        im.resize((im.width * k, im.height * k), Image.NEAREST).save(os.path.join(folder, f'{name}@{k}.png'))
    pad = 16
    for out, row, parts in (('sheet.png', True, ('dictator', 'intro-terran')), ('intros.png', False, ('intro-terran', 'intro-hyoko', 'intro-krigare'))):
        paths = [os.path.join(folder, f'{n}@{ZOOM[n]}.png') for n in parts]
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
