"""Replaced by the user's own picture (raid_given.py, raid_moves.py, 2026-12-24); kept until they approve it.

The raid briefing (survival against xenos) at 960 x 360, rendered in light like the intros (the
user, 2026-12-20: every picture like intro-krigare and intro-terran, not the 480 drawing enlarged;
field_hd.py). raid.py's composition, coordinates doubled: night on the edge of our land. A rift has
torn the plain open, burning violet and orange like the one at Seraphfall, and the xenos pour out
of it and race for our outpost on the rise, where our banner flies over the wall, a searchlight
sweeps the swarm and our gunners fire into it. The nearest of them leaps past in the foreground.

Two lights: the rift, low and hot, lighting the plain, the haze and the swarm's undersides from
below; the cold moon from the upper left on the xenos' backs, the rise's crest and the wall. The
searchlight's beam is a third, white, where it strikes the swarm. The rift is drawn again as a
lens of light in the ground, its curtain rising into the haze, embers thrown up; the rise keeps its
lit patches, rocks and stakes (the review of 2026-12-19)."""
import math
import random

import numpy as np

from .actors import STILL, Actor, cut_first
from .brief_hd import finish
from .brief_kit import OURS
from .field_hd import bloom, drone, flag, muzzle, ridge, selout, sky, terrain, tip, tracer, troop
from .lost_hd import noise, poly, ramp
from .realism import Picture, blur, edge, figure, grid, hexf

W, H = 960, 360
MOON = (168, 64)
RX, RY = 300, 244  # the rift's middle
HORIZON = 212
MOON_L = np.array([0.56, 0.64, 0.9])
RIFT_L = np.array([1.0, 0.5, 0.26])
VIOLET = np.array([0.55, 0.16, 0.6])
MOONLIT = ('#03030a', '#060818', '#0a0e26', '#101636', '#182046', '#222a58')
HILLS = ('#04050e', '#080a18', '#0e1222', '#141a2e', '#22283e')
PLAIN = ('#05060c', '#0a0c18', '#111424', '#1a1e32', '#262a42', '#363a54', '#4a5070')
RIFT = ('#2a0e3a', '#56186a', '#8c2a7a', '#d0483c', '#ff8a2c', '#ffd27a', '#fff6dc')
STEELW = ('#0a0c16', '#161a28', '#242a3c', '#363e54', '#4c5670', '#7a86a4')
# The xeno's materials: glossy blue-black chitin, its domed head a shade greener, the acid on its
# tail tip; their shine where the capture's luma peaks.
CHITIN = ('#04050a', '#141c34', '#4a6088')
DOME = ('#030406', '#182024', '#6a8484')
ACID = ('#2a6a20', '#58d040', '#c8ff80')

# What moves (the user, 2026-12-21: "les xeno courent", the scenery frozen). Each xeno runs on the
# spot through four poses of the game's own run (conquest-art/xrun, traced from the shots harness's
# `runq`), its bob and its lagging tail in them; the first is the capture the picture always had.
RUNS = {ref: (f'mode-art/{ref}', *(f'conquest-art/xrun/{ref}_{k}' for k in (1, 2, 3))) for ref in ('xeno0', 'xeno1', 'xeno2')}
# The swarm, out of the rift and running for the rise, small with distance: name, run, place, height.
SWARM = (('climber', 'xeno1', 392, 248, 28), ('second', 'xeno0', 444, 256, 32), ('third', 'xeno2', 500, 252, 30),
         ('fourth', 'xeno1', 428, 284, 44), ('fifth', 'xeno2', 524, 292, 52), ('sixth', 'xeno0', 600, 272, 44),
         ('front', 'xeno1', 636, 316, 60), ('low', 'xeno2', 356, 332, 68), ('first', 'xeno0', 684, 256, 36),
         ('far', 'xeno1', 552, 244, 24), ('west', 'xeno2', 240, 256, 26), ('rift', 'xeno0', 320, 260, 30))
