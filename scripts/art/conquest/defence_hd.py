"""The defence briefing (capture the flag, defended) at 960 x 360, rendered in light like the intros
(the user, 2026-12-20: every picture like intro-krigare and intro-terran, not the 480 drawing
enlarged; field_hd.py). defence.py's composition, coordinates doubled: night on our line. We stand
behind our sandbags, our banner planted in the middle on its lit base, the flag the enemy wants
back. Out over the cratered ground their wave comes on under a falling flare, their banner carried
at its head, their tracers reaching for us; our defenders fire back.

One key light: the flare, high over no man's land, red. It washes the ground near it, rims the
tops of everything, and leaves our defenders dark against it, in OURS's darkest steps with its fire
on their edges (the review of 2026-12-19). The wrecks burn on the far ground and their smoke is
drawn again as lit billows.

In motion (the user, 2026-12-21: the scenery frozen, only the figures move; actors.py): their wave
runs on the spot in the assault's run cycle, four of them firing as they come; our three defenders
fire back, only their shoulders and heads thrown back; the two flags wave."""
import random

import numpy as np

from .actors import STILL, Actor, cut_first
from .assault_hd import LEAD, POINT, REAR, WAVES, hedgehog
from .brief_hd import finish
from .brief_kit import FIRE, OURS, THEIRS
from .field_hd import BELT, blast, bloom, drone, flag, flame, muzzle, ridge, selout, sky, smoke, steps, terrain, tip, tracer, troop
from .lost_hd import noise, poly, ramp
from .realism import Picture, blur, edge, grid, hexf

W, H = 960, 360
FLARE = (636, 52)
FLARE_L = np.array([1.0, 0.42, 0.22])  # its red light
NIGHT_L = np.array([0.1, 0.08, 0.16])
NIGHTFALL = ('#080610', '#100a18', '#1a0e20', '#2a1226', '#3e182a', '#58202c', '#782c2c')
HILLS = ('#0c0810', '#160e16', '#22141a', '#30181c', '#4a2224')
FIELD = ('#0e0a0e', '#1a1216', '#281a1a', '#3a241e', '#523224', '#6e442c', '#92603a')
BAGS = ('#120c0e', '#261a18', '#402a22', '#5e3e2c', '#845838', '#a87448')
TOP = 208  # the field's far edge
# Their wave: each man's name in ACTORS, his run (the assault's captures), his place, his height, and
# where his tracer goes and shows on its way (None: he only runs).
WAVE = (('first', LEAD, 752, 240, 46, ((420, 300), (0.2, 0.45))), ('second', POINT, 828, 232, 38, ((500, 284), (0.35, 0.6))),
        ('third', REAR, 680, 224, 32, ((300, 292), (0.1, 0.3))), ('fourth', LEAD, 888, 252, 54, ((600, 300), (0.3, 0.55))),
        ('fifth', POINT, 592, 232, 36, ((240, 272), (0.45, 0.7))), ('sixth', LEAD, 472, 220, 28, None),
        ('last', REAR, 912, 220, 30, None))
# How our defenders aim (the review of 2026-12-21: from straight behind his body hid his rifle, and he
# seemed to fire from his elbow): turned a little, so the rifle shows past his shoulder. The capture
# (the shots harness's `backq150` and `backq135`), how much farther right his head stands in it than
# in the back one (a share of his height), the rifle's outline in it and the
# creases of his arms: the upper arm over the forearm, the forearm over the other one, its cuff.
TURNED = ('conquest-art/marine_aimq150', 0.019, (
    (0.5, 0.135), (0.64, 0.11), (0.72, 0.11), (0.72, 0.14), (1.01, 0.145), (1.01, 0.17), (0.89, 0.19), (0.89, 0.235),
    (0.82, 0.235), (0.8, 0.2), (0.77, 0.185), (0.7, 0.178), (0.63, 0.183), (0.57, 0.17), (0.515, 0.162)),
          (((0.54, 0.175), (0.61, 0.215), (0.595, 0.24), (0.5, 0.245)), ((0.6, 0.243), (0.78, 0.257)), ((0.71, 0.19), (0.77, 0.21), (0.77, 0.25))))
