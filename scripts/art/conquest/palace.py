"""The palace (all twelve territories won): its great gates grinding open, seen from the foot of
the stair. Beyond the leaves a long throne room lit in gold, its colonnade running to the far end
where the Dictator sits, serene, his halo glowing; the light spills out through the gap and down
the steps. Night and cold stone outside, symmetrical, monumental.

The facade is the plane z = 0 and is drawn flat; what lies before and behind it (the stair, the
leaves, the room) is cast through a one-point perspective: a point (x, y, z), z its depth behind
the facade, shows at VP + ((x, y) - VP) / (1 + z / D)."""
import math
import random

from scene import BAYER, SIDES, Scene, box, ell

from .arena import IH, IW
from .kit import GOLD, IVORY, LIGHT, NIGHT, PLUM, SILVER, SKIN, SLATE, outline, ring

VX, VY, D = 240, 112, 110  # the vanishing point (the eye's height) and the perspective's depth
X0, X1, TOP, SILL = 196, 284, 22, 146  # the doorway in the facade
OPEN = math.radians(66)  # how far the leaves have swung in
FAR = 380  # the throne room's far wall
ROOM = (176, 304, -40)  # its side walls and its ceiling
COLS = range(40, FAR - 30, 34)  # its columns' depths, at x = 240 +- 24 to 31
STEP, RISE = 2.0, 1.2  # each step of the stair: its depth and its rise
# The room's gold, from its shadows to the white of the halo.
WARM = [PLUM[1], GOLD[0], GOLD[1], GOLD[2], GOLD[3], LIGHT[3], LIGHT[4], LIGHT[5]]
COLD = [NIGHT[1], NIGHT[2], SLATE[1], SLATE[2], SLATE[3]]


# Where his halo glows at the far end, on the screen.
HALO = (VX, 110)


def f(z):
    return 1 / (1 + z / D)


def show(x, y, z):
    k = f(z)
    return VX + (x - VX) * k, VY + (y - VY) * k


def pick(ramp, v, x, y, dither=0.5):
    """The step of `ramp` at v (0..1), an ordered dither blurring `dither` of a step."""
    v = v * len(ramp) + (BAYER[y & 3][x & 3] / 16 - 0.47) * dither
    return ramp[max(0, min(len(ramp) - 1, int(v)))]


def room(x, y):
    """What the screen pixel (x, y) sees of the throne room through the doorway: its colour."""
    dx, dy = x + 0.5 - VX, y + 0.5 - VY
    hits = []
    if dy > 0:
        hits.append((D * ((SILL - VY) / dy - 1), 'floor'))
    elif dy < 0:
        hits.append((D * ((ROOM[2] - VY) / dy - 1), 'ceil'))
    if dx:
        wall = ROOM[1] if dx > 0 else ROOM[0]
        hits.append((D * ((wall - VX) / dx - 1), 'wall'))
        for c in COLS:  # each column's face towards the middle, and its face towards us
            side = VX + (24 if dx > 0 else -24)
            z = D * ((side - VX) / dx - 1)
            if c - 4 <= z <= c + 3:
                hits.append((z, 'col'))
            zf = c - 4
            wx = VX + dx / f(zf)
            if 24 <= abs(wx - VX) <= 31:
                hits.append((zf, 'front'))
    hits.append((FAR, 'far'))
    z, what = min((h for h in hits if h[0] >= 0), key=lambda h: h[0])
    z = min(z, FAR)
    near = z / FAR
    wx, wy = VX + dx / f(z), VY + dy / f(z)
    if what == 'floor':
        if abs(wx - VX) < 7:  # the runner down the middle
            return pick(PLUM[1:] + [GOLD[1]], 0.25 + 0.7 * near, x, y)
        glare = max(0.0, 0.3 - abs(wx - VX) / 120)
        if abs(wx - VX) < 9:
            return GOLD[3] if near > 0.3 else GOLD[2]
        joint = int(z) % 40 < 2 + near * 6 or int(wx) % 32 == 0  # the paving's joints
        return pick(WARM, 0.25 + 0.5 * near + glare - joint * 0.12, x, y)
    if what == 'ceil':
        return pick(WARM[:4], 0.1 + 0.5 * near + (int(z) % 34 < 5) * 0.2, x, y, 0.2)
    if what == 'wall':
        return pick(WARM[:5], 0.15 + 0.5 * near - (int(wy) % 40 < 3) * 0.1, x, y)
    if what == 'col':
        return pick(WARM, 0.5 + 0.45 * near - max(0.0, wy - 125) / 120, x, y, 0.2)
    if what == 'front':  # turned from the halo, against its light
        return pick([NIGHT[1], PLUM[1], GOLD[0]], 0.3 + 0.4 * near, x, y, 0.2)
    # The far wall: an apse round the throne, lit by the halo.
    hx, hy = HALO
    glow = max(0.0, 1 - math.hypot(x - hx, (y - hy) * 0.8) / 18)
    apse = abs(wx - VX) < 34 and (wy > 20 or math.hypot(wx - VX, wy - 20) < 34)
    return pick(WARM[:6], 0.12 + 0.88 * glow ** 0.8 + apse * 0.1, x, y, 0.3)


