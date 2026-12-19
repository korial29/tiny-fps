"""The Krigare intro, realistic, at 960 x 360 (the user, 2026-12-19: "un rendu encore plus
réaliste", this picture the pilot): the war band snatched whole, trophies and all, their chief
raising his claw at the throne. The composition of the 480 x 180 picture (krigare.py's layout,
coordinates doubled), lit as one scene:

- the key light is the Dictator's halo, high in the middle: his beams fall as shafts of dusty light
  and pool on the sand, every figure lit on the side that faces them, a gold rim on that edge, a cool
  bounce from the dark stands on the other, a soft shadow thrown towards us;
- the stands sink into a violet haze with height, the arena darkens away from the light;
- the hunters are traced from the game's captures at full size, each material its own: raspberry
  lacquer that shines, steel masks with red eyes, netted hide, dark cloth;
- the Dictator, drawn at full size, has a face that reads: brows, gold eyes, nose, mouth, beard."""
import math
import random

import numpy as np

from scene import Scene, masks

from .arena import CX, RAIL, SANDY, arena, rests, seat
from .krigare import pole, skull
from .kit import INK, SAND
from .realism import (Picture, beam_field, blur, edge, figure, grid, hexf, paste, place, quantise, scale2x, selout, shadow)

W, H = 960, 360
HALO = (480, 40)  # the key light: the Dictator's halo, where his beams leave
BEAMS = (((208, 320), 200), ((736, 320), 336))  # each beam's foot and width there
POOLS = ((208, 348, 88), (736, 312, 136))  # where they strike the sand, and their reach
GOLD_LIGHT = np.array([1.0, 0.80, 0.46])
HAZE = np.array([0.13, 0.09, 0.20])
# The hunters' eyes: too few pixels to survive a median cut, so kept in the palette as they are.
EYES = ('#ff4a64', '#c41e50', '#5a0a24')
BOUNCE = np.array([0.42, 0.30, 0.62])

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts (luma over it goes towards white).
MATERIALS = {
    'lacquer': (('#2a040f', '#b8143c', '#ff8aa4'), 1.35, 0.80),
    'steel': (('#16161e', '#7c7e8c', '#e4e6f0'), 0.95, 0.86),
    'hide': (('#1a0f08', '#8a6a3e', '#dcc08a'), 1.55, 2.0),
    'cloth': (('#07050a', '#241820', '#4a3038'), 2.6, 2.0),
}


def ramp3(s, cols):
    """s (0..1) along three colours, dark to light."""
    a, b, c = (hexf(x) for x in cols)
    s = np.clip(s, 0, 1)[..., None]
    return np.where(s < 0.5, a + (b - a) * (s * 2), b + (c - b) * (s * 2 - 1))


def background(rnd):
    """What stays drawn at 480 x 180 (krigare.py's), enlarged by Scale2x: the stands and their crowd,
    the rail, the balcony, the empty throne, the trophy poles and the fallen one, its skulls."""
    p = Scene(480, 180)
    arena(p, rnd, ((104, 100), (368, 168)), banners=(208, 280), sitter=lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)),
          beams_drawn=False)
    for foot, top, hang in (((312, 156), (320, 72), ['beast', 'hide', 'man']), ((372, 164), (364, 88), ['man', 'man', 'hide']),
                            ((428, 158), (416, 68), ['man', 'hide', 'beast'])):
        pole(p, foot, top, rnd, hang)
    p.line([(196, 165), (272, 151)], INK, 6)
    p.line([(196, 165), (272, 151)], SAND[2], 4)
    p.line([(196, 163), (272, 149)], SAND[3])
    skull(p, 274, 141, 'beast')
    skull(p, 232, 160, 'man')
    return scale2x(p.im)