ACROSS = ('conquest-art/marine_aimq135', 0.016, (
    (0.42, 0.135), (0.58, 0.11), (0.64, 0.11), (0.64, 0.135), (1.01, 0.14), (1.01, 0.17), (0.87, 0.185), (0.86, 0.21),
    (0.81, 0.235), (0.73, 0.245), (0.715, 0.2), (0.68, 0.177), (0.6, 0.178), (0.555, 0.183), (0.5, 0.172), (0.43, 0.163)),
          (((0.42, 0.17), (0.47, 0.215), (0.44, 0.24), (0.36, 0.24)), ((0.45, 0.243), (0.69, 0.257)), ((0.57, 0.185), (0.63, 0.205), (0.63, 0.25))))
# Our defenders: name, where his back capture stands, height, what each fires at and how he aims (the
# right one past the pole of their flag).
LINE = (('left', 184, 196, 158, (600, 220), TURNED), ('middle', 524, 204, 150, (840, 216), TURNED),
        ('right', 734, 194, 162, (940, 236), ACROSS))
# The first runs right behind our right man's head, where his flash would read as a hit on ours: his
# shot shows on the still picture only.
ACTORS = (*(Actor(who, len(run), bool(shot) and who != 'first') for who, run, *_, shot in WAVE), Actor('colours', WAVES, False),
          Actor('banner', WAVES, False), *(Actor(who, 1, True) for who, *_ in LINE))


def glow_field():
    """The flare's light over the canvas (0..1), falling off with distance, farther on the ground."""
    y, x = grid(H, W)
    d = np.hypot(x - FLARE[0], (y - FLARE[1]) * 0.9)
    return np.clip(1.6 / (1 + (d / 260) ** 2) - 0.2, 0, 1.2)


def flare(c, fixed, glows):
    """The flare falling under its little chute, its smoke trail curling up behind it."""
    y, x = grid(H, W)
    fx, fy = FLARE
    trail = np.zeros((H, W))
    for t in np.linspace(0, 1, 120):
        px = fx - 160 * t - 40 * np.sin(t * 3)
        py = fy - 6 - 90 * t + 30 * t * t
        trail = np.maximum(trail, np.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 + 30 * t) ** 2) * (1 - t * 0.6))
    trail *= 0.5 + 0.4 * noise(H, W, 30, random.Random(4), 2)
    lit = np.clip(1 - np.hypot(x - fx, y - fy) / 200, 0, 1)
    col = np.array([0.2, 0.12, 0.16]) + FLARE_L[None, None] * 0.5 * lit[..., None]
    a = np.clip(trail * 0.8, 0, 0.8)[..., None]
    c[:] = c * (1 - a) + col * a
    c += FLARE_L * (0.5 * np.exp(-(np.hypot(x - fx, y - fy) / 80) ** 2) + 0.2 * np.exp(-(np.hypot(x - fx, y - fy) / 260) ** 2))[..., None]
    chute = poly([(fx - 14, fy - 18), (fx, fy - 27), (fx + 14, fy - 18)])
    c[chute] = hexf('#6a2c24')
    c[edge(chute, 0, 1) & chute] = hexf('#c86a40')
    for s in (-1, 1):
        for k in range(10):
            c[fy - 18 + k, fx + s * (14 - k * 1.3).__round__()] = hexf('#a85a40')
    core = np.hypot(x - fx, y - fy) < 5
    c[core] = hexf(FIRE[5])
    c[np.hypot(x - fx, y - fy) < 2.5] = np.array([1.0, 1.0, 1.0])
    glows.append((fx, fy, 30, 1.0, FLARE_L))


