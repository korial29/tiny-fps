"""The Hyoko of the briefings (the user, 2026-12-25), after the master of the user's Hyoko victory and the archer of his Hyoko
intro: the hooded mask with only the eyes seen, black cloth and slate armour, small grey pads, a chequered cloth panel at the
belt, a cyan light on his edges and a blade of cyan light. On fighters.py's figures."""
import numpy as np

from .fighters import (ARM_L, ARM_R, CHEST, FOOT_L, FOOT_R, FORE_L, FORE_R, HAND_L, HAND_R, HEAD, NECK, PELVIS, SHIN_L, SHIN_R, SPINE,
                       GLOW as SHINE, LIGHT, STRING, THIGH_L, THIGH_R, TOE_L, TOE_R, TURN, Figure, Stuff, reach, rigid)

INK = '#0d0d0f'
CLOTH = Stuff(('#0d0d14', '#181d2a', '#262d3c', '#3c4658'), (0.12, 0.42, 0.84))
SLATE = Stuff(('#262d3c', '#4b5361', '#6a7280', '#918b88'), (0.2, 0.55, 0.88))
MAIL = Stuff(('#181d2a', '#262d3c', '#4b5361', '#6a7280'), (0.12, 0.38, 0.9), True)
LEATHER = Stuff(('#2d221e', '#5f422f', '#81573b'), (0.35, 0.8))
BOW = Stuff(('#5f422f', '#c8996d', '#ecbd7d'), (0.3, 0.7))
GLOW = ('#17606e', '#2fb4c4', '#50eef4', '#fcfae8')
SUN, SKY = ('#d8ab83', '#957253'), ('#2fb4c4', '#17606e')
HOOD = {'#': INK, '0': '#181d2a', '1': '#262d3c', '2': '#3c4658', 's': '#d8ab83', 'd': '#a1674a', 'k': '#957253'}
# The master's head from the victory, turned to the enemy, and the same drawn smaller.
LARGE = ('....#######.....',
         '..##01122200#...',
         '.#0011112220##..',
         '#00001111222010.',
         '#000000111111210',
         '#0000#0011111110',
         '#000#0#########0',
         '#000#0#ssssssss#',
         '#000#0sdss##sd##',
         '#000#0ks##dss###',
         '#000#0kkssssddd#',
         '#000#00##kk##01#',
         '#0000#0011111121',
         '#0000#0001111121',
         '.#000#000111112#',
         '.#0000#00011112#',
         '..#000#0001111#.',
         '..#0000#000111#.',
         '...##0000#0###..',
         '....#########...')
MID = ('...#######....',
       '..##01122200#.',
       '.#011112220#..',
       '#000111122200.',
       '#0000011111110',
       '#00#0########0',
       '#00#0#sssssss#',
       '#00#0sdss##s##',
       '#00#0ks##dss##',
       '#00#0kkssssdd#',
       '#00#00##kk##1#',
       '#000#001111121',
       '.#00#00011112#',
       '.#000#0001112#',
       '..#000#00011#.',
       '...##000#0##..',
       '.....######...')
SMALL = ('...######...',
         '.##01122##..',
         '#000112220#.',
         '#0000111121#',
         '#00#######0#',
         '#00#ssssss##',
         '#00ksd#sd#.#',
         '#00#kksssdd#',
         '#000#00111#.',
         '.#000#01112#',
         '.#000#00112#',
         '..#000#011#.',
         '...######...')
TINY = ('...#####..',
        '.##0112##.',
        '#00011122#',
        '#00#######',
        '#0#sssss##',
        '#0ksd#sd##',
        '#00#01111#',
        '.#00#0112#',
        '..#00#01#.',
        '...#####..')
MICRO = ('..####..',
         '.#0112#.',
         '#001122#',
         '#0######',
         '#0ksdsd#',
         '#00#011#',
         '.#0#011#',
         '..#####.')


