"""The Terran advisor, realistic, at 960 x 360 (Claude on the user's delegation, 2026-12-20: the
advisors redrawn like the intros; advisor_hd.py): a veteran marine officer on his ship's bridge,
traced from a capture of the marine turned three quarters: scarred, grey crew cut, in cobalt dress
armour, both forearms on the war table and his gloved hands joined, beside the hologram of the
planet that turns over it. The composition of the 480 x 180 portrait, coordinates doubled.

- The body is the game's marine posed on the shots harness (demo/shots-pins.ts, terran); one
  capture (conquest-art/marine_advisor) gives the figure at full size: his head, shoulders, chest
  and left upper arm. The pinned arm once planted a fist beside the globe (the user, 2026-12-16);
  the traced fist read as a striped slab ("ugly", the user, 2026-12-21: "more human and natural"),
  then both arms went on the table, the hands joined (the user, 2026-12-21), built as solids in the
  table's view since 2026-12-23. The model has
  mittens, so his right arm from under the shoulder plate, both forearms and the hands are
  modelled and lit in adv_terran_arm.py over the trace; the pin is left as it was.
- The key light is the hologram, cold, low on our left: it lights the side of his face and his
  hands that turn to it and falls off away from it; the planet's dawn through the viewport rims his
  crown and shoulders warm; the wall's screens leave a cool edge on his right.
- His face is the capture's, its light kept, the cigar gone and the officer's own traits painted
  over it: a grey crew cut in short strands, grey brows, lids, irises and catchlights, a closed
  mouth with its lips, the lines of his years and the scar from his brow down his cheek."""
import math
import random

import numpy as np
from PIL import Image

from .advisor_hd import H, W, blendm, dot, eye, glow, lit_trace, noise, quantise_soft
from .adv_terran_arm import arm
from .adv_terran_neck import collar, neck
from .dictator_hd import ramp
from .realism import Picture, blur, edge, grid, hexf, selout
from .terran_hd import MATERIALS, marine_kinds

GLOBE = (388, 240, 56)  # the hologram's centre and radius
TOP = 300  # the table's far edge
FX, FY, FH = 388, 40, 344  # where the capture sits, and its height
HOLO = ['#0a2a6a', '#1c54c8', '#3a8cff', '#7cc8ff', '#d4f0ff']
HOLO_LIGHT = np.array([0.45, 0.75, 1.0])
DAWN = np.array([1.0, 0.66, 0.38])
SCREEN = np.array([0.30, 0.42, 0.85])
WALL = ['#04060c', '#0a0e1c', '#111a2e', '#1a2742', '#2a3e62']
GREY = ('#1c1c22', '#46464e', '#7c7c84', '#b4b4ba', '#e4e4e8')  # his crew cut and brows
SKIN = ('#2a1414', '#6e3e30', '#a8705a', '#d8a486', '#f4d0b4')
LIPS = ('#2a0e10', '#6e3432', '#c46c62')
IRIS = ('#1e2a26', '#4e6a5c', '#8aa894')
CATCH = '#fff8f0'
# The marines' materials (terran_hd.py), his skin warmer and lighter: a face seen close.
OWN = dict(MATERIALS, skin=(('#2e1616', '#b07a5e', '#f6d6bc'), 1.5, 0.97))
# His skin's steps, kept exact through the palette's cut, so the face's light runs smooth.
SKIN_STEPS = ('#3a1e1c', '#4e2a24', '#64382c', '#7a4636', '#8e5644', '#a26a52', '#b87e64', '#cc9478', '#e0ac90',
              '#f0c4a8')
