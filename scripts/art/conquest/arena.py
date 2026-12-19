"""The arena every intro shares, 480 x 180: the stands and their crowd, the front rail, the sand, the
Dictator's balcony and throne, his halo's beams and where they strike the sand."""
import math

from scene import SIDES, box, ell, poly, rgb, stroke

from .kit import CROWD, GOLD, INK, IVORY, LIGHT, NIGHT, PLUM, SAND, SILVER, SKIN, STONE, Z, outline, ring

IW, IH = 480, 180
CX = 240  # the throne's column
HALO = (CX, 20)  # where the beams leave his halo
RAIL = 97  # the top of the front rail; the sand starts at SANDY
SANDY = 120
FOOT = 160  # where the beams strike the sand
EMPTY = '#ff00fe'  # where the stands are, when a realistic picture draws them itself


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
    """Light falling along a wedge: white along its heart, flat bands of gold beside it, a dithered fringe."""
    for (x, y), u in at.items():
        if u > 0.93:
            p.px(x, y, LIGHT[5] if u > 0.975 else LIGHT[4])
        elif u > 0.78:
            p.px(x, y, LIGHT[3])
        elif u > 0.58 and (x + y) % 3:
            p.px(x, y, LIGHT[2])
        elif u > 0.45 and (x + 2 * y) % 5 == 0:
            p.px(x, y, LIGHT[2])


def landing(p, cx, y, r, rnd):
    """Where the light strikes the sand: a hot flat core, its ring, scorch rays, thrown sparks and dust."""
    for k in range(24):  # scorch rays
        a = math.pi * k / 12 + rnd.uniform(-0.1, 0.1)
        p.line([(round(cx + math.cos(a) * r * 0.9), round(y + math.sin(a) * r * 0.27)),
                (round(cx + math.cos(a) * r * rnd.uniform(1.35, 1.6)), round(y + math.sin(a) * r * 0.46))], SAND[1])
    for dx in (-r - 6, r + 1):  # dust kicked up on both sides, in puffs
        for k in range(3):
            ox, oy = dx + rnd.randint(-2, 3), -k * 3
            p.fill(ell(cx + ox - 4 + k, y + oy - 6, cx + ox + 5 - k, y + oy), SAND[3 + (k > 0)])
            p.px(cx + ox + 1, y + oy - 5, SAND[5])
    p.fill(ell(cx - r * 0.72, y - 4, cx + r * 0.72, y + 4), LIGHT[3])
    p.fill(ell(cx - r * 0.48, y - 2, cx + r * 0.48, y + 2), LIGHT[4])
    p.line([(round(cx - r * 0.3), y), (round(cx + r * 0.3), y)], LIGHT[5])
    ring(p, cx, y, r, 3.6, LIGHT[2:], flat=0.28)
    for _ in range(22):  # sparks
        a = rnd.uniform(math.pi * 1.05, math.pi * 1.95)
        d = rnd.uniform(r * 0.6, r * 1.35)
        p.px(round(cx + math.cos(a) * d), round(y + math.sin(a) * d * 0.5), LIGHT[5 if rnd.random() < 0.6 else 4])


def seat(p, cx, top, halo=LIGHT[1:]):
    """His throne's back: plum in a gold rim, its finials, the halo's ring of light (`halo`, a ramp)
    round where his head is. Returns its mask."""
    back = poly((cx - 21, top + 40), (cx - 21, top + 5), (cx - 12, top - 4), (cx + 11, top - 4), (cx + 20, top + 5), (cx + 20, top + 40))
    p.tone(back, PLUM, lambda x, y: 1 - abs(x - cx) / 22, 0.5)
    outline(p, back)
    ring(p, cx - 0.5, top + 12, 20, 4.0, halo, nodes=8)
    rim = {q for q in back if any((q[0] + dx, q[1] + dy) not in back for dx, dy in SIDES)}
    p.pxs(rim, GOLD[1])
    p.pxs([q for q in back if q not in rim and any((q[0] + dx, q[1] + dy) in rim for dx, dy in SIDES)], GOLD[2])
    p.pxs([(x, y) for x, y in rim if y < top + 2], GOLD[3])
    for fx in (cx - 21, cx + 20):  # finials
        p.fill(box(fx - 1, top - 3, fx + 1, top + 1), GOLD[2])
        p.pxs([(fx, top - 4), (fx, top - 3), (fx, top - 2)], GOLD[3])
        p.px(fx, top - 5, halo[-2])
    return back