def leg(f, j, near):
    hip, knee, ankle, toe = (j[k] for k in ((THIGH_R, SHIN_R, FOOT_R, TOE_R) if near else (THIGH_L, SHIN_L, FOOT_L, TOE_L)))
    limb, dim = (3, 0) if near else (4, 1)
    front, calf = (np.cross(v, [0, 0, 1]) / np.hypot.reduce(v[:2]) for v in (knee - hip, ankle - knee))
    way = (toe - ankle) / np.hypot.reduce(toe - ankle)
    f.solid(hip, knee, 10.5, 7.2, CLOTH, limb, dim=dim)
    if near:  # a slim plate on the thigh
        f.solid(hip + (knee - hip) * 0.22 + (0, 0, 3), hip + (knee - hip) * 0.66 + (0, 0, 3), 8, 6.6, SLATE, limb, True, dim=1,
                seen=lambda t, s: (t > 0) & (t < 1) & (s > -0.5) & (s < 0.7))
    f.solid(knee, ankle, 6.6, 4.8, CLOTH, limb, dim=dim)
    f.solid(knee + (ankle - knee) * 0.2 + calf * 1.4, ankle - (ankle - knee) * 0.06 + calf * 0.8, 6.6, 4.8, SLATE, limb, True, dim=dim)
    f.solid(knee + front * 2 + (0, 0, 1), knee + calf * 2, 6.2, 5.6, SLATE, limb, True, dim=dim)
    sole = np.cross([0, 0, 1], way)
    sole = -sole if sole @ (ankle - knee) < 0 else sole
    f.solid(ankle - way * 2, ankle - way * 3 + sole * 2, 5.4, 4.2, CLOTH, limb, dim=dim)
    f.solid(ankle - way * 3 + sole * 2, toe + way * 3.5, 4.4, 3.6, CLOTH, limb, dim=dim)
    f.solid(ankle + way * 1 - sole * 0.6, toe - way * 1, 3.8, 3, SLATE, limb, dim=dim + 1)


def trunk(f, j):
    pelvis, spine, chest, neck = j[PELVIS], j[SPINE], j[CHEST], j[NECK]
    if f.turn < 0:
        return back(f, j)
    f.solid(pelvis - (0, 4, 0), spine, 12.4, 11, CLOTH, 1)
    f.solid(spine, chest, 11, 13, MAIL, 1)
    for r in (-7, 7):
        f.solid(chest + (1.5, 3, r), chest + (neck - chest) * 0.72 + (0, 0, r * 1.2), 12.5, 9, CLOTH, 1)
        f.solid(chest + (5, 7, r), chest + (4, 12, r), 9.4, 8, SLATE, 1, True, lift=1)
    f.solid(neck - (2, 4, 0), j[HEAD], 8, 6.5, CLOTH, 1, dim=1)
    way = spine - pelvis
    for t in (0.1, 0.42):
        f.solid(pelvis + way * t, pelvis + way * (t + 0.18), 13, 12.8, LEATHER, 1, True)
    f.solid(pelvis + way * 0.35 + (10, 0, 2), pelvis + way * 0.35 + (11, 0, 0), 4, 4, SLATE, 1, True, lift=1)


def back(f, j):
    """The trunk seen from behind (the defence, the frontier): the jacket's two sides over the mail, a slate plate down the
    spine and the baldric across."""
    pelvis, spine, chest, neck = j[PELVIS], j[SPINE], j[CHEST], j[NECK]
    f.solid(pelvis - (0, 4, 0), spine, 12.4, 11, CLOTH, 1)
    f.solid(spine, chest, 11, 13, MAIL, 1)
    top = chest + (neck - chest) * 0.7
    for r in (7, -7):
        f.solid(chest + (-1, -6, r * 0.8), top + (0, 0, r * 1.2), 10.5, 10.5, CLOTH, 1)
    f.solid(neck - (2, 4, 0), j[HEAD], 8, 6.5, CLOTH, 1, dim=1)
    for t in (0.05, 0.4, 0.75):
        a = spine + (top - spine) * t + (-9, 0, 0)
        f.solid(a, a + (top - spine) * 0.22, 4.4, 4.8, SLATE, 1, True, lift=6)
    f.solid(top + (-5, 2, 13), spine + (-6, 3, -8), 1.9, 1.9, LEATHER, 1, True, lift=13)
    way = spine - pelvis
    for t in (0.1, 0.42):
        f.solid(pelvis + way * t, pelvis + way * (t + 0.18), 13, 12.8, LEATHER, 1, True)


def quiver(f, j):
    """An archer's quiver on his back, its flights over the far shoulder."""
    chest, neck, spine = j[CHEST], j[NECK], j[SPINE]
    low, high = spine + (-12, 4, 6), chest + (neck - chest) * 0.95 + (-13, 0, -10)
    f.solid(low, high, 4.6, 5.4, LEATHER, 1, True, lift=14)
    way = (high - low) / np.hypot.reduce(high - low)
    for k in (-1, 0, 1):
        a = f.at(high + way * 2 + (0, 0, k * 3.4))
        b = f.at(high + way * (10 + k) + (0, 0, k * 4.6))
        f.line([a[:2], b[:2]], '#c2c2be' if k else GLOW[2], 1, a[2] + 12, 1.6)


