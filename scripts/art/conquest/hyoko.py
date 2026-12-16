"""The Hyōkō intro: the clan taken from its ruined chapel. A broken arch came with them, and they keep
to it as they did at home: one crouched on its fallen block, an archer on its pillar drawing on the
throne, a swordsman come forward with his blade drawn. Laid out at 320 x 120 (Z() scales it)."""
import math
import random

from scene import SIDES, Scene, box, ell, poly, stroke

from .arena import CX, HALO, IH, IW, SANDY, arena, landing
from .kit import (ANY, GOLD, ICE, INK, IVORY, LIGHT, NIGHT, SKIN, SLATE, Z, cast, outline, plates, rimlight, z)

SUIT = [NIGHT[1]] + SLATE[1:] + [ICE[2]]
ICE_TRIM = (INK, ICE[1], ICE[0], ICE[4])


def hyoko():
    """How a ninja's capture is inked: a slate suit, light enough for his forms to read, his plates,
    sash and lacing in the clan's ice, the blade alight."""
    return [
        (lambda r, g, b, u, v: b > 150 and g > 140 and b > r + 25, ICE[2:] + [LIGHT[5]], 0.45, 0.95),
        (lambda r, g, b, u, v: v < 0.2 and r > 90 and r > g * 1.1 and r > b * 1.25, SKIN[1:], 0.15, 0.6),
        (lambda r, g, b, u, v: r > 40 and r > g * 1.25, ICE[2:], 0.04, 0.3),
        (lambda r, g, b, u, v: max(r, g, b) > 75, ICE[1:], 0.12, 0.5),
        (ANY, SUIT, 0.03, 0.27),
    ]


def ninja(p, ref, x, y, h, flip=False, beam=1, clip=None):
    """A ninja traced from his capture, its shadows lifted (lift.py, beside the captures) so his forms
    read: lit gold on top and on the side of the beam (`beam` 1 on his right), ice on the other side."""
    body = p.figure('conquest-art/' + ref + '_lift', x, y, h, hyoko(), flip=flip, rim=LIGHT[4], side=(0, -1), stable=True, o=INK, clip=clip)
    low = {q for q in body if q[1] > y + h * 0.12}
    rimlight(p, low, ICE[3], (-beam, 0))
    rimlight(p, low, LIGHT[3], (beam, 0))
    return body


def planted(p, body, cut, ground, legs, beam=1):
    """Legs planted on the sand under a ninja traced down to row `cut` only: the capture's are drawn
    in mid-step, toes down, and he would float. `legs` are (hip, knee, ankle) points; each gets a
    thigh, a shin under an ice-trimmed guard, a knee cop and a flat boot to `ground`. Returns the legs."""
    every = set()
    for hip, knee, ankle in legs:
        thigh, shin = stroke([hip, knee], 10), stroke([knee, ankle], 8)
        toe = beam  # he faces away from the beam: his toes, shin guards and knees point that way
        boot = poly((ankle[0] - 4, ankle[1] - 2), (ankle[0] + 4, ankle[1] - 2), (ankle[0] + 4 + max(0, toe) * 6, ground),
                    (ankle[0] - 4 + min(0, toe) * 6, ground))
        leg = (thigh | shin | boot) - {(x, y) for x, y in thigh if y < cut}
        lit = lambda x, y: 0.5 - (y - cut) / 110 + beam * (x - knee[0]) / 16
        p.tone(thigh | shin, SUIT, lit, 0.3)
        p.tone(boot, SUIT[:4], lambda x, y: lit(x, y) - 0.2, 0.2)
        p.line([(ankle[0] - 4 + min(0, toe) * 6, ground), (ankle[0] + 4 + max(0, toe) * 6, ground)], SLATE[0])
        front = ankle[0] + 4 * toe
        p.line([(front, ankle[1] - 1), (front + 5 * toe, ground - 1)], SLATE[3])  # the boot's toe, lit on its top
        guard = poly((knee[0] - 4 + toe, knee[1] + 3), (knee[0] + 3 + toe, knee[1] + 3), (ankle[0] + 3 + toe, ankle[1] - 4),
                     (ankle[0] - 4 + toe, ankle[1] - 4))
        plates(p, [guard], lambda x: 0.55 + beam * (x - knee[0]) / 12, ramp=SLATE + [ICE[2]], trim=ICE_TRIM, spec=beam)
        cop = ell(knee[0] - 4 + toe, knee[1] - 3, knee[0] + 3 + toe, knee[1] + 3)
        p.tone(cop, ICE[1:], lambda x, y: 0.45 + beam * (x - knee[0]) / 8 - (y - knee[1]) / 8, 0.3)
        every |= leg | cop
    outline(p, every, keep=body)
    rimlight(p, every, LIGHT[3], (beam, 0), 3)
    rimlight(p, every, ICE[3], (-beam, 0), 3)
    return every


