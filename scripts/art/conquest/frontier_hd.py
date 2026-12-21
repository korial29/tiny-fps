"""The frontier briefing (deathmatch against mercenaries) at 960 x 360, rendered in light like the
intros (the user, 2026-12-20: every picture like intro-krigare and intro-terran, not the 480 drawing
enlarged; field_hd.py). frontier.py's composition, coordinates doubled: on the plain below the
buttes a hired company holds a camp walled with scrap sheets, its watchtower flying the
mercenaries' coin; in the foreground, on the rocks above the track, two of ours size it up beside
the stake where our banner claims the land. The empty desert is deliberate (the review of
2026-12-19).

One key light: the low gold sun over the camp, on the right. The faces turned to it glow (the
scouts' fronts, the sheets' right edges, the buttes' sunward walls), the rest takes the sky's cool
blue; the shadows reach back towards us and to the left; the far plain fades into a gold haze."""
import math
import random

import numpy as np

from .actors import STILL, Actor, cut_first
from .brief_hd import finish
from .brief_kit import FIRE, KHAKI, OURS
from .field_hd import bloom, clouds, drone, flag, ridge, sky, smoke, sun, terrain, troop
from .lost_hd import noise, poly, ramp
from .field_hd import selout
from .realism import Picture, edge, grid, hexf, shadow

W, H = 960, 360
SUN = (808, 112)
HORIZON = 196
SUN_L = np.array([1.0, 0.84, 0.56])  # the gold sun
SKY_L = np.array([0.42, 0.48, 0.7])  # the shade's light
GOLDEN = ('#2c3858', '#46506c', '#6a6676', '#957a74', '#c4946c', '#e8b878', '#f8d898')
BUTTE = ('#3a3450', '#4a4060', '#5c4c66', '#705a6a', '#9a7468', '#c89070')
PLAIN = ('#3a2a22', '#5a3e2a', '#7c5634', '#a07040', '#c4904e', '#e2b468')
ROCK = ('#1c1418', '#30221e', '#4a3426', '#684a30', '#8e663c', '#b88a50', '#dcae6c')
RUST = ('#24140e', '#462416', '#6c3a1e', '#945428', '#b87438', '#dc9a58')
STEEL = ('#1e1e28', '#4a4c58', '#7c7e8c', '#b4b6c2', '#e8eaf2')
TENT = ('#2a2418', '#4c4230', '#786a48', '#a89868', '#d4c494')
GOLD_ = '#efd68c'
RIM = '#ffe0a0'


# The figures in motion (the user, 2026-12-21; actors.py): a calm watch, nobody fires. Each pose of a
# rifleman: how far his rifle, arms and head turn down (degrees), how far his reach stays out as he looks aside, and
# how far a breath lifts him (realism.swayed); None is the picture's.
SCOUT = (None, (2.4, 0.985, 0), (4.6, 0.96, 0.002), (-1.6, 1, 0.008))
SENTRY = (None, (4.5, 0.97, 0), (-4, 0.93, 0.012))
WAVES = 6  # a flag's poses, one wave down its cloth
ACTORS = (Actor('pennant', WAVES, False), Actor('west', len(SENTRY), False), Actor('east', len(SENTRY), False),
          Actor('banner', WAVES, False), Actor('scout', len(SCOUT), False), Actor('second', len(SCOUT), False))


def lit(alb, k):
    """An albedo under the sun (k, how squarely it faces it, 0..1) and the sky's cool fill."""
    k = np.asarray(k)
    return alb * (SKY_L * 0.55 + SUN_L * (0.9 * k)[..., None])


