"""The briefing of a xenomorph raid (survival): night on the edge of our land. A rift has torn the
plain open, burning violet and orange like the one at Seraphfall, and the xenos pour out of it and
race for our outpost on the rise, where our banner flies over the wall, a searchlight sweeps the
swarm and our defenders fire into it. The nearest of them leaps past in the foreground."""
import math
import random

from scene import BAYER, Scene, box, ell, poly

from .brief_kit import IH, IW, OURS, crawler, drone, fbm, flag, muzzle, ridge, sky, soldier, tip, tracer, trooper, xeno
from .kit import LIGHT, outline

MOONLIT = ['#03030a', '#060818', '#0a0e26', '#101636', '#182046', '#222a58']
HILLS = ['#04050e', '#080a18', '#0e1222', '#141a2e']
PLAIN = ['#05060c', '#0a0c18', '#111424', '#1a1e32', '#262a42', '#363a54']
RIFT = ['#2a0e3a', '#56186a', '#8c2a7a', '#d0483c', '#ff8a2c', '#ffd27a', '#fff6dc']
CHITIN = ['#04050a', '#0a0e1c', '#141c34', '#22304e', '#3a4e74']
DOME = ['#030406', '#0a0e12', '#182024', '#2e3c40', '#5a7070']
STEELW = ['#0a0c16', '#161a28', '#242a3c', '#363e54', '#4c5670']
MOON = (84, 32)
RX, RY = 150, 122  # the rift's middle


def rift(p, rnd):
    """The tear in the plain: a ragged lens of light, white at its heart, orange, then violet glow on
    the ground and the haze round it; embers thrown up."""
    for y in range(40, RY):  # a curtain of its light rising into the night
        t = (RY - y) / (RY - 40)
        for x in range(RX - 90, RX + 91):
            u = abs(x - RX) / 90
            v = (1 - t) * (1 - u * u) * (0.8 + 0.3 * fbm(x / 10, y / 30, 21))
            if v > 0.5 + BAYER[y & 3][x & 3] / 40:
                p.px(x, y, RIFT[1])
            elif v > 0.18 + BAYER[y & 3][x & 3] / 32:
                p.px(x, y, RIFT[0])
    for r, c, share in ((130, RIFT[0], 0.4), (90, RIFT[1], 0.5), (50, RIFT[2], 0.55)):
        p.glow(RX, RY, r, c, share, flat=0.3)
    lens = set()
    for x in range(RX - 70, RX + 71):
        u = (x - RX) / 70
        half = 15 * math.sqrt(max(0, 1 - u * u)) * (0.75 + 0.45 * fbm(x / 6, 1, 17))
        for y in range(round(RY - half * 0.55), round(RY + half * 0.45) + 1):
            lens.add((x, y))
    p.tone(lens, RIFT[2:], lambda x, y: 1.0 - math.hypot((x - RX) / 70, (y - RY) / 9) * 0.95 + 0.15 * fbm(x / 4, y / 3, 5), 0.6)
    p.pxs([(x, y) for x, y in lens if (x, y - 1) not in lens], RIFT[3])
    outline(p, lens, PLAIN[0])
    for k in range(9):  # cracks running off it
        a = rnd.uniform(-0.5, 0.5) + (math.pi if k % 2 else 0)
        x, y = RX + math.cos(a) * 62, RY + math.sin(a) * 4
        pts = [(round(x), round(y))]
        for _ in range(4):
            x += math.cos(a) * rnd.uniform(6, 12)
            y += rnd.uniform(-2, 3)
            pts.append((round(x), round(y)))
        p.line(pts, RIFT[3])
    for x in range(RX - 60, RX + 61, 3):  # light rising off it
        h = rnd.randint(4, 20)
        if rnd.random() < 0.5:
            p.pxs([(x, RY - 6 - j) for j in range(0, h, 2)], RIFT[2] if h > 12 else RIFT[3])
    for _ in range(40):
        p.px(RX + rnd.randint(-80, 80), RY - rnd.randint(8, 60), RIFT[rnd.choice((3, 4, 5))])


