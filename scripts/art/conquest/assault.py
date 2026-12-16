"""The briefing of an attack on a rival faction (capture the flag): an assault at sundown. Our
soldiers break out of the trench where our banner stands and charge up the slope; on the crest the
rival's fort answers with tracers from its slits, and from its tower flies their flag, the one to
seize. The low sun behind us lights the fort's face; a shell bursts on the slope and the Dictator's
drone films it all."""
import math
import random

from scene import Scene, box, ell, poly

from .brief_kit import (IH, IW, OURS, SMOKE, STEEL, THEIRS, blast, column, drone, fbm, flag, flame, hedgehog, muzzle, ridge,
                        sandbags, sky, soldier, tip, tracer, trooper)
from .kit import INK, LIGHT, NIGHT, outline

DUSK = ['#1a1030', '#2a1640', '#43204a', '#66294c', '#8e3646', '#bc4e3e', '#e2763c', '#f6a95a']
FAR = ['#2a1838', '#3a2042', '#4c2a48', '#62344c']
EARTH = ['#120c12', '#22161a', '#36221e', '#4e3224', '#6c462c', '#92623a']
CONCRETE = ['#140f18', '#261c26', '#3a2e36', '#544440', '#76604e', '#9c8262', '#c4a67a']
SUN = (64, 84)


def slope(x):
    """The ground's top at column x: a long rise from our trench to the fort's crest."""
    return 156 - 0.25 * x + 8 * fbm(x / 40, 0.3, 7) if x < 290 else 84 + 6 * fbm(x / 30, 0.3, 7)


def fort(p, rnd):
    """The rival's fort on the crest: a concrete wall with crenels and gun slits, a squat tower at its
    middle, lit warm from the left by the low sun."""
    lit = lambda x, y: 0.75 - (x - 300) / 420 - (y - 50) / 160
    # Two of theirs on the wall walk, firing down over the crenels (the wall hides their legs).
    guns = []
    for x in (330, 446):
        body = trooper(p, 'aim_r', x - 14, 50, 26, soldier(THEIRS), flip=True, rim=LIGHT[3], side=(-1, 0))
        guns.append(tip(body, -1, (0.1, 0.4)))
    wall = box(296, 66, 474, 96)
    for x in range(296, 475, 14):  # the crenels
        wall |= box(x, 60, x + 7, 66)
    tower = box(376, 34, 424, 96) | box(372, 30, 428, 36)
    for x in range(372, 429, 9):
        tower |= box(x, 25, x + 4, 30)
    p.tone(wall, CONCRETE, lit, 0.5)
    p.tone(tower, CONCRETE, lambda x, y: lit(x, y) + 0.12, 0.5)
    for x in range(296, 475, 14):  # the crenels' lit tops and left faces
        p.fill(box(x, 60, x + 7, 60), CONCRETE[5])
        p.fill(box(x, 61, x, 65), CONCRETE[4])
    p.fill(box(296, 67, 474, 67), CONCRETE[1])  # the wall walk's shadow line
    for y in (76, 86):  # concrete pours
        p.pxs([(x, y) for x in range(297, 474) if x % 23 and (x, y) not in tower], CONCRETE[2])
    p.fill(box(372, 30, 428, 30), CONCRETE[6])
    p.fill(box(372, 31, 372, 36), CONCRETE[5])
    p.fill(box(376, 37, 376, 96), CONCRETE[5])
    p.fill(box(423, 37, 424, 96), CONCRETE[1])
    outline(p, wall | tower)
    slits = [(318, 78), (346, 78), (392, 50), (408, 50), (446, 78)]
    for x, y in slits:
        p.fill(box(x, y, x + 6, y + 2), INK)
        p.fill(box(x, y + 3, x + 6, y + 3), CONCRETE[4])
    for x in range(296, 475, 3):  # razor wire along the foot of the wall
        p.px(x, 95 - (x % 6 == 0), NIGHT[4] if x % 2 else CONCRETE[5])
    # A strip of their colour hangs down each side of the gate (the tower's face).
    for x0 in (380, 414):
        drape = box(x0, 40, x0 + 6, 74) - {(x0 + i, 74 - (i % 3 == 1) * 2) for i in range(7)} - {(x0 + i, 73) for i in (1, 4)}
        p.tone(drape, THEIRS, lambda x, y: 0.85 - (y - 40) / 50 - (x - x0 == 6) * 0.3, 0.4)
        p.pxs([(x0 + 3, y) for y in (46, 47, 48, 52, 53, 54)], THEIRS[4])
        outline(p, drape)
    gate = box(394, 74, 406, 96)
    p.fill(gate, NIGHT[1])
    p.fill(box(394, 74, 406, 74), CONCRETE[1])
    p.pxs([(x, y) for x, y in gate if (x - 394) % 4 == 0], NIGHT[2])
    return slits, guns


