"""The Terran advisor: a veteran marine officer on his ship's bridge, traced from a capture of the
marine turned three quarters: scarred, grey crew cut, in cobalt dress armour, his gloved fist planted
on the war table beside the hologram of the planet that turns over it."""
import math

from scene import Scene, box, ell, poly, rgb, stroke

from .advisor import SKIN7, hair, reduce, step
from .kit import ANY, COBALT, ICE, INK, SAND, SILVER

IW, IH = 480, 180
GLOBE = (194, 120, 28)  # the hologram's centre and radius
TOP = 150  # the table's far edge
OX, OY = -28, 12  # where the capture sits, from the first framing that face() was painted on
HOLO = ['#0a2a6a', '#1c54c8', '#3a8cff', '#7cc8ff', '#d4f0ff']
NAVY = ['#050a24', '#0a1650', '#14288a', '#2440c8', '#4a6cff', '#a8b8ff']
WALL = ['#05070f', '#0a0e1c', '#111a2e', '#1a2742', '#25385a']


def bridge(p):
    """The bridge behind him: a long viewport on space and the planet's dawn rim, ribbed walls,
    consoles' lights."""
    p.fill(box(0, 0, IW - 1, IH - 1), WALL[1])
    port = poly((14, 14), (300, 8), (300, 104), (14, 98))
    p.fill(port, '#03030a')
    for k in range(140):  # the stars
        x, y = (k * 97) % 300 + 14, (k * 61) % 96 + 8
        if (x, y) in port:
            p.px(x, y, SILVER[2 + (k % 3 == 0) + (k % 11 == 0)])
    planet = ell(-120, 70, 330, 330)
    p.tone({q for q in planet if q in port}, ['#120a14', '#2a1418', '#4e2a20'] + SAND[3:5],
           lambda x, y: 1.25 - math.hypot(x - 105, y - 200) / 135 + (x - 300) / 900, 0.5)
    rim = {(x, y) for x, y in planet if (x, y - 1) not in planet and (x, y) in port}
    p.pxs(rim, SAND[5])
    p.pxs([(x, y + 1) for x, y in rim], '#ffb070')
    for x0 in (14, 110, 205, 300):  # the viewport's ribs
        rib = poly((x0 - 5, 8), (x0 + 5, 8), (x0 + 4, 106), (x0 - 4, 106))
        p.tone(rib, WALL, lambda x, y, x0=x0: 0.55 - abs(x - x0) / 14 + (y < 60) * 0.1, 0.3)
        p.pxs([(x0 - 1, y) for y in range(10, 104)], WALL[4])
    sill = box(0, 100, IW - 1, 112)
    p.tone(sill, WALL, lambda x, y: 0.7 - (y - 100) / 18, 0.2)
    p.line([(0, 100), (IW - 1, 100)], COBALT[2])
    # The wall on the right: panels, a door's frame, screens.
    for x0 in range(304, IW, 44):
        panel = box(x0 + 2, 6, x0 + 40, 98)
        p.tone(panel, WALL, lambda x, y, x0=x0: 0.45 + (x - x0) / 160 - y / 400, 0.3)
        p.line([(x0 + 2, 6), (x0 + 2, 98)], WALL[0])
        p.line([(x0 + 3, 6), (x0 + 3, 98)], WALL[3])
        for k in range(3):
            y = 20 + k * 26 + (x0 % 3) * 4
            p.fill(box(x0 + 10, y, x0 + 30, y + 3), COBALT[1])
            p.pxs([(x0 + 10 + j, y + 1) for j in range(0, 18, 3)], COBALT[3 + (k + x0) % 2])
    for x in range(0, IW, 9):  # the strip lights along the sill
        p.px(x, 104, COBALT[4] if x % 27 else ICE[4])