def stair(p):
    """The stair before the gates across the whole width, its treads cold in the night but where the
    light from the gap falls on them, its risers in their own shadow. Returns the spill's pixels."""
    lit = set()
    for y in range(SILL, IH):
        for x in range(IW):
            dx, dy = x + 0.5 - VX, y + 0.5 - VY
            k = 0
            while True:  # the first tread whose top or riser this pixel meets
                ty = SILL + k * RISE
                z = D * ((ty - VY) / dy - 1)  # where the tread's plane meets the ray
                if -(k + 1) * STEP <= z <= -k * STEP:
                    face = 'tread'
                    break
                zr = -(k + 1) * STEP  # the riser below it, at that depth
                ry = VY + dy / f(zr)
                if ty <= ry <= ty + RISE:
                    z, face = zr, 'riser'
                    break
                k += 1
                if k > 60:
                    face, z = 'tread', -k * STEP
                    break
            wx = VX + dx / f(z)
            # The light from the halo through the gap: within these bounds, widening as it comes.
            reach = 22 * (FAR - z) / (FAR - 40)  # through the gap, 22 wide where the leaves' edges stand
            beam = 1 - abs(wx - VX) / reach
            nose = face == 'tread' and z > -(k + 1) * STEP + 1.2 and z < -(k + 1) * STEP + 2.4
            if face == 'riser':
                c = pick(COLD[:3], 0.25 + 0.2 * (beam > 0), x, y) if beam < 0.2 else pick(WARM[:3], beam, x, y)
            elif beam > 0:
                c = pick(WARM[1:], beam * 0.9 + 0.08 - abs(z) / 400, x, y, 0.8)
                lit.add((x, y))
            else:
                c = pick(COLD, 0.35 - abs(z) / 300 + (x / IW) * 0.05 + nose * 0.25, x, y)
            p.px(x, y, c)
    return lit


