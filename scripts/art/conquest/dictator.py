"""The Dictator's sheet: a half-figure on a dark ground, 120 x 135.

An original design: a calm grey-bearded philosopher-king in pale ceremonial armour, a tall flared
collar behind his head. His signs are the teleporter's gold light: a ring of it behind his head like
a saint's halo, which is the very ring that snatches soldiers, a mote of it held in his open palm,
and a pinprick of it in each pale eye. His smile is a shade too gentle.

Laid out at 80 x 90 (approved there, the user, 2026-12-16) and drawn at 1.5 times that: shapes
through Z(), the hand-placed art (face, hand) drawn again at the new size."""
import math

from scene import SIDES, Scene, box, ell, poly, stroke

from .kit import COBALT, GOLD, INK, IVORY, K, LIGHT, NIGHT, PLUM, SILVER, SKIN, Z, face, mirror, outline, plates, ring, z

DW, DH = 120, 135


def u(f):
    """A light function of the layout's coordinates, read on the canvas."""
    return lambda x, y: f(x / K, y / K)


def dictator():
    """A half-figure on a dark ground: halo of light, flared collar, grey beard, a mote in his palm."""
    p = Scene(DW, DH)
    every = box(0, 0, DW - 1, DH - 1)
    p.tone(every, NIGHT, u(lambda x, y: 1.0 - math.hypot((x - 40) / 46, (y - 28) / 50)), 0.6)
    p.glow(60, 42, 39, LIGHT[0], 0.45)
    ring(p, 59.5, 42, 37.5, 4.4, LIGHT[1:], nodes=12)

    # The mantle: dark plum falling from the shoulders in deep folds.
    mantle = poly(*Z((0, 64), (14, 54), (65, 54), (79, 64), (79, 90), (0, 90)))
    fold = lambda x, y: math.sin(x * 0.5 + y * 0.055)
    p.tone(mantle, PLUM, lambda x, y: 0.55 + 0.45 * fold(x, y) - abs(x - 60) / 135, 0.3)
    p.pxs([(x, y) for x, y in mantle if fold(x, y) > 0.95], PLUM[3])
    p.pxs([(x, y) for x, y in mantle if -0.99 < fold(x, y) < -0.93 and (x + y) % 2], PLUM[0])
    outline(p, mantle)

    # The collar: two tall fluted wings standing behind the head, lined in plum, edged with gold.
    wing = poly(*Z((18, 64), (11, 30), (13, 22), (21, 30), (29, 44), (30, 64)))
    right = mirror(wing, 59)
    wings = wing | right
    p.tone(wing, IVORY, u(lambda x, y: 0.35 + (x - 11) / 26 - (y - 30) / 90), 0.35)
    p.tone(right, IVORY, u(lambda x, y: 0.8 - (x - 50) / 24 - (y - 30) / 90), 0.35)
    for a, b in (((14, 28), (21, 62)), ((16, 31), (23, 62)), ((18, 34), (25, 62))):  # the flutes: a ridge of light beside a groove
        for side, m in ((False, wing), (True, right)):
            pa_, pb_ = Z(a, b) if not side else Z((79.33 - a[0], a[1]), (79.33 - b[0], b[1]))
            groove = [q for q in stroke([pa_, pb_]) if q in m]
            p.pxs(groove, IVORY[1])
            p.pxs([(x + (1 if not side else -1), y) for x, y in groove if (x + 1, y) in m], IVORY[4] if not side else IVORY[3])
    lining = {(x, y) for x, y in wings if (39 <= x < 60 or 59 < x <= 80) and (x + 4 * (1 if x < 60 else -1), y) not in wings}
    p.tone(lining, PLUM, lambda x, y: 0.9 - (y - 45) / 60, 0.3)
    trim = {q for q in wings if any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)}
    p.fill(trim, GOLD[2])
    p.pxs([q for q in trim if q[1] < 60], GOLD[3])
    p.pxs([q for q in trim if q[1] < 40 and q[0] < 60], LIGHT[4])  # the halo's light on the wing's tip
    outline(p, wings, keep=mantle)

    # The breastplate: a ridge down its middle, the medallion, belly lames trimmed with gold.
    chest = poly(*Z((27, 56), (52, 56), (54, 90), (25, 90)))
    p.tone(chest, IVORY, u(lambda x, y: 0.95 - abs(x - 35) / 26 - (y - 58) / 80), 0.35)
    p.line([(59, 85), (59, 105)], IVORY[5])
    p.line([(60, 85), (60, 105)], IVORY[2])
    p.pxs([(48, 88), (49, 88), (48, 89), (47, 90)], IVORY[5])  # the polish's hard highlight
    p.px(48, 89, LIGHT[5])
    for y in (112, 124):  # the belly lames, curved like the body under them
        arc = [(x, y + round(((x - 59.5) / 21) ** 2 * 3)) for x in range(38, 82)]
        p.pxs(arc, GOLD[2])
        p.pxs([(x, y + 1) for x, y in arc], IVORY[1])
        p.pxs([(x, y + 2) for x, y in arc if x % 3 == 0], IVORY[2])
        p.pxs([(x, y - 1) for x, y in arc], IVORY[4])
        p.pxs([(x, y) for x, y in arc if x % 7 == 3], GOLD[3])  # its rivets
    for x0, x1 in ((42, 50), (69, 77)):  # filigree down the plate's flanks: running scrolls
        for y in range(87, 106):
            for x in (x0 + (y - 87) // 6, x1 - (y - 87) // 6):
                if (x, y) in chest and (y % 4 != 0):
                    p.px(x + (1 if (y // 4) % 2 else 0) * (1 if x < 60 else -1), y, GOLD[1])
    outline(p, chest, keep=mantle)
    ring(p, 59.5, 96, 6.4, 3.0, GOLD[1:])
    p.fill(ell(57, 94, 62, 99), LIGHT[3])
    p.pxs([(58, 95), (59, 95), (58, 96)], LIGHT[5])

    # The pauldrons: three angled lames a side, sloping down and out from the collar.
    lames = [
        poly(*Z((30, 54), (20, 53), (10, 56), (4, 62), (3, 68), (9, 66), (18, 62), (30, 60))),
        poly(*Z((30, 60), (18, 62), (9, 66), (3, 68), (2, 74), (8, 72), (18, 67), (29, 66))),
        poly(*Z((29, 66), (18, 67), (8, 72), (2, 74), (2, 80), (8, 78), (18, 73), (27, 72))),
    ]
    lames = [lames[0]] + [lames[k] - lames[k - 1] for k in (1, 2)]
    pas = plates(p, lames, lambda x: 0.9 - abs(x - 24) / 45, mantle, Z((28, 56), (6, 63)), spec=-1)
    pas |= plates(p, [mirror(m, 59) for m in lames], lambda x: 0.55 - (x - 72) / 75, mantle, Z((51, 56), (73, 63)))
    # The beard: a short imperial one, squared and parted at its end, the moustache swept down into it.
    beard = poly(*Z((28, 37), (32, 38), (35, 33), (44, 33), (47, 38), (51, 37), (50, 44), (47, 49), (45, 53), (34, 53), (32, 49), (29, 44)))
    beard -= {(59, 79), (60, 79), (59, 78), (60, 78)}
    p.tone(beard, SILVER, lambda x, y: 0.98 - abs(x - 54) / 27 - (y - 57) / 60, 0.3)
    for k, x0 in enumerate(range(46, 74, 2)):  # combed strands, alternately lit and in shade
        x1 = round(59.5 + (x0 - 59.5) * 0.7)
        line = [q for q in stroke([(x0, 64 + k % 3 * 2), (x1, 80)]) if q in beard]
        p.pxs(line, (SILVER[1], SILVER[2], SILVER[3])[k % 3])
        p.pxs([(x + 1, y) for x, y in line if (x + 1, y) in beard and x < 63 and y % 3], SILVER[4])
    outline(p, beard, keep=chest)

    # The head: an old man's face, bald, the hair swept back over the ears.
    head = ell(*Z((27, 11))[0], *Z((52, 46))[0]) - beard
    p.tone(head, SKIN, lambda x, y: 1.05 - math.hypot((x - 52) / 27, (y - 27) / 42), 0.5)
    hair = poly(*Z((26, 25), (28, 20), (30, 24), (31, 34), (29, 39), (26, 36)))
    hair |= mirror(hair, 59)
    p.tone(hair, SILVER, lambda x, y: 0.95 - (y - 33) / 33, 0.4)
    for x, y in hair:  # combed back in strands
        if (x * 2 + y) % 5 == 0:
            p.px(x, y, SILVER[1])
    ears = ell(38, 46, 42, 56) | ell(77, 46, 81, 56)
    p.tone(ears - hair, SKIN, lambda x, y: 0.75 - (y - 46) / 20, 0.3)
    outline(p, head | hair | beard | ears, keep=chest | wings | pas)
    p.pxs([(40, 49), (40, 50), (40, 51), (79, 49), (79, 50), (79, 51)], SKIN[1])  # the ears' folds
    face(p, 40, 26, '''
....................
.......rrrrrr.....rr
....................
.........rrrrrrr....
....................
..........aaab......
....aaaaaaab........
...aab.........r....
...oooooo...........
..oOOOOOOOo.........
..oOciigiiOr...h....
..o.OOrrrOr....h....
.o...rhhhr.....h....
.o.............hh...
..o............hh...
...............h....
...............hh...
..............oo.h..
.............oOOOO..
...r...........ooo..
...o....mmmmmmmmmm..
....o.mmmmMMMMMMMMMM
......mMMMMMMMMMMMMM
.....mMMMMMMMMMtt...
.....mMMMMMMMMM..ttt
.....mMMMMMMMM....cc
......mMMMMMM.......
''', {'a': SILVER[4], 'b': SILVER[2], 'o': SKIN[1], 'O': SKIN[0], 'r': SKIN[2], 'h': SKIN[4],
      'c': SKIN[3], 'i': '#d8eef8', 'g': LIGHT[3], 'm': SILVER[3], 'M': SILVER[2], 't': SKIN[0]})
    p.pxs([(47, 36), (72, 36)], LIGHT[4])  # the gold pinpoints in his pale eyes

    # His open hand, palm up before the breastplate, the mote of light above it.
    arm = poly(*Z((50, 90), (52, 84), (62, 83), (66, 90)))
    p.tone(arm, PLUM, lambda x, y: 1.0 - (y - 124) / 12, 0.4)
    p.pxs([(x, y) for x, y in arm if (x - y) % 6 == 0], PLUM[1])  # the sleeve's folds
    outline(p, arm)
    p.rows(76, 113, '''
...kk.kk.kk.kk....
..kfhkfhkfhkfhk...
..kfhkfhkfhkfhk.kk
..kffkffkffkffkkhk
.kshfhfhfhfhfhkhfk
kshhhhhhhhhhhhhhfk
kssshhhhhhhhhhhssk
kssssssssssssssk..
.kooooooooooook...
..kGGgGGgGGgGGk...
...kkkkkkkkkkk....
''', {'f': SKIN[3], 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'k': INK, 'G': GOLD[2], 'g': GOLD[3]})
    mote = ell(78, 97, 93, 112)
    p.fill(mote, LIGHT[0])
    outline(p, mote)
    p.glow(85.5, 104.5, 9, LIGHT[1], 0.9, only=mote)
    ring(p, 85.5, 104.5, 6.0, 2.4, LIGHT[3:])
    # A soldier, caught: the one held in the light, a speck of cobalt with a head.
    p.pxs([(85, 103), (86, 103), (85, 104), (86, 104), (85, 105), (86, 105), (85, 106)], COBALT[4])
    p.pxs([(84, 104), (87, 104)], COBALT[3])
    p.pxs([(85, 101), (86, 101), (85, 102), (86, 102)], SKIN[3])
    return p