def buttes(c, rnd):
    """Flat-topped buttes far off in the haze: their strata, their walls turned to the sun lit gold,
    the others violet; the farther, the paler."""
    y, x = grid(H, W)
    g = noise(H, W, 40, rnd, 3)
    for x0, x1, top in ((-20, 140, 124), (120, 240, 152), (300, 460, 140), (600, 680, 160), (860, 1000, 132)):
        w = x1 - x0
        m = poly([(x0, HORIZON), (x0 + w * 0.12, top + 16), (x0 + w * 0.2, top), (x1 - w * 0.22, top), (x1 - w * 0.12, top + 14),
                  (x1, HORIZON)])
        u = (x - x0) / w
        face = np.clip((u - 0.55) * 3, 0, 1) * (x0 + w / 2 < SUN[0]) + np.clip((0.45 - u) * 3, 0, 1) * (x0 + w / 2 > SUN[0])
        strata = 0.12 * np.sin((y - top) * 0.9 + 3 * g)
        t = 0.3 + 0.5 * face + strata - (y - top) / 200
        c[m] = ramp(np.clip(t, 0, 1), BUTTE)[m]
        c[edge(m, 0, -1) & m] = hexf(BUTTE[4])
        near = np.clip(1 - np.abs(x - SUN[0]) / 500, 0, 1)
        haze = 0.35 + 0.3 * near
        c[m] = c[m] * (1 - haze[m][..., None]) + (np.array([0.86, 0.66, 0.52]) * haze[..., None])[m]


def plain(c, rnd):
    """The plain: warm earth paling into a gold haze far off, wind-combed streaks, scrub, the track
    winding from our rocks to the camp's gate."""
    y, x = grid(H, W)
    m = y >= HORIZON
    near = np.clip(1 - np.hypot(x - SUN[0], (y - HORIZON) * 3) / 700, 0, 1)
    base = 0.45 + (y - HORIZON) / 500 + 0.35 * near
    terrain(c, m, PLAIN, base, 1, rnd, grain=0.25, cells=30)
    n = noise(H, W, 30, rnd, 3)
    streak = m & (np.sin(y * 1.9 + n * 3) > 0.92) & (n > 0.1)
    c[streak] = c[streak] * 0.7 + hexf(PLAIN[5]) * 0.3
    haze = np.clip(1 - (y - HORIZON) / 70, 0, 1)
    c[m] = c[m] * (1 - 0.5 * haze[m][..., None]) + (np.array([0.9, 0.72, 0.52]) * 0.5 * haze[..., None])[m]
    # The track: two ruts, its pale dust.
    track = np.zeros((H, W), bool)
    ruts = np.zeros((H, W), bool)
    for yy in range(256, H):
        t = (yy - 256) / (H - 256)
        cx = 630 - 240 * t + 52 * math.sin(t * 3.2)
        half = 8 + t * 36
        track[yy, max(0, int(cx - half)):int(cx + half) + 1] = True
        for s in (-0.55, 0.55):
            rx = int(cx + s * half)
            if 0 <= rx < W:
                ruts[yy, rx:rx + 1 + int(t * 2)] = True
    c[track] = c[track] * 0.6 + hexf(PLAIN[5]) * 0.42
    c[ruts] *= 0.62
    for _ in range(90):  # scrub tufts, lit on the sun's side
        sx, sy = rnd.randrange(W - 10), rnd.randint(HORIZON + 8, H - 2)
        if track[sy, sx]:
            continue
        r = 1 + (sy - HORIZON) // 30
        for i in range(-r, r + 1):
            hgt = r - abs(i) // 2
            c[sy - hgt:sy, sx + i] = hexf(ROCK[2]) * (1.2 if i > 0 else 0.8)
        c[sy - r - 1, sx:sx + r] = hexf(PLAIN[5])
    return track


def stone(c, x0, y0, w):
    """A stone on the plain: lit on its sun side, its shadow thrown back towards us and left."""
    y, x = grid(H, W)
    sh = np.hypot((x - x0 + w * 0.5) / (w * 0.8), (y - y0 - 2) / (w * 0.22)) < 1
    c[sh] *= 0.55
    m = np.hypot((x - x0) / (w / 2), (y - y0 + w / 6) / (w / 3)) < 1
    u, v = (x - x0) / (w / 2), (y - y0 + w / 6) / (w / 3)
    t = 0.55 + 0.3 * u - 0.25 * v
    c[m] = lit(ramp(np.clip(t, 0, 1), ROCK), np.clip(0.4 + 0.5 * u, 0, 1))[m]
    selout(c, m, 0.3)