# The finished picture's colours, taken as they are, so a retouch of the arms leaves every other pixel
# (the user, 2026-12-23).
LOOK = (
    '#020204', '#030307', '#03030a', '#030409', '#03030b', '#02030c', '#03040b', '#03050b', '#03040c', '#04030c', '#03050d',
    '#04060c', '#04060f', '#06060e', '#06080d', '#06080e', '#060810', '#060911', '#050913', '#070a12', '#070a15', '#080b13',
    '#080b16', '#080c16', '#090c18', '#0a0d19', '#0e0e15', '#0a0e1c', '#090d1f', '#0b0f1d', '#0b101c', '#0b0f1e', '#0b1020',
    '#0c1221', '#0d1323', '#0f1422', '#0e1424', '#2a0e10', '#0f1628', '#0f1728', '#0e152b', '#10172a', '#11192b', '#251819',
    '#0c1338', '#111a30', '#121b30', '#131c31', '#10193d', '#141e34', '#162237', '#0c164e', '#3a1e1c', '#1c263a', '#0d1956',
    '#392722', '#142159', '#362f35', '#4e2a24', '#15267f', '#1e2f6f', '#64382c', '#6e3432', '#46464e', '#684637', '#253d84',
    '#7a4636', '#424b6b', '#2b4b93', '#8e5644', '#a26a52', '#4069ba', '#7c717e', '#7c7c84', '#c46c62', '#b87e64', '#3a8cff',
    '#7b8cc1', '#cc9478', '#e0ac90', '#b4b4ba', '#7cc8ff', '#f0c4a8', '#a8b8ff', '#f0c0b0', '#abd5e7', '#d4f0ff', '#fff8f0')
# The gloves' own steps, two of them new, all neutral: no brown, no blue specks in the black leather.
LEATHER_LOOK = ('#030307', '#0e0e15', '#1f1b20', '#362f35', '#46464e', '#5c565e', '#7c717e')


def bridge(rnd):
    """The bridge behind him: a long viewport on space and the planet's dawn rim, ribbed walls,
    the wall's panels and screens on the right, the sill's strip lights."""
    y, x = grid(H, W)
    c = np.zeros((H, W, 3))
    c[:] = hexf(WALL[1])
    top = 28 - (x - 28) * 12 / 572
    bot = 196 + (x - 28) * 12 / 572
    port = (x >= 28) & (x <= 600) & (y >= top) & (y <= bot)
    space = np.stack([0.01 + 0.0 * x, 0.012 + 0.01 * (y / H), 0.035 + 0.04 * (y / H)], -1)
    c[port] = space[port]
    for _ in range(420):  # the stars, a few bright ones with a cross
        sx, sy = rnd.uniform(28, 600), rnd.uniform(16, 208)
        k = rnd.random() ** 3
        ix, iy = int(sx), int(sy)
        if port[iy, ix]:
            c[iy, ix] = c[iy, ix] * (1 - 0.3 - 0.7 * k) + np.array([0.85, 0.9, 1.0]) * (0.3 + 0.7 * k)
            if k > 0.75:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if port[iy + dy, ix + dx]:
                        c[iy + dy, ix + dx] += np.array([0.3, 0.35, 0.45])
    # The planet: a dark limb lit at its rim from the dawn behind it, its atmosphere glowing.
    pcx, pcy, pr = 210, 640, 470
    d = np.hypot(x - pcx, y - pcy)
    planet = port & (d < pr)
    n = noise(H, W, 3, 22) * 0.5 + noise(H, W, 4, 7) * 0.25
    lim = np.clip(1 - (pr - d) / 90, 0, 1)
    pc = np.stack([0.10 + 0.20 * lim + 0.03 * n, 0.05 + 0.10 * lim + 0.02 * n, 0.07 + 0.04 * lim], -1)
    pc *= (0.6 + 0.4 * np.clip((x - 40) / 500, 0, 1))[..., None]
    c[planet] = pc[planet]
    rimband = port & (d < pr) & (pr - d < 3.5)
    blendm(c, rimband, '#ffb070', np.clip(1 - (pr - d[rimband]) / 3.5, 0, 1))
    air = port & (d >= pr)
    halo = np.exp(-(d - pr) / 14)[..., None] * DAWN * 0.9 * np.clip(1 - np.abs(x - 330) / 420, 0.15, 1)[..., None]
    c[air] += halo[air]
    for x0 in (28, 220, 410, 600):  # the viewport's ribs, lit by the dawn on their left flanks
        rib = (np.abs(x - x0) <= 10) & (y >= 14) & (y <= 214)
        t = (x - x0 + 10) / 20
        col = ramp(0.55 - 0.45 * t + 0.1 * (y < 110), WALL)
        c[rib] = col[rib]
        blendm(c, rib & (np.abs(x - (x0 - 8)) < 1), DAWN * 0.5, 0.5)
        c[rib & (np.abs(x - (x0 + 9)) < 1)] *= 0.4
    # The wall on the right: panels, their seams, screens.
    wall = (x > 610) & (y < 200)
    pan = (x - 610) % 88
    shade = 0.42 + (pan / 88) * 0.18 - y / 900
    c[wall] = ramp(shade, WALL)[wall]
    c[wall & (pan < 2)] = hexf(WALL[0])
    c[wall & (pan >= 2) & (pan < 3)] = hexf(WALL[3])
    for k, x0 in enumerate(range(610, W, 88)):
        for j in range(3):
            sy = 40 + j * 52 + (k % 3) * 8
            scr = (x >= x0 + 20) & (x <= x0 + 62) & (y >= sy) & (y <= sy + 7)
            c[scr] = hexf('#0a1450')
            on = scr & ((x - x0) % 6 < 3) & (np.abs(y - sy - 3.5) < 1.5)
            c[on] = hexf(['#3a5cff', '#4a8cff', '#a8c8ff'][(j + k) % 3])
            glow(c, x0 + 41, sy + 4, 14, SCREEN, 0.18, wall)
    # The sill under the viewport, its cobalt line and strip lights.
    sill = (y >= 200) & (y <= 226)
    c[sill] = ramp(0.75 - (y - 200) / 36, WALL)[sill]
    c[(y == 200)] = hexf('#2440c8')
    c[(y == 201)] = hexf('#14288a')
    for sx in range(0, W, 18):
        glow(c, sx, 210, 3.2, np.array([0.35, 0.55, 1.0]) if sx % 54 else np.array([0.75, 0.9, 1.0]), 0.9)
    below = (y > 226) & (y < TOP)
    c[below] = ramp(0.3 - (y - 226) / 300, WALL)[below]
    return c


