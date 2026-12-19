"""The briefing of an uprising (deathmatch against rebels): night in a town we conquered. Over the
square the hall we govern from has lost its banner: the pole snapped, our colours hang torn and
burning. Below, the townsfolk have built a barricade of carts and crates across the street and
crowd behind it with torches, fists up, one waving their own rag on a pole; smoke rolls up lit
orange from below."""
import math
import random

from scene import Scene, box, ell, poly, stroke

from .brief_kit import FIRE, IH, IW, OURS, SMOKE, column, drone, fbm, flag, flame, puff, sky
from .kit import LIGHT, NIGHT, SKIN, outline

DARK = ['#06050e', '#0c0a1a', '#141028', '#1e1634', '#2c1c3a', '#422238', '#62302e']
WALL = ['#0e0a14', '#1a121c', '#281a22', '#3a2628', '#523430', '#704a38']
ROOF = ['#0a0812', '#140e1a', '#1e1624', '#2a1e2e']
CLOTH = ['#0a0608', '#140c0e', '#201414', '#301e18', '#4a2e1e']
COBBLE = ['#0e0a0e', '#1a1216', '#2a1c1c', '#3e2a22', '#5a3c2a', '#7c5434']
WOOD = ['#1a0e0a', '#2e1a10', '#4a2c16', '#6c421e', '#905a28']
RAG = ['#3a3028', '#6a5a48', '#9c8a6c', '#c8b894']