def boulder(p, pts, lx=-1):
    """A rock of the slope, lit by the low sun on its left faces."""
    m = poly(*pts)
    x0, x1 = min(x for x, y in pts), max(x for x, y in pts)
    y0, y1 = min(y for x, y in pts), max(y for x, y in pts)
    p.tone(m, EARTH, lambda x, y: 0.95 - (x - x0) / max(1, x1 - x0) * 0.6 - (y - y0) / max(1, y1 - y0) * 0.45 + 0.15 * fbm(x / 4, y / 4, 4), 0.5)
    p.pxs([(x, y) for x, y in m if (x, y - 1) not in m], EARTH[5])
    outline(p, m)
    return m


def burning(p, rnd, x, y):
    """A shell hole still burning: scorched rim, low flames, smoke leaning off."""
    p.fill(ell(x - 14, y - 4, x + 14, y + 4), EARTH[0])
    p.fill(ell(x - 10, y - 2, x + 10, y + 3), NIGHT[0])
    p.pxs([(x + i, y - 4 - (abs(i) < 8)) for i in range(-12, 13, 3)], EARTH[4])
    column(p, x + 2, y - 10, 60, rnd, SMOKE[1:], drift=-0.5, thin=0.85)
    for dx, h, w in ((-6, 10, 6), (0, 15, 7), (6, 9, 5)):
        flame(p, x + dx, y, h, w, rnd)


