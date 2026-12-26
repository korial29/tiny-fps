"""The Krigare of the briefings (the user, 2026-12-25), after the hunters of the user's own pictures, the Krigare's victory
and the Hyoko's: the steel mask, the dark dreads with their gold rings, the tan hide under the body net, red plates on
the shoulders, the forearms, the belt, the thighs and the shins, the claws at the wrist, bare feet with claws. The
masks are those pictures' own, pixel for pixel, at the two sizes they have there. On fighters.py's figures."""
import numpy as np

from .fighters import (ARM_L, ARM_R, CHEST, FOOT_L, FOOT_R, FORE_L, FORE_R, HAND_L, HAND_R, HEAD, NECK, PELVIS, SHIN_L, SHIN_R, SPINE,
                       LIGHT, THIGH_L, THIGH_R, TOE_L, TOE_R, TURN, Figure, Stuff, rigid)

INK = '#0d0d0f'
HIDE = Stuff(('#3a2612', '#6e4e24', '#b8924e', '#dcaa58'), (0.16, 0.42, 0.88), True)
SKIN = Stuff(HIDE.tones, (0.1, 0.4, 0.8))
RED = Stuff(('#4c0e10', '#8a1a18', '#bc2620', '#e4503c'), (0.2, 0.5, 0.86))
LEATHER = Stuff(('#2d221e', '#5f422f', '#81573b'), (0.35, 0.8))
STEEL = Stuff(('#2b2730', '#595860', '#918b88', '#c2c2be'), (0.2, 0.5, 0.8))
GREY = {'#': INK, '1': '#3f4252', '2': '#595860', '3': '#737076', '4': '#918b88', '5': '#c2c2be', '6': '#efe2d7'}
CLOTH = ('#595860', '#737076', '#bc2620')
SUN, SKY = ('#ecbd7d', '#c8996d'), ()
# The victory's mask on the left hunter, the same a few rows and columns smaller, and the smaller one of the hunter thrown back in the Hyoko's.
MASK = ('.....#########.......',
        '..###44455544###.....',
        '#534444444445544##...',
        '#414444444444455422#.',
        '##5444444444444555##.',
        '.#24442222444444445#.',
        '..#244443322344444#5#',
        '...##23455552222245#.',
        '....###222344554435#.',
        '....#2###########44#.',
        '....#224############.',
        '....##124##2###3444#.',
        '.....#2224222544445#.',
        '......#2234441444441#',
        '......#1112341444451#',
        '......#1122214444451#',
        '......#1222224444441#',
        '......#1222322444451#',
        '.......#11223324444#.',
        '........##1222332##..',
        '..........#####1##...')
MID = ('.....#######......',
       '..###445554###....',
       '#5344444445544#...',
       '#414444444445522#.',
       '.#24442224444445#.',
       '..#244433234444#5#',
       '...##23555222245#.',
       '....#2########44#.',
       '....#22##########.',
       '....##14#####344#.',
       '.....#2242254445#.',
       '......#2344144441#',
       '......#1124144451#',
       '......#1221444451#',
       '......#2222244451#',
       '.......112332444#.',
       '.......##12233##..',
       '.........####1#...')
SMALL = ('...########...',
         '.##4455554##..',
         '#23444555544#.',
         '#1223445555#5.',
         '.#1222444443#.',
         '..#2########..',
         '..#322##3444#.',
         '..#133122444#.',
         '...#2331144#..',
         '...#1122134#..',
         '....#112233#..',
         '.....######...')
TINY = ('..######...',
        '.#455554#..',
        '#24445554#.',
        '#123344445#',
        '.#12######.',
        '.#33#2344#.',
        '.#1331244#.',
        '..#121134#.',
        '...#11223#.',
        '....####...')
MICRO = ('..#####..',
         '.#45554#.',
         '#2444554#',
         '#1#####..',
         '.#32#344#',
         '.#13#144#',
         '..#11224#',
         '...####..')