def table(c):
    """The war table: a slanted steel top with its grid and a lit edge, the projector set in it
    under the globe, the front in shade."""
    y, x = grid(H, W)
    gx = GLOBE[0]
    top = (y >= TOP) & (y < 344)
    s = 0.62 - np.hypot(x - gx, (y - 320) * 2) / 520
    c[top] = ramp(s, ('#06080e', '#0e1422', '#1a2638', '#2c3e58'))[top]
    for x0 in range(-480, W + 480, 48):  # the grid, running to the vanishing point behind
        t = (y - TOP) / 44
        lx = x0 + (x0 - 480) * t * 0.06
        line = top & (np.abs(x - lx) < 0.5)
        c[line] = c[line] * 0.6 + hexf('#1c2c48') * 0.4
    c[y == TOP] = hexf('#4a6cff')
    c[y == TOP + 1] = hexf('#14288a')
    front = y >= 346
    c[front] = ramp(0.3 - (y - 346) / 30, WALL)[front]
    c[(y == 344) | (y == 345)] = hexf('#7c7e8c')
    c[y == 346] = hexf('#04050a')
    pad = np.hypot((x - gx) / 40, (y - 326) / 10) < 1
    c[pad] = ramp(0.8 - (y - 316) / 24, ('#16161e', '#4a4c58', '#a0a2b0'))[pad]
    lens = np.hypot((x - gx) / 28, (y - 326) / 6) < 1
    c[lens] = hexf(HOLO[1])
    c[np.hypot((x - gx) / 16, (y - 326) / 3.4) < 1] = hexf(HOLO[3])
    glow(c, gx, 326, 90, HOLO_LIGHT * 0.35, 1.0, top & ~pad)  # the globe's light pooled round its foot