def camp(c, fixed, rnd, glows, act):
    """The mercenaries' camp: tents over a wall of scrap sheets, a gate of two burnt truck halves, a
    watchtower of girders with its hut, searchlight and their flag; two of them on the wall walk,
    rifles over the sheets. The sun behind it on the right: right edges bright, faces in a warm
    shade."""
    y, x = grid(H, W)
    base = 260
    for tx, w, h in ((492, 52, 32), (564, 40, 26), (668, 60, 36), (840, 44, 28)):  # tents over the wall
        m = poly([(tx, base - 36), (tx + w // 2, base - 36 - h), (tx + w, base - 36)])
        u = (x - tx) / w
        c[m] = lit(ramp(np.clip(0.3 + 0.55 * u, 0, 1), TENT), np.clip(u, 0, 1))[m]
        selout(c, m, 0.3)
    # The watchtower: girder legs, crossed braces, the hut, its roof, the searchlight.
    tx = 744
    tower = np.zeros((H, W), bool)
    for (ax, ay), (bx, by), th in (((tx - 24, base - 12), (tx - 12, 116), 2.2), ((tx + 24, base - 12), (tx + 12, 116), 2.2)):
        vx, vy = bx - ax, by - ay
        t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
        tower |= np.hypot(x - ax - t * vx, y - ay - t * vy) < th
    braces = np.zeros((H, W), bool)
    for y0 in range(120, base - 8, 28):
        for s in (1, -1):
            ax, ay, bx, by = tx - 18 * s, y0 + 28, tx + 16 * s, y0
            vx, vy = bx - ax, by - ay
            t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
            braces |= np.hypot(x - ax - t * vx, y - ay - t * vy) < 1.0
    c[braces & ~tower] = hexf(RUST[1])
    c[tower] = lit(hexf(RUST[2]), np.clip((x - tx) / 30 + 0.4, 0, 1))[tower]
    hut = (x >= tx - 22) & (x < tx + 22) & (y >= 92) & (y < 116)
    c[hut] = lit(ramp(np.clip(0.3 + (x - tx + 22) / 44 * 0.5, 0, 1), RUST), np.clip((x - tx) / 22 * 0.6 + 0.3, 0, 1))[hut]
    c[hut & ((x - tx) % 8 == 0)] *= 0.6
    roof = poly([(tx - 28, 92), (tx, 76), (tx + 28, 92)])
    c[roof] = lit(ramp(np.clip(0.3 + (x - tx + 28) / 56 * 0.6, 0, 1), STEEL), np.clip((x - tx) / 28 + 0.4, 0, 1))[roof]
    win = (x >= tx - 14) & (x < tx + 8) & (y >= 98) & (y < 106)
    c[win] = hexf('#1a1418')
    head = np.hypot(x - tx + 6, y - 101) < 3.2  # the one on watch in the window
    c[head] = hexf(ROCK[3])
    c[head & (x > tx - 6)] = hexf(ROCK[5])
    lamp = np.hypot(x - tx - 29, y - 101) < 5
    c[lamp] = hexf(STEEL[3])
    c[100:103, tx + 29:tx + 32] = hexf('#fff8e0')
    glows.append((tx + 31, 101, 10, 0.3, hexf('#fff2c8')))
    ring = selout(c, tower | hut | roof | lamp, 0.3)
    fixed[ring] = -1
    flag(c, fixed, tx, 76, 44, 40, KHAKI[1:] + [GOLD_], side=-1, phase=1.0, wave=0.8, key=SUN, emblem=False,
         pole=('#2a2a34', '#8a8c98', '#e0e2ea'), blown=act.pose('pennant') / WAVES)
    # Their coin on it, riding the cloth's wave (field_hd.flag's fold, 18 of its 40 px out).
    fold = lambda blown: 0.8 * 4 * 0.7 * math.sin(0.45 * 5.2 + 1.0 - 2 * math.pi * blown)
    cy = 44 + round(fold(act.pose('pennant') / WAVES) - fold(0))
    coin = np.hypot(x - tx + 18, y - cy) < 4.5
    c[coin] = hexf(GOLD_)
    c[coin & (np.hypot(x - tx + 18, y - cy) < 2)] = hexf('#a88440')
    # Two of them on the wall walk, rifles up over the sheets, the sun on their right.
    for who, ref, mx, my, h in (('west', 'aim_q', 476, 182, 50), ('east', 'aim_r', 820, 186, 48)):
        troop(c, fixed, ref, mx, my, h, True, KHAKI, SUN, RIM, bounce=(0.38, 0.42, 0.62),
              sway=SENTRY[act.pose(who)])
    # The wall of scrap sheets, each its own height, rust or steel, rivets, spikes on some.
    wall = np.zeros((H, W), bool)
    sx = 432
    while sx < 904:
        w = rnd.randint(16, 26)
        h = rnd.randint(36, 56)
        sheet = (x >= sx) & (x < sx + w) & (y >= base - h) & (y < base)
        cols = RUST if rnd.random() < 0.6 else STEEL
        u = (x - sx) / w
        t = 0.3 + 0.25 * u + 0.08 * np.sin(x * 0.8) + 0.06 * noise(H, W, 60, rnd, 1)
        c[sheet] = lit(ramp(np.clip(t, 0, 1), cols), 0.25 + 0.3 * u)[sheet]
        c[sheet & (x >= sx + w - 2)] = lit(hexf(cols[-1]), 0.9)  # the edge turned to the sun
        for ry in range(base - h + 6, base, 10):
            c[ry, sx + 4] = hexf(cols[-1])
        if rnd.random() < 0.5:
            for k in range(2, w - 2, 6):
                c[base - h - 4:base - h, sx + k] = hexf(STEEL[2])
        wall |= sheet
        sx += w - rnd.randint(0, 2) if not 580 <= sx <= 608 else 60
    for x0, s in ((608, 1), (652, -1)):  # the gate: two halves of a burnt-out truck
        cab = poly([(x0, base), (x0, base - 24), (x0 + s * 16, base - 28), (x0 + s * 24, base - 16), (x0 + s * 24, base)])
        c[cab] = lit(ramp(np.clip(0.35 - (y - base + 28) / 80, 0, 1), RUST[:4]), 0.3)[cab]
        wheel = np.hypot(x - x0 - s * 6, y - base + 2) < 5
        c[wheel] = hexf('#141014')
        wall |= cab
    c[wall & (y >= base - 5)] *= 0.55  # its foot in its own shade
    ring = selout(c, wall, 0.3)
    fixed[ring | wall] = -1
    sh = (y >= base) & (y < base + 10) & (x >= 420) & (x < 900)  # its shadow on the sand
    c[sh] *= (0.6 + 0.4 * (y - base) / 10)[sh][..., None]


def barrier(c, fixed):
    """A frontier post by the track: a striped arm raised on its pylon, nobody keeping it."""
    y, x = grid(H, W)
    post = (x >= 400) & (x < 408) & (y >= 280) & (y < 338)
    u = (x - 400) / 8
    c[post] = lit(ramp(np.clip(0.3 + 0.6 * u, 0, 1), STEEL), np.clip(u, 0, 1))[post]
    ax, ay, bx, by = 404, 288, 452, 232
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    arm = np.hypot(x - ax - t * vx, y - ay - t * vy) < 2.6
    stripe = (np.floor(t * 9) % 2) == 0
    c[arm] = np.where(stripe[..., None], lit(hexf(GOLD_), 0.7), lit(hexf('#2a2430'), 0.6))[arm]
    selout(c, post | arm, 0.3)
    sh = np.hypot((x - 384) / 22, (y - 338) / 4) < 1
    c[sh] *= 0.6


def rocks(c, fixed, rnd):
    """Our rocks in the foreground, against the light: their tops catching the sun, their faces
    in the sky's cool shade, cracks; the near ledge the scouts stand behind."""
    y, x = grid(H, W)
    hgt = noise(H, W, 14, rnd, 3)
    face = (hgt - np.roll(hgt, 2, 1)) * 3.5  # facets turned to the sun

    def rock(pts, base):
        m = poly(pts)
        top = edge(m, 0, -1, 2) & m
        right = edge(m, 1, 0, 2) & m
        t = base + x / 900 - (y - 230) / 300 + face + 0.05 * hgt
        c[m] = lit(ramp(np.clip(t, 0, 1), ROCK), 0.25 + 0.4 * np.clip(face, 0, 1))[m]
        c[top] = c[top] * 0.35 + SUN_L * 0.55
        c[right] = c[right] * 0.5 + SUN_L * 0.35
        ring = selout(c, m, 0.25)
        fixed[m | ring] = -1
        return m

    out = rock([(0, H), (0, 256), (44, 236), (120, 232), (192, 248), (260, 268), (320, 304), (356, H)], 0.55)
    for x0, y0, x1, y1 in ((60, 260, 104, 300), (160, 272, 192, 320), (240, 292, 280, 340)):  # cracks
        vx, vy = x1 - x0, y1 - y0
        t = np.clip(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1)
        cr = (np.hypot(x - x0 - t * vx, y - y0 - t * vy) < 1) & out
        c[cr] *= 0.45
    return rock


def briefing_frontier(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Its palette is cut with our flag as first
    painted: keeping its cloth clear round the emblem moves no pixel outside it."""
    return cut_first(scene, act, lambda first: scene(first, clear=False))


def scene(act, clear=True):
    """The picture at the moment `act`; `clear`: our flag's cloth kept darker round its emblem."""
    rnd = random.Random(23)
    fixed = np.full((H, W), -1)
    glows = []
    c = np.zeros((H, W, 3))
    y, x = grid(H, W)
    sky(c, GOLDEN, HORIZON)
    sun(c, *SUN, 12, (1.0, 0.98, 0.9), (0.9, 0.66, 0.36), 90)
    clouds(c, rnd, [(180, 48, 220, 4), (440, 28, 300, 5), (940, 60, 160, 3), (640, 72, 180, 3)],
           (1.0, 0.82, 0.55), (0.3, 0.3, 0.42), SUN[0])
    buttes(c, rnd)
    plain(c, rnd)
    for sx, sy, w in ((412, 300, 28), (796, 320, 40), (904, 280, 24), (500, 344, 32), (340, 232, 16), (880, 232, 16)):
        stone(c, sx, sy, w)
    smoke(c, rnd, [(548, 216, 14, -0.6, 120), (704, 216, 10, -0.6, 80)], (0.5, 0.42, 0.42), (0.85, 0.7, 0.58), alpha=0.7)
    camp(c, fixed, rnd, glows, act)
    barrier(c, fixed)
    rock = rocks(c, fixed, rnd)
    # Our banner on its stake in a cairn, the two scouts sizing the camp up, the sun on their fronts.
    flag(c, fixed, 68, 244, 108, 72, OURS, side=1, phase=1.6, wave=0.9, key=SUN,
         blown=act.pose('banner') / WAVES, clear=2.5 * clear)
    cairn = (np.abs(x - 68) < 9) & (y >= 238) & (y < 248)
    c[cairn] = lit(ramp(np.clip(0.4 + (x - 60) / 30, 0, 1), ROCK), 0.4)[cairn]
    c[cairn & (y < 240)] = hexf(ROCK[5])
    for who, ref, sx, sy, h in (('scout', 'aim_q', 128, 136, 124), ('second', 'aim_r', 196, 154, 118)):  # larger than the 480's, to read their faces
        man = lambda c, fixed, sway: troop(c, fixed, ref, sx, sy, h, False, OURS, SUN, RIM, bounce=(0.38, 0.44, 0.7),
                                           rim_k=0.6, sway=sway)
        m = man(c.copy(), fixed.copy(), None)  # the picture's pose casts the shadow, so the rocks stay still
        man(c, fixed, SCOUT[act.pose(who)])
        shadow(c, m, np.nonzero(m)[0].max(), SUN, 0, strength=0.45, length=0.12, soft=2)
    rock([(108, H), (120, 248), (176, 236), (240, 244), (292, 260), (320, H)], 0.55)  # the ledge they stand behind
    smoke(c, rnd, [(360, 262, 16, 0.2, 40)], (0.55, 0.42, 0.32), (0.9, 0.74, 0.54), alpha=0.5)  # dust off the track
    drone(c, fixed, 364, 88, glows)
    bloom(c, fixed, glows)
    sunlight = SUN_L * (0.12 * np.exp(-(np.hypot(x - SUN[0], y - SUN[1]) / 260) ** 2))[..., None]
    c += np.where((fixed >= 0)[..., None], 0, sunlight)
    vig = 1 - 0.22 * ((x - W / 2) / (W / 2)) ** 2 - 0.12 * np.clip((y - 300) / 60, 0, 1)
    c *= np.where((fixed >= 0)[..., None], 1, vig[..., None])
    return Picture(finish(np.clip(c, 0, 1), fixed, keep=(FIRE[5],), look=act.look))
