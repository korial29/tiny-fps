"""The assault briefing (capture the flag against a rival faction) at 960 x 360, rendered in light
like the intros (the user, 2026-12-20: every picture like intro-krigare and intro-terran, not the
480 drawing enlarged; field_hd.py). assault.py's composition, coordinates doubled: our soldiers
break out of the trench where our banner stands and charge up the slope; on the crest the rival's
fort answers with tracers from its slits, their flag flying from its tower, the one to seize.

One key light: the low sun behind us on the left. It lights the fort's face and the slope's faces
turned to it, puts a warm rim on our soldiers' backs and leaves their fronts in a cool shade; their
shadows run up the slope away from it; the dusk haze lies over the far ranges."""
import random

import numpy as np

from .actors import STILL, Act, Actor
from .brief_hd import finish
from .brief_kit import FIRE, OURS, THEIRS, fbm
from .field_hd import (blast, bloom, clouds, drone, flag, flame, muzzle, ridge, sky, smoke, steps, sun, terrain, tip, tracer,
                       troop)
from .lost_hd import noise, poly, ramp
from .field_hd import selout
from .realism import Picture, edge, grid, hexf, shadow

W, H = 960, 360
SUN = (128, 172)
SUN_L = np.array([1.0, 0.7, 0.42])  # the low sun's light
DUSK = ('#1a1030', '#2a1640', '#43204a', '#66294c', '#8e3646', '#bc4e3e', '#e2763c', '#f6a95a')
FAR = ('#22142e', '#2e1a3a', '#3e2242', '#563048', '#7a4450')
EARTH = ('#120c12', '#22161a', '#36221e', '#4e3224', '#6c462c', '#92623a', '#b88050')
CONCRETE = ('#140f18', '#261c26', '#3a2e36', '#544440', '#76604e', '#9c8262', '#c4a67a')
BAGS = ('#1a120e', '#2c2018', '#4c3828', '#6e5436', '#94744a', '#b8955c')
STEEL = ('#16161e', '#4a4c58', '#8a8c98', '#d0d2dc')
RIM = '#ffc890'  # the low sun on an edge


def slope(x):
    """The ground's top at column x (assault.py's profile, doubled): a long rise to the crest."""
    x2 = x / 2
    return 2 * (156 - 0.25 * x2 + 8 * fbm(x2 / 40, 0.3, 7) if x2 < 290 else 84 + 6 * fbm(x2 / 30, 0.3, 7))