def hologram(c):
    """The planet as light, added over what is behind: a dithered beam up from the projector, the
    globe's land and seas, meridians, the territories' borders and markers, scan lines; its glow."""
    gx, gy, R = GLOBE
    y, x = grid(H, W)
    t = (326 - y) / (326 - (gy + 18))
    half = 22 + (R * 0.9 - 22) * t
    cone = (t >= 0) & (t <= 1) & (np.abs(x - gx) < half)
    c[cone & ((x + 2 * y) % 4 == 0)] += HOLO_LIGHT * 0.22
    c[cone & (np.abs(x - gx) < 6) & ((x + y) % 2 == 0)] += HOLO_LIGHT * 0.25
    d = np.hypot(x - gx, y - gy) / R
    inside = d <= 1
    zz = np.sqrt(np.clip(1 - d * d, 0, 1))
    lon = np.arctan2(x - gx, zz * R + 1e-6) + 0.6
    lat = np.arcsin(np.clip((y - gy) / R, -1, 1))
    land = np.sin(lon * 3) * np.cos(lat * 2.4) + 0.6 * np.sin(lon * 5 + lat * 4) + 0.15 * np.sin(lon * 13 + lat * 9) > 0.35
    grid_ = (np.abs(np.sin(lon * 6)) < 0.07) | (np.abs(np.sin(lat * 6)) < 0.06)
    scan = (y % 3) == 0
    border = land & (np.abs(np.sin(lon * 3 + lat * 2)) < 0.07)
    e = np.zeros((H, W))
    e = np.where(inside & land, 0.55 + 0.25 * zz, e)
    e = np.where(inside & ~land & grid_, 0.45, e)
    e = np.where(inside & ~land & ~grid_ & ((x + y) % 2 == 0), 0.16, e)
    e = np.where(inside & border, 0.95, e)
    e = np.where(inside & scan, e * 0.6, e)
    e = np.where(inside & (d > 0.92), np.maximum(e, 0.9 * (d - 0.92) / 0.08 + 0.4), e)
    col = ramp(e, HOLO)
    c[inside] = c[inside] * (1 - 0.75 * e[inside, None]) + col[inside] * (0.35 + 0.9 * e[inside, None])
    for k, (a, b) in enumerate(((0.4, -0.3), (-0.5, 0.25), (0.15, 0.55))):  # the territories' markers
        mx, my = round(gx + a * R), round(gy + b * R)
        mark = np.array([1.0, 0.48, 0.23]) if k == 0 else hexf(HOLO[4])
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-2, 0), (2, 0), (0, -2), (0, 2)):
            c[my + dy, mx + dx] = mark
        c[my, mx] = np.array([1.0, 1.0, 1.0])
        for j in range(30):  # its label's leader line
            lx, ly = mx + 2 + j, my - min(j, 14)
            if (j + k) % 2 == 0:
                c[ly, lx] = c[ly, lx] * 0.3 + hexf(HOLO[3]) * 0.7
    glow(c, gx, gy, R * 1.5, HOLO_LIGHT * 0.22)


def officer(c, cover):
    """The marine's capture as the officer: cobalt plates, the black undersuit, his skin; the
    table hides him below its edge; his arms and hands on it are adv_terran_arm.py's."""
    def kinds(rgbf, luma, u, v):
        kind = marine_kinds(0.39)(rgbf, luma, u, v)
        kind[(kind == 'skin') & ((u < 0.53) | (u > 0.8))] = 'plate'  # the shoulders' pink shine is no skin
        return kind
    return lit_trace(c, cover, 'conquest-art/marine_advisor', FX, FY, FH, kinds, OWN, (GLOBE[0], GLOBE[1]),
                     HOLO_LIGHT, SCREEN, rim=0.5, cool=0.35, front=0.7, falloff=260, smooth=0.7,
                     clip=lambda X, Y: (Y < TOP) | (X < 604), top_col=DAWN)


def cigar(c, body, back):
    """The capture's cigar gone: what sticks out past his cheek leaves the figure (the room behind
    again), what lies over his mouth is skin again, filled from the rows over and under it."""
    y, x = grid(H, W)
    zone = (x >= FX + 236) & (x <= FX + 284) & (y >= FY + 86) & (y <= FY + 101)
    out = zone & body & (x < FX + 248 + (y - FY - 86) * 0.15)
    c[out] = back[out]
    body &= ~out
    top_row, bot_row = FY + 85, FY + 102
    for yy, xx in zip(*np.nonzero(zone & body)):
        t = (yy - top_row) / (bot_row - top_row)
        c[yy, xx] = c[top_row, xx] * (1 - t) + c[bot_row, xx] * t