def ground(c, rnd, f):
    """No man's land: churned earth, red near the flare, craters with lit lips, stakes of old wire,
    two wrecks burning on the far ground."""
    y, x = grid(H, W)
    m = y >= TOP
    base = 0.18 + (y - TOP) / 400 + 0.5 * f
    terrain(c, m, FIELD, base, 0, rnd, grain=0.35, cells=40)
    hgt = noise(H, W, 40, rnd, 3)
    up = (hgt - np.roll(hgt, 2, 0)) * 3  # the faces turned up to the flare
    c[m] *= (0.75 + 0.5 * np.clip(0.5 + up, 0, 1))[m][..., None]
    for cx, cy, r in ((140, 236, 28), (360, 224, 18), (520, 252, 32), (800, 232, 24), (880, 268, 36), (240, 276, 32)):
        q = np.hypot((x - cx) / r, (y - cy) / (r * 0.3))
        lip = (q < 1.15) & (q >= 0.85) & (y < cy)
        c[lip] = c[lip] * 0.5 + FLARE_L * 0.35 * f[lip][..., None] + 0.04
        c[q < 0.85] *= 0.25
    for k in range(14):  # broken stakes of old wire
        sx = 16 + k * 68 + rnd.randint(-12, 12)
        sy = 224 + rnd.randint(0, 40)
        lean = rnd.choice((-1, 1))
        for j in range(12 + rnd.randint(0, 8)):
            px = sx + round(lean * j * 0.15)
            c[sy - j, px:px + 2] = hexf(FIELD[1])
            c[sy - j, px] = c[sy - j, px] * 0.5 + FLARE_L * 0.3 * f[sy - j, px]


def wreck(c, fixed, rnd, x0, y0, glows):
    """A burnt-out hulk on the far ground, still burning, its smoke rolling up lit from below."""
    y, x = grid(H, W)
    hull = poly([(x0 - 20, y0 + 4), (x0 - 12, y0 - 8), (x0 + 16, y0 - 10), (x0 + 24, y0 + 4)])
    c[hull] = hexf(HILLS[1])
    c[edge(hull, 0, -1) & hull] = hexf('#6a3028')
    smoke(c, rnd, [(x0, y0 - 10, 16, -0.4, 150)], (0.12, 0.08, 0.1), (0.42, 0.22, 0.2), glow_from=0.2, alpha=1.1)
    flame(c, fixed, x0 - 4, y0 - 4, 16, 10, rnd, glows, 0.6)
    flame(c, fixed, x0 + 8, y0 - 6, 12, 8, rnd, glows, 0.5)


def sandbags(c, f, rnd, x0, x1, y0, rows):
    """Our parapet right across, in light (the review of 2026-12-20: the small bags read as scales):
    rows of large bags laid like bricks, each its own size and slump, rounded (a cushion's normal
    lit from the flare above), its top catching the flare, its tied end creased, dark seams
    between them and the row below in their shade."""
    y, x = grid(H, W)
    m = np.zeros((H, W), bool)
    grain = noise(H, W, 90, rnd, 2)
    bh = 22
    for r in range(rows):
        by = y0 + r * (bh - 4)
        bx = x0 - (r % 2) * 30 - rnd.uniform(0, 10)
        while bx < x1:
            bw = rnd.uniform(52, 64)
            hh = bh * rnd.uniform(0.9, 1.08)
            u, v = (x - bx - bw / 2) / (bw / 2 - 1), (y - by - hh / 2) / (hh / 2 - 1)
            v = v - 0.12 * u * u  # it sags at its ends
            bag = (np.abs(u) ** 2.2 + np.abs(v) ** 2.6 < 1) & ~m
            nz = np.sqrt(np.clip(1 - np.abs(u) ** 2.2 - np.abs(v) ** 2.6, 0, 1))
            lam = np.clip(0.25 + 0.55 * (-v) * 0.8 + 0.35 * nz + 0.06 * grain - 0.06 * r, 0, 1)
            col = ramp(lam, BAGS)
            col = col * (1 + FLARE_L * (0.55 * f * np.clip(-v, 0, 1))[..., None])
            crease = (np.abs(np.abs(u) - 0.8) < 0.035) & (np.abs(v) < 0.6)  # the tied end's fold
            col[crease] *= 0.6
            c[bag] = col[bag]
            top = bag & ~np.roll(bag, 2, 0)
            c[top] = c[top] * 0.5 + (hexf('#d88a58') * (0.4 + 0.6 * np.clip(f, 0, 1))[..., None])[top]
            m |= bag
            bx += bw - 1
    seams = ~m & (y >= y0) & (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1))
    c[(y >= y0) & ~m] = hexf('#0a0608')
    c[seams] = hexf('#0a0608')
    under = m & (np.roll(~m, -3, 0)) & (y > y0 + 8)  # each bag's lower lip in the shade of the one over it
    c[under] *= 0.6
    return m