def table(p):
    """The war table: a slanted steel top with a lit edge, the projector set in it under the globe."""
    top = poly((0, TOP), (IW - 1, TOP), (IW - 1, 172), (0, 172))
    p.tone(top, ['#0a0e18', '#121a2a', '#1c2a40', '#2a3c58'], lambda x, y: 0.7 - math.hypot(x - GLOBE[0], y - 160) / 260, 0.4)
    for x in range(0, IW, 24):  # the table's grid
        p.line([(x, TOP + 1), (x + (x - 240) // 14, 171)], '#16233a')
    p.line([(0, TOP), (IW - 1, TOP)], COBALT[3])
    p.line([(0, TOP + 1), (IW - 1, TOP + 1)], COBALT[1])
    front = box(0, 173, IW - 1, IH - 1)
    p.tone(front, WALL, lambda x, y: 0.35 - (y - 173) / 14, 0.3)
    p.line([(0, 172), (IW - 1, 172)], SILVER[2])
    p.line([(0, 173), (IW - 1, 173)], INK)
    gx = GLOBE[0]
    pad = ell(gx - 20, 158, gx + 20, 168)
    p.tone(pad, SILVER, lambda x, y: 0.75 - (y - 158) / 16, 0.3)
    p.fill(ell(gx - 14, 160, gx + 14, 166), HOLO[1])
    p.fill(ell(gx - 8, 161, gx + 8, 165), HOLO[3])


def hologram(p):
    """The planet as light: a dithered beam up from the projector, the globe's lit half, its
    meridians and the territories' borders, scan lines."""
    gx, gy, R = GLOBE
    cone = poly((gx - 12, 162), (gx + 12, 162), (gx + R * 0.8, gy + 10), (gx - R * 0.8, gy + 10))
    p.pxs([(x, y) for x, y in cone if (x + 2 * y) % 4 == 0], HOLO[1])
    p.pxs([(x, y) for x, y in cone if (x + 2 * y) % 8 == 0 and abs(x - gx) < 6], HOLO[3])
    for y in range(gy - R, gy + R + 1):
        for x in range(gx - R, gx + R + 1):
            d = math.hypot(x - gx, y - gy) / R
            if d > 1:
                continue
            zz = math.sqrt(1 - d * d)
            lon = math.atan2(x - gx, zz * R) + 0.6
            lat = math.asin(max(-1, min(1, (y - gy) / R)))
            land = math.sin(lon * 3) * math.cos(lat * 2.4) + 0.6 * math.sin(lon * 5 + lat * 4) > 0.35
            edge = d > 0.93
            grid = abs(math.sin(lon * 6)) < 0.09 or abs(math.sin(lat * 6)) < 0.08
            scan = y % 3 == 0
            if edge:
                c = HOLO[4] if d > 0.97 else HOLO[3]
            elif land:
                border = abs(math.sin(lon * 3 + lat * 2)) < 0.12
                c = HOLO[4] if border else (HOLO[3] if not scan else HOLO[2])
            elif grid:
                c = HOLO[2]
            elif (x + y) % 2 == 0 and not scan:
                c = HOLO[1]
            else:
                continue
            p.px(x, y, c)
    for k, (a, b) in enumerate(((0.4, -0.3), (-0.5, 0.25), (0.15, 0.55))):  # the territories' markers
        x, y = round(gx + a * R), round(gy + b * R)
        mark = '#ff7a3a' if k == 0 else HOLO[4]
        p.pxs([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], mark)
        p.px(x, y, '#ffffff')
        p.line([(x, y), (x + 10, y - 8), (x + 22, y - 8)], HOLO[3])


def officer_kinds():
    """How the marine's capture is inked as the officer: his skin warm, his red plates cobalt dress
    armour, the black suit under them navy-black, the lit edges of the plates pale."""
    return [
        (lambda r, g, b, u, v: v < 0.42 and r > g * 1.04 and g > b * 1.06 and r - g < 75 and r > 50, SKIN7[1:], 0.08, 0.72),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3, NAVY, 0.1, 0.62),
        (lambda r, g, b, u, v: max(r, g, b) > 90, SILVER[1:4], 0.25, 0.8),
        (ANY, ['#04050a', '#0a0c16', '#141a2c', '#1e2842'], 0.0, 0.3),
    ]


ARM = {(x, y) for x in range(302) for y in range(84, IH)}  # his right arm, from the shoulder down, and the table under it


def officer(p):
    """The marine's capture as the officer, turned three quarters to the globe; the table hides him
    below its edge. His right arm is a second capture of the same bust, the arm pinned (demo/shots-pins.ts,
    terran): reaching ahead, the fist planted on the table beside the globe (the user, 2026-12-16)."""
    clip = box(0, 0, IW - 1, TOP - 1)
    bg = p.im.copy().load()
    body = p.figure('conquest-art/marine_bust', 222 + OX, 8 + OY, 172, officer_kinds(), o=INK, stable=True, clip=clip,
                    rim=HOLO[2], side=(-1, 0))
    for q in ARM:
        p.a[q] = bg[q]
    arm = p.figure('conquest-art/marine_advisor', 222 + OX, 8 + OY, 172, officer_kinds(), o=INK, stable=True, clip=ARM,
                   rim=HOLO[2], side=(-1, 0))
    suit = {rgb(c): rgb(n) for c, n in zip(['#0a0c16', '#141a2c', '#1e2842'], NAVY[1:4])}
    for x, y in arm:  # the vambrace's shell over the table, dark in the capture: its cobalt in the globe's light
        if x >= 254 and y >= 138 and p.a[x, y] in suit:
            p.a[x, y] = suit[p.a[x, y]]
    knuckles(p, {(x, y) for x, y in arm if x < 260 and y > 137})
    return (body - ARM) | arm


GLOVE = ['#04050a', '#0c0e1a', '#1a1e30', '#2c3250', '#4a5478', '#7a86b0']


def knuckles(p, fist):
    """His gloved fist planted upright on the table, as when one bangs it down, painted over the
    traced one: the knuckle ridge and the back of the fingers out to the globe and lit by it, the
    four fingers stacked index to little, little finger on the table, a crease between each,
    their curled tips in towards his body; the thumb wrapped over the index on top."""
    rows = ((144, 148), (149, 153), (154, 158), (159, 164))  # index, middle, ring, little
    for x, y in fist:
        p.px(x, y, GLOVE[1])
    for k, (y0, y1) in enumerate(rows):
        for y in range(y0, y1 + 1):
            for x in range(232, 260):
                q = (x, y + (x - 240) // 8)  # the creases fall a little towards his body
                if q not in fist:
                    continue
                if y == y1:
                    c = GLOVE[0]
                elif x < 238:
                    c = GLOVE[4] if y == y0 else GLOVE[3]  # the knuckle, to the globe
                elif x < 251:
                    c = GLOVE[3] if y == y0 else GLOVE[2]  # the back of the finger
                else:
                    c = GLOVE[2] if y == y0 else GLOVE[1]  # the curled tip, turned in
                p.px(*q, c)
    thumb = poly((240, 140), (256, 139), (258, 143), (250, 145), (240, 144))
    p.pxs([q for q in thumb if q in fist], GLOVE[3])
    p.pxs([q for q in stroke([(241, 140), (256, 139)]) if q in fist], GLOVE[5])  # its top, lit
    p.pxs([q for q in stroke([(241, 144), (252, 145)]) if q in fist], GLOVE[0])  # its shadow on the index
    p.pxs([q for q in fist if (q[0] - 1, q[1]) not in fist], HOLO[2])  # the globe's light on the knuckles


class Shifted:
    """The picture seen OX, OY away: face() keeps the coordinates it was painted at."""
    def __init__(self, p):
        self.p, self.w, self.h = p, p.w - OX, p.h - OY
        self.a = self

    def __getitem__(self, q):
        return self.p.a[q[0] + OX, q[1] + OY]

    def __setitem__(self, q, c):
        self.p.a[q[0] + OX, q[1] + OY] = c

    def px(self, x, y, c):
        self.p.px(x + OX, y + OY, c)


def face(p, body):
    """The officer's own traits over the capture's head: the earpiece gone, a grey crew cut, grey
    brows, the lines of his years, and the scar from his brow down his cheek."""
    p, body = Shifted(p), {(x - OX, y - OY) for x, y in body}
    head = [(x, y) for x in range(330, 400) for y in range(4, 70) if (x, y) in body]
    warm = {rgb(c) for c in SKIN7}
    for y in range(45, 54):  # the earpiece's boom: skin again, from the rows above
        for x in range(338, 382):
            if (x, y) in body and p.a[x, y] not in warm and (x - 1, y) in body:
                for k in range(3, 8):
                    if p.a[x, y - k] in warm:
                        p.a[x, y] = p.a[x, y - k]
                        break
    for y in range(48, 55):  # what is left of the boom, its tip past the cheek included
        for x in range(338, 364):
            if p.a[x, y] not in warm:
                p.a[x, y] = p.a[x, y - 6]
    line = lambda x: 19 + max(0, x - 352) * 0.45 if x < 382 else 36
    hair(p, [(x, y) for x, y in head if y < line(x)], ['#1a1a20', '#33333b', '#55555e', '#808088', '#a8a8b0'], 0.12, gain=1.25)
    for x, y in head:  # the brows grey: the darkest pixels round the eyes' tops
        if 26 <= y <= 29 and 348 <= x <= 384 and sum(p.a[x, y]) < 160:
            p.px(x, y, '#6a6a72' if (x + y) % 2 else '#8a8a92')
    step(p, [(x, 22 + (x % 7 == 0)) for x in range(352, 372)] + [(x, 25) for x in range(356, 368) if x % 3], SKIN7, -1)
    step(p, [(374, 31), (375, 33), (374, 35)], SKIN7, -1)  # the crow's feet
    scar = stroke([(369, 24), (371, 33), (375, 45)])
    step(p, scar, SKIN7, 2)
    step(p, [(x + 1, y) for x, y in scar], SKIN7, -2)


def advisor_terran():
    p = Scene(IW, IH)
    bridge(p)
    table(p)
    face(p, officer(p))
    hologram(p)
    return reduce(p)