def intro_assault():
    rnd = random.Random(11)
    p = Scene(IW, IH)
    sky(p, DUSK, 0, 104)
    # The sun low behind us, half sunk behind the far range.
    sx, sy = SUN
    for k, (r, c) in enumerate(((30, DUSK[6]), (20, DUSK[7]), (11, LIGHT[3]))):
        p.glow(sx, sy, r, c, 0.75 if k else 0.5)
    p.fill(ell(sx - 7, sy - 7, sx + 7, sy + 7), LIGHT[4])
    p.fill(ell(sx - 5, sy - 5, sx + 4, sy + 4), LIGHT[5])
    for y in (sy - 2, sy + 3):  # bands of haze across the sun
        p.fill(box(sx - 9, y, sx + 9, y), DUSK[6])
    # Thin clouds lit from below.
    for cx, cy, w in ((150, 30, 70), (300, 18, 110), (440, 44, 60), (40, 52, 50)):
        for k in range(3):
            y = cy + k * 2
            x0 = cx - w // 2 + k * 6
            p.fill(box(x0, y, x0 + w - k * 14, y), DUSK[3 + k])
    ridge(p, 104, 26, 70, 3, FAR, lambda x, y: 0.15 + max(0, 1 - abs(x - sx) / 160) * 0.7, rough=0.3, sharp=True)
    ridge(p, 112, 14, 40, 5, FAR[:3], lambda x, y: 0.4 + max(0, 1 - abs(x - sx) / 120) * 0.6, rough=0.3)
    slits, guns = fort(p, rnd)
    # Their flag on the tower, flying back towards us: the one to seize, the sun on it.
    flag(p, 400, 26, 26, THEIRS, w=40, wave=1.2, side=-1, phase=0.8)
    p.glow(400, 2, 9, LIGHT[2], 0.25)
    # The ground: the crest the fort stands on, and the long slope up to it.
    top = [round(slope(x)) for x in range(IW)]
    ground = {(x, y) for x in range(IW) for y in range(top[x], IH)}
    sunny = lambda x, y: max(0.0, 1 - math.hypot(x - sx, (y - sy) * 2) / 260)
    p.tone(ground, EARTH, lambda x, y: 0.42 - (y - top[x]) / 200 + sunny(x, y) * 0.6 + 0.2 * fbm(x / 7, y / 5, 9), 0.6)
    p.pxs([(x, top[x]) for x in range(IW)], EARTH[4])
    p.pxs([(x, top[x]) for x in range(0, 260) if fbm(x / 6, 1, 2) > 0.1], EARTH[5])
    for _ in range(70):  # stones, lit from the left
        x = rnd.randrange(IW)
        y = rnd.randint(top[x] + 3, IH - 1)
        if (x, y) in ground:
            p.pxs([(x, y), (x + 1, y)], EARTH[1])
            p.px(x, y - 1, EARTH[4])
    for cx, cy, r in ((216, 132, 11), (106, 158, 9), (318, 106, 8), (420, 104, 10)):  # craters
        rim = ell(cx - r, cy - r * 0.35, cx + r, cy + r * 0.35)
        pit = ell(cx - r + 2, cy - r * 0.35 + 1, cx + r - 2, cy + r * 0.35)
        p.fill(rim, EARTH[4])
        p.fill(pit, EARTH[0])
        p.pxs([q for q in pit if q[1] > cy], EARTH[1])
    for k in range(9):  # their wire, on posts down the flank of the crest
        x0, y0 = 300 + k * 20, 122 + k * 5
        p.line([(x0, y0), (x0, y0 - 8)], EARTH[0])
        p.line([(x0 - 1, y0), (x0 - 1, y0 - 8)], EARTH[4])
        p.px(x0, y0 - 9, EARTH[5])
        if k < 8:
            for d in (2, 5):
                p.pxs([(x0 + i, y0 - 8 + d + round(i / 4) + (i % 3 == 0)) for i in range(1, 20, 1) if i % 2 == 0], STEEL[2])
    hedgehog(p, 268, 118, 0.9)
    hedgehog(p, 336, 104, 0.7)
    hedgehog(p, 452, 102, 0.6)
    # The fort fires: tracers in their colour from the slits down the slope.
    for (x, y), (tx, ty), at in zip(slits[:2] + guns, ((150, 120), (210, 120), (170, 100), (250, 96)),
                                    ((0.15, 0.4), (0.35, 0.6), (0.2, 0.45), (0.5, 0.75))):
        muzzle(p, x, y + 1, -1)
        tracer(p, (x - 3, y + 1), (tx, ty), THEIRS[3], THEIRS[4], at)
    # A shell bursts between the lines; smoke drifts off the slope.
    column(p, 336, 100, 46, rnd, SMOKE[2:], drift=-0.6, thin=0.8)
    blast(p, 262, 108, 9, rnd)
    # Our trench, our banner standing in it.
    sandbags(p, -4, 66, 148, 4, ['#2c2018', '#4c3828', '#6e5436', '#94744a', '#b8955c'])
    flag(p, 30, 151, 64, OURS, w=40, wave=1.0, side=1, phase=2.2)
    # Our soldiers charge up the slope, the sun on their backs.
    kinds = soldier(OURS)
    rim = LIGHT[3]
    for ref, x, foot, h, shot in (('chaser2', 74, 150, 40, None), ('chaser1', 128, 150, 50, (318, 80)), ('chaser2', 198, 128, 34, (392, 52))):
        body = trooper(p, ref, x, foot - h, h, kinds, rim=rim, side=(-1, 0))
        if shot:
            mx, my = tip(body)
            muzzle(p, mx + 1, my)
            tracer(p, (mx + 4, my), shot, LIGHT[3], LIGHT[5], (0.3, 0.55))
    burning(p, rnd, 352, 150)
    boulder(p, [(404, 180), (410, 160), (424, 150), (446, 148), (462, 156), (472, 180)])
    boulder(p, [(462, 180), (468, 166), (480, 160), (480, 180)])
    boulder(p, [(286, 180), (292, 170), (304, 168), (312, 180)])
    drone(p, 236, 30)
    return p