def face(c, body):
    """The officer's own traits over the capture's head: a grey crew cut in short strands with its
    sheen, the eyes pushed (lids, irises, catchlights), grey brows, a closed mouth, the lines of his
    years, the scar from his brow down his cheek."""
    y, x = grid(H, W)
    X, Y = x - FX, y - FY  # the capture's own pixels
    lum = c @ np.array([0.3, 0.59, 0.11])
    hairline = 22 + np.clip(X - 262, 0, None) * 0.30 + np.clip(X - 300, 0, None) * 0.35
    hairline = np.where(X > 318, 50 - np.clip(X - 318, 0, None) * 0.1, hairline)
    cap = body & (Y < hairline + noise(H, W, 11, 2) * 2.0) & (Y > -2) & (X > 240) & (X < 345)
    stub = noise(H, W, 12, 1) * 0.5 + ((x * 7 + y * 13) % 5 == 0) * 0.25 - ((x * 3 + y * 11) % 7 == 0) * 0.3
    s = np.clip(lum * 1.5, 0, 1) * 0.7 + 0.08 + 0.2 * stub
    c[cap] = ramp(s, GREY)[cap]
    blendm(c, cap & (Y < 8 + (X - 262) * 0.1) & (X < 300), DAWN * 0.9, 0.22)
    blendm(c, cap & ~np.roll(cap, 1, 0) & (Y > 10), SKIN[2], 0.4)  # the hairline thinning into the skin
    for ex, ey, fs in ((FX + 257, FY + 61, 0.8), (FX + 288, FY + 61, 1.0)):
        eye(c, ex, ey, 14, 4.6, IRIS, look=-0.5, key=-1, lid=0.5, lash='#1a0c0c', lidcol=SKIN[3], white='#d6cbc0', fs=fs,
            squint=0.15, iris_r=3.0)
        ix = ex - 1.75 * fs  # the catchlight: the globe's light, high on the iris towards it
        dot(c, ix - 1, ey - 1, CATCH)
        dot(c, ix, ey - 1, CATCH, 0.7)
        for i in range(-9, 10):  # the brow: grey hair, heavier at the inner end
            bx = ex + i * fs
            by = ey - 9 + abs(i + 3) * 0.12 + (0.9 if i > 4 else 0)
            for j in range(2 if i < 3 else 1):
                dot(c, bx, by - j, GREY[2] if (i + j) % 3 == 0 else GREY[1], 0.7)
    for dx, dy in ((10, -2), (11, -3), (12, -3), (10, 1), (11, 1), (12, 2), (11, 0), (13, 0)):  # crow's feet
        dot(c, FX + 288 + dx, FY + 61 + dy, SKIN[1], 0.5)
    for fy in (34, 39, 44):  # forehead lines
        for xx in range(FX + 254, FX + 300):
            yy = FY + fy + 1.6 * math.sin((xx - FX - 254) / 46 * math.pi)
            if body[int(yy), xx] and not cap[int(yy), xx]:
                dot(c, xx, yy, SKIN[1], 0.38)
                dot(c, xx, yy + 1, SKIN[3], 0.18)
    for t in np.linspace(0, 1, 14):  # the folds from the nose's wings to the corners of the mouth
        dot(c, FX + 262 - 3 * t, FY + 82 + 13 * t, SKIN[1], 0.45)
        dot(c, FX + 294 + 4 * t, FY + 81 + 13 * t, SKIN[1], 0.4)
    for nx_, ny_, k in ((FX + 259, FY + 84, 0.8), (FX + 260, FY + 84, 0.5), (FX + 271, FY + 85, 0.7), (FX + 272, FY + 85, 0.4)):
        dot(c, nx_, ny_, SKIN[0], k)  # the nostrils, under the nose's wings
    dot(c, FX + 264, FY + 80, SKIN[4], 0.5)  # the tip's highlight
    mouth(c)
    scar(c)


def mouth(c):
    """A closed mouth, set hard: a clear dark line between the lips, the upper lip in shade (it
    faces down), the lower one fuller and lit by the globe with its own highlight, the shade under
    it on the chin, the corners pressed in."""
    mx, my, mw = FX + 270, FY + 96, 13
    for i in range(-mw, mw + 1):
        t = i / mw
        yy = my + 1.2 * t * t - 0.6 * t
        k = 1 - abs(t) ** 3
        dot(c, mx + i, yy, LIPS[0], 0.95)
        dot(c, mx + i, yy - 1, LIPS[1], 0.75 * k)
        dot(c, mx + i, yy - 2, LIPS[1], 0.4 * k)
        if abs(t) < 0.85:
            dot(c, mx + i, yy + 1, LIPS[2], 0.85 * k)
            dot(c, mx + i, yy + 2, LIPS[2], 0.7 * k)
            dot(c, mx + i, yy + 3, LIPS[1], 0.5 * k)
            dot(c, mx + i, yy + 5, SKIN[0], 0.4 * k)
    for i in (-6, -5, -4, -3):
        dot(c, mx + i, my + 2, '#f0c0b0', 0.85)  # the lower lip's highlight, towards the globe
    for s_ in (-1, 1):
        dot(c, mx + s_ * (mw + 1), my + 0.6, SKIN[0], 0.8)
        dot(c, mx + s_ * (mw + 2), my + 1.2, SKIN[0], 0.4)


