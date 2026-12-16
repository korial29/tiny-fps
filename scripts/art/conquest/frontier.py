"""The briefing of an attack on neutral land (deathmatch against mercenaries): the frontier in the
late gold light. On the plain below the buttes, a hired company holds a camp walled with scrap
sheets, its watchtower flying the mercenaries' coin. In the foreground, on the rocks above the
track, two of ours size it up beside the stake where our banner claims the land."""
import math
import random

from scene import Scene, box, ell, poly, stroke

from .brief_kit import IH, IW, KHAKI, OURS, SMOKE, STEEL, column, drone, fbm, flag, puff, sky, soldier, trooper
from .kit import GOLD, LIGHT, NIGHT, outline

GOLDEN = ['#2c3858', '#46506c', '#6a6676', '#957a74', '#c4946c', '#e8b878', '#f8d898']
BUTTE = ['#4a4060', '#5c4c66', '#705a6a', '#86686c']
PLAIN = ['#3a2a22', '#5a3e2a', '#7c5634', '#a07040', '#c4904e', '#e2b468']
ROCK = ['#1c1418', '#30221e', '#4a3426', '#684a30', '#8e663c', '#b88a50']
RUST = ['#24140e', '#462416', '#6c3a1e', '#945428', '#b87438']
SUN = (404, 56)
HORIZON = 98


def buttes(p):
    """Flat-topped buttes far off, hazy violet, their sunward faces lit."""
    for x0, x1, top, base in ((-10, 70, 62, HORIZON), (60, 120, 76, HORIZON), (150, 230, 70, HORIZON), (300, 340, 80, HORIZON),
                              (430, 500, 66, HORIZON)):
        w = x1 - x0
        m = poly((x0, base), (x0 + w * 0.12, top + 8), (x0 + w * 0.2, top), (x1 - w * 0.22, top), (x1 - w * 0.12, top + 7), (x1, base))
        p.tone(m, BUTTE, lambda x, y: 0.25 + (x - x0) / w * 0.55 - (y - top) / 120, 0.4)
        p.pxs([(x, y) for x, y in m if (x, y - 1) not in m], BUTTE[3])
        for k in range(3):  # its strata
            y = top + 6 + k * 7
            p.pxs([(x, y) for x in range(x0, x1) if (x, y) in m and x % 5], BUTTE[1 + (k == 1)])