def fort(c, fixed, rnd, act):
    """The rival's fort on the crest: a concrete wall with crenels and gun slits, a squat tower at
    its middle with their colours hanging down its face, the low sun warm on it from the left. Two
    of theirs on the wall walk fire down over the crenels (drawn first, the wall hides their legs)."""
    guns = []
    for gx, who in ((632, 'gunner'), (864, 'sentry')):
        m = troop(c, fixed, 'aim_r', gx, 98, 54, True, THEIRS, SUN, RIM, dark=0.1, kick=act.kick(who))
        guns.append(tip(m, -1, (0.1, 0.4)))
    y, x = grid(H, W)
    wall = (x >= 592) & (x < 948) & (y >= 132) & (y < 194)
    for cx in range(592, 948, 28):
        wall |= (x >= cx) & (x < cx + 14) & (y >= 120) & (y < 132)
    tower = ((x >= 752) & (x < 848) & (y >= 68) & (y < 194)) | ((x >= 744) & (x < 856) & (y >= 60) & (y < 72))
    for cx in range(744, 857, 18):
        tower |= (x >= cx) & (x < cx + 8) & (y >= 50) & (y < 60)
    g = noise(H, W, 80, rnd, 3)
    lam = np.clip(0.62 - (x - 592) / 900 - (y - 60) / 500 + 0.06 * g, 0, 1)
    c[wall] = (ramp(lam, CONCRETE) * (0.55 + 0.6 * SUN_L))[wall]
    c[tower] = (ramp(lam + 0.1, CONCRETE) * (0.55 + 0.6 * SUN_L))[tower]
    fixed[wall | tower] = -1
    for cx in range(592, 948, 28):  # the crenels' sunlit tops and left faces, their right in shade
        c[(x >= cx) & (x < cx + 14) & (y >= 120) & (y < 122) & ~tower] = hexf(CONCRETE[6])
        c[(x >= cx) & (x < cx + 2) & (y >= 122) & (y < 132) & ~tower] = hexf(CONCRETE[5])
        c[(x >= cx + 12) & (x < cx + 14) & (y >= 122) & (y < 132) & ~tower] = hexf(CONCRETE[1])
    c[(x >= 592) & (x < 948) & (y >= 132) & (y < 135) & ~tower] *= 0.45  # the wall walk's shadow
    for py in (152, 172):  # its concrete pours
        c[(y == py) & wall & ~tower & ((x % 46) > 2)] *= 0.72
    c[(y >= 60) & (y < 62) & (x >= 744) & (x < 856)] = hexf(CONCRETE[6])
    c[(x >= 752) & (x < 755) & (y >= 72) & (y < 194)] = hexf(CONCRETE[5])
    c[(x >= 844) & (x < 848) & (y >= 72) & (y < 194)] *= 0.55
    slits = [(636, 156), (692, 156), (784, 100), (816, 100), (892, 156)]
    for sx, sy in slits:  # dark, their sills lit
        c[sy:sy + 5, sx:sx + 13] = hexf('#06040a')
        c[sy + 5:sy + 7, sx - 1:sx + 14] = hexf(CONCRETE[5])
    gate = (x >= 788) & (x < 812) & (y >= 148) & (y < 194)
    c[gate] = hexf('#0c0a12')
    c[gate & ((x - 788) % 6 == 0)] = hexf('#1c1822')
    ring = selout(c, wall | tower, 0.3)
    fixed[ring] = -1
    theirs = np.array([hexf(q) for q in THEIRS])
    for x0 in (760, 828):  # their colours hanging down the tower's face, their sign on each
        u = (x - x0) / 12
        dr = (u >= 0) & (u < 1) & (y >= 80) & (y < 146 - 4 * (np.abs(np.sin(u * 7)) > 0.6))
        t = 0.8 - (y - 80) / 110 - 0.25 * (u > 0.75) + 0.1 * np.cos(u * 6)
        cv = np.abs(y - 92 - np.abs(u - 0.5) * 10)  # their chevron
        t = np.where((cv < 1.5) & (np.abs(u - 0.5) < 0.4), 0.99, t)
        idx = steps(t, THEIRS, y, x)
        fixed[dr] = idx[dr]
        c[dr] = theirs[idx[dr] - len(OURS)]
        ring = selout(c, dr, 0.3)
        fixed[ring] = -1
    for wx in range(592, 948, 3):  # razor wire along the wall's foot
        c[191 - (wx % 6 == 0) * 2, wx] = hexf(STEEL[3]) if wx % 2 else hexf(STEEL[1])
    return slits, guns


def hedgehog(c, x0, foot, s):
    """A steel anti-tank hedgehog: three crossed beams, the low sun on their left edges."""
    y, x = grid(H, W)
    m = np.zeros((H, W), bool)
    for (ax, ay), (bx, by) in (((-14, 0), (12, -22)), ((14, 0), (-12, -22)), ((-2, 2), (2, -26))):
        a, b = (x0 + ax * s, foot + ay * s), (x0 + bx * s, foot + by * s)
        vx, vy = b[0] - a[0], b[1] - a[1]
        t = np.clip(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1)
        part = np.hypot(x - a[0] - t * vx, y - a[1] - t * vy) < 2.2 * s
        c[part] = hexf(STEEL[1])
        m |= part
    c[edge(m, -1, 0) & m] = hexf('#e0a070')
    selout(c, m, 0.3)