def facade(p, rnd):
    """The palace front at z = 0: cold dark stone under the night, set back in tiers, its pylons
    fluted, a frieze of rings along its cornice and the great ring over the doorway."""
    every = box(0, 0, IW - 1, SILL - 1)
    p.tone(every, NIGHT, lambda x, y: 0.75 - y / 300, 0.5)
    for _ in range(70):  # stars over the wings
        x, y = rnd.randrange(IW), rnd.randrange(30)
        if abs(x - VX) > 150:
            p.px(x, y, (SLATE[3], IVORY[3], IVORY[5])[rnd.randrange(3)])
    wing = box(0, 36, 150, SILL - 1)  # the wings: walls of tall niches
    p.tone(wing, COLD, lambda x, y: 0.4 - (y - 36) / 500, 0.5)
    for x in (6, 28, 86, 108, 130):  # arched niches, framed, the moon on their left jambs and sills
        niche = box(x, 58, x + 11, 118) | ell(x, 52, x + 11, 64)
        rim = {(a + dx, b + dy) for a, b in niche for dx, dy in SIDES} - niche
        p.fill(rim, SLATE[1])
        p.pxs([q for q in rim if q[0] < x + 6], SLATE[3])
        p.fill(niche, NIGHT[0])
        p.pxs([(x + 10, y) for y in range(60, 118)] + [(x + 9, 59), (x + 9, 58)], NIGHT[2])
        p.fill(box(x - 2, 119, x + 13, 122), SLATE[2])
        p.fill(box(x - 2, 119, x + 13, 119), SLATE[3])
    p.fill(box(0, 32, 150, 35), SLATE[3])  # the cornice and its frieze of rings
    p.fill(box(0, 36, 150, 42), SLATE[1])
    p.fill(box(0, 43, 150, 43), NIGHT[0])
    for x in range(6, 150, 12):
        ring(p, x, 39, 2.2, 1.4, [SLATE[2], GOLD[1]])
    p.fill(box(0, 128, 150, SILL - 1), SLATE[2])  # the plinth
    p.fill(box(0, 128, 150, 128), SLATE[3])
    tower = box(52, 0, 74, SILL - 1)  # a buttress rising out of the picture
    p.tone(tower, COLD, lambda x, y: 0.6 - (x - 52) / 40, 0.4)
    p.fill(box(52, 0, 53, SILL - 1), SLATE[3])
    pylon = box(150, 0, X0 - 9, SILL - 1)  # the pylon by the doorway, fluted
    p.tone(pylon, COLD, lambda x, y: 0.55 - y / 400, 0.4)
    for x in range(153, X0 - 10, 5):
        p.fill(box(x, 0, x + 1, 120), NIGHT[1])
        p.pxs([(x + 2, y) for y in range(0, 120)], SLATE[3])
    p.fill(box(150, 0, 151, SILL - 1), SLATE[3])
    p.fill(box(150, 120, X0 - 9, 124), SLATE[3])
    p.fill(box(150, 125, X0 - 9, SILL - 1), SLATE[1])
    for y in (60, 64):  # a gilt band round the pylon
        p.fill(box(150, y, X0 - 9, y + 1), GOLD[1])
    p.fill(box(150, 62, X0 - 9, 63), NIGHT[1])
    frame = box(X0 - 8, 0, X0 - 1, SILL - 1)  # the doorway's stepped frame
    p.tone(frame, COLD, lambda x, y: 0.75 - (x - X0 + 8) / 12, 0.3)
    p.fill(box(X0 - 3, TOP - 3, X0 - 1, SILL - 1), SLATE[1])
    p.fill(box(X0 - 1, TOP - 1, X0 - 1, SILL - 1), GOLD[1])
    half = wing | tower | pylon | frame
    for q in list(half):
        p.a[2 * VX - 1 - q[0], q[1]] = p.a[q]
    lintel = box(X0 - 8, 0, X1 + 7, TOP - 1)  # the lintel and the ring over the door
    p.tone(lintel, COLD, lambda x, y: 0.5 - y / 60, 0.4)
    p.fill(box(X0 - 3, TOP - 3, X1 + 2, TOP - 2), SLATE[1])
    p.fill(box(X0 - 1, TOP - 1, X1, TOP - 1), GOLD[1])
    p.fill(ell(VX - 11, 1, VX + 10, 18), NIGHT[1])
    ring(p, VX - 0.5, 9.5, 8.5, 3.0, [SLATE[1], GOLD[0], GOLD[1], GOLD[2]], nodes=8)