def leg(f, j, near):
    hip, knee, ankle, toe = (j[k] for k in ((THIGH_R, SHIN_R, FOOT_R, TOE_R) if near else (THIGH_L, SHIN_L, FOOT_L, TOE_L)))
    limb, dim = (3, 0) if near else (4, 1)
    out = np.array([0, 0, 3.0 if near else -3.0])
    way = (toe - ankle) / np.hypot.reduce(toe - ankle)
    f.solid(hip, knee, 12.5, 8.4, HIDE, limb, dim=dim)
    front = np.cross(knee - hip, [0, 0, 1])
    front = front / np.hypot.reduce(front)
    if near:  # the thigh's plate, on its outer side
        f.solid(hip + out * 2 - front * 1.5, hip + (knee - hip) * 0.62 + out * 2 - front * 1.5, 9, 7, RED, limb, True,
                seen=lambda t, s: (t > 0) & (t < 1) & (s > -0.75))
    calf = np.cross(ankle - knee, [0, 0, 1])
    calf = calf / np.hypot.reduce(calf)
    f.solid(knee + (ankle - knee) * 0.12 - calf * 2, ankle, 8.6, 5, RED, limb, True, dim=dim)
    f.solid(knee + (ankle - knee) * 0.56 - calf * 1, ankle, 7.4, 5.2, RED, limb, True, dim=dim)  # its lower lame
    f.solid(knee + front * 2.5 + out * 0.4, knee + calf * 2 + (ankle - knee) * 0.1, 7.4, 7, RED, limb, True, dim=dim)
    # A bare foot, broad at the toes, their claws pale.
    sole = np.cross([0, 0, 1], way)
    sole = -sole if sole @ (ankle - knee) < 0 else sole
    heel = ankle - way * 3.5 + sole * 1.5
    ball = toe + way * 1
    f.solid(ankle - way, heel, 5, 4.4, SKIN, limb, True, dim=dim)
    f.solid(heel, ball, 4.4, 4.6, SKIN, limb, dim=dim)
    for r in (-3.4, 0.2, 3.6):
        p, q = f.at(ball + way * 2 + sole * 0.6 + (0, 0, r)), f.at(ball + way * 6.5 + sole * 2.6 + (0, 0, r))
        f.line([p[:2], q[:2]], '#d8ab83' if near else '#957253', limb, p[2] + 6, 1)


def trunk(f, j):
    pelvis, spine, chest, neck = j[PELVIS], j[SPINE], j[CHEST], j[NECK]
    if f.turn < 0:
        return back(f, j)
    f.solid(pelvis - (0, 3, 0), spine, 13.5, 13, HIDE, 1)
    f.solid(spine, chest, 12.5, 16, HIDE, 1)
    for r in (-8, 8):
        f.solid(chest + (2.5, 3, r), chest + (neck - chest) * 0.76 + (0, 0, r * 1.3), 15, 10.5, HIDE, 1)
    f.solid(neck - (1, 2, 0), j[HEAD], 8, 7, Stuff(('#0d0d0f', '#2d221e', '#443422'), (0.5, 0.95)), 1)
    # The strap from the shoulder to the ribs, and the red plate over his far breast.
    f.solid(chest + (13, 12, -7), chest + (9, -4, 9), 5.6, 5.6, LEATHER, 1, seen=lambda t, s: abs(s) < 0.42, lift=3)
    f.solid(chest + (12, 14, -9), chest + (14, 3, -8), 7, 5, RED, 1, True, lift=1)
    way = spine - pelvis
    f.solid(pelvis + way * 0.1, pelvis + way * 0.55, 14, 13.6, LEATHER, 1, True)
    f.solid(pelvis + way * 0.35 + (11, 0, 3), pelvis + way * 0.35 + (12, 0, 1), 5, 5, RED, 1, True)