def light(c):
    """The scene's light over the enlarged background: haze up the stands, the beams' shafts, the
    halo, the pools on the sand, the dark away from them."""
    y, x = grid(H, W)
    # The throne stands in front of the beams' source and above the haze: its plum and gold kept.
    throne = ((np.abs(x - HALO[0]) < 46) & (y < 100))
    stands = (np.clip((RAIL * 2 - y) / 170, 0, 1) * ~throne)[..., None]
    c[:] = c * (1 - 0.55 * stands) + HAZE * 0.55 * stands
    lit = np.full((H, W), 0.62)
    add = np.zeros((H, W, 3))
    for foot, w1 in BEAMS:
        d, t = beam_field(H, W, HALO, foot, 14, w1)
        on = (t > 0) & (t < 1.12)
        fade = np.clip((1.12 - t) / 0.2, 0, 1) * on
        lit += 0.2 * np.exp(-(d / 1.5) ** 2) * fade
        shaft = np.exp(-(d ** 2) * 3.0) * fade
        core = np.exp(-(d / 0.22) ** 2) * fade
        glow = np.exp(-(d / 1.8) ** 2) * fade  # the haze lit round the shaft
        add += GOLD_LIGHT * (0.62 * shaft + 0.06 * glow)[..., None] + np.array([1.0, 0.95, 0.85]) * (0.6 * core)[..., None]
    r = np.hypot(x - HALO[0], (y - HALO[1]) * 1.2)
    add += GOLD_LIGHT * (0.3 * np.exp(-(r / 28) ** 2))[..., None]
    lit += 0.18 * np.exp(-(r / 120) ** 2)
    for px, py, rr in POOLS:
        q = np.hypot((x - px) / rr, (y - py) / (rr * 0.28))
        sand = y >= SANDY * 2
        add += GOLD_LIGHT * ((0.55 * np.exp(-q ** 2 * 2.2)) * sand)[..., None]
        add += np.array([1.0, 0.92, 0.7]) * ((0.75 * np.exp(-((q - 1) / 0.07) ** 2)) * sand)[..., None]  # the teleporter's ring
        lit += 0.6 * np.exp(-q ** 2 * 0.6) * sand
    vig = 1 - 0.38 * (((x - W / 2) / (W / 2)) ** 2 + ((y - H * 0.45) / H) ** 2)
    lit[throne] = 1.0
    add[throne] *= 0.12
    c[:] = c * (lit * vig)[..., None] + add