def armour(p, *lames, light=0.6, dark=False, spec=None):
    """A ninja's plate of shaped lames (layout points), lacquered in the clan's ice with a polished
    highlight, or dark slate trimmed with ice."""
    ramp = SLATE + [ICE[2]] if dark else ICE
    return plates(p, [poly(*Z(*m)) for m in lames], lambda x: light, ramp=ramp, trim=ICE_TRIM, spec=spec)


def hood(p, x0, x1, y, eyes):
    """The slit of a ninja's hood from x0 to x1 (layout) on row y: skin, the brow's shade over it,
    the eyes at `eyes` caught in ice."""
    x0, x1, y = z(x0), z(x1), z(y)
    p.line([(x0 - 1, y - 1), (x1 + 1, y - 1)], INK)
    p.line([(x0, y), (x1, y)], SKIN[2])
    p.line([(x0, y + 1), (x1, y + 1)], SKIN[3])
    p.line([(x0, y + 2), (x1, y + 2)], SKIN[1])
    for ex in eyes:
        ex = z(ex)
        p.pxs([(ex, y), (ex + 1, y)], INK)
        p.px(ex, y + 1, ICE[4])
        p.px(ex + 1, y + 1, ICE[3])


def sash(p, body, y, tail):
    """The clan's ice sash round a ninja's waist at row y (layout), clipped to his figure, folded,
    its knot's tail hanging along `tail`."""
    y = z(y)
    band = {q for q in body if y <= q[1] <= y + 3}
    for k, c in enumerate((ICE[4], ICE[3], ICE[2], ICE[1])):
        p.pxs([q for q in band if q[1] == y + k], c)
    p.pxs([(x, yy) for x, yy in band if (x + yy) % 5 == 0 and yy > y], ICE[1])  # its folds
    tail = Z(*tail)
    end = stroke(tail, 3)
    outline(p, end, keep=body)
    p.fill(end, ICE[2])
    p.line(tail, ICE[3])
    p.fill(ell(tail[0][0] - 2, tail[0][1] - 2, tail[0][0] + 2, tail[0][1] + 1), ICE[3])  # the knot