def back(f, j):
    """The trunk seen from behind (the defence, the frontier): the two sides of a broad back down to the waist, the furrow
    between them, the harness crossed over it and its red clasp."""
    pelvis, spine, chest, neck = j[PELVIS], j[SPINE], j[CHEST], j[NECK]
    f.solid(pelvis - (0, 3, 0), spine, 13.5, 12.5, HIDE, 1)
    f.solid(spine, chest, 12.5, 14, HIDE, 1)
    top = chest + (neck - chest) * 0.7
    for r in (8, -8):
        f.solid(spine + (0, 3, r * 0.4), top + (0, 0, r * 1.3), 10.5, 12.5, HIDE, 1)
    f.solid(neck - (1, 2, 0), j[HEAD], 8, 7, Stuff(('#0d0d0f', '#2d221e', '#443422'), (0.5, 0.95)), 1)
    furrow = [f.at(spine + (chest - spine) * t + (-12, 0, 0)) for t in (0.1, 0.6)]
    f.line([p[:2] for p in furrow], HIDE.tones[0], 1, furrow[0][2] + 14, 1.2)
    for r in (-1, 1):
        f.solid(top + (-5, 3, 14 * r), spine + (-6, 2, -9 * r), 2.4, 2.4, LEATHER, 1, True, lift=11)
    f.solid(chest + (-9, 0, 1), chest + (-9, -4, 1), 3, 2.6, RED, 1, True, lift=15)
    way = spine - pelvis
    f.solid(pelvis + way * 0.1, pelvis + way * 0.55, 14, 13.6, LEATHER, 1, True)


def arm(f, j, near, lift=0):
    a, b, c = (j[k] for k in ((ARM_R, FORE_R, HAND_R) if near else (ARM_L, FORE_L, HAND_L)))
    limb, dim, out = (2, 0, 1) if near else (5, 1, -1)
    f.solid(a, b, 8.6, 6.8, HIDE, limb, dim=dim)
    f.solid(b + (c - b) * 0.05, b + (c - b) * 0.3, 6.8, 6.4, HIDE, limb, dim=dim, lift=lift)
    f.solid(b + (c - b) * 0.24, b + (c - b) * 0.92, 7.8, 6, RED, limb, True, dim=dim, lift=lift)
    way = (c - b) / np.hypot.reduce(c - b)
    f.solid(c + way * 1, c + way * 6.5, 5.4, 5.8, SKIN, limb, True, dim=dim, lift=lift)
    if f.size > 0.55:
        knuckles(f, c + way * 6.5, way, limb, HIDE.tones[1 - dim])
    f.solid(a + (-1, 4, 2 * out), a + (b - a) * 0.3 + (0, 0, 3 * out), 10, 8.4, RED, limb, True, dim=dim)


def knuckles(f, fist, way, limb, dark):
    """The four fingers curled on a fist large enough to show them: three dark lines between, over its front."""
    p = f.at(fist)
    w = f.at(fist + way)[:2] - p[:2]
    w = w / np.hypot(*w)
    side = np.array([w[1], -w[0]])
    for k in (-1.9, 0.1, 2.1):
        a = p[:2] + side * k
        f.line([a + w * 0.4, a + w * 3.4], dark, limb, p[2] + 45, 0.9)


def claws(f, j, near, long=27):
    """The three blades out over the fist, spreading a little to their points."""
    b, c = (j[k] for k in ((FORE_R, HAND_R) if near else (FORE_L, HAND_L)))
    p, q, z = f.at(c)[:2], f.at(b)[:2], f.at(c)[2] + 7
    way = (p - q) / np.hypot(*(p - q))
    side = np.array([way[1], -way[0]])
    side = -side if side[1] > 0 else side  # curved upwards
    body = f.depth > -1e8  # over his own body they are parted from it by the dark between them
    dark = np.zeros(body.shape, bool)
    limb = 2 if near else 5  # his arm's own: no dark line between them and the fist
    blades = []
    for k, colour in ((-1, '#c2c2be'), (0, '#efe2d7'), (1, '#fcfae8')):
        root = p + way * 9 * f.size + side * k * 2.2
        mid = root + way * (long * 0.55 - abs(k) * 2) * f.size + side * (k * 0.5 + 0.9)
        tip = root + way * (long - abs(k) * 3) * f.size + side * k * 1.1
        blades.append(([root, mid, tip], colour))
    for line, _ in blades:
        dark |= f.along([line[0] + (line[1] - line[0]) * 0.35, *line[1:]], 3.4)
    f.put(dark & body, z - 0.5, np.zeros(3) + 13, limb, False)
    for line, colour in blades:
        f.unlit |= f.line(line, colour, limb, z, 1.05)