# Ours on the wall, from the nearest: his place, where his tracer goes in the still picture and in motion
# (from his muzzle to one far in the swarm: his rifle is level, a nearer one would bend the shot).
GUNNERS = (('left', 720, (600, 264), (404, 224)), ('right', 772, (524, 272), (518, 226)))
WAVES = 6  # the flag's poses
ACTORS = (Actor('banner', WAVES, False), *(Actor(who, 4, False) for who, *_ in SWARM), Actor('near', 4, False),
          *(Actor(who, 1, True) for who, *_ in GUNNERS))


def rift_light():
    """The rift's light over the canvas (0..1): wide and flat along the ground, rising as a glow."""
    y, x = grid(H, W)
    d = np.hypot((x - RX) / 1.0, (y - RY) * 2.6)
    return np.clip(1.4 / (1 + (d / 120) ** 2), 0, 1.2)


def rift(c, fixed, rnd, glows):
    """The tear in the plain: a ragged lens white at its heart, orange, violet at its rim; cracks
    burning off it; a curtain of its light rising into the haze; embers thrown up."""
    y, x = grid(H, W)
    n = noise(H, W, 20, rnd, 3)
    u = (x - RX) / 150
    curtain = np.clip(1 - u ** 2, 0, 1) * np.clip((RY - y) / 170, 0, 1) * np.clip(1 - (RY - y) / 170, 0, 1) * 2.2
    curtain *= np.clip(0.6 + 0.6 * noise(H, W, 50, rnd, 2) + 0.4 * np.sin(x * 0.45 + 2 * n), 0, 1.4)  # its rays
    curtain = np.where(y < RY, curtain, 0)
    c += (VIOLET * 0.4 + RIFT_L * 0.1)[None, None] * curtain[..., None] * 0.6
    half = 30 * np.sqrt(np.clip(1 - ((x - RX) / 140) ** 2, 0, 1)) * (0.75 + 0.35 * n)
    lens = (y > RY - half * 0.55) & (y < RY + half * 0.45) & (np.abs(x - RX) < 140)
    t = 1.05 - np.hypot((x - RX) / 140, (y - RY) / 16) * 0.95 + 0.15 * n
    c[lens] = ramp(np.clip(t, 0, 1), RIFT[2:])[lens]
    lip = edge(lens, 0, -1, 2) & lens
    c[lip] = hexf(RIFT[3])
    fixed[lens] = -1
    selout(c, lens, 0.2)
    for k in range(10):  # cracks burning off it
        a = rnd.uniform(-0.45, 0.45) + (math.pi if k % 2 else 0)
        px, py = RX + math.cos(a) * 124, RY + math.sin(a) * 8
        for _ in range(6):
            nx_, ny_ = px + math.cos(a) * rnd.uniform(12, 24), py + rnd.uniform(-4, 6)
            for s in np.linspace(0, 1, 16):
                qx, qy = int(px + (nx_ - px) * s), int(py + (ny_ - py) * s)
                if 0 <= qx < W - 1 and 0 <= qy < H:
                    c[qy, qx:qx + 2] = hexf(RIFT[4] if s < 0.5 else RIFT[3])
            px, py = nx_, ny_
    for _ in range(90):  # embers
        ex, ey = RX + int(rnd.gauss(0, 70)), RY - int(abs(rnd.gauss(0, 60))) - 8
        if 0 <= ex < W and 0 <= ey < H:
            c[ey, ex] = hexf(RIFT[rnd.choice((4, 5, 6))])
    glows.append((RX, RY, 120, 1.0, RIFT_L))
    glows.append((RX, RY - 20, 220, 0.4, VIOLET))