def outpost(p, rnd):
    """Our outpost on the rise: a steel wall with spikes, a tower with its searchlight, our banner."""
    rise = poly((330, IH), (360, 112), (400, 100), (480, 96), (480, IH))
    # The rise was one flat dark slab, a quarter of the picture with nothing in it (review,
    # 2026-12-19): its slope now catches the moon in patches, rocks and stakes stand on it.
    p.tone(rise, PLAIN, lambda x, y: 0.6 - (y - 96) / 130 + 0.4 * fbm(x / 12, y / 7, 8), 0.6)
    p.pxs([(x, y) for x, y in rise if (x, y - 1) not in rise], '#5a6890')  # the moon on its crest
    for x, y, r in ((372, 132, 6), (410, 150, 9), (452, 124, 5), (466, 164, 8), (388, 168, 5)):  # rocks
        rock = ell(x - r, y - r * 0.6, x + r, y + r * 0.5)
        p.tone(rock, PLAIN, lambda a, b, x=x, y=y, r=r: 0.85 - (b - y + r * 0.6) / (r * 1.4) - (a - x) / (r * 3), 0.4)
        p.pxs([(a, b) for a, b in rock if (a, b - 1) not in rock and a < x + r // 2], '#5a6890')
        outline(p, rock, PLAIN[0])
    for x, y in ((356, 142), (398, 128), (430, 146), (424, 112), (470, 138)):  # sharpened stakes against the swarm
        p.line([(x, y), (x - 6, y - 8)], PLAIN[0], 3)
        p.line([(x, y), (x - 6, y - 8)], STEELW[3])
        p.line([(x - 1, y), (x - 6, y - 7)], STEELW[4])
        p.px(x - 6, y - 8, '#8a94b4')
    wall = set()
    for x in range(372, 480, 6):
        wall |= box(x, 80 + (x % 4 == 0), x + 5, 104)
        wall |= {(x + 2, 77 + (x % 4 == 0)), (x + 2, 78 + (x % 4 == 0)), (x + 3, 79)}
    p.tone(wall, STEELW, lambda x, y: 0.55 - (x - 372) / 300 - (y - 80) / 60, 0.4)
    for x in range(372, 480, 6):
        p.line([(x, 80), (x, 104)], STEELW[0])
    tower = box(440, 42, 460, 104)
    p.tone(tower, STEELW, lambda x, y: 0.5 - (x - 440) / 40, 0.4)
    p.fill(box(436, 38, 464, 46), STEELW[3])
    p.fill(box(436, 38, 464, 38), STEELW[4])
    outline(p, wall | tower | box(436, 38, 464, 46))
    for wx, wy in ((446, 56), (446, 74)):
        p.fill(box(wx, wy, wx + 8, wy + 4), LIGHT[3])
        p.fill(box(wx, wy + 3, wx + 8, wy + 4), LIGHT[2])
        p.line([(wx + 4, wy), (wx + 4, wy + 4)], STEELW[1])
    # The searchlight's beam sweeping down onto the swarm.
    lamp = (436, 44)
    end = (286, 146)
    dx, dy = end[0] - lamp[0], end[1] - lamp[1]
    n = math.hypot(dx, dy)
    for y in range(lamp[1], end[1] + 8):
        for x in range(end[0] - 30, lamp[0] + 1):
            t = ((x - lamp[0]) * dx + (y - lamp[1]) * dy) / n / n
            d = abs((x - lamp[0]) * dy - (y - lamp[1]) * dx) / n
            half = 1.5 + t * 16
            if 0 < t <= 1 and d < half:
                k = 1 - d / half
                if k > 0.55 + BAYER[y & 3][x & 3] / 50:
                    p.px(x, y, '#6a80a8')
                elif k * 0.9 > BAYER[y & 3][x & 3] / 16:
                    p.px(x, y, '#34405e')
    p.fill(ell(end[0] - 22, end[1] - 6, end[0] + 22, end[1] + 6), '#34405e')
    p.fill(ell(end[0] - 14, end[1] - 4, end[0] + 14, end[1] + 4), '#6a80a8')
    p.fill(ell(lamp[0] - 4, lamp[1] - 3, lamp[0] + 2, lamp[1] + 3), '#e8f0ff')
    flag(p, 450, 38, 30, OURS, w=30, wave=1.0, side=-1, phase=1.2)
    # Two of ours on the wall firing down into them.
    shots = []
    for x in (380, 404):
        body = trooper(p, 'aim_r', x - 20, 66, 28, soldier(OURS), flip=True, rim='#9cb4d8', side=(0, -1))
        shots.append(tip(body, -1, (0.1, 0.4)))
    p.tone(box(372, 84, 434, 104), STEELW, lambda x, y: 0.45 - (y - 84) / 50, 0.4)  # the parapet in front of them
    p.fill(box(372, 84, 434, 84), STEELW[4])
    for x in range(372, 434, 6):
        p.line([(x, 85), (x, 104)], STEELW[0])
    outline(p, box(372, 84, 434, 104))
    return shots


def intro_raid():
    rnd = random.Random(47)
    p = Scene(IW, IH)
    sky(p, MOONLIT, 0, 110)
    for _ in range(140):
        x, y = rnd.randrange(IW), rnd.randrange(100)
        p.px(x, y, ('#3a4270', '#6a74a0', '#c8d0ec')[0 if rnd.random() < 0.6 else 1 if rnd.random() < 0.8 else 2])
    mx, my = MOON
    p.glow(mx, my, 24, MOONLIT[5], 0.5)
    moon = ell(mx - 11, my - 11, mx + 11, my + 11)
    p.tone(moon, ['#5a6488', '#8a94b4', '#c0c8e0', '#e8ecf8'], lambda x, y: 0.95 - math.hypot(x - mx + 5, y - my + 5) / 26, 0.5)
    for cx, cy, r in ((mx + 3, my - 2, 3), (mx - 4, my + 4, 2), (mx + 5, my + 6, 2)):
        p.fill(ell(cx - r, cy - r, cx + r, cy + r), '#8a94b4')
    ridge(p, 104, 22, 50, 13, HILLS, lambda x, y: 0.2 + max(0, 1 - abs(x - RX) / 160) * 0.5, rough=0.2, sharp=True)
    ground = box(0, 106, IW - 1, IH - 1)
    p.tone(ground, PLAIN, lambda x, y: 0.15 + (y - 106) / 180 + max(0, 0.5 - math.hypot(x - RX, (y - RY) * 3) / 300) + 0.12 * fbm(x / 9, y / 4, 6), 0.6)
    p.fill(box(0, 106, IW - 1, 106), HILLS[3])
    rift(p, rnd)
    shots = outpost(p, rnd)
    # The swarm: out of the rift and running for the rise, small with distance.
    far = xeno(CHITIN[1:], DOME[1:], ('#58d040', '#a8e870'))
    for ref, x, foot, h in (('xeno1', 196, 124, 14), ('xeno0', 222, 128, 16), ('xeno2', 250, 126, 15), ('xeno1', 214, 142, 22),
                            ('xeno2', 262, 146, 26), ('xeno0', 300, 136, 22), ('xeno1', 318, 158, 30), ('xeno2', 178, 166, 34),
                            ('xeno0', 342, 128, 18), ('xeno1', 276, 122, 12), ('xeno2', 120, 128, 13), ('xeno0', 160, 130, 15)):
        body = crawler(p, ref, x, foot - h, h, far, rim=RIFT[4], side=(-1, 0))
        p.pxs([(a, b) for a, b in body if (a, b - 1) not in body and (a, b - 2) not in body], '#5a6890')  # the moon on their backs
    for (x, y), (tx, ty) in zip(shots, ((300, 132), (262, 136))):
        muzzle(p, x, y, -1)
        tracer(p, (x - 3, y), (tx, ty), LIGHT[3], LIGHT[5], (0.3, 0.7))
    # The nearest one, leaping through the foreground, the rift's light on its back.
    near = xeno(CHITIN, DOME)
    crawler(p, 'xeno0', 2, 98, 86, near, rim=RIFT[4], side=(1, 0))
    drone(p, 300, 40)
    return p