def dreads(f, head, blown, k):
    """The dreads, off the back of the mask and down on the shoulders. `blown`: how far they are thrown back, a beat after
    the body; `k`: the mask's size to the large one's."""
    x, y = head
    for i, (ox, oy, back, drop) in enumerate(((2, 5, 13, 13), (2, 8, 12, 19), (3, 11, 10, 23), (5, 13, 7, 25), (7, 14, 4, 23), (9, 15, 0, 18))):
        b = blown * (1 - i * 0.12)
        p = np.array([x + ox * k, y + oy * k])
        mid = p + np.array([-back * (0.42 + 0.22 * b), drop * (0.5 - 0.22 * b)]) * k
        tip = p + np.array([-back * (0.62 + 0.62 * b) - 3 * b, drop * (1 - 0.5 * b)]) * k
        z = 50 + i
        f.line([p, mid, tip], INK, 7, z, 3.4 * max(k, 0.8))
        f.line([p, mid, tip], '#443422' if i % 2 else '#2d221e', 7, z + 0.1, 1.2)
        ring = p + (mid - p) * (0.55 + 0.2 * (i % 3))
        f.line([ring, ring + (-0.6, 0.8)], '#c8996d', 7, z + 0.2, 1)


def head(f, j, blown, rows=MASK, nod=(0, 0)):
    p = f.at(j[HEAD] + (3, 8, 0))
    w, h = len(rows[0]), len(rows)
    x, y = int(round(p[0] - w * 0.52)) + nod[0], int(round(p[1] - h * 0.56)) + nod[1]
    dreads(f, (x, y), blown, w / len(MASK[0]))
    f.stamp(rows, GREY, x, y, 6, 60)


def cloth(f, j, swing):
    """The grey cloth at his belt, its red chevrons, thrown by the knees: `swing` ahead (+) or back."""
    top = j[PELVIS] + (11, 1, 2)
    a, b = f.at(top + (0, 0, 5)), f.at(top + (0, 0, -6))
    long = 30 * f.size
    dx = swing * 9 * f.size
    c, d = b[:2] + (dx, long * 0.7), a[:2] + (dx * 1.1, long * 0.74)
    tip = (c + d) / 2 + (dx * 0.25, long * 0.3)
    f.flat([a[:2] - (1, 0), b[:2] + (1, 0), c + (1, 0), tip, d - (1, 0)], CLOTH[0], 9, a[2] + 5)
    f.flat([(a[:2] + b[:2]) / 2, b[:2] + (1, 0), c + (1, 0), tip], CLOTH[1], 9, a[2] + 5.1)
    for t in (0.35, 0.68):
        l, r = a[:2] + (d - a[:2]) * t, b[:2] + (c - b[:2]) * t
        f.line([l, (l + r) / 2 + (0, 2.4 * f.size / 0.6), r], CLOTH[2], 9, a[2] + 5.2, 1)


def cannon(f, j):
    """The cannon folded out over his far shoulder."""
    a = j[ARM_L] + (4, 13, 2)
    f.solid(a - (0, 9, 0), a, 2.4, 2.4, STEEL, 10, True, dim=1)
    f.solid(a - (5, 0, 0), a + (9, 2.5, 0), 4.4, 3, STEEL, 10, True)