def arm(f, j, near):
    a, b, c = (j[k] for k in ((ARM_R, FORE_R, HAND_R) if near else (ARM_L, FORE_L, HAND_L)))
    limb, dim, out = (2, 0, 1) if near else (5, 1, -1)
    way = (c - b) / np.hypot.reduce(c - b)
    f.solid(a, b, 7, 5.6, CLOTH, limb, dim=dim)
    f.solid(b, c, 5.6, 4.6, CLOTH, limb, dim=dim)
    f.solid(b + (c - b) * 0.26, b + (c - b) * 0.88, 6.4, 5, SLATE, limb, True, dim=dim)
    f.solid(c + way * 1, c + way * 6, 4.6, 5, CLOTH, limb, True, dim=dim)
    f.solid(a + (-1, 5, 2 * out), a + (b - a) * 0.12 + (0, 0, 4 * out), 7.8, 7, SLATE, limb, True, dim=dim)


def head(f, j, blown, rows, nod=(0, 0)):
    """The hood, and its two ends knotted behind it, thrown back a beat after the body."""
    p = f.at(j[HEAD] + (2, 8, 0))
    w, h = len(rows[0]), len(rows)
    x, y = int(round(p[0] - w * 0.5)) + nod[0], int(round(p[1] - h * 0.55)) + nod[1]
    k = w / 16
    for i, (oy, long, drop) in enumerate(((0.42, 13, 8), (0.46, 9, 12))):
        a = np.array([x + 1.5, y + h * oy])
        b = blown * (1 - 0.2 * i)
        mid = a + np.array([-long * (0.3 + 0.25 * b), drop * (0.55 - 0.45 * b)]) * k
        tip = a + np.array([-long * (0.4 + 0.65 * b), drop * (1.1 - 0.75 * b) + (1 - b) * 3]) * k
        f.line([a, mid, tip], '#181d2a' if i else '#262d3c', 7, 24 - i, 2 if k > 0.9 else 1.2)
    f.stamp(rows, HOOD, x, y, 6, 60)


def panel(f, j, swing):
    """The cloth panel at his belt, chequered, thrown by the knees: `swing` ahead (+) or back."""
    top = j[PELVIS] + (10, 1, 2)
    a, b = f.at(top + (0, 0, 5)), f.at(top + (0, 0, -6))
    long, dx = 36 * f.size, swing * 12 * f.size
    c, d = b[:2] + (dx, long), a[:2] + (dx * 1.1, long + 1)
    m1, m2 = b[:2] + (dx * 0.3, long * 0.5), a[:2] + (dx * 0.35, long * 0.5)
    f.flat([a[:2] - (1.4, 0), b[:2] + (1.2, 0), m1 + (1.2, 0), c + (1, 0), d - (1, 0), m2 - (1.4, 0)], '#4b5361', 9, a[2] + 5)
    here = f.limb == 9
    f.ink[here & ((f.x + f.y) % 2 == 0)] = (0x6a, 0x72, 0x80)


def blade(f, hand, way, long=62, grip=15):
    """The katana of light through a fist, `way` its direction on the canvas: hilt, guard and blade one rigid bar (fighters.py's
    rigid()), a white heart in the middle of even cyan edges, a short point."""
    p = f.at(hand)
    z, k = p[2] + 4, f.size / 0.62
    p, way, _u, _off = rigid(f.x, f.y, p[:2], way)
    side = np.array([way[1], -way[0]])
    f.bar(p, way, -grip * 0.6 * k, 7 * k, INK, 8, z - 0.2, -2, 2)
    f.bar(p, way, -grip * 0.5 * k, 5 * k, '#3c4658', 8, z - 0.1, 0, 0)
    shine(f, p, way, 7 * k, long * k, z - 1, k)
    f.line([p + way * 6.5 * k - side * 3.6 * k, p + way * 6.5 * k + side * 3.6 * k], '#4b5361', 8, z, 1.8)


def shine(f, p, way, a, b, z, k=1.0):
    """Light along the axis through p, from a to b along it: its glow on the air, its two cyans, its heart, each as wide on
    both sides."""
    heart = int(k > 1.2)
    for colour, wide, up, short in ((GLOW[0], 3, 0, 0), (GLOW[1], 2, 0.1, 1), (GLOW[2], 1, 0.2, 2), (GLOW[3], 0, 0.3, 4)):
        w = heart + wide
        f.unlit |= f.bar(p, way, a, b - short * max(k, 0.85), colour, SHINE, z + up, -w, w, 6 * k, colour == GLOW[0])


def grip(j, hands, way, size, turn=TURN):
    """Both fists on one hilt: the near one at `hands`, the far one behind it on the blade's own axis."""
    reach(j, 'r', hands, (-0.3, -1, 0.6))
    way = np.array(way, float) / np.hypot(*way)
    r = -6
    back = np.array([(-way[0] * 7 + r * np.sin(turn)) / np.cos(turn), way[1] * 7, r])
    reach(j, 'l', j[HAND_R] + back, (0, -0.6, -1))