def mail(p, body, area):
    """The fine mail of a ninja's jerkin: a ring of slate on every other stitch inside `area`."""
    p.pxs([(x, y) for x, y in body & area if x % 2 == 0 and (y + x // 2) % 2 == 0], SLATE[3])
    p.pxs([(x, y) for x, y in body & area if x % 2 == 1 and (y + x // 2) % 2 == 0], SLATE[1])


def chapel(p, rnd):
    """What the light took with the clan: a broken gothic arch of their chapel, its pillars and a
    fallen block, pale stone lit gold from above, frost in its joints."""
    left = box(54, 52, 75, 159) | box(50, 148, 80, 159)
    right = box(168, 100, 186, 159) | box(164, 148, 190, 159)
    right -= {(168 + i, 100 + (i * 7) % 6) for i in range(19)} | {(168 + i, 101) for i in range(0, 19, 3)}
    # A pointed arch: two arcs, each struck from the other's springing, flattened; the right one
    # broken off just past the crown.
    arch, arc = set(), {}
    for side, sx in enumerate((186, 54)):
        for t in range(0, 91):
            a = math.radians(t * 0.66)
            for r in range(108, 134):
                for dr in (0, 0.5):
                    x = round(sx + ((r + dr) * math.cos(a)) * (1 if side else -1))
                    y = round(55.5 - (r + dr) * 0.47 * math.sin(a))
                    if (x <= 120) if not side else (120 <= x <= (132 if r < 121 else 138)):
                        arch.add((x, y))
                        arc[(x, y)] = r
    block = poly(*Z((56, 91), (101, 88), (105, 107), (53, 107)))
    stone = left | right | arch | block
    p.tone(stone, IVORY, lambda x, y: 0.95 - (y - 15) / 210 - abs(x - 123) / 270, 0.35)
    for (x, y), r in arc.items():  # the voussoirs' joints, the moulding of the inner face in shade
        if r in (108, 109, 110):
            p.px(x, y, IVORY[1] if r < 110 else IVORY[2])
        elif r == 118 and x % 2:
            p.px(x, y, IVORY[2])
        elif r == 119:
            p.px(x, y, IVORY[4])
        elif x % 13 == 0 and r < 132:
            p.px(x, y, IVORY[1])
    for k, y in enumerate(range(55, 158, 12)):  # courses of the pillars, their joints staggered
        p.line([(54, y), (75, y)], IVORY[1])
        p.line([(168, y + 3), (186, y + 3)], IVORY[1])
        p.line([(54, y + 1), (75, y + 1)], IVORY[4])
        for x0 in ((59, 69) if k % 2 else (64, 72)):
            p.line([(x0, y + 2), (x0, y + 11)], IVORY[2])
    for px0, y0 in ((54, 60), (168, 108)):  # a lancet groove down each pillar's face
        p.line([(px0 + 9, y0), (px0 + 9, 147)], IVORY[1])
        p.line([(px0 + 10, y0), (px0 + 10, 147)], IVORY[4])
    p.line([(51, 51), (78, 51)], IVORY[5])  # the capital
    p.line([(51, 52), (78, 52)], IVORY[2])
    p.line([(165, 147), (189, 147)], IVORY[4])  # the bases
    p.line([(47, 147), (83, 147)], IVORY[4])
    for a, b, c in (((87, 145), (120, 142), IVORY[2]), ((120, 142), (132, 151), IVORY[1]), ((96, 138), (99, 145), IVORY[1])):
        p.line([a, b], c)  # the fallen block's cracks, lit on their far lip
        p.line([(a[0], a[1] + 1), (b[0], b[1] + 1)], IVORY[4])
    for x, y in block:  # the block's top face lit, its front in shade
        if y < 138 + (x - 84) * -0.066 + 4:
            p.px(x, y, IVORY[4] if (x + y) % 3 else IVORY[3])
    for bx, by, tilt in ((142, 10, 1), (148, 30, -1), (151, 51, 1)):  # the missing stones, still adrift in the beam
        piece = poly((bx, by + tilt * 2), (bx + 12, by), (bx + 12 - tilt * 2, by + 9), (bx, by + 9 + tilt * 2))
        p.tone(piece, IVORY, lambda x, y: 0.9 - (y - by) / 12, 0.3)
        outline(p, piece)
        p.line([(bx + 1, by + max(0, tilt * 2)), (bx + 9, by)], LIGHT[4])
        p.line([(bx + 2, by + 6), (bx + 7, by + 5)], IVORY[1])
    for _ in range(110):  # frost in the joints, the clan's cold
        x, y = rnd.choice(sorted(stone))
        if (x, y - 1) not in stone or rnd.random() < 0.3:
            p.px(x, y, ICE[4] if (x, y - 1) not in stone else ICE[3])
    outline(p, stone)
    for x, y in stone:  # the beam's gold on the tops
        if (x, y - 1) not in stone:
            p.px(x, y, LIGHT[4])
    for _ in range(36):  # grit still falling with it
        x, y = rnd.randint(60, 187), rnd.randint(60, 127)
        if (x, y) not in stone:
            p.px(x, y, IVORY[3])
    return stone


def bow(p, x, y):
    """The yumi the archer draws, drawn again over the capture, too thin at this size: the long upper
    limb, the string to his cheek, the arrow laid on the throne, its head the clan's ice. (x, y) is
    the bow hand."""
    up, down, back = 29, 34, 24
    limb = [(round(x + 7 * math.sin(math.pi * t / (up + down))), y - up + t) for t in range(up + down + 1)]
    p.line([(x, y - up), (x - back, y), (x, y + down)], ICE[4])
    for lx, ly in limb:
        p.pxs([(lx - 1, ly), (lx + 2, ly)], INK)
        p.px(lx, ly, GOLD[2])
        p.px(lx + 1, ly, GOLD[1])
    p.pxs([(x, y - up - 1), (x, y + down + 1)], INK)
    p.fill(box(x, y - 3, x + 2, y + 3), ICE[3])  # the grip's wrap
    p.line([(x - back, y), (CX - 22, y)], IVORY[4])
    p.line([(x - back, y + 1), (CX - 22, y + 1)], IVORY[2])
    p.fill(poly((CX - 22, y - 2), (CX - 17, y), (CX - 22, y + 3)), ICE[4])
    p.fill(box(x - back, y - 2, x - back + 3, y - 1) | box(x - back, y + 2, x - back + 3, y + 3), ICE[2])  # the fletching


def crouching(p, ox, oy):
    """A ninja crouched on one knee, facing right, his blade lowered: drawn, as the capture is a blur
    at this size. (ox, oy) is the tip of his back foot on the ground. Slate suit lit by the beam on
    his right, ice on his left, a shaped ice pauldron, sash, forearm and shin guards. Laid out at
    2/3 of this size."""
    q = lambda dx, dy: (ox + z(dx), oy + z(dy))
    rear = stroke([q(15, -18), q(10, -6)], 9) | stroke([q(10, -4), q(3, -2)], 7) | poly(q(0, -5), q(5, -5), q(5, 0), q(0, 0))
    back_arm = stroke([q(17, -30), q(21, -22)], 5)
    torso = poly(q(13, -32), q(20, -36), q(28, -34), q(29, -27), q(25, -20), q(14, -19), q(11, -25))
    hips = poly(q(12, -23), q(24, -23), q(26, -17), q(13, -16))
    thigh = stroke([q(21, -19), q(30, -16)], 9)
    shin = stroke([q(30, -15), q(30, -3)], 8)
    foot = poly(q(27, -4), q(35, -4), q(38, 0), q(27, 0))
    head = ell(*q(25, -43), *q(33, -34))
    upper = stroke([q(26, -31), q(30, -24)], 7)
    fore = stroke([q(30, -23), q(36, -21)], 7)
    fist = ell(*q(35, -24), *q(39, -19))
    near = torso | hips | thigh | shin | foot | head | upper | fore | fist
    every = near | rear | back_arm
    lx = ox + z(40)
    shade = lambda base: (lambda x, y: base + 0.85 - (lx - x) / 68 - (y - oy + z(44)) / 180)
    p.tone(rear | back_arm, SUIT[:4], shade(-0.35), 0.3)
    p.tone(torso | hips | thigh | shin | upper | fore, SUIT, shade(0.0), 0.3)
    p.tone(head, SUIT, shade(0.15), 0.3)
    p.tone(foot | fist, SUIT[:4], shade(-0.1), 0.2)
    p.pxs([(x, y) for x, y in torso | thigh if (x * 2 + y) % 9 == 0], SLATE[1])  # the cloth's creases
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
    lay = lambda *m: tuple(((ox + z(dx)) / 1.5, (oy + z(dy)) / 1.5) for dx, dy in m)
    sash(p, (torso | hips) - arm, (oy - z(21)) / 1.5, lay((19, -18), (20, -12), (19, -7)))
    armour(p, lay((28, -14), (33, -14), (33, -5), (29, -5)), light=0.5, dark=True)
    armour(p, lay((31, -25), (36, -24), (36, -20), (32, -20)), light=0.4, spec=1)
    armour(p, lay((21, -35), (26, -37), (31, -34), (31, -30), (26, -31), (21, -32)),
           lay((22, -31), (31, -29), (30, -26), (23, -27)), light=0.45, spec=1)
    hood(p, (ox + z(29)) / 1.5, (ox + z(33)) / 1.5, (oy - z(39)) / 1.5, ((ox + z(30)) / 1.5, (ox + z(32)) / 1.5))
    return every


def low_blade(p, body):
    """The crouching one's katana, its point lowered to the stone before him, its edge alight, from
    his fist, his foremost point at mid height."""
    ys = sorted(y for x, y in body)
    mid = [q for q in body if abs(q[1] - (ys[0] + ys[-1]) // 2) <= 4]
    hx, hy = max(mid)
    root, tip = (hx + 1, hy + 3), (hx + 15, hy + 25)
    p.line([root, tip], INK, 5)
    p.line([root, tip], ICE[3], 3)
    p.line([(root[0] + 1, root[1]), (tip[0] + 1, tip[1])], LIGHT[5])
    p.glow(tip[0] - 4, tip[1] - 9, 10, ICE[2], 0.3)
    p.fill(box(hx - 2, hy + 1, hx + 3, hy + 2), GOLD[3])  # the tsuba
    p.pxs([(hx - 2, hy + 2), (hx + 3, hy + 2)], GOLD[1])
    p.pxs([(hx, hy - 1), (hx - 1, hy - 2), (hx - 2, hy - 3)], ICE[1])  # the grip's end above his fist


def intro_hyoko():
    p, rnd = Scene(IW, IH), random.Random(11)
    arena(p, rnd, ((124, 96), (394, 72)), banners=(224, 452))
    landing(p, 124, 160, 45, rnd)
    chapel(p, rnd)
    archer = ninja(p, 'ninja_bow', 164, 20, 81, flip=True)
    hand = max(q for q in archer if q[1] < 20 + 81 * 0.3)
    sash(p, archer & box(165, 50, 186, 58), 35, [(113, 38), (112, 44), (113, 49)])
    armour(p, ((111, 38), (120, 38), (120, 46), (112, 45)), light=0.45, dark=True)
    armour(p, ((110, 23), (115, 21), (118, 24), (117, 28), (111, 28)), ((111, 29), (117, 29), (116, 32), (112, 32)), light=0.6, spec=1)
    armour(p, ((113, 54), (117, 54), (117, 61), (114, 61)), light=0.4, dark=True)
    armour(p, ((121, 52), (125, 52), (125, 59), (122, 59)), light=0.5, dark=True)
    hood(p, 118, 122, 18, (119, 121))
    bow(p, hand[0] + 1, hand[1])
    crouch = crouching(p, 87, 133)
    low_blade(p, crouch)
    # The swordsman, standing in his circle of light.
    foot = 164
    landing(p, 394, foot - 2, 36, rnd)
    sword = ninja(p, 'ninja_katana', 316, 33, 132, beam=-1, clip=box(0, 0, IW, 122))
    sword |= planted(p, sword, 122, foot, (((387, 116), (381, 138), (382, 157)), ((397, 116), (399, 138), (403, 157))), beam=-1)
    mail(p, sword, box(*Z((254, 34))[0], *Z((266, 50))[0]))
    sash(p, sword, 53, [(268, 56), (270, 62), (269, 68)])
    armour(p, ((253, 57), (261, 57), (261, 69), (254, 67)), ((263, 57), (272, 57), (273, 68), (264, 69)), light=0.5, dark=True)
    armour(p, ((262, 33), (267, 31), (272, 34), (273, 38), (267, 37), (262, 36)),
           ((263, 37), (267, 38), (273, 39), (272, 42), (264, 41)), light=0.7, spec=-1)
    armour(p, ((250, 35), (255, 33), (256, 38), (251, 39)), light=0.4)
    armour(p, ((244, 47), (249, 46), (251, 50), (246, 51)), light=0.6, spec=-1)
    hood(p, 258, 263, 27, (259, 262))
    p.fill(ell(368, 75, 371, 80), GOLD[3])  # the tsuba between blade and grip
    p.pxs([(368, 79), (369, 80)], GOLD[1])
    bodies = archer | crouch | sword
    cast(p, sword, foot, *HALO, SANDY, skip=bodies)
    return p
