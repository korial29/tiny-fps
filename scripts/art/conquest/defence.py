"""The briefing of a counter-attack (capture the flag, defended): night on our line. We stand behind
our sandbags, our banner planted in the middle on its lit base, the flag the enemy wants back. Out
over the cratered ground their wave comes on under a falling flare, their banner carried at its
head, their tracers reaching for us; our defenders, dark against the flare, fire back."""
import math
import random

from scene import Scene, box, ell, poly

from .brief_kit import (FIRE, IH, IW, OURS, SMOKE, THEIRS, blast, column, drone, fbm, flag, flame, hedgehog, muzzle, puff,
                        ridge, sandbags, shadowed, sky, soldier, tip, tracer, trooper)
from .kit import GOLD, LIGHT, outline, rimlight, ring

NIGHTFALL = ['#080610', '#100a18', '#1a0e20', '#2a1226', '#3e182a', '#58202c', '#782c2c']
HILLS = ['#0c0810', '#160e16', '#22141a', '#30181c']
FIELD = ['#0e0a0e', '#1a1216', '#281a1a', '#3a241e', '#523224', '#6e442c']
BAGS = ['#120c0e', '#261a18', '#402a22', '#5e3e2c', '#845838']
FLARE = (318, 26)


def field(p, rnd):
    """No man's land under the flare: churned earth lit red near it, craters, stakes, burning hulks."""
    top = 104
    m = box(0, top, IW - 1, IH - 1)
    fx, fy = FLARE
    near = lambda x, y: max(0.0, 1 - math.hypot(x - fx, (y - top) * 3) / 300)
    p.tone(m, FIELD, lambda x, y: 0.12 + (y - top) / 140 + near(x, y) * 0.55 + 0.15 * fbm(x / 8, y / 4, 12), 0.6)
    for cx, cy, r in ((70, 118, 14), (180, 112, 9), (260, 126, 16), (400, 116, 12), (440, 134, 18), (120, 138, 16)):
        p.fill(ell(cx - r, cy - r * 0.3, cx + r, cy + r * 0.3), FIELD[0])
        p.pxs([(x, y) for x, y in ell(cx - r - 1, cy - r * 0.3 - 1, cx + r + 1, cy + r * 0.3) if y < cy - r * 0.25], FIELD[4])
    for k in range(14):  # broken stakes of old wire
        x = 8 + k * 34 + rnd.randint(-6, 6)
        y = 112 + rnd.randint(0, 20)
        p.line([(x, y), (x + rnd.choice((-1, 1)), y - 6 - rnd.randint(0, 4))], FIELD[1])
    for x, y in ((212, 106), (468, 110)):  # burning wrecks on the far ground
        p.fill(poly((x - 10, y + 2), (x - 6, y - 4), (x + 8, y - 5), (x + 12, y + 2)), HILLS[0])
        column(p, x, y - 6, 70, rnd, SMOKE[:4], drift=-0.4, thin=0.8)
        flame(p, x - 2, y - 2, 8, 5, rnd)
        flame(p, x + 4, y - 3, 6, 4, rnd)


def wave(p, rnd):
    """Their wave coming on from the right, small with distance, their banner at its head."""
    kinds = soldier(THEIRS)
    shots = []
    for ref, x, foot, h in (('chaser1', 376, 120, 22), ('chaser2', 414, 116, 18), ('chaser2', 340, 112, 15),
                            ('chaser1', 444, 126, 26), ('chaser2', 296, 116, 17), ('chaser1', 236, 110, 13),
                            ('chaser2', 456, 110, 14)):
        body = trooper(p, ref, x, foot - h, h, kinds, flip=True, rim=FIRE[3], side=(0, -1))
        shots.append(tip(body, -1))
    flag(p, 404, 116, 34, THEIRS, w=18, wave=1.0, side=1, phase=0.4)  # carried behind their front rank
    return shots