def leaf(p, x0, sign):
    """A leaf of the gates swung in on its hinge at x0: bronze, framed, banded and studded, a great
    ring on it; the edge it turns to the gap catches the room's light. Returns its mask and the
    screen x of its free edge."""
    w = (X1 - X0) / 2
    at = {}
    for i in range(0, 200):
        s = i / 199
        wx, wz = x0 + sign * w * s * math.cos(OPEN), w * s * math.sin(OPEN)
        for j in range(0, 400):
            t = j / 399
            X, Y = show(wx, TOP + (SILL - TOP) * t, wz)
            at[(int(X), int(Y))] = (s, t)
    m = set(at)
    for (x, y), (s, t) in at.items():
        ty = t * (SILL - TOP) / w  # t in widths, so the ring is round
        frame = s < 0.09 or s > 0.91 or t < 0.035 or t > 0.965
        band = any(abs(t - b) < 0.012 for b in (0.3, 0.7))
        disc = math.hypot(s - 0.5, ty - 1.42) < 0.36
        rim = abs(math.hypot(s - 0.5, ty - 1.42) - 0.33) < 0.05
        stud = (abs((s * 4) % 1 - 0.5) < 0.1 and abs((ty * 3) % 1 - 0.5) < 0.04) and not disc and not frame
        v = 0.45 - s * 0.25 - t * 0.12 + (frame or band) * 0.2 + rim * 0.35 + stud * 0.3 - disc * 0.05
        p.px(x, y, pick([NIGHT[1], PLUM[1], GOLD[0], GOLD[1], GOLD[2]], v, x, y, 0))
    edge = max(x for x, y in m) if sign > 0 else min(x for x, y in m)
    outline(p, m)
    return m, edge


def dictator(p, cx, floor):
    """Him at the far end, small, on his dais: seated square on, serene, his hands on the armrests,
    his halo glowing round his head."""
    for k, w in enumerate((11, 9, 7)):  # the dais, three steps
        p.fill(box(cx - w, floor - k, cx + w - 1, floor - k), IVORY[4] if k % 2 else GOLD[3])
    hx, hy = HALO
    ring(p, hx - 0.5, hy, 7.2, 2.4, LIGHT[3:], nodes=8)
    p.rows(cx - 6, floor - 12, '''
.g........g.
.gPPPPPPPPg.
.gWPPssPPWg.
.gWWssssWWg.
.gWWsSSsWWg.
.gWWkbbkWWg.
gGIIIbbIIIGg
gGIIWooWIIGg
gGsIIIIIIsGg
GGkPPPPPPkGG
kkkkkkkkkkkk
''', {'k': PLUM[1], 's': SKIN[3], 'S': SKIN[2], 'b': SILVER[3], 'I': IVORY[4], 'W': IVORY[5], 'o': GOLD[3],
          'g': GOLD[2], 'G': GOLD[3], 'P': PLUM[2]})


def the_palace():
    p, rnd = Scene(IW, IH), random.Random(12)
    facade(p, rnd)
    lit = stair(p)
    door = box(X0, TOP, X1 - 1, SILL - 1)
    for x, y in door:
        p.px(x, y, room(x, y))
    _, fy = show(VX, SILL, FAR)
    dictator(p, VX, int(fy))
    left, le = leaf(p, X0, 1)
    right, re_ = leaf(p, X1 - 1, -1)
    for y in range(TOP, SILL + 1):  # the leaves' edges, lit by the room, and the light in the gap
        for x, s in ((le, 1), (re_, -1)):
            if (x, y) in (left if s > 0 else right):
                p.px(x, y, LIGHT[4])
                p.px(x - s, y, GOLD[3])
    for _ in range(70):  # dust in the light over the steps
        x, y = rnd.choice(sorted(lit))
        p.px(x, y - rnd.randint(0, 8), LIGHT[5] if rnd.random() < 0.4 else LIGHT[4])
    return p