def king(p, cx, top):
    """Him on the throne, from the sheet, facing us. Returns his shoulders' mask."""
    # Him, from the sheet: the collar's wings, his ivory plate and pauldrons, the bald head and beard.
    wing = poly((cx - 15, top + 34), (cx - 17, top + 10), (cx - 15, top + 5), (cx - 11, top + 12), (cx - 7, top + 22), (cx - 6, top + 34))
    wings = wing | {(2 * cx - 1 - x, y) for x, y in wing}
    p.tone(wings, IVORY, lambda x, y: 0.85 - abs(x - cx) / 40 - (y - top) / 70, 0.3)
    p.pxs([q for q in wings if any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)], GOLD[2])
    p.pxs([(cx - 16, top + 7), (cx + 15, top + 7)], GOLD[3])
    body = poly((cx - 19, top + 39), (cx - 17, top + 29), (cx - 7, top + 26), (cx + 6, top + 26), (cx + 16, top + 29), (cx + 18, top + 39))
    p.tone(body, IVORY, lambda x, y: 0.95 - abs(x - cx + 4) / 26 - (y - top - 26) / 30, 0.35)
    for y in (top + 31, top + 35):  # the pauldrons' lames and the plate's gold trims
        p.pxs([(x, y + abs(x - cx) // 8) for x in range(cx - 18, cx + 18) if (x, y + abs(x - cx) // 8) in body], GOLD[2])
    p.fill(box(cx - 1, top + 28, cx, top + 39), IVORY[5])
    ring(p, cx - 0.5, top + 33, 2.2, 1.6, GOLD[2:])
    p.pxs([(cx - 1, top + 33), (cx, top + 33)], LIGHT[4])
    head = ell(cx - 6, top + 5, cx + 5, top + 21)
    p.tone(head, SKIN, lambda x, y: 1.05 - math.hypot((x - cx + 2) / 8, (y - top - 9) / 13), 0.4)
    beard = poly((cx - 6, top + 15), (cx - 3, top + 14), (cx + 2, top + 14), (cx + 5, top + 15), (cx + 4, top + 22), (cx + 1, top + 26),
                 (cx - 2, top + 26), (cx - 5, top + 22))
    p.tone(beard, SILVER, lambda x, y: 0.95 - abs(x - cx + 2) / 12 - (y - top - 14) / 30, 0.3)
    p.pxs([(x, y) for x, y in beard if (x - cx) % 2 == 0 and y > top + 18], SILVER[2])
    outline(p, head | beard, keep=body | wings)
    p.pxs([(cx - 6, top + 9), (cx - 6, top + 10), (cx + 5, top + 9), (cx + 5, top + 10)], SILVER[3])  # the hair over the ears
    p.pxs([(cx - 4, top + 11), (cx - 3, top + 11), (cx + 2, top + 11), (cx + 3, top + 11)], SILVER[4])  # brows
    p.pxs([(cx - 3, top + 12), (cx + 2, top + 12)], LIGHT[3])  # the gold in his eyes
    p.pxs([(cx - 4, top + 12), (cx + 3, top + 12)], SKIN[1])
    p.pxs([(cx - 1, top + 13), (cx - 1, top + 14)], SKIN[4])  # the nose
    p.pxs([(cx - 2, top + 15), (cx - 1, top + 15), (cx, top + 15)], SKIN[1])
    p.pxs([(cx - 3, top + 17), (cx + 2, top + 17)], SKIN[0])  # the smile's corners
    p.pxs([(cx - 2, top + 18), (cx - 1, top + 18), (cx, top + 18), (cx + 1, top + 18)], SKIN[1])
    return body


def rests(p, cx, top, keep):
    """The throne's gilt armrests and its foot, inked but against `keep`."""
    for ax in (cx - 23, cx + 19):  # armrests
        p.fill(box(ax, top + 29, ax + 4, top + 40), GOLD[2])
        p.fill(box(ax, top + 29, ax + 4, top + 29), GOLD[3])
        p.fill(box(ax, top + 30, ax, top + 40), GOLD[1])
        outline(p, box(ax, top + 29, ax + 4, top + 40), keep=keep)
    p.fill(box(cx - 23, top + 41, cx + 23, top + 41), GOLD[2])
    p.fill(box(cx - 23, top + 42, cx + 23, top + 42), GOLD[0])


def throne(p, cx, top):
    """The Dictator, small, high on his throne: the sheet's figure, its halo the teleporter itself."""
    back = seat(p, cx, top)
    rests(p, cx, top, back | king(p, cx, top))


def spectator(p, x, y, s, lit, haze, rnd):
    """One of the crowd at scale s (1 = a near row), head at (x, y): a head of skin and hair over
    shoulders in plum or night, lit by the beams nearby (`lit` 0..1), sunk in the haze of the far
    stands (`haze` 0..1). Some cheer, an arm up."""
    shade = max(0.0, min(1.0, 0.35 + lit * 0.8 - haze * 0.6))
    cloth = CROWD[min(3, int(shade * 3.4))]
    skin = SKIN[min(4, int(1 + shade * 3.6))]
    hw, hh = max(1, round(2.6 * s)), max(1, round(1.6 * s))
    shoulders = ell(x - hw * 1.7, y + hh * 0.9, x + hw * 1.7, y + hh * 3.6)
    head = ell(x - hw * 0.7, y - hh, x + hw * 0.7, y + hh) if s > 0.9 else box(x - 1, y - 1, x, y)
    if s > 1.2 and rnd.random() < 0.12 + lit * 0.35:  # an arm up, cheering
        side = rnd.choice((-1, 1))
        arm = stroke([(x + side * hw, y + hh * 1.6), (x + side * (hw + 2), y - hh * 1.2), (x + side * (hw + 1), y - hh * 2.6)], max(1, round(s)))
        p.fill(arm, cloth)
        p.fill(box(x + side * (hw + 1), round(y - hh * 2.9), x + side * (hw + 1), round(y - hh * 2.4)), skin)
    p.fill(shoulders, cloth)
    if s > 1.2:  # the lit side of the shoulders, and a collar
        p.pxs([(a, b) for a, b in shoulders if (a, b - 1) not in shoulders and a > x], CROWD[min(3, CROWD.index(cloth) + 1)])
        outline(p, shoulders, NIGHT[1])
    p.fill(head, skin)
    if s > 0.9:
        hair = [(a, b) for a, b in head if b <= y - hh + max(1, round(s * 0.8))]
        p.pxs(hair, (NIGHT[2], SKIN[0], SILVER[1], GOLD[1])[rnd.randrange(4)])
        p.pxs([(a, b) for a, b in head if a <= x - hw * 0.4 and (a, b) not in hair], SKIN[max(0, SKIN.index(skin) - 1)])
        if s > 1.4:
            outline(p, head, NIGHT[1], keep=shoulders)


def crowd(p, rnd, lit_at, glow=0.0):
    """The stands: tiers rising from the rail, the crowd on each, small and hazy at the top, big near
    the rail, every head and pair of shoulders its own; `glow` lights them all that much."""
    rows, y, s = [], 15.0, 0.55
    while y < RAIL - 6:
        rows.append((round(y), s))
        s *= 1.1
        y += 5.0 * s
    for k, (y, s) in enumerate(rows):
        haze = 1 - k / (len(rows) - 1)
        step = 5.4 * s
        ledge = round(y + 3.6 * s * 1.6)
        p.fill(box(0, ledge, IW, ledge + max(1, round(s))), STONE[1 + (haze < 0.5)])
        p.fill(box(0, ledge, IW, ledge), STONE[2 + (haze < 0.5)])
        x = rnd.uniform(0, step)
        while x < IW + step:
            if rnd.random() > 0.1:
                near = max(glow, max((lit_at.get((round(x) + dx, y), 0) for dx in (-12, 0, 12)), default=0))
                spectator(p, round(x + rnd.uniform(-0.8, 0.8) * s), y + rnd.randint(-1, 0), s, near, haze, rnd)
            x += step * rnd.uniform(0.85, 1.15)


def arena(p, rnd, feet, banners=(144, 320), sitter=throne, glow=0.0, beams_drawn=True, stands=True):
    """The arena every intro shares, its beams falling to `feet`, [(x, width at the foot)] (none: a
    dark arena), `sitter` drawing the Dictator on his throne, `glow` a light on all the crowd.
    `beams_drawn` False leaves the beams to a realistic picture's light (realism.py), the crowd
    still lit by them; `stands` False leaves the stands and their crowd empty, in EMPTY, for
    arena_hd.py to fill at full size."""
    every = box(0, 0, IW - 1, IH - 1)
    beams = [wedge(HALO, (x, FOOT), 7, w) for x, w in feet]
    if stands:
        p.tone(every, NIGHT, lambda x, y: 0.9 - y / 140, 0.6)
        lit_at = {}
        for at in beams:
            for q, u in at.items():
                lit_at[q] = max(lit_at.get(q, 0), u)
        crowd(p, rnd, lit_at, glow)
    else:  # left to a realistic picture's crowd at full size (arena_hd.py), where this colour shows
        p.fill(every, EMPTY)
    # The front rail: a gilt cap on turned balusters, a plinth of bevelled panels, banners over it.
    p.fill(box(0, RAIL, IW, SANDY - 1), STONE[0])
    for x in range(1, IW, 7):
        p.fill(box(x, RAIL + 4, x + 2, RAIL + 12), STONE[3])
        p.pxs([(x - 1, RAIL + 7), (x + 3, RAIL + 7), (x - 1, RAIL + 8), (x + 3, RAIL + 8)], STONE[2])  # the turned bulge
        p.pxs([(x, RAIL + 4), (x, RAIL + 5)], NIGHT[4])
        p.fill(box(x + 2, RAIL + 9, x + 2, RAIL + 12), STONE[1])
    p.fill(box(0, RAIL, IW, RAIL), GOLD[3])
    p.fill(box(0, RAIL + 1, IW, RAIL + 2), GOLD[2])
    p.fill(box(0, RAIL + 3, IW, RAIL + 3), GOLD[0])
    p.fill(box(0, RAIL + 13, IW, RAIL + 13), GOLD[1])
    for x in range(4, IW, 24):
        p.fill(box(x, RAIL + 15, x + 18, SANDY - 3), STONE[1])
        p.line([(x, RAIL + 15), (x + 18, RAIL + 15)], STONE[2])
        p.line([(x, RAIL + 15), (x, SANDY - 3)], STONE[2])
        p.line([(x, SANDY - 3), (x + 18, SANDY - 3)], NIGHT[0])
        p.pxs([(x + 9, RAIL + 18), (x + 8, RAIL + 18), (x + 9, RAIL + 19)], GOLD[1])
    for bx in banners:
        flag = box(bx, RAIL, bx + 12, SANDY + 1) - {(bx + i, SANDY + 1 - abs(i - 6) // 2) for i in range(13)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - RAIL) / 30 - ((x - bx) % 4 == 0) * 0.25, 0.3)
        p.fill(box(bx, RAIL + 1, bx + 12, RAIL + 2), GOLD[2])
        ring(p, bx + 6, RAIL + 11, 3.4, 2.0, GOLD[2:])
        p.px(bx + 6, RAIL + 11, GOLD[3])
        outline(p, flag)
    # The sand: brighter round where the beams fall, ripples raked across it.
    sand = box(0, SANDY, IW, IH)
    near = lambda x, y: max(0.0, 0.55 - min(math.hypot(x - fx, (y - FOOT) * 2.5) for fx, w in feet) / 110) if feet else 0.0
    p.tone(sand, SAND, lambda x, y: 0.05 + (y - SANDY) / 240 + near(x, y), 0.45)
    down = {rgb(c): SAND[max(0, i - 1)] for i, c in enumerate(SAND)}
    for x, y in sand:
        if (y * 7 + round(math.sin(x * 0.07 + y) * 3)) % 11 == 0 and x % 5 and p.a[x, y] in down:
            p.px(x, y, down[p.a[x, y]])
    p.fill(box(0, SANDY, IW, SANDY), INK)
    p.fill(box(0, SANDY + 1, IW, SANDY + 2), SAND[0])  # the rail's shadow on the sand
    # His balcony high over the crowd, his banners hanging from it.
    for bx in (CX - 60, CX + 46):
        flag = box(bx, 55, bx + 13, 87) - {(bx + i, 87 - abs(i - 6) // 2) for i in range(14)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - 55) / 60 - ((x - bx) % 4 == 1) * 0.2, 0.4)
        outline(p, flag)
        ring(p, bx + 6.5, 69, 4.6, 2.4, GOLD[2:])
        p.px(bx + 6, 69, GOLD[3])
    bal = box(CX - 52, 46, CX + 51, 57)
    p.fill(bal, PLUM[0])
    for x in range(CX - 51, CX + 51, 5):
        p.fill(box(x, 49, x + 1, 54), IVORY[3])
        p.px(x, 49, IVORY[5])
        p.pxs([(x - 1, 51), (x + 2, 51)], IVORY[2])
        p.pxs([(x + 1, 53), (x + 1, 54)], IVORY[1])
    p.fill(box(CX - 52, 46, CX + 51, 46), GOLD[3])
    p.fill(box(CX - 52, 47, CX + 51, 48), GOLD[1])
    p.fill(box(CX - 52, 55, CX + 51, 57), IVORY[2])
    p.fill(box(CX - 52, 55, CX + 51, 55), IVORY[4])
    outline(p, bal)
    for at in beams if beams_drawn else ():
        beam(p, at)
    sitter(p, CX, 6)
    return beams