def boulder(c, rnd, pts):
    """A rock of the slope: faceted by noise, its faces turned to the low sun lit warm."""
    m = poly(pts)
    y, x = grid(H, W)
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    hgt = noise(H, W, 30, rnd, 3)
    face = (np.roll(hgt, 1, 1) - hgt) * 6 + (np.roll(hgt, 1, 0) - hgt) * 4
    t = 0.55 - (x - x0) / max(1, x1 - x0) * 0.4 - (y - y0) / max(1, y1 - y0) * 0.25 + face
    c[m] = ramp(np.clip(t, 0, 1), EARTH)[m]
    top = edge(m, 0, -1, 2) & m
    c[top] = c[top] * 0.4 + SUN_L * 0.45
    selout(c, m, 0.25)


def sandbags(c, x0, x1, y0, rows):
    """Our trench's parapet: rows of bags, each a stuffed pillow lit on top, its seams dark."""
    y, x = grid(H, W)
    m = np.zeros((H, W), bool)
    bw, bh = 22, 10
    for r in range(rows):
        off = (r % 2) * bw / 2
        by = y0 + r * (bh - 2)
        for bx in np.arange(x0 - off, x1, bw):
            u, v = (x - bx - bw / 2) / (bw / 2), (y - by - bh / 2) / (bh / 2)
            bag = (np.abs(u) ** 2.5 + np.abs(v) ** 2.5 < 1) & ~m
            t = 0.55 - 0.35 * v - 0.15 * u + 0.05 * np.sin(u * 9)
            c[bag] = ramp(np.clip(t, 0, 1), BAGS)[bag]
            m |= bag
    selout(c, m, 0.3)


# Our three soldiers (the user, 2026-12-21: the figures move, the scenery stays): each his name in
# ACTORS, his captures, his place, his height and what he fires at. The first capture is the
# picture's; the others are the same run's next poses (conquest-art/run/cut.py: the upper body kept,
# the legs of the model's run cycle at 7 m/s), each lifted by so many pixels: the head's bob, his
# planted foot kept on the same line.
# Shoulders, head and rifle swing a pixel or two against the legs, each man his own way (cut.py's SWING).
REAR = (('chaser2', 0), ('conquest-art/run/rear1', 1), ('conquest-art/run/rear2', 0), ('conquest-art/run/rear3', 2))
POINT = (('chaser2', 0), ('conquest-art/run/point1', 1), ('conquest-art/run/point2', 0), ('conquest-art/run/point3', 2))
LEAD = (('chaser1', 0), ('conquest-art/run/lead1', 1), ('conquest-art/run/lead2', 0), ('conquest-art/run/lead3', 1))
TROOPS = (('rear', REAR, 148, 300, 82, None), ('lead', LEAD, 256, 302, 104, (636, 160)), ('point', POINT, 396, 258, 70, (784, 104)))
# The two flags wave (the user, 2026-12-21): WAVES poses of one wave running down the cloth.
WAVES = 6
# Who moves, in the order they are drawn: his poses and whether he fires (actors.py).
ACTORS = (Actor('colours', WAVES, False), Actor('banner', WAVES, False),
          Actor('slit', 1, True), Actor('port', 1, True), Actor('gunner', 1, True), Actor('sentry', 1, True),
          Actor('rear', 4, False), Actor('lead', 4, True), Actor('point', 4, True))


def briefing_assault(act=STILL):
    """The picture; `act`: another moment of it, its figures in other poses (actors.py). Its palette is
    cut from the scene with the flags' emblems not cleared, as first painted, so the clearing (the user,
    2026-12-21) moves no pixel outside the flags."""
    look = {} if act.look is None else act.look
    if not look:
        scene(Act(look=look), clear=False)
    return scene(Act(act.poses, act.firing, look))


