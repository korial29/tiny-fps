"""The palace (all twelve territories won): its immense carved gates half open, seen from the foot
of the stair. The facade is cold stone under the night: colossal fluted columns, a hooded guardian
in a niche on each side of the doorway, its hands on a sword's pommel, a frieze and a carved halo
over the lintel. Beyond the bronze leaves a long throne room lit in gold, its colonnades receding
to the far end where the Dictator sits, serene, his halo glowing; the light pours out through the
gap, in rays down the steps, and warms the stone and the leaves' edges. Symmetrical. The
perspective and what it casts (stair, leaves, room) are in hall.py."""
import math
import random

from scene import BAYER, Scene, box, ell, poly, rgb

from .hall import FAR, HALO, SILL, STONE, TOP, VX, WARM, WSTONE, X0, X1, leaf, pick, room, show, stair
from .kit import GOLD, IVORY, LIGHT, NIGHT, PLUM, SILVER, SKIN, mirror, ring

GUARD = 94  # the left guardian's middle; the right one is its mirror


def bounce(x, y):
    """How much of the gold from the gap reaches the facade's stone at (x, y)."""
    return max(0.0, 1 - math.hypot((x - VX) / 120, (y - 150) / 75))


def stone(p, m, lum, warm=lambda x, y: 0.0, dither=0.5):
    """Stone in the moonlight along STONE at lum(x, y), turned gold (WSTONE) where warm(x, y) reaches."""
    for x, y in m:
        v, w = lum(x, y), warm(x, y)
        if w > BAYER[y & 3][x & 3] / 16 * 0.6 + 0.2:
            p.px(x, y, pick(WSTONE, v * 0.6 + w * 0.5, x, y, dither))
        else:
            p.px(x, y, pick(STONE, v, x, y, dither))


def column(p, x0, x1, side):
    """A colossal column rising out of the picture: a fluted shaft lit by the moon down its middle,
    the gold reaching the flank that faces the doorway (`side`), a torus base on a plinth."""
    w = x1 - x0
    shaft = box(x0, 0, x1, 127)
    n = lambda x: (x - x0 + 0.5) / w * 2 - 1
    flute = lambda x: math.cos((x - x0) * math.pi / 2.5) > 0.55
    stone(p, shaft, lambda x, y: 0.12 + 0.48 * math.sqrt(max(0.0, 1 - n(x) ** 2)) - flute(x) * 0.12 - y / 900,
          lambda x, y: bounce(x, y) * max(0.0, n(x) * side) * 1.4)
    torus = box(x0 - 3, 128, x1 + 3, 136)
    stone(p, torus, lambda x, y: 0.2 + 0.4 * math.sqrt(max(0.0, 1 - ((x - x0 - w / 2) / (w / 2 + 3)) ** 2))
          + (0.15 if y in (129, 130, 133) else -0.05 if y in (131, 135) else 0), lambda x, y: bounce(x, y) * 0.8)
    plinth = box(x0 - 5, 137, x1 + 5, SILL - 1)
    stone(p, plinth, lambda x, y: 0.42 if y == 137 else 0.28, lambda x, y: bounce(x, y))