def bow(f, hold, nock, long=64, arrow=True):
    """The long bow in the fist at `hold`, a third of it under the hand, its string back to `nock` (None: at rest)."""
    p, z, k = f.at(hold)[:2], f.at(hold)[2] + 2, f.size / 0.62
    n = f.at(nock)[:2] if nock is not None else None
    if n is None:
        way = np.array([1, -0.22]) / 1.024
    else:  # the arrow is rigid too, and the string comes back to its end
        far = np.hypot(*(p - n))
        p, way, _u, _off = rigid(f.x, f.y, p, p - n)
        n = p - way * far
    up = np.array([way[1], -way[0]])
    drawn = 1 if n is not None else 0.45
    top, low = p + up * long * 0.62 * k - way * 13 * drawn * k, p - up * long * 0.4 * k - way * 11 * drawn * k
    limb = [top + way * 3 * k + up * 2 * k, top, p + up * long * 0.32 * k + way * 1.5 * k, p + way * 1 * k, p - up * long * 0.2 * k + way * 1.5 * k, low, low + way * 2 * k - up * 2 * k]
    f.line(limb, INK, 8, z, 3.6)
    f.line(limb, '#81573b', 8, z + 0.1, 1.9)
    f.line([v - way * 0.4 for v in limb[1:4]], '#c8996d', 8, z + 0.2, 1)
    string = [top, n if n is not None else (top + low) / 2, low]
    f.unlit |= f.line(string, '#c2c2be', STRING, z + 30, 0.95)
    if n is not None and arrow:
        for colour, a, b, wide, up in ((GLOW[2], 8, 16, 1 + int(k > 1.2), 30), (GLOW[3], 8, 13, 0, 32)):
            f.unlit |= f.bar(p, way, a * k, b * k, colour, SHINE, z + up, -wide, wide, 6 * k)
        f.unlit |= f.bar(p, way, -far, 8 * k, '#c2c2be', STRING, z + 31, 0, int(k > 1.2))
    return p, way


def sheath(f, mouth, hand, out=0.0):
    """The katana at his hip: its dark sheath from `mouth` down behind him, the wrapped hilt through the fist at `hand`, and
    `out` centimetres of its light between them."""
    k = f.size / 0.62
    m, h = f.at(mouth), f.at(hand)
    z = max(m[2], h[2]) + 16
    p, way, _u, _off = rigid(f.x, f.y, h[:2], (2, -1))
    side, m = np.array([way[1], -way[0]]), -(9 + out * 0.6) * k
    f.bar(p, way, m - 44 * k, m, INK, 8, -14, -2, 2)
    f.bar(p, way, m - 43 * k, m, '#272e3f', 8, -13.9, -1, 1)
    f.bar(p, way, m - 41 * k, m, '#6b727f', 8, -13.8, -1, -1)
    if out:
        f.unlit |= f.bar(p, way, m, m + out * 0.6 * k, GLOW[2], SHINE, z - 1, -1, 1)
        f.unlit |= f.bar(p, way, m, m + out * 0.6 * k, GLOW[3], SHINE, z - 0.9, 0, 0)
    g = m + (out * 0.6 + 1) * k
    f.bar(p, way, g, 12 * k, INK, 8, h[2] + 1, -2, 2)
    f.bar(p, way, g, 11 * k, '#4b5361', 8, h[2] + 1.1, 0, 0)
    g = p + way * g
    f.line([g - side * 3.4 * k, g + side * 3.4 * k], '#c2c2be', 8, z, 1.4)


def kunai(f, j, near, way=None):
    """A kunai in the fist, its point out over the forearm's line or along `way`."""
    b, c = (j[k] for k in ((FORE_R, HAND_R) if near else (FORE_L, HAND_L)))
    p, q, z = f.at(c + (c - b) * 0.12)[:2], f.at(b)[:2], f.at(c)[2] + 9
    way = (p - q) / np.hypot(*(p - q)) if way is None else np.array(way, float) / np.hypot(*way)
    k, limb = f.size / 0.62, 2 if near else 5
    f.bar(p, way, -3 * k, 8 * k, '#5f422f', limb, z, -1, 0)
    f.bar(p, way, 7 * k, 20 * k, '#918b88', limb, z + 0.1, -2, 2, 11 * k)
    f.unlit |= f.bar(p, way, 8 * k, 20 * k, '#efe2d7', limb, z + 0.2, 0, 0)


def body(j, size, blown, swing, rows, nod=(0, 0), turn=TURN, light=LIGHT):
    f = Figure(size, turn, light)
    leg(f, j, False)
    leg(f, j, True)
    trunk(f, j)
    panel(f, j, swing)
    arm(f, j, False)
    arm(f, j, True)
    head(f, j, blown, rows, nod)
    return f


# What he brings to a scene's palette: the slate, the black cloth and the cyan light; the rest is near enough in any.
COLOURS = (INK, *CLOTH.tones[1:], *SLATE.tones[1:3], *GLOW[:3], '#d8ab83', '#918b88', '#c2c2be')