def moon(c, glows):
    y, x = grid(H, W)
    mx, my = MOON
    d = np.hypot(x - mx, y - my)
    c += MOON_L * (0.25 * np.exp(-(d / 70) ** 2))[..., None]
    disc = d < 22
    t = 0.95 - np.hypot(x - mx + 10, y - my + 10) / 52
    c[disc] = ramp(np.clip(t, 0, 1), ('#5a6488', '#8a94b4', '#c0c8e0', '#e8ecf8'))[disc]
    for cx, cy, r in ((mx + 6, my - 4, 6), (mx - 8, my + 8, 4), (mx + 10, my + 12, 4)):
        cr = np.hypot(x - cx, y - cy) < r
        c[cr & disc] *= 0.82


def beast(c, fixed, ref, x0, y0, h, flip, rnd, near=False, grow=0):
    """A xeno traced from its capture (mode-art/`ref`): glossy chitin, its domed head, the acid on its
    tail; lit from below by the rift (warm, by how near it runs) and on its back by the moon (cold),
    the searchlight white on those in its beam. `grow`: the
    capture is a pose with that much room round it (realism.figure). Returns its mask."""
    rgbf, luma, m = figure(ref, h, flip, grow)
    gh, gw = m.shape
    hh, ww = gh - 2 * grow, gw - 2 * grow
    v = (grid(gh, gw)[0] - grow) / hh
    r8, g8, b8 = (rgbf * 255).transpose(2, 0, 1)
    acid = (r8 > 150) & (g8 < 140)
    dome = (v < 0.2) & (b8 < g8 * 1.12) & ~acid
    col = np.zeros((gh, gw, 3))
    gain = 2.2 if near else 1.8
    for mask, cols in ((~acid & ~dome, CHITIN), (dome, DOME), (acid, ACID)):
        part = ramp(np.clip(luma * gain, 0, 1), cols)
        part = part + (1 - part) * np.clip((luma - 0.5) * 2.2, 0, 1)[..., None] * 0.7  # the gloss
        col[mask] = part[mask]
    cx, cy = x0 + ww / 2, y0 + hh
    warm = float(np.clip(1.2 / (1 + (math.hypot(cx - RX, (cy - RY) * 2.6) / 140) ** 2), 0, 1))
    under = edge(m, 0, 1, 2) & m
    side = 1 if RX > cx else -1
    toward = edge(m, side, 0, 2) & m
    col[under | toward] = col[under | toward] * 0.4 + RIFT_L * (0.25 + 0.6 * warm)
    back = edge(m, 0, -1, 1) & m
    col[back] = col[back] * 0.4 + MOON_L * 0.55
    x0, y0 = x0 - grow, y0 - grow
    ax, ay = max(0, x0), max(0, y0)
    bx, by = min(W, x0 + gw), min(H, y0 + gh)
    sub = (slice(ay - y0, by - y0), slice(ax - x0, bx - x0))
    mm = m[sub]
    c[ay:by, ax:bx][mm] = col[sub][mm]
    fixed[ay:by, ax:bx][mm] = -1
    out = np.zeros((H, W), bool)
    out[ay:by, ax:bx] = mm
    fixed[selout(c, out, 0.25)] = -1
    return out