def guardian(p, cx):
    """A hooded guardian carved in the niche: his face lost in the hood, the robe falling in folds,
    his forearms meeting at the chest, one fist over the other on the pommel of a sword whose point
    rests on the pedestal. The flank towards the doorway takes the gold."""
    niche = box(cx - 28, 30, cx + 28, 117) | ell(cx - 28, 4, cx + 28, 58)
    stone(p, niche, lambda x, y: 0.1 + (y - 4) / 600 - abs(x - cx) / 400, lambda x, y: bounce(x, y) * 0.5)
    rim = ({(x + d, y) for x, y in niche for d in (-1, 1)} | {(x, y - 1) for x, y in niche}) - niche
    p.pxs(rim, STONE[6])
    ring(p, cx - 0.5, 30, 18, 2.6, [STONE[2], GOLD[0], GOLD[1], GOLD[2]], nodes=12)  # his halo, carved
    ped = box(cx - 22, 118, cx + 22, 137)
    stone(p, ped, lambda x, y: 0.5 if y < 120 else 0.3 - (y - 120) / 200 + (y == 128) * 0.12, lambda x, y: bounce(x, y))
    p.fill(box(cx - 16, 125, cx + 16, 125), GOLD[1])
    side = lambda x: max(0.0, (x - cx) / 24)  # the flank towards the doorway
    robe = poly((cx - 18, 50), (cx + 18, 50), (cx + 24, 117), (cx - 24, 117))
    fold = lambda x: math.sin((x - cx) * 0.75)
    stone(p, robe, lambda x, y: 0.2 + 0.32 * math.sqrt(max(0.0, 1 - ((x - cx) / 25) ** 2)) + 0.1 * fold(x) - (y - 50) / 500,
          lambda x, y: bounce(x, y) * side(x) * 1.8)
    hood = poly((cx - 16, 54), (cx - 12, 34), (cx - 6, 22), (cx, 18), (cx + 6, 22), (cx + 12, 34), (cx + 16, 54))
    stone(p, hood, lambda x, y: 0.55 - (y - 18) / 90 - abs(x - cx) / 60, lambda x, y: bounce(x, y) * side(x) * 1.8)
    cowl = ell(cx - 7, 28, cx + 7, 48)
    stone(p, cowl, lambda x, y: 0.02 + (y - 28) / 200)
    p.pxs([(x, 47) for x in range(cx - 4, cx + 5)] + [(cx - 6, 46), (cx + 6, 46)], STONE[3])  # the chin in the dark
    p.pxs([(cx - 3, 38), (cx + 3, 38)], STONE[2])  # the eyes' sockets, barely
    arm = poly((cx - 18, 52), (cx - 22, 70), (cx - 14, 82), (cx - 4, 82), (cx - 6, 74), (cx - 12, 66))
    arms = arm | mirror(arm, cx - 1)
    stone(p, arms, lambda x, y: 0.4 - (y - 52) / 120 + 0.1 * math.sin(y * 0.6), lambda x, y: bounce(x, y) * side(x) * 1.8)
    p.pxs([(x, y) for x, y in arms if (x, y - 1) not in arms], STONE[6])
    # The sword: pommel, his two fists over the grip, the guard, the blade down to the pedestal.
    blade = poly((cx - 3, 92), (cx + 2, 92), (cx + 2, 112), (cx, 117), (cx - 3, 112))
    stone(p, blade, lambda x, y: 0.8 if x == cx - 1 else 0.55 if x < cx - 1 else 0.38)
    guard = box(cx - 13, 89, cx + 12, 91)
    p.fill(guard, GOLD[1])
    p.fill(box(cx - 13, 89, cx + 12, 89), GOLD[2])
    fists = ell(cx - 7, 70, cx + 6, 80) | ell(cx - 7, 78, cx + 6, 89)
    stone(p, fists, lambda x, y: 0.9 - (y - 70) / 45 - abs(x - cx) / 30, lambda x, y: bounce(x, y) * side(x) * 1.8)
    p.pxs([(x, y) for x, y in robe if (x, y - 1) in arms and (x, y) not in arms], STONE[0])  # the sleeves' shadow on the robe
    p.pxs([(x + d, y) for x, y in fists for d in (-1, 1) if (x + d, y) not in fists], STONE[0])
    for y in (72, 80):  # the knuckles, four to a fist, and the line between the fists
        p.pxs([(cx - 5 + 3 * k, y) for k in range(4)], STONE[7])
        p.pxs([(cx - 5 + 3 * k + 1, y + 1) for k in range(4)], STONE[2])
    p.pxs([(x, 78) for x in range(cx - 6, cx + 6)], STONE[1])
    p.pxs([(x, y) for x, y in arms if 5 <= abs(x - cx + 0.5) <= 8 and 72 <= y <= 82], GOLD[1])  # the sleeves' gilt cuffs
    p.fill(ell(cx - 3, 64, cx + 2, 70), GOLD[2])  # the pommel
    p.px(cx - 2, 65, GOLD[3])
    body = robe | hood | arms | fists | blade | guard
    for x, y in body:  # deep shade where the carving stands off the niche
        for d in ((-1, 0), (1, 0), (0, -1)):
            q = (x + d[0], y + d[1])
            if q not in body and q in niche:
                p.px(*q, STONE[0])