def scene(act, clear=True):
    """The picture at the moment `act`; `clear`: the cloth of the flags kept darker round their emblems."""
    rnd = random.Random(11)
    fixed = np.full((H, W), -1)
    glows = []
    c = np.zeros((H, W, 3))
    y, x = grid(H, W)
    sky(c, DUSK, 216)
    sun(c, *SUN, 13, (1.0, 0.97, 0.86), (1.0, 0.62, 0.3), 120)
    clouds(c, rnd, [(300, 60, 300, 5), (620, 38, 420, 6), (900, 90, 220, 4), (80, 108, 200, 4), (440, 122, 160, 3)],
           (1.0, 0.62, 0.38), (0.24, 0.12, 0.26), SUN[0])
    near = lambda x, y: np.clip(1 - np.abs(x - SUN[0]) / 340, 0, 1)
    ridge(c, 214, 54, 10, rnd, FAR, lambda x, y: 0.12 + 0.7 * near(x, y), haze=((0.62, 0.32, 0.3), 0.15), sharp=True)
    ridge(c, 226, 30, 18, rnd, FAR[:4], lambda x, y: 0.3 + 0.6 * near(x, y), haze=((0.5, 0.28, 0.3), 0.2))
    c += SUN_L * (0.18 * np.exp(-((y - 214) / 30) ** 2) * near(x, 0))[..., None]  # the haze on the horizon
    slits, guns = fort(c, fixed, rnd, act)
    flag(c, fixed, 800, 52, 44, 66, THEIRS, side=-1, phase=0.8, wave=1.1, key=SUN, blown=act.pose('colours') / WAVES,
         clear=4 * clear)
    # The ground: the crest, the long slope up to it, lit across by the low sun.
    top = np.array([slope(i) for i in range(W)])
    ground = y >= top[None, :]
    sunny = np.clip(1 - np.hypot(x - SUN[0], (y - SUN[1]) * 2) / 560, 0, 1)
    terrain(c, ground, EARTH, 0.4 - (y - top[None, :]) / 480 + sunny * 0.5, -1, rnd, grain=0.3, cells=24)
    c[ground] *= (0.85 + 0.35 * SUN_L * sunny[..., None])[ground]  # the sun's warmth raking the slope
    fixed[ground] = -1
    crest = ground & ~np.roll(ground, 1, 0)
    for d in range(2):
        cr = np.roll(crest, d, 0)
        c[cr] = c[cr] * 0.4 + SUN_L * (0.35 + 0.4 * sunny[cr])[..., None] * 0.8
    for _ in range(260):  # stones, lit on their left
        sx = rnd.randrange(W - 8)
        sy = rnd.randint(int(top[sx]) + 6, H - 2)
        w_ = rnd.randint(2, 4 + (sy - 200) // 40)
        c[sy, sx:sx + w_] *= 0.5
        c[sy - 1, sx:sx + max(1, w_ - 1)] = c[sy - 1, sx:sx + max(1, w_ - 1)] * 0.5 + SUN_L * 0.35
    for cx, cy, r in ((432, 264, 22), (212, 316, 18), (636, 212, 16), (840, 208, 20)):  # craters
        q = np.hypot((x - cx) / r, (y - cy) / (r * 0.35))
        rim = (q < 1.15) & (q >= 0.8)
        c[rim & (y < cy)] = c[rim & (y < cy)] * 0.3 + SUN_L * 0.45
        c[rim & (y >= cy)] *= 0.7
        c[q < 0.8] *= 0.25
    for k in range(9):  # their wire on posts down the flank of the crest
        x0, y0 = 600 + k * 40, 244 + k * 10
        c[y0 - 18:y0, x0 - 1:x0 + 1] = hexf(EARTH[0])
        c[y0 - 18:y0, x0 - 2] = hexf(EARTH[5])
        if k < 8:
            for dd in (4, 10):
                for i in range(2, 40, 2):
                    c[y0 - 18 + dd + round(i / 4) + (i % 6 == 0), x0 + i] = hexf(STEEL[2 + (i % 4 == 0)])
    for hx, hf, s in ((536, 236, 1.0), (672, 208, 0.8), (904, 204, 0.7)):
        hedgehog(c, hx, hf, s)
    # The fort fires: tracers in their colour from the slits and the gunners down the slope.
    for who, (sx, sy), (tx, ty), at in zip(('slit', 'port', 'gunner', 'sentry'), slits[:2] + guns, ((300, 240), (420, 240), (340, 200), (500, 192)),
                                      ((0.15, 0.4), (0.35, 0.6), (0.2, 0.45), (0.5, 0.75))):
        if not act.fires(who):
            continue
        muzzle(c, fixed, sx, sy + 2, -1, glows, 0.9)
        tracer(c, fixed, (sx - 6, sy + 2), (tx, ty), THEIRS[3], THEIRS[4], at, glows, 1.3)
    smoke(c, rnd, [(672, 204, 22, -0.6, 160)], (0.22, 0.16, 0.2), (0.62, 0.44, 0.42), alpha=1.3)
    blast(c, fixed, 524, 214, 20, rnd, glows)
    smoke(c, rnd, [(524, 206, 14, -0.4, 90)], (0.2, 0.14, 0.14), (0.6, 0.4, 0.3), glow_from=0.3, alpha=0.5)
    # Our trench, our banner standing in it, the sun through its cloth.
    sandbags(c, -8, 136, 292, 5)
    flag(c, fixed, 60, 302, 130, 84, OURS, side=1, phase=2.2, key=SUN, blown=act.pose('banner') / WAVES,
         clear=5 * clear)
    # Our soldiers charge up the slope, the low sun on their backs, their shadows thrown ahead.
    for who, poses, sx, foot, h, shot in TROOPS:
        ref, lift = poses[act.pose(who)]
        m = troop(c, fixed, ref, sx, foot - h - lift, h, False, OURS, SUN, RIM, dark=0.15, grow=12 if '/' in ref else 0,
                  kick=act.kick(who))
        first = m if '/' not in ref else troop(c.copy(), fixed.copy(), poses[0][0], sx, foot - h, h, False, OURS, SUN, RIM)
        shadow(c, m, np.nonzero(first)[0].max(), SUN, 0, strength=0.5, length=0.18, soft=2, cast=first)
        if shot and act.fires(who):
            mx, my = tip(m)
            muzzle(c, fixed, mx + 2, my, 1, glows, 1.0)
            tracer(c, fixed, (mx + 8, my), shot, '#ffd27a', '#fff8e0', (0.3, 0.55), glows, 1.2)
    # A shell hole still burning on the right, smoke leaning off it.
    q = np.hypot((x - 704) / 28, (y - 300) / 8)
    c[q < 1] *= 0.2
    smoke(c, rnd, [(708, 286, 16, -0.5, 130)], (0.16, 0.12, 0.14), (0.48, 0.36, 0.36), glow_from=0.15, alpha=1.2)
    for dx, h_, w_ in ((-12, 20, 12), (0, 30, 14), (12, 18, 10)):
        flame(c, fixed, 704 + dx, 302, h_, w_, rnd, glows)
    boulder(c, rnd, [(808, 362), (820, 320), (848, 300), (892, 296), (924, 312), (944, 362)])
    boulder(c, rnd, [(924, 362), (936, 332), (960, 320), (962, 362)])
    boulder(c, rnd, [(572, 362), (584, 340), (608, 336), (624, 362)])
    drone(c, fixed, 472, 60, glows)
    bloom(c, fixed, glows)
    vig = 1 - 0.25 * ((x - W / 2) / (W / 2)) ** 2 - 0.2 * np.clip((y - 300) / 60, 0, 1)
    c *= np.where((fixed >= 0)[..., None], 1, vig[..., None])
    return Picture(finish(np.clip(c, 0, 1), fixed, keep=(FIRE[5],), look=act.look))