def outpost(c, fixed, rnd, glows, act, clear):
    """Our outpost on the rise: the slope catching the moon in patches, rocks, sharpened stakes; a
    steel wall with spikes, a tower with lit windows and its searchlight, our banner; two of ours on
    the wall firing down, the parapet in front of them."""
    y, x = grid(H, W)
    rise = poly([(660, H), (720, 224), (800, 200), (962, 192), (962, H)])
    hgt = noise(H, W, 16, rnd, 3)
    face = (np.roll(hgt, 3, 0) - hgt) * 1.0 + (np.roll(hgt, 3, 1) - hgt) * 0.8  # turned to the moon, up and left
    c[rise] = ramp(np.clip(0.42 - (y - 192) / 300 + face + 0.1 * hgt, 0, 1), PLAIN)[rise]
    crest = edge(rise, 0, -1, 2) & rise
    c[crest] = c[crest] * 0.4 + MOON_L * 0.4
    for rx, ry, r in ((744, 264, 12), (820, 300, 18), (904, 248, 10), (932, 328, 16), (776, 336, 10)):  # rocks
        rock = np.hypot((x - rx) / r, (y - ry) / (r * 0.6)) < 1
        t = 0.7 - (y - ry + r * 0.6) / (r * 1.6) - (x - rx) / (r * 3)
        c[rock] = ramp(np.clip(t, 0, 1), PLAIN)[rock]
        c[edge(rock, -1, -1, 1) & rock] = MOON_L * 0.55
        selout(c, rock, 0.3)
    for sx, sy in ((712, 284), (796, 256), (860, 292), (848, 224), (940, 276)):  # sharpened stakes
        for k in range(18):
            px, py = sx - k * 0.7, sy - k
            c[int(py), int(px) - 1:int(px) + 2] = hexf(STEELW[2])
            c[int(py), int(px) - 1] = hexf(STEELW[5])
        c[sy - 18, sx - 13:sx - 11] = hexf('#a8b4d4')
    wall = np.zeros((H, W), bool)
    for wx in range(744, 960, 12):
        spike = poly([(wx + 2, 160), (wx + 6, 152 - (wx % 24 == 0) * 4), (wx + 10, 160)])
        wall |= ((x >= wx) & (x < wx + 11) & (y >= 160) & (y < 208)) | spike
    c[wall] = ramp(np.clip(0.5 - (x - 744) / 600 - (y - 160) / 120, 0, 1), STEELW)[wall]
    for wx in range(744, 960, 12):
        c[(x == wx) & wall] = hexf(STEELW[0])
        c[(x == wx + 1) & wall] = hexf(STEELW[4])  # the moon on each plate's left edge
    tower = (x >= 880) & (x < 920) & (y >= 84) & (y < 208)
    c[tower] = ramp(np.clip(0.5 - (x - 880) / 80, 0, 1), STEELW)[tower]
    cap = (x >= 872) & (x < 928) & (y >= 76) & (y < 92)
    c[cap] = hexf(STEELW[3])
    c[cap & (y < 78)] = hexf(STEELW[5])
    for wy in (112, 148):
        c[wy:wy + 8, 892:908] = ramp(np.linspace(0.5, 0.9, 16)[None, :].repeat(8, 0), ('#c88a3c', '#ffd27a', '#fff2c8'))
        c[wy:wy + 8, 900] = hexf(STEELW[1])
        glows.append((900, wy + 4, 16, 0.25, np.array([1.0, 0.82, 0.5])))
    fixed[selout(c, wall | tower | cap, 0.3)] = -1
    # The searchlight's beam sweeping down onto the swarm, its pool on the plain.
    lamp, end = (872, 88), (572, 292)
    dx, dy = end[0] - lamp[0], end[1] - lamp[1]
    L = math.hypot(dx, dy)
    t = ((x - lamp[0]) * dx + (y - lamp[1]) * dy) / L / L
    d = np.abs((x - lamp[0]) * dy - (y - lamp[1]) * dx) / L
    half = 3 + t * 32
    beam = np.clip(1 - d / half, 0, 1) ** 1.2 * (t > 0) * (t <= 1.02) * (0.5 + 0.3 * t)
    c += np.array([0.5, 0.6, 0.85])[None, None] * beam[..., None] * 0.85
    pool = np.clip(1 - np.hypot((x - end[0]) / 60, (y - end[1]) / 14), 0, 1)
    c += np.array([0.6, 0.7, 0.95])[None, None] * (pool ** 1.2 * 0.5)[..., None]
    c[np.hypot((x - lamp[0]) / 6, (y - lamp[1]) / 5) < 1] = np.array([0.95, 0.97, 1.0])
    glows.append((lamp[0], lamp[1], 18, 0.6, np.array([0.8, 0.88, 1.0])))
    flag(c, fixed, 900, 76, 64, 60, OURS, side=-1, phase=1.2, key=MOON, blown=act.pose('banner') / WAVES,
         clear=2.5 * clear)
    shots = []
    for who, gx, *_ in GUNNERS:
        m = troop(c, fixed, 'aim_r', gx, 128, 58, True, OURS, MOON, '#9cb4d8', bounce=(0.7, 0.36, 0.2), face=50,
                  kick=act.kick(who), lean=0.27)
        shots.append((tip(m, -1, (0.1, 0.4)), m))
    para = (x >= 744) & (x < 868) & (y >= 168) & (y < 208)
    c[para] = ramp(np.clip(0.45 - (y - 168) / 100, 0, 1), STEELW)[para]
    c[para & (y < 170)] = hexf(STEELW[5])
    for wx in range(744, 868, 12):
        c[(x == wx) & para] = hexf(STEELW[0])
    fixed[para] = -1
    fixed[selout(c, para, 0.3)] = -1
    return shots