def panel(p, x0, y0, x1, y1):
    """A carved relief panel on the outer wall: a bevelled frame and, in it, a halo with its rays."""
    m = box(x0, y0, x1, y1)
    stone(p, m, lambda x, y: 0.3)
    p.fill(box(x0, y0, x1, y0), STONE[6])
    p.fill(box(x0, y0, x0, y1), STONE[5])
    p.fill(box(x0, y1, x1, y1), STONE[1])
    p.fill(box(x1, y0, x1, y1), STONE[2])
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for k in range(16):  # the rays
        a = k * math.pi / 8
        p.line([(round(cx + math.cos(a) * 7), round(cy + math.sin(a) * 7)),
                (round(cx + math.cos(a) * 12), round(cy + math.sin(a) * 12 * (y1 - y0) / (x1 - x0) * 0.6))], STONE[5])
    ring(p, cx, cy, 5, 2.2, [STONE[2], GOLD[0], GOLD[1]])


def facade(p, rnd):
    """The left half of the palace front at z = 0, mirrored onto the right, then the lintel."""
    half = box(0, 0, VX - 1, SILL - 1)
    stone(p, half, lambda x, y: 0.24 - y / 900, lambda x, y: bounce(x, y) * 0.6)
    sky = box(0, 0, 43, 25)  # a corner of the night over the outer wall
    p.tone(sky, NIGHT, lambda x, y: 0.55 + y / 80, 0.5)
    for _ in range(14):
        p.px(rnd.randrange(44), rnd.randrange(24), (STONE[6], IVORY[3], IVORY[5])[rnd.randrange(3)])
    p.fill(box(0, 26, 43, 27), STONE[6])  # the outer wall's cornice
    p.fill(box(0, 28, 43, 32), STONE[3])
    p.fill(box(0, 33, 43, 33), STONE[0])
    for x in range(3, 43, 6):
        p.fill(box(x, 29, x + 2, 31), STONE[1])
    panel(p, 8, 46, 36, 84)
    panel(p, 8, 92, 36, 124)
    p.fill(box(0, 132, 43, 133), STONE[5])
    column(p, 44, 64, 1)
    guardian(p, GUARD)
    column(p, 124, 144, 1)
    # The doorway's frame: stepped bands, a chain of carved rings down the middle one, the reveal
    # nearest the gap gold with its light.
    stone(p, box(145, 0, 155, SILL - 1), lambda x, y: 0.5 if x == 145 else 0.36, lambda x, y: bounce(x, y) * 0.9)
    stone(p, box(156, 0, 166, SILL - 1), lambda x, y: 0.26 if x > 157 else 0.12, lambda x, y: bounce(x, y) * 1.1)
    for y in range(26, SILL - 8, 11):
        ring(p, 161.5, y, 3.2, 1.8, [STONE[4], GOLD[1]])
    stone(p, box(167, TOP, X0 - 1, SILL - 1), lambda x, y: 0.3, lambda x, y: 0.35 + 0.6 * (x - 167) / 9 * (0.4 + y / 240))
    for x, y in list(half):
        p.a[2 * VX - 1 - x, y] = p.a[x, y]
    # The lintel: an architrave, a frieze of rings and the great carved halo with its rays.
    lintel = box(145, 0, 2 * VX - 146, TOP - 1)
    stone(p, lintel, lambda x, y: 0.3 + (y in (14, 15)) * 0.2 - (y == 16) * 0.2, lambda x, y: bounce(x, y) * 0.5)
    p.fill(box(145, 3, 2 * VX - 146, 3), STONE[1])
    for x in range(150, 2 * VX - 146, 10):
        if abs(x + 2 - VX) > 20:
            ring(p, x + 2, 8.5, 2.6, 1.6, [STONE[4], GOLD[1]])
    p.fill(ell(VX - 17, -2, VX + 16, 19), STONE[1])
    for k in range(24):
        a = k * math.pi / 12
        p.line([(round(VX - 0.5 + math.cos(a) * 9), round(8.5 + math.sin(a) * 6)),
                (round(VX - 0.5 + math.cos(a) * 16), round(8.5 + math.sin(a) * 10))], GOLD[1] if k % 2 else STONE[5])
    ring(p, VX - 0.5, 8.5, 6.5, 2.6, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]], nodes=8)