def camp(p, rnd):
    """The mercenaries' camp: scrap sheets for a wall, a gate of two burnt truck halves, tents and a
    watchtower of girders with its searchlight and their flag. Lit from the right by the sun."""
    base = 130
    # Tents peeking over the wall.
    for x, w, h in ((246, 26, 16), (282, 20, 13), (334, 30, 18), (420, 22, 14)):
        tent = poly((x, base - 18), (x + w // 2, base - 18 - h), (x + w, base - 18))
        p.tone(tent, KHAKI, lambda a, b: 0.3 + (a - x) / w * 0.6, 0.4)
        p.line([(x + w // 2, base - 18 - h), (x + w // 2, base - 19)], KHAKI[0])
        outline(p, tent)
    # The watchtower: four girder legs, crossed braces, a hut, a searchlight.
    tx = 372
    legs = stroke([(tx - 12, base - 6), (tx - 6, 58)], 2) | stroke([(tx + 12, base - 6), (tx + 6, 58)], 2)
    braces = set()
    for y0 in range(60, base - 4, 14):
        braces |= stroke([(tx - 9, y0 + 14), (tx + 8, y0)]) | stroke([(tx + 9, y0 + 14), (tx - 8, y0)])
    p.fill(braces, RUST[1])
    p.tone(legs, RUST, lambda a, b: 0.3 + (a - tx + 10) / 20 * 0.6, 0)
    hut = box(tx - 11, 46, tx + 11, 58)
    roof = poly((tx - 14, 46), (tx, 38), (tx + 14, 46))
    p.tone(hut, RUST, lambda a, b: 0.25 + (a - tx + 11) / 22 * 0.7, 0.4)
    p.pxs([(a, b) for a, b in hut if (a - tx) % 4 == 0], RUST[1])
    p.tone(roof, STEEL, lambda a, b: 0.3 + (a - tx + 14) / 28 * 0.6, 0.3)
    p.fill(box(tx - 7, 49, tx + 4, 52), NIGHT[1])
    outline(p, legs | hut | roof, keep=braces)
    # A mercenary on watch in the hut's window, and the searchlight beside it.
    p.fill(ell(tx - 4, 48, tx - 1, 51), ROCK[3])
    p.px(tx - 3, 48, KHAKI[1])
    p.fill(ell(tx + 12, 48, tx + 17, 53), STEEL[3])
    p.px(tx + 14, 50, LIGHT[5])
    flag(p, tx, 38, 22, KHAKI[1:] + [GOLD[3]], w=20, wave=0.8, side=-1, phase=1.0, sign=False, pole=STEEL)
    coin = [(tx - 9 + dx, 23 + dy) for dx, dy in ((0, -2), (1, -2), (-1, -1), (2, -1), (-1, 0), (2, 0), (0, 1), (1, 1))]
    p.pxs(coin, GOLD[3])
    p.pxs([(tx - 9, 22), (tx - 8, 22)], NIGHT[1])
    # Mercenaries on the wall walk, rifles up over the sheets, the sun on their shoulders.
    for ref, x, y, h, fl in (('aim_q', 238, 92, 24, True), ('aim_r', 410, 94, 24, True)):
        trooper(p, ref, x, y, h, soldier(KHAKI), flip=fl, rim=LIGHT[3], side=(1, 0))
    # The wall of scrap sheets, each its own height, rust and steel, spikes on some.
    wall = set()
    x = 216
    while x < 452:
        w = rnd.randint(8, 13)
        h = rnd.randint(18, 28)
        sheet = box(x, base - h, x + w - 1, base)
        ramp = RUST if rnd.random() < 0.6 else STEEL
        p.tone(sheet, ramp, lambda a, b, x=x, w=w: 0.25 + (a - x) / w * 0.4 + 0.1 * math.sin(a * 1.6), 0.4)
        p.pxs([(x + w - 1, b) for b in range(base - h, base + 1)], ramp[1])
        for b in range(base - h + 3, base, 5):
            p.px(x + 2, b, ramp[-1])  # rivets
        if rnd.random() < 0.5:
            for k in range(1, w - 1, 3):
                p.pxs([(x + k, base - h - 1), (x + k, base - h - 2)], STEEL[2])
        wall |= sheet
        x += w - rnd.randint(0, 1) if not 290 <= x <= 304 else 30
    outline(p, wall)
    # The gate: two halves of a burnt-out truck dragged across it.
    for x0, s in ((304, 1), (326, -1)):
        cab = poly((x0, base), (x0, base - 12), (x0 + s * 8, base - 14), (x0 + s * 12, base - 8), (x0 + s * 12, base))
        p.tone(cab, RUST[:4], lambda a, b: 0.6 - (b - base + 14) / 30 + (a - x0) * s / 40, 0.4)
        p.fill(ell(x0 + s * 2 - 2, base - 3, x0 + s * 2 + 3, base + 2), NIGHT[1])
        outline(p, cab)
    p.fill(box(216, base - 3, 452, base), ROCK[1])  # the wall's foot in its own shade
    column(p, 274, 108, 60, rnd, SMOKE[2:], drift=-0.6, thin=0.75)  # cooking fires
    column(p, 352, 108, 40, rnd, SMOKE[2:], drift=-0.6, thin=0.6)


def intro_frontier():
    rnd = random.Random(23)
    p = Scene(IW, IH)
    sky(p, GOLDEN, 0, HORIZON)
    sx, sy = SUN
    for r, c in ((40, GOLDEN[5]), (24, GOLDEN[6]), (12, LIGHT[4])):
        p.glow(sx, sy, r, c, 0.7)
    p.fill(ell(sx - 6, sy - 6, sx + 6, sy + 6), LIGHT[5])
    for cx, cy, w in ((90, 24, 90), (220, 14, 120), (470, 30, 60)):  # long clouds lit underneath
        for k in range(3):
            p.fill(box(cx - w // 2 + k * 7, cy + k * 2, cx + w // 2 - k * 9, cy + k * 2), GOLDEN[2 + k])
    buttes(p)
    # The plain, warmer toward the sun, a track winding through it to the camp's gate.
    plain = box(0, HORIZON, IW - 1, IH - 1)
    p.tone(plain, PLAIN, lambda x, y: 0.42 + (y - HORIZON) / 260 - abs(x - sx) / 900 + 0.14 * fbm(x / 14, y / 4, 6), 0.6)
    for y in range(HORIZON, IH, 3):  # wind-combed streaks
        for x in range(IW):
            if fbm(x / 22, y / 2, 8) > 0.35:
                p.px(x, y, PLAIN[4])
    p.fill(box(0, HORIZON, IW - 1, HORIZON), BUTTE[2])
    track = set()
    ruts = set()
    for y in range(128, IH):
        t = (y - 128) / (IH - 128)
        cx = 315 - 120 * t + 26 * math.sin(t * 3.2)
        half = 4 + t * 18
        track |= {(x, y) for x in range(round(cx - half), round(cx + half) + 1)}
        ruts |= {(round(cx - half * 0.55), y), (round(cx + half * 0.55), y)}
    p.tone(track, PLAIN, lambda x, y: 0.62 + 0.12 * fbm(x / 5, y / 3, 3), 0.5)
    p.pxs(ruts, PLAIN[2])
    p.pxs([(x, y) for x, y in track if (x - 1, y) not in track or (x + 1, y) not in track], PLAIN[2])
    for _ in range(40):  # scrub
        x, y = rnd.randrange(IW), rnd.randint(HORIZON + 4, IH - 1)
        if (x, y) not in track:
            n = 1 + (y - HORIZON) // 20
            p.pxs([(x + i, y - abs(i) % 2) for i in range(-n, n + 1)], ROCK[2])
            p.px(x, y - 1, PLAIN[5])
    for x, y, w in ((206, 150, 14), (398, 160, 20), (452, 140, 12), (250, 172, 16), (170, 116, 8), (440, 116, 8)):  # stones
        st = ell(x - w // 2, y - w // 3, x + w // 2, y + 1)
        p.fill(ell(x - w // 2 - 2, y - 1, x + w // 2 + 4, y + 3), PLAIN[1])
        p.tone(st, ROCK, lambda a, b, x=x, y=y, w=w: 0.75 + (a - x) / w * 0.6 - (b - y + w / 3) / w, 0.5)
        outline(p, st)
    camp(p, rnd)
    # A frontier post by the track: a striped barrier arm raised on its pylon, nobody keeping it.
    post = box(200, 140, 203, 168)
    arm = stroke([(202, 144), (226, 116)], 2)
    p.tone(post, STEEL, lambda a, b: 0.3 + (a - 200) / 4 * 0.6, 0)
    for k, (x, y) in enumerate(sorted(arm)):
        p.px(x, y, GOLD[3] if (x // 4) % 2 else NIGHT[2])
    outline(p, post | arm)
    p.fill(box(197, 166, 206, 169), ROCK[2])
    # Our rocks in the foreground: two of ours look the camp over, our banner on its stake claims it.
    out = poly((0, IH), (0, 128), (22, 118), (60, 116), (96, 124), (130, 134), (160, 152), (178, IH))
    p.tone(out, ROCK, lambda x, y: 0.4 + x / 400 - (y - 116) / 170 + 0.2 * fbm(x / 6, y / 6, 2), 0.5)
    p.pxs([(x, y) for x, y in out if (x, y - 1) not in out], ROCK[5])
    p.pxs([(x, y) for x, y in out if (x + 1, y) not in out], ROCK[4])
    for x0, y0, x1, y1 in ((30, 130, 52, 150), (80, 136, 96, 160), (120, 146, 140, 170)):  # cracks
        p.line([(x0, y0), (x1, y1)], ROCK[1])
    outline(p, out)
    flag(p, 34, 122, 54, OURS, w=34, wave=0.9, side=1, phase=1.6)
    p.fill(box(30, 119, 38, 123), ROCK[2])  # the cairn holding the stake
    p.fill(box(31, 118, 37, 118), ROCK[4])
    kinds = soldier(OURS)
    trooper(p, 'aim_q', 70, 84, 46, kinds, rim=LIGHT[3], side=(1, 0))
    trooper(p, 'aim_r', 98, 92, 44, kinds, rim=LIGHT[3], side=(1, 0))
    p.tone(poly((54, IH), (60, 124), (88, 118), (120, 122), (146, 130), (160, IH)), ROCK,
           lambda x, y: 0.55 + (x - 60) / 200 - (y - 118) / 80 + 0.15 * fbm(x / 5, y / 5, 1), 0.5)  # the near ledge they stand behind
    ledge = poly((54, IH), (60, 124), (88, 118), (120, 122), (146, 130), (160, IH))
    p.pxs([(x, y) for x, y in ledge if (x, y - 1) not in ledge], ROCK[5])
    outline(p, ledge)
    puff(p, 180, 128, 10, rnd, PLAIN[2:5], lit=(0.8, -0.6), thin=0.6)  # dust off the track
    drone(p, 182, 44)
    return p