def spear(f, hand, way, ahead=58, behind=46, lift=4):
    """The spear through a fist: `way` its direction on the canvas; steel, a leather grip, barbs and a broad head at each end."""
    p = f.at(hand)
    z, k = p[2] + lift, f.size / 0.62
    p, way, _u, _off = rigid(f.x, f.y, p[:2], way)
    side = np.array([way[1], -way[0]])
    if side[1] > 0:
        side = -side  # up

    def along(t, s=0.0):
        return p + way * t * k + side * s * k
    lit = -1 if abs(way[0]) >= abs(way[1]) else np.sign(side[0]) or 1  # the shaft's upper side, in pixels off its axis
    for a, b, colour, dz, wide in ((-behind, ahead, INK, 0.6, 2), (-behind, ahead, '#737076', 0.5, 1), (-behind, ahead, '#c2c2be', 0.4, 0),
                                   (-11, 12, '#5f422f', 0.3, 1), (-11, 12, '#81573b', 0.2, 0)):
        lo, hi = (-wide, wide) if wide else (lit, lit)
        f.bar(p, way, a * k, b * k, colour, 8, z - dz, lo, hi)
    for end, s in ((ahead, 1), (-behind, -1)):
        tip = [along(end + s * 13), along(end + s * 1, 4.4), along(end - s * 4, 4.6), along(end, 1), along(end, -1), along(end - s * 4, -4.6), along(end + s * 1, -4.4)]
        f.line([*tip, tip[0]], INK, 8, z, 1.9)
        f.flat(tip, '#918b88', 8, z + 0.1)
        f.flat([tip[0], *tip[1:4], along(end)], '#c2c2be', 8, z + 0.2)
        f.line([along(end + s * 11), along(end + s * 3, 2.4)], '#efe2d7', 8, z + 0.3, 1)
        b = end - s * 20
        for w in (1, -1):
            barb = [along(b + s * 5, w * 1), along(b - s * 1, w * 4.6), along(b - s * 3, w * 1)]
            f.line([*barb, barb[0]], INK, 8, z, 1.7)
            f.flat(barb, '#c2c2be' if w > 0 else '#737076', 8, z + 0.1)


def pistol(f, j, near=True):
    """His hand cannon in the fist, the barrel along the forearm. Returns its muzzle on the canvas."""
    b, c = (j[k] for k in ((FORE_R, HAND_R) if near else (FORE_L, HAND_L)))
    way = (c - b) / np.hypot.reduce(c - b)
    up = np.array([-way[1], way[0], 0])
    grip = c + way * 5
    f.solid(grip + up * 5 - way * 4, grip + up * 5.4 + way * 17, 4, 3.6, STEEL, 8, True, lift=7)
    f.solid(grip + up * 5.4 + way * 2, grip + up * 5.4 + way * 8, 2.2, 2.2, Stuff(('#ecbd7d', '#fbe097'), (0.4,)), 8, lift=11)
    return f.at(grip + up * 5.4 + way * 21)[:2]


def gauntlet(f, j):
    """The wrist laser on his near bracer: a pewter housing along the forearm, bronze straps, three barrels past the fist.
    Returns its muzzle on the canvas."""
    b, c = j[FORE_R], j[HAND_R]
    way = (c - b) / np.hypot.reduce(c - b)
    up = np.array([-way[1], way[0], 0])
    f.solid(b + (c - b) * 0.2 + up * 6, c + up * 6 + way * 1, 4.6, 4.2, STEEL, 8, True, lift=9)
    bronze = Stuff(('#5f422f', '#a5764d', '#ecbd7d'), (0.3, 0.7))
    for at in (0.36, 0.72):
        p = b + (c - b) * at
        f.solid(p + up * 7, p - up * 5, 1.7, 1.7, bronze, 8, lift=13)
    for k in (-1, 1):
        f.solid(c + up * (6 + k * 1.7), c + up * (6 + k * 1.7) + way * 13, 1.5, 1.3, STEEL, 8, True, lift=11)
    f.solid(c + up * 6 + way * 11, c + up * 6 + way * 13, 1.8, 1.8, Stuff(('#e4503c', '#fbe097'), (0.4,)), 8, lift=15)
    return f.at(c + up * 6 + way * 16)[:2]


def body(j, size, blown, swing, rows, nod=(0, 0), turn=TURN, lift=0, light=LIGHT):
    """The hunter himself; `lift`: his near forearm held out in front of his dreads."""
    f = Figure(size, turn, light)
    leg(f, j, False)
    leg(f, j, True)
    trunk(f, j)
    cloth(f, j, swing)
    cannon(f, j)
    arm(f, j, False)
    arm(f, j, True, lift)
    head(f, j, blown, rows, nod)
    return f


# What he brings to a scene's palette: the net's hide, the red plates, the dreads' brown; his steel is near enough in any.
COLOURS = (INK, *HIDE.tones, *RED.tones, '#443422', '#5f422f', '#595860', '#737076', '#918b88', '#c2c2be')