def dictator(p, floor):
    """Him at the far end on his dais: seated square on, serene, his fists on the armrests, his halo
    glowing round his head."""
    for k, w in enumerate((15, 12, 9)):  # the dais, three steps
        p.fill(box(VX - w, floor - 2 * k - 1, VX + w - 1, floor - 2 * k), GOLD[2])
        p.fill(box(VX - w, floor - 2 * k - 1, VX + w - 1, floor - 2 * k - 1), IVORY[4])
    hx, hy = HALO
    ring(p, hx - 0.5, hy, 9.5, 2.6, LIGHT[2:], nodes=12)
    p.rows(VX - 8, floor - 24, '''
.G............G.
.GPPPPPPPPPPPPG.
.GPPPhsssshPPPG.
.GPWPssssssPWPG.
.GPWWsesseWWPG.
.GWWWssSSssWWWG.
.GWWWbbmmbbWWWG.
GGWWWWbbbbWWWWGG
GGIIIWWbbWWIIIGG
GIIIIIIooIIIIIIG
GIIIIIIooIIIIIIG
GIIgIIIIIIIIgIIG
GhhIIIIIIIIIIhhG
GhhPPPPPPPPPPhhG
GGGPPPPPPPPPPGGG
GGG.PPPPPPPP.GGG
kkkkkkkkkkkkkkkk
''', {'k': PLUM[1], 'P': PLUM[2], 'G': GOLD[2], 'g': GOLD[3], 'W': IVORY[5], 'I': IVORY[4], 'o': LIGHT[4],
          's': SKIN[3], 'h': SKIN[2], 'S': SKIN[2], 'e': LIGHT[3], 'b': SILVER[3], 'm': SILVER[4]})


# The light shafts lift each colour a step, cold stone turning gold.
LIFT = {}
for i, c in enumerate(STONE):
    LIFT[rgb(c)] = rgb(WSTONE[min(4, i // 2 + 1)])
for ramp in (WSTONE, WARM):
    for i, c in enumerate(ramp):
        LIFT.setdefault(rgb(c), rgb(ramp[min(len(ramp) - 1, i + 1)]))


def rays(p, keep):
    """Shafts of the gold light fanning out of the gap over the steps, but on `keep`."""
    ox, oy = VX, 124
    for y in range(oy, p.h):
        for x in range(p.w):
            if (x, y) in keep:
                continue
            a = math.atan2(y - oy, x - ox)
            cone = max(0.0, 1 - abs(a - math.pi / 2) / 1.05)
            shaft = 0.5 + 0.5 * math.sin(a * 29) * math.sin(a * 11 + 1.3)
            v = cone * shaft * max(0.0, 1 - math.hypot(x - ox, (y - oy) * 1.5) / 240)
            if v > BAYER[y & 3][x & 3] / 16 * 0.5 + 0.08 and p.a[x, y] in LIFT:
                p.a[x, y] = LIFT[p.a[x, y]]


def the_palace():
    p, rnd = Scene(480, 180), random.Random(12)
    facade(p, rnd)
    lit = stair(p)
    for x in range(X0, X1):
        for y in range(TOP, SILL):
            p.px(x, y, room(x, y))
    _, fy = show(VX, SILL, FAR)
    dictator(p, int(fy))
    left, le = leaf(p, X0, 1)
    right, re_ = leaf(p, X1 - 1, -1)
    for y in range(TOP, SILL + 1):  # the leaves' free edges, their thickness lit by the room
        for x, s, m in ((le, 1, left), (re_, -1, right)):
            if (x, y) in m:
                p.px(x, y, LIGHT[4])
                p.px(x - s, y, GOLD[3])
    rays(p, left | right)
    for _ in range(80):  # dust in the light
        x, y = rnd.choice(sorted(lit))
        if lit[(x, y)] > 0.3:
            p.px(x, y - rnd.randint(0, 6), LIGHT[5] if rnd.random() < 0.4 else LIGHT[4])
    return p