def hunter(c, cover, ref, x, y, h, flip, head, eyes, far=0.0):
    """A hunter traced at h pixels high, its top left at (x, y): materials from the capture's colours
    (the mask steel inside `head`, (u0, v0, u1, v1) of the capture before any flip), shaded by the
    capture's luma, lit from the halo, rimmed, its `eyes` ((u, v) of the capture) glowing red.
    `far` sinks it that much into the haze. Returns its mask on the canvas."""
    rgbf, luma, m = figure(ref, h, flip)
    hh, ww = m.shape
    v, u = grid(hh, ww)
    v, u = v / hh, u / ww
    us = 1 - u if flip else u  # the capture's own u
    r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
    sat = rgbf.max(-1) - rgbf.min(-1)
    u0, v0, u1, v1 = head
    in_head = (us >= u0) & (us <= u1) & (v >= v0) & (v <= v1)
    kind = np.full((hh, ww), 'lacquer', dtype=object)
    kind[((r + g) / 2 > b * 1.1) & (r >= g * 0.85)] = 'hide'
    kind[(b > r + 0.12) & (b > 0.45)] = 'steel'  # the wrist's glow: the claw's steel housing
    kind[in_head & (sat < 0.15) & (luma > 0.1)] = 'steel'
    kind[luma < 0.13] = 'cloth'
    # Stray specks of lacquer in the hide's net (its shaded cords read grey): a lacquer pixel with
    # fewer than three lacquer neighbours of eight takes the hide.
    lac = kind == 'lacquer'
    near = sum(np.roll(np.roll(lac, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - lac
    hid = sum(np.roll(np.roll(kind == 'hide', dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1))
    kind[lac & (near < 3) & (hid >= 4)] = 'hide'
    col = np.zeros((hh, ww, 3))
    for name, (cols, gain, shine) in MATERIALS.items():
        k = kind == name
        s = luma * gain
        part = ramp3(s, cols)
        spec = np.clip((luma - shine) * 3.2, 0, 1)[..., None]
        part = part + (1 - part) * spec
        col[k] = part[k]
    # The key light: the halo is up and to one side of each figure.
    side = np.sign(HALO[0] - (x + ww / 2))
    col *= (0.78 + 0.32 * (1 - v) + 0.2 * (u - 0.5) * side)[..., None]
    # Rim: gold on the edges facing the light, a cool bounce off the stands on the others.
    rim = edge(m, int(side), -1, 2) | edge(m, int(side), 0, 2)
    col[rim] = col[rim] * 0.35 + GOLD_LIGHT * 0.75
    cool = edge(m, -int(side), 0, 1) & ~rim
    col[cool] = col[cool] * 0.6 + BOUNCE * 0.35
    for eu, ev in eyes:  # exact colours, kept through the palette's cut (EYES)
        ex, ey = round((1 - eu if flip else eu) * ww), round(ev * hh)
        for dx, dy, k in ((0, 0, 0), (1, 0, 0), (-1, 0, 1), (2, 0, 1), (0, -1, 1), (1, -1, 1), (0, 1, 2), (1, 1, 2)):
            if 0 <= ey + dy < hh and 0 <= ex + dx < ww and m[ey + dy, ex + dx]:
                col[ey + dy, ex + dx] = hexf(EYES[k])
    col = col * (1 - far) + HAZE * 2 * far
    paste(c, cover, col, m, x, y)
    return place(m, x, y, H, W)


def blades(c, fist, along, n=3, length=86, gap=7):
    """The chief's wrist blades: n straight steel blades from his fist along `along`, each bevelled:
    a dark back edge, the flat, a bright edge in the light, a glint near the tip."""
    fx, fy = fist
    dx, dy = along
    nx, ny = -dy, dx
    y, x = grid(H, W)
    every = np.zeros((H, W), bool)
    for k in range(n):
        off = (k - (n - 1) / 2) * gap
        rx, ry = fx + nx * off, fy + ny * off
        t = (x - rx) * dx + (y - ry) * dy
        s = (x - rx) * nx + (y - ry) * ny
        half = 2.6 * np.clip(1 - (t - length * 0.82) / (length * 0.18), 0, 1)
        on = (t > -6) & (t < length) & (np.abs(s) <= half)
        across = np.clip((s / np.maximum(half, 0.5) + 1) / 2, 0, 1)
        steel = ramp3(1 - across * 0.9 + 0.05 * (t / length), MATERIALS['steel'][0])
        steel[on & (across < 0.3)] = steel[on & (across < 0.3)] * 0.5 + 0.55  # the edge in the light
        glint = on & (np.hypot(t - length * 0.7, s + half * 0.4) < 2.2)
        c[on] = steel[on]
        c[glint] = np.array([1.0, 0.97, 0.88])
        every |= on
    selout(c, every, 0.25)
    return every


def king(c, cx, top):
    """The Dictator on his throne at full size (arena.king's figure, doubled and modelled): ivory
    collar wings and plate in gold trim, a bald head lit from the halo behind and the fires in
    front, white brows over gold eyes, a straight nose, the set mouth, a long silver beard."""
    y, x = grid(H, W)
    # The collar's wings and the plate.
    plate = (np.abs(x - cx) < 36 - np.clip(top + 62 - y, 0, 99) * 0.9) & (y > top + 52) & (y < top + 80)
    wing = (np.abs(x - cx) > 12) & (np.abs(x - cx) < 31 - (y - top - 10) * 0.2) & (y > top + 18) & (y < top + 60) & \
           (np.abs(x - cx) < 15 + (y - top - 10) * 0.6)
    ivory = ramp3(0.86 - np.abs(x - cx) / 90 - np.clip(y - top - 50, 0, 99) / 110, ('#2a2630', '#cec0a8', '#fffaf0'))
    c[wing] = ivory[wing] * 0.92
    c[plate] = ivory[plate]
    trim = (edge(plate, 0, -1) | edge(wing, 1, 0) | edge(wing, -1, 0)) & (plate | wing)
    c[trim] = hexf('#c8902c')
    gem = np.hypot(x - cx, y - top - 66) < 3.2
    c[gem] = hexf('#ffd27a')
    c[np.hypot(x - cx + 1, y - top - 67) < 1.2] = 1.0
    # His head: a lit sphere, the halo's rim round it.
    hx, hy, rx, ry = cx - 1, top + 26, 11.5, 15.5
    q = np.hypot((x - hx) / rx, (y - hy) / ry)
    head = q < 1
    nz = np.sqrt(np.clip(1 - q ** 2, 0, 1))
    lam = np.clip(0.25 + 0.75 * (nz * 0.8 + (hx - x) / rx * 0.25 - (y - hy) / ry * 0.15), 0, 1)
    skin = ramp3(lam, ('#3a2028', '#a87660', '#f4d4b8'))
    c[head] = skin[head]
    halo_rim = head & (q > 0.86)
    c[halo_rim] = c[halo_rim] * 0.4 + GOLD_LIGHT * 0.65
    # The beard: from the cheeks to a point on his chest, in strands.
    by = y - (top + 30)
    beard = (by > 0) & (by < 36) & (np.abs(x - hx) < 12 * np.clip(1 - by / 38, 0, 1) ** 0.7) & ~((by < 7) & (np.abs(x - hx) < 4.5))
    strands = 0.82 + 0.1 * np.sin((x - hx) * 1.3 + by * 0.2) - by / 90 - np.abs(x - hx) / 40
    c[beard] = ramp3(strands, ('#2c2c3c', '#9494a4', '#f0f0f4'))[beard]
    face = (head | beard)
    # Ears, brows, eyes, nose, mouth.
    for ex in (hx - 11.5, hx + 11.5):
        ear = np.hypot((x - ex) / 2.2, (y - hy - 2) / 4) < 1
        c[ear] = hexf('#a87660') * (1.1 if ex < hx else 0.8)
        face |= ear
    for s in (-1, 1):
        bx = hx + s * 5
        c[(np.abs(x - bx) <= 3) & (y == hy - 4 + (np.abs(x - bx) > 1.5) * (s * (x - bx) > 0))] = hexf('#f0f0f4')  # the brows, arched
        c[(np.abs(x - bx) <= 2) & (y == hy - 2)] = hexf('#3a2028')  # the eye's socket
        c[(np.abs(x - bx) <= 1) & (y == hy - 1)] = hexf('#6e4440')
        c[(x == bx) & (y == hy - 1)] = hexf('#ffd27a')  # the gold of his eyes
    c[(x == hx) & (y >= hy - 1) & (y <= hy + 4)] = hexf('#f4d4b8')  # the nose's ridge in the light
    c[(x == hx + 1) & (y >= hy) & (y <= hy + 4)] = hexf('#a87660')
    c[(np.abs(x - hx) <= 2) & (y == hy + 5)] = hexf('#6e4440')  # its wings
    c[(np.abs(x - hx) <= 4) & (y == hy + 9)] = hexf('#cec0c8')  # the moustache over the mouth
    c[(np.abs(x - hx) <= 3) & (y == hy + 10)] = hexf('#3a2028')  # the set mouth
    c[(np.abs(x - hx) <= 2) & (y == hy + 11)] = hexf('#6e4440')
    selout(c, face | plate | wing, 0.3)


def intro_krigare():
    rnd = random.Random(17)
    with masks(W, H):
        c = background(rnd)
        light(c)
        cover = np.zeros((H, W), bool)
        # The band behind, smaller for the distance, a little hazed.
        side = hunter(c, cover, 'conquest-art/hunter_side', 656, 152, 160, True, (0.4, 0.0, 0.85, 0.2), ((0.74, 0.1),), far=0.08)
        front = hunter(c, cover, 'conquest-art/hunter_front', 760, 148, 168, False, (0.22, 0.0, 0.62, 0.2),
                       ((0.37, 0.142), (0.52, 0.142)), far=0.08)
        band = side | front
        selout(c, band, 0.3)
        # The chief, foreground, his claw raised.
        chief = hunter(c, cover, 'conquest-art/hunter_claw', 140, 64, 294, True, (0.31, 0.11, 0.58, 0.25),
                       ((0.39, 0.178), (0.49, 0.178)))
        selout(c, chief, 0.25)
        for body in (side, front, chief):
            ys = np.nonzero(body)[0]
            shadow(c, body, ys.max(), HALO, SANDY * 2 + 2)
        # His raised fist: the top of his figure's far arm, the blades along the forearm and on.
        ys, xs = np.nonzero(chief[:64 + 40])
        fist = (xs[ys <= ys.min() + 10].mean(), ys.min() + 8)
        blades(c, fist, (-0.5, -0.866))
        king(c, CX * 2, 12)
        # Motes drifting in the shafts.
        y, x = grid(H, W)
        for foot, w1 in BEAMS:
            d, t = beam_field(H, W, HALO, foot, 14, w1)
            for _ in range(90):
                tt, dd = rnd.uniform(0.1, 1.0), rnd.uniform(-0.9, 0.9)
                my = round(HALO[1] + (foot[1] - HALO[1]) * tt)
                mx = round(HALO[0] + (foot[0] - HALO[0]) * tt + dd * (14 + (w1 - 14) * tt) / 2)
                if 0 <= mx < W and 0 <= my < H and not cover[my, mx]:
                    c[my, mx] = c[my, mx] * 0.3 + np.array([1.0, 0.95, 0.8]) * 0.7
        return Picture(quantise(np.clip(c, 0, 1), keep=EYES + ('#ffd27a', '#fff8e0')))