def briefing_raid(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Its palette is cut with the flag as first
    painted: keeping its cloth clear round the emblem moves no pixel outside it."""
    return cut_first(scene, act, lambda first: scene(first, clear=False))


def scene(act, clear=True):
    """The picture at the moment `act`; `clear`: the flag's cloth kept darker round its emblem."""
    rnd = random.Random(47)
    fixed = np.full((H, W), -1)
    glows = []
    c = np.zeros((H, W, 3))
    y, x = grid(H, W)
    sky(c, MOONLIT, 220, rnd, stars=200)
    moon(c, glows)
    f = rift_light()
    ridge(c, 210, 44, 14, rnd, HILLS, lambda x, y: 0.15 + 0.5 * np.clip(1 - np.abs(x - RX) / 320, 0, 1), sharp=True)
    ground = y >= HORIZON
    terrain(c, ground, PLAIN, 0.12 + (y - HORIZON) / 360, -1, rnd, grain=0.3, cells=40)
    c[ground] = c[ground] + (RIFT_L * 0.4 * f[..., None] ** 1.5 + VIOLET * 0.2 * f[..., None])[ground]
    c[(y == HORIZON)] = hexf(HILLS[3])
    c += VIOLET * (0.12 * f * (y < HORIZON))[..., None]  # the haze over the rift
    rift(c, fixed, rnd, glows)
    shots = outpost(c, fixed, rnd, glows, act, clear)
    for who, run, bx, foot, h in SWARM:
        pose = act.pose(who)
        beast(c, fixed, RUNS[run][pose], bx, foot - h, h, False, rnd, grow=h // 5 if pose else 0)
    for ((sx, sy), _), (who, _, still, aim) in zip(shots, GUNNERS):
        if act.fires(who):
            man = shots[0][1] if who == 'right' else np.zeros((H, W), bool)  # the one before him hides his tracer
            before = c[man], fixed[man]
            muzzle(c, fixed, sx, sy, -1, glows, 0.8)
            # In motion it leaves the muzzle, with no halo: so long, it would light the beam and the hills.
            # The still picture keeps it in the air.
            to, at = (still, (0.45, 0.65)) if act.firing is None else (aim, (0, 0.97))
            tracer(c, fixed, (sx - 6, sy), to, '#ffd27a', '#fff8e0', at,
                   glows if act.firing is None else [], 0.8)
            c[man], fixed[man] = before
    # The nearest one, leaping through the foreground, the rift's light along its side.
    pose = act.pose('near')
    beast(c, fixed, RUNS['xeno0'][pose], 4, 196, 172, False, rnd, near=True, grow=34 if pose else 0)
    drone(c, fixed, 600, 80, glows)
    bloom(c, fixed, glows)
    vig = 1 - 0.3 * ((x - W / 2) / (W / 2)) ** 2 - 0.15 * np.clip((y - 320) / 40, 0, 1)
    c *= np.where((fixed >= 0)[..., None], 1, vig[..., None])
    return Picture(finish(np.clip(c, 0, 1), fixed, keep=(RIFT[6], '#e8ecf8', '#c0c8e0', '#8a94b4'), look=act.look))