def house(p, x0, x1, base, top, gable, rnd, lit=0.3):
    """A town house: plastered wall, a steep roof or a stepped gable, windows lit or dark."""
    w = x1 - x0
    wall = box(x0, top, x1, base)
    p.tone(wall, WALL, lambda x, y: lit - (top - y) / 200 + (y - top) / (base - top) * 0.35 + 0.1 * fbm(x / 6, y / 6, x0), 0.5)
    if gable:
        roof = poly((x0 - 2, top), (x0 + w // 2, top - gable), (x1 + 2, top))
    else:
        roof = poly((x0 - 2, top), (x0 + 4, top - 10), (x1 - 4, top - 10), (x1 + 2, top))
    p.tone(roof, ROOF, lambda x, y: 0.4 + (y - top) / 30, 0.4)
    outline(p, wall | roof)
    for wy in range(top + 6, base - 10, 14):
        for wx in range(x0 + 4, x1 - 6, 11):
            glass = box(wx, wy, wx + 4, wy + 6)
            if rnd.random() < 0.28:
                p.fill(glass, FIRE[3])
                p.fill(box(wx, wy + 4, wx + 4, wy + 6), FIRE[2])
                p.px(wx + 1, wy + 1, FIRE[4])
            else:
                p.fill(glass, NIGHT[1])
            p.fill(box(wx - 1, wy + 7, wx + 5, wy + 7), WALL[4])
            p.line([(wx + 2, wy), (wx + 2, wy + 6)], WALL[1])


def hall(p, rnd):
    """The hall we govern from: a wider front, columns, a balcony, its flagpole snapped and our
    banner hanging from the stump, torn and burning."""
    x0, x1, top, base = 196, 290, 40, 126
    front = box(x0, top, x1, base)
    p.tone(front, WALL, lambda x, y: 0.55 - (y - top) / 300 + 0.1 * fbm(x / 6, y / 6, 3), 0.4)
    ped = poly((x0 - 4, top), (240 + 3, top - 22), (x1 + 4, top))
    p.tone(ped, WALL, lambda x, y: 0.45 + (y - top) / 50, 0.4)
    p.fill(poly((232, top - 6), (243, top - 15), (254, top - 6)), WALL[1])
    for cx in range(204, 290, 14):  # columns
        col = box(cx, top + 30, cx + 5, base)
        p.tone(col, WALL, lambda x, y, cx=cx: 0.75 - (x - cx) / 7 * 0.5, 0.3)
        p.fill(box(cx - 1, top + 29, cx + 6, top + 30), WALL[5])
    door = box(234, 96, 252, base)
    p.fill(door, NIGHT[1])
    p.fill(box(234, 96, 252, 97), WALL[1])
    for wx in (208, 224, 258, 274):
        p.fill(box(wx, top + 8, wx + 6, top + 20), FIRE[3] if wx in (224, 274) else NIGHT[1])
    bal = box(220, top + 22, 266, top + 26)
    p.tone(bal, WALL, lambda x, y: 0.8 - (y - top - 22) / 6, 0.2)
    for bx in range(222, 266, 4):
        p.fill(box(bx, top + 27, bx + 1, top + 30), WALL[3])
    outline(p, front | ped | bal)
    # The pole snapped above the balcony: the stump, the broken top hanging by its halyard.
    p.line([(243, top + 22), (243, top + 4)], LIGHT[2])
    p.line([(244, top + 22), (244, top + 4)], WOOD[2])
    p.pxs([(242, top + 3), (243, top + 2), (245, top + 3)], LIGHT[3])
    p.line([(244, top + 4), (262, top + 30)], WOOD[3])
    # Our banner hanging down from the stump, ripped, one corner burning. Grown from 18 x 44 to
    # 24 x 56 so the story's point reads over the crowd at the size the briefing shows it (review,
    # 2026-12-19).
    bw, bh = 24, 56
    cloth = set()
    shade = {}
    wobble = lambda v: round(math.sin(v * 3 + 1) * 2 * v)
    for i in range(bw):
        for j in range(bh):
            u, v = i / bw, j / bh
            x = 245 + i + wobble(v)
            y = top + 6 + j
            if v > 0.55 and (abs(u - 0.5) < (v - 0.55) * 0.9 or math.sin(i * 1.9 * 18 / bw + j * 0.5 * 44 / bh) > 0.6 + (1 - v) * 0.8):
                continue  # torn in two below, shredded
            if u > 0.7 and v > 0.25 and math.sin(j * 1.3 * 44 / bh) > 0.2:
                continue
            cloth.add((x, y))
            shade[(x, y)] = 0.7 - u * 0.3 + 0.22 * math.sin(i * 0.5 * 18 / bw + 0.6) - v * 0.15
    p.tone(cloth, OURS, lambda x, y: shade[(x, y)], 0.5)
    cx = 245 + bw // 2 - 3
    for k in range(-8, 9):  # its chevron
        j = 18 + abs(k) * 2 // 3
        for d in (0, 1):
            q = (cx + k + wobble(j / bh), top + 6 + j + d)
            if q in cloth:
                p.px(*q, OURS[4] if d == 0 else OURS[3])
    p.pxs([(x, y) for x, y in cloth if (x, y + 1) not in cloth and y > top + 34], NIGHT[1])  # the scorched hem
    outline(p, cloth)
    flame(p, 263, top + 42, 14, 7, rnd)
    flame(p, 252, top + 60, 10, 5, rnd)


def rebel(p, x, y, s, rnd, lit, far=False):
    """One of the crowd at scale s, head at (x, y): head and shoulders in dark rags, the face lit from
    below by the fires; half of them shake a fist over their heads, some hold up a torch. The `far`
    rows keep their faces in the dark and raise fewer fists: lit alike, every row made one carpet of
    pale dots that buried the banner (review, 2026-12-19)."""
    cloth = CLOTH[min(4, int(1 + lit * 3))]
    hw, hh = max(1, round(2.4 * s)), max(1, round(1.6 * s))
    shoulders = ell(x - hw * 1.7, y + hh * 0.9, x + hw * 1.7, y + hh * 3.8)
    head = ell(x - hw * 0.7, y - hh, x + hw * 0.7, y + hh)
    p.fill(shoulders, cloth)
    outline(p, shoulders, NIGHT[0], keep=head)
    p.pxs([(a, b) for a, b in shoulders if (a, b - 1) not in shoulders and (a, b) not in head], FIRE[1] if lit > 0.6 else CLOTH[4])
    p.fill(head, (NIGHT[2], CLOTH[1], CLOTH[2], NIGHT[1])[rnd.randrange(4)])
    face = [(a, b) for a, b in head if b >= y - hh * 0.2 and abs(a - x) < hw * 0.6]
    if far:
        p.pxs([(a, b) for a, b in face if b >= y + hh * 0.5], SKIN[0])
    else:
        p.pxs(face, SKIN[1] if lit < 0.6 else SKIN[2])
        p.pxs([(a, b) for a, b in face if b >= y + hh * 0.5], SKIN[2] if lit < 0.6 else SKIN[3])
    outline(p, head, NIGHT[0], keep=shoulders)
    up = rnd.random()
    if far and up < 0.5:
        up = 0.64 + up * 0.7  # a far fist dropped, no torch gained: fewer arms up
    side = rnd.choice((-1, 1))
    t = max(1, round(s * 0.9))
    sx = round(x + side * hw * 1.25)
    if up < 0.5:  # a fist shaken overhead: the forearm up from the shoulder, the fist closed on top
        ex, ey = round(sx + side * s * 0.6), round(y - hh * 0.6)
        fx, fy = round(sx + side * s * 0.2), round(y - hh * 2.8)
        arm = stroke([(sx, y + hh * 1.4), (ex, ey), (fx, fy)], t)
        p.fill(arm, cloth)
        k = max(1, round(s * 0.8))
        fist = box(fx - k, fy - k - 1, fx + k - (k > 1), fy)
        p.fill(fist, SKIN[1] if far else SKIN[2] if lit < 0.6 else SKIN[3])
        p.pxs([(a, fy - k - 1) for a in range(fx - k, fx + k)], SKIN[4] if lit > 0.5 else SKIN[3])  # the knuckles lit
        outline(p, arm | fist, NIGHT[0], keep=shoulders | head)
    elif up < 0.64:  # a torch held high
        hx, hy = round(sx + side * s), round(y - hh * 1.8)
        p.fill(stroke([(sx, y + hh * 1.4), (hx, hy)], t), cloth)
        p.line([(hx, hy + 2), (hx + side, hy - round(4 * s))], WOOD[2])
        p.fill(box(hx - 1, hy - 1, hx, hy), SKIN[2])
        flame(p, hx + side, hy - round(4 * s), round(4 + 2.4 * s), round(2 + s * 1.3), rnd)


def barricade(p, rnd):
    """Carts, crates, beams and an overturned cart's wheel across the street."""
    m = set()
    parts = [poly((60, 168), (74, 146), (150, 140), (160, 166)),  # the cart on its side
             box(170, 146, 196, 168), box(186, 132, 206, 148), box(206, 152, 236, 170),  # crates
             poly((240, 170), (250, 148), (300, 144), (312, 168)),  # a door torn off
             box(318, 150, 346, 170), box(330, 136, 350, 152), poly((356, 170), (372, 146), (432, 152), (440, 170))]
    for k, part in enumerate(parts):
        x0, x1 = min(x for x, y in part), max(x for x, y in part)
        y0, y1 = min(y for x, y in part), max(y for x, y in part)
        p.tone(part, WOOD, lambda x, y: 0.6 - (y - y0) / max(1, y1 - y0) * 0.5 + ((x - x0) % 7 == 0) * -0.2, 0.4)
        p.pxs([(x, y) for x, y in part if (x, y - 1) not in part], FIRE[1])
        outline(p, part)
        m |= part
    for x0, y0, x1, y1 in ((80, 136, 168, 156), (214, 140, 266, 132), (300, 138, 380, 150), (20, 160, 90, 150)):  # beams
        b = stroke([(x0, y0), (x1, y1)], 3)
        p.tone(b, WOOD, lambda x, y: 0.7 - (y - min(y0, y1)) / 30, 0.3)
        outline(p, b)
        m |= b
    wheel = ell(84, 142, 108, 166)  # the cart's wheel
    p.fill(wheel - ell(87, 145, 105, 163), WOOD[3])
    for a in range(0, 360, 45):
        p.line([(96, 154), (round(96 + 10 * math.cos(math.radians(a))), round(154 + 10 * math.sin(math.radians(a))))], WOOD[2])
    outline(p, wheel - ell(87, 145, 105, 163))
    return m


def intro_uprising():
    rnd = random.Random(31)
    p = Scene(IW, IH)
    sky(p, DARK, 0, 120)
    for _ in range(50):
        p.px(rnd.randrange(IW), rnd.randrange(50), DARK[4])
    # Smoke rolling over the roofs, lit orange from the fires below.
    for x, h in ((120, 110), (330, 120), (430, 90)):
        column(p, x, 110, h, rnd, [DARK[3], DARK[4], DARK[5], DARK[6]], drift=0.3, thin=0.9)
    houses = [(-6, 40, 70, 22), (40, 92, 52, 0), (90, 150, 62, 26), (148, 196, 56, 0), (290, 336, 58, 0), (334, 392, 48, 28),
              (390, 440, 64, 0), (438, 490, 44, 24)]
    for x0, x1, top, g in houses:
        house(p, x0, x1, 126, top, g, rnd)
    hall(p, rnd)
    # The square: cobbles, fires lighting them.
    sq = box(0, 126, IW - 1, IH - 1)
    p.tone(sq, COBBLE, lambda x, y: 0.2 + (y - 126) / 110 + 0.1 * fbm(x / 10, y / 5, 4), 0.5)
    for y in range(128, IH, 4):
        off = (y // 4) % 2 * 3
        for x in range(off, IW, 7):
            p.px(x, y, COBBLE[1])
            p.px(x + 1, y - 1, COBBLE[3])
    # The crowd behind the barricade, the far rows small, fists and torches up.
    rows = [(118, 1.1), (124, 1.45), (132, 1.9), (143, 2.5)]
    for k, (y, s) in enumerate(rows):
        x = rnd.uniform(0, 5)
        while x < IW:
            if rnd.random() > 0.12 and not (232 <= x <= 254 and k < 2):
                rebel(p, round(x), y + rnd.randint(-1, 1), s, rnd, 0.3 + k * 0.18 + rnd.uniform(0, 0.2), far=k < 2)
            x += 6.6 * s * rnd.uniform(0.85, 1.25)
    # Their own rag waving over them.
    flag(p, 318, 128, 50, RAG, w=26, wave=1.3, side=-1, phase=0.3, torn=0.4, sign=False, pole=WOOD[1:])
    p.line([(296, 84), (310, 100)], '#8c1a1a')  # a slash of red paint across it
    p.line([(297, 84), (311, 100)], '#b02424')
    barricade(p, rnd)
    # Fires along the barricade and a burning barrel in front.
    for x, h, w in ((140, 18, 10), (226, 14, 8), (300, 20, 11), (420, 16, 9)):
        flame(p, x, 144, h, w, rnd)
    barrel = box(24, 158, 38, 176)
    p.tone(barrel, WOOD[:4] if False else ['#1a1418', '#2c2228', '#3e3238', '#58484a'], lambda x, y: 0.8 - (x - 24) / 16, 0.3)
    p.fill(box(24, 162, 38, 162), NIGHT[1])
    p.fill(box(24, 171, 38, 171), NIGHT[1])
    outline(p, barrel)
    flame(p, 31, 158, 22, 14, rnd)
    puff(p, 60, 120, 16, rnd, SMOKE[1:4], lit=(0, 1), thin=0.6)
    drone(p, 400, 22)
    return p