def scar(c):
    """The old scar from above his right brow down across the cheek: a raised pale line, its
    shade beside it, broken where it crosses the eye."""
    pts = [(FX + 293, FY + 46), (FX + 295, FY + 54), (FX + 297, FY + 66), (FX + 300, FY + 78)]
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = int(max(abs(bx - ax), abs(by - ay)) * 2)
        for k in range(n + 1):
            t = k / n
            sx, sy = ax + (bx - ax) * t, ay + (by - ay) * t
            if FY + 56 < sy < FY + 64:
                continue
            dot(c, sx, sy, '#e6b8a0', 0.6)
            dot(c, sx + 1, sy, SKIN[0], 0.45)


def form_light(c, body):
    """The hologram's light modelled on his head (the review of the first pass, 2026-12-20: the
    skin read flat): the head taken as an egg turned to the globe, its near cheek and brow cold and
    bright where they face the globe low on our left, the far side falling into a warm shade."""
    y, x = grid(H, W)
    skin = body & (y < FY + 134) & (x > FX + 236) & (c[..., 0] > c[..., 2] + 0.04)
    hx, hy, rx, ry = FX + 284, FY + 70, 50, 68
    nx, ny = (x - hx) / rx, (y - hy) / ry
    nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0.05, 1))
    n = np.stack([nx, ny, nz], -1)
    L = np.array([-0.75, 0.35, 0.55])
    L /= np.linalg.norm(L)
    diff = np.clip(n @ L, 0, 1)
    lum = c @ np.array([0.3, 0.59, 0.11])
    relief = np.clip((lum - blur(lum, 3)) * 2.5, -0.15, 0.15)  # the capture's own planes kept
    k = (0.72 + 0.5 * diff + relief)[..., None]
    lit = c * k * (1 + np.array([-0.06, 0.04, 0.16]) * diff[..., None] ** 2) + np.array([0.07, 0.025, 0.0]) * (1 - diff)[..., None]
    c[skin] = lit[skin]
    return skin


def plates(c, body):
    """His dress armour as plates: where the cobalt meets the black suit, a bevel lit on the
    edges turned up and to the globe, a dark one on the others, so each plate stands proud."""
    y, x = grid(H, W)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    m = body & (b > r + 0.15) & (b > g + 0.05) & (y < TOP) & (y > FY + 120)
    # The plates whole: their scuffs and decals filled, so only a plate's own edges take a bevel.
    m = body & (blur(m.astype(float), 3) > 0.45) & (y < TOP) & (y > FY + 120)
    for reach, k in ((1, 0.7), (2, 0.35)):
        lit = (edge(m, -1, 0, reach) | edge(m, 0, -1, reach)) & m
        dark = (edge(m, 1, 0, reach) | edge(m, 0, 1, reach)) & m & ~lit
        blendm(c, lit, '#a8b8ff', k * 0.8)
        blendm(c, dark, '#050a2a', k * 0.8)


def advisor_terran():
    c = bridge(random.Random(7))
    table(c)
    back = c.copy()
    cover = np.zeros((H, W), bool)
    body = officer(c, cover)
    cigar(c, body, back)
    form_light(c, body)
    plates(c, body)
    face(c, body)
    body, gloves = arm(c, body, back)
    selout(c, body, 0.3)
    y, x = grid(H, W)
    rim = y >= 344
    body, gloves = body & ~rim, gloves & ~rim
    c[rim] = back[rim]  # the table's front edge unbroken: his arms rest behind it (2026-12-23)
    d = np.hypot(x - GLOBE[0], y - GLOBE[1])
    spill = body & (d < 420)  # the globe's cold light on what faces it, fading with distance
    c[spill] += HOLO_LIGHT * 0.12 * np.exp(-d[spill] / 120)[..., None]
    neck(c)
    collar(c)
    hologram(c)
    head = body & (y < FY + 132) & (x > FX + 236)
    # The gloves dithered as softly as his face: their leather keeps to its own colours, not the
    # skin's (the user, 2026-12-21).
    head |= gloves
    c = np.clip(c, 0, 1)
    im = quantise_soft(c, head, palette=LOOK)
    im.paste(quantise_soft(c, gloves, palette=LEATHER_LOOK), mask=Image.fromarray(gloves))
    return Picture(im)