def briefing_defence(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Its palette is cut with the flags as first
    painted: keeping the cloth clear round their emblems moves no pixel outside them."""
    return cut_first(scene, act, lambda first: scene(first, clear=False))


def scene(act, clear=True):
    """The picture at the moment `act`; `clear`: the flags' cloth kept darker round their emblems."""
    rnd = random.Random(5)
    fixed = np.full((H, W), -1)
    glows = []
    c = np.zeros((H, W, 3))
    y, x = grid(H, W)
    f = glow_field()
    sky(c, NIGHTFALL, TOP, rnd, stars=50)
    c += FLARE_L * (0.25 * f * np.clip(y / TOP, 0, 1))[..., None]  # the haze lit red round it
    flare(c, fixed, glows)
    ridge(c, 204, 36, 12, rnd, HILLS, lambda x, y: 0.2 + 0.6 * np.clip(1 - np.abs(x - FLARE[0]) / 400, 0, 1))
    ground(c, rnd, f)
    for wx, wy in ((424, 212), (936, 220)):
        wreck(c, fixed, rnd, wx, wy, glows)
    # Their wave coming on from the right, small with distance, the flare on their tops.
    shots = []
    for who, run, wx, foot, h, shot in WAVE:
        ref, lift = run[act.pose(who)]
        lift = round(lift * h / 82)  # the lifts are the assault's, on a man of 82 pixels
        m = troop(c, fixed, ref, wx, foot - h - lift, h, True, THEIRS, FLARE, FIRE[3], far=0.15, haze=(0.3, 0.12, 0.14), face=False,
                  grow=h // 7 if '/' in ref else 0, kick=act.kick(who) // 2, lean=BELT)
        if shot and act.fires(who):
            shots.append((tip(m, -1), *shot))
    flag(c, fixed, 808, 232, 70, 38, THEIRS, side=1, phase=0.4, key=FLARE, blown=act.pose('colours') / WAVES, clear=2 * clear)
    for (sx, sy), (tx, ty), at in shots:
        muzzle(c, fixed, sx - 1, sy, -1, glows, 0.6)
        tracer(c, fixed, (sx - 4, sy), (tx, ty), THEIRS[3], THEIRS[4], at, glows)
    blast(c, fixed, 280, 238, 20, rnd, glows, rough=0.7)
    smoke(c, rnd, [(280, 232, 16, -0.3, 110)], (0.14, 0.09, 0.1), (0.5, 0.26, 0.22), glow_from=0.25, alpha=1.0)
    smoke(c, rnd, [(660, 270, 28, 0.2, 90)], (0.14, 0.09, 0.11), (0.46, 0.26, 0.24), alpha=0.8)  # a drift over the wave
    # Our line: hedgehogs, our banner on its lit base in the middle.
    hedgehog(c, 104, 292, 2.0)
    hedgehog(c, 860, 296, 2.2)
    # Our defenders, from behind, facing the wave (the review of 2026-12-20: traced from a
    # capture of the rifle up, TURNED or ACROSS; the shadows and the palette from the straight back one):
    # their plates modelled in OURS's darker steps, the flare's red on their tops and on the side
    # turned to it, their shadows thrown towards us over the parapet.
    guns, bodies = [], []
    for who, dx, dy, h, _, (aim, ahead, *arms) in LINE:
        stand = lambda c, fixed, ref, x, **more: troop(c, fixed, ref, x, dy, h, False, OURS, FLARE, '#ff8a5a', bounce=(0.32, 0.12, 0.16),
                                                     dark=0.35, rim_k=0.8, crown=0.095, lean=0.27, face=not clear, **more)
        back = 'conquest-art/marine_aimback', dx
        bodies.append(stand(c.copy(), fixed.copy(), *back))  # what throws his shadow on the bags: it stays put
        m = stand(c, fixed, aim, dx - round(ahead * h), kick=act.kick(who), gun=arms[0], creases=arms[1]) if clear else stand(c, fixed, *back)
        top = edge(m, 0, -1, 2) & m & (y < dy + h * 0.55)
        c[top] = c[top] * 0.35 + hexf('#ffa070') * 0.65
        fixed[top] = -1
        guns.append(m)
    bags = sandbags(c, f, rnd, -12, W + 12, 282, 5)
    for m in bodies:  # their shadows, thrown towards us over the bags by the flare high behind them
        ys, xs = np.nonzero(m)
        sh = np.zeros((H, W))
        k = (ys < 300)
        ty = np.clip(284 + (ys[k] - ys.min()) * 0.35, 0, H - 1).astype(int)
        tx = np.clip(xs[k] + (xs[k] - FLARE[0]) * 0.12, 0, W - 1).astype(int)
        sh[ty, tx] = 1
        sh = np.clip(blur(sh, 3) * 2.5, 0, 1) * bags
        c *= (1 - 0.55 * sh)[..., None]
    fixed[y >= 282] = -1  # the parapet stands in front of the defenders' legs
    base = np.hypot((x - 408) / 56, (y - 280) / 10) < 1  # on the parapet's top
    c[base] = ramp(np.clip(0.6 - (y - 270) / 30, 0, 1), ('#1e140c', '#5c4420', '#a88440', '#efd68c'))[base]
    ring = (np.abs(np.hypot((x - 408) / 44, (y - 280) / 7) - 1) < 0.12) & (y < 280)
    c[ring] = hexf('#ffe8a0')
    glows.append((408, 278, 40, 0.5, np.array([1.0, 0.85, 0.5])))
    flag(c, fixed, 408, 278, 200, 120, OURS, side=-1, phase=2.6, wave=1.1, key=FLARE, blown=act.pose('banner') / WAVES,
         clear=5 * clear)
    for x0 in (60, 600):  # ammunition boxes on the parapet
        crate = (x >= x0) & (x < x0 + 32) & (y >= 270) & (y < 288)
        c[crate] = ramp(np.clip(0.6 - (y - 270) / 30, 0, 1), BAGS)[crate]
        c[crate & (y < 272)] = c[crate & (y < 272)] * 0.4 + FLARE_L * 0.5
        c[(x >= x0 + 12) & (x < x0 + 20) & (y >= 276) & (y < 281)] = hexf('#a88440')
        fixed[crate | selout(c, crate, 0.3)] = -1
    for m, (who, *_, (tx, ty), _) in zip(guns, LINE):
        if not act.fires(who):
            continue
        ys, xs = np.nonzero(m)
        mx, my = tip(m) if clear else (xs.max() - 6, ys.min() + 42)
        muzzle(c, fixed, mx, my, 1, glows, 0.7)
        tracer(c, fixed, (mx, my), (tx, ty), '#ffd27a', '#fff8e0', (0.03, 0.4) if clear else (0.2, 0.6), glows)
    drone(c, fixed, 240, 52, glows)
    bloom(c, fixed, glows)
    vig = 1 - 0.3 * ((x - W / 2) / (W / 2)) ** 2 - 0.15 * np.clip((y - 320) / 40, 0, 1)
    c *= np.where((fixed >= 0)[..., None], 1, vig[..., None])
    front = np.s_[282:]
    if clear:  # no shot flickers on the parapet: its light stays the one of the picture as first painted
        c[front], fixed[front] = act.look['bags']
    elif act.look is not None:
        act.look['bags'] = c[front].copy(), fixed[front].copy()
    return Picture(finish(np.clip(c, 0, 1), fixed, keep=(FIRE[5],), look=act.look))