def intro_defence():
    rnd = random.Random(5)
    p = Scene(IW, IH)
    sky(p, NIGHTFALL, 0, 104)
    for _ in range(30):
        x, y = rnd.randrange(IW), rnd.randrange(60)
        p.px(x, y, NIGHTFALL[4])
    # The flare, falling under its little chute, washing the clouds and the ground red.
    fx, fy = FLARE
    p.glow(fx, fy, 40, NIGHTFALL[6], 0.4)
    p.glow(fx, fy, 22, FIRE[2], 0.6)
    p.glow(fx, fy, 9, FIRE[4], 0.9)
    p.fill(ell(fx - 2, fy - 2, fx + 2, fy + 2), FIRE[5])
    p.line([(fx, fy - 3), (fx - 4, fy - 9)], NIGHTFALL[6])
    p.line([(fx, fy - 3), (fx + 4, fy - 9)], NIGHTFALL[6])
    p.fill(poly((fx - 7, fy - 9), (fx, fy - 13), (fx + 7, fy - 9)), FIRE[1])
    p.line([(fx + 1, fy + 3), (fx - 30, fy - 30), (fx - 70, fy - 46)], NIGHTFALL[3])  # its smoke trail
    ridge(p, 100, 18, 60, 21, HILLS, lambda x, y: 0.25 + max(0, 1 - abs(x - fx) / 200) * 0.6, rough=0.2)
    field(p, rnd)
    shots = wave(p, rnd)
    # Their fire reaching for our line, our fire going out.
    for (x, y), (tx, ty), at in zip(shots, ((210, 150), (250, 142), (150, 146), (300, 150), (120, 136)),
                                    ((0.2, 0.45), (0.35, 0.6), (0.1, 0.3), (0.3, 0.55), (0.45, 0.7))):
        muzzle(p, x - 1, y, -1)
        tracer(p, (x - 3, y), (tx, ty), THEIRS[3], THEIRS[4], at)
    blast(p, 140, 120, 10, rnd)
    puff(p, 330, 132, 14, rnd, SMOKE[1:4], lit=(0, -1), thin=0.7)
    # Our line: sandbags right across, steel hedgehogs, our banner in the middle on its lit base.
    hedgehog(p, 52, 146, 1.1)
    hedgehog(p, 430, 148, 1.2)
    base = 170
    p.fill(ell(176, base - 26, 232, base - 16), GOLD[0])
    ring(p, 204, base - 21, 22, 3.0, LIGHT[1:5], flat=0.22)
    flag(p, 204, base - 21, 108, OURS, w=60, wave=1.1, side=-1, phase=2.6)
    # Our defenders, dark against the flare, from behind: only the sandbags' height hides them.
    dark = shadowed(OURS)
    guns = []
    for ref, x, y, h in (('aim_f', 84, 100, 70), ('aim_q', 256, 104, 66), ('aim_f', 360, 100, 72)):
        body = trooper(p, ref, x, y, h, dark, rim=FIRE[2], side=(0, -1))
        p.pxs([(a, b) for a, b in body if (a, b - 1) not in body and (a, b - 2) not in body], FIRE[3])
        rimlight(p, body, FIRE[1], (1, 0), 3)  # the flare's glow on their sides too (review, 2026-12-19)
        rimlight(p, body, FIRE[1], (-1, 0), 3)
        guns.append(body)
    bags = sandbags(p, -6, IW + 6, 142, 8, BAGS, w=14, hh=5)
    p.fill(box(0, 176, IW - 1, IH - 1), BAGS[0])
    p.pxs([(x, y) for x, y in bags if y < 148 and (x, y - 1) not in bags], FIRE[1])  # the flare on the top row
    for x0 in (30, 300):  # ammunition boxes on the parapet
        crate = box(x0, 136, x0 + 16, 145)
        p.tone(crate, BAGS[1:], lambda x, y: 0.8 - (y - 136) / 14, 0.3)
        p.fill(box(x0, 136, x0 + 16, 136), FIRE[1])
        p.fill(box(x0 + 6, 139, x0 + 10, 141), GOLD[1])
        outline(p, crate)
    for body, (tx, ty) in zip(guns, ((300, 110), (420, 108), (470, 118))):
        x0, x1 = min(x for x, y in body), max(x for x, y in body)
        y0 = min(y for x, y in body)
        mx, my = (x0 + x1) // 2 + 2, y0 + 20
        tracer(p, (mx, my), (tx, ty), LIGHT[3], LIGHT[5], (0.35, 0.6))
    drone(p, 120, 26)
    return p

