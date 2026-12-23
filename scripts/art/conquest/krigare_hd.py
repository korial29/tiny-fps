"""The Krigare intro, realistic, at 960 x 360: the war band snatched whole, trophies and all. Redrawn on
2026-12-23 (the user, for the three intros: "refaire les 3 versions, corriger ce qui ne va pas, améliorer
les postures et réalisme"): before, the chief's raised arm grew from behind his head on legs cut by the
frame, one hunter was a blur with a disc on his head, the other a mannequin, and the skulls floated beside
their poles. Upright and massive, never bent over like a rider (the user, 2026-12-22), all defy the throne:

- left, the chief whole, in the foreground: his weight on one leg, the chest open, his blades raised at him;
- in the middle, seen from behind: planted square, both arms thrown wide, his dreadlocks down his back;
- right, the last to come, his back still in the beam's scan lines: down on a knee, a fist in the sand, the
  blades already thrust up;
- two trophy poles planted in the sand, a skull run through on each, and one fallen with them;
- the bodies are the game's Hunter staged for the picture (scripts/art/pose/krigare.ts), lit by the
  Dictator's own light (solid.py, snatch.py): crimson lacquer, steel masks with dark slits (no red eyes:
  the user, 2026-12-20), netted hide, dark leather.

MATERIALS, hunter_kinds, blades and the EYE marks, how a hunter's capture is traced, serve the other
Krigare pictures."""
import random

import numpy as np

from .arena import CX, rests, seat
from .arena_hd import background, light, ramp3, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, DRESS, king
from .realism import Picture, grid, hexf, quantise, selout
from .snatch import GOLD, arriving, beams, pool, sparks, stand, streaming
from .solid import SS, Lamp

W, H = 960, 360
BODIES = 'conquest-art/intro-krigare-2026-12-23/'  # pose/dump.mjs krigare
# The hunters' eyes: too few pixels to survive a median cut, so kept in the palette as they are.
# Dark slits in the steel masks, no longer red and glowing (the user, 2026-12-20: "supprimer les
# yeux rouges du hunter"): the slit's depth, the shadow round it, the steel lip's lit lower edge.
EYES = ('#050306', '#16121a', '#4a4c58')
EYE = [(0, 0, EYES[0]), (1, 0, EYES[0]), (-1, 0, EYES[1]), (2, 0, EYES[1]), (0, -1, EYES[1]), (1, -1, EYES[1]),
       (0, 1, EYES[2]), (1, 1, EYES[2])]
# The red the eyes kept in the palette, kept on for the lacquer that snapped to it (its highlights
# and shades), so the armour's colour does not move with the eyes.
LACQUER_KEEP = ('#ff4a64', '#c41e50', '#5a0a24')

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts (luma over it goes towards white).
MATERIALS = {
    'lacquer': (('#2a040f', '#b8143c', '#ff8aa4'), 1.35, 0.80),
    'steel': (('#16161e', '#7c7e8c', '#e4e6f0'), 0.95, 0.86),
    'hide': (('#1a0f08', '#8a6a3e', '#dcc08a'), 1.55, 2.0),
    'cloth': (('#07050a', '#241820', '#4a3038'), 2.6, 2.0),
}


def hunter_kinds(head):
    """How a hunter's capture splits into materials: the mask steel inside `head` ((u0, v0, u1, v1)
    of the capture), netted hide where olive, the wrist's glow the claw's steel, the darkest cloth,
    the rest lacquer."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        sat = rgbf.max(-1) - rgbf.min(-1)
        u0, v0, u1, v1 = head
        in_head = (us >= u0) & (us <= u1) & (v >= v0) & (v <= v1)
        kind = np.full(luma.shape, 'lacquer', dtype=object)
        kind[((r + g) / 2 > b * 1.1) & (r >= g * 0.85)] = 'hide'
        kind[(b > r + 0.12) & (b > 0.45)] = 'steel'
        kind[in_head & (sat < 0.15) & (luma > 0.1)] = 'steel'
        kind[luma < 0.13] = 'cloth'
        # Stray specks of lacquer in the hide's net: a lacquer pixel with fewer than three lacquer
        # neighbours of eight takes the hide.
        lac = kind == 'lacquer'
        near = sum(np.roll(np.roll(lac, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - lac
        hid = sum(np.roll(np.roll(kind == 'hide', dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        kind[lac & (near < 3) & (hid >= 4)] = 'hide'
        return kind
    return classify


def blades(c, fist, along, n=3, length=86, gap=7, width=2.6):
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
        half = width * np.clip(1 - (t - length * 0.82) / (length * 0.18), 0, 1)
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


JAW = 0.19  # his helmet's lower edge over the head's joint, metres
CRIMSON = np.array([0.42, 0.010, 0.024])  # the lacquer's #b8143c, as light


def dye(g):
    """The staged hunter's materials (solid.view): his plates to the band's crimson lacquer, his helmet and
    blades steel, the net dark over a warm hide, the locks near black with their gold rings."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    layer = g.layer
    lum = g.colour.clip(0, 1).mean(-1)
    y, x = np.mgrid[0:lum.shape[0], 0:lum.shape[1]] / SS
    size = np.hypot(*(g.joints[4] - g.joints[0])) / 0.62  # pixels a metre, near enough
    # His helmet: over his jaw, clear of the bracer he raises beside it.
    up = (g.joints[4][1] - y) / size
    (ex, ey), (hx, hy) = g.joints[11], g.joints[12]
    t = np.clip(((x - ex) * (hx - ex) + (y - ey) * (hy - ey)) / ((hx - ex) ** 2 + (hy - ey) ** 2), 0, 1)
    arm = np.hypot(x - ex - t * (hx - ex), y - ey - t * (hy - ey)) < 0.23 * size
    head = (np.abs(x - g.joints[4][0]) < np.where(up > 0.3, 0.42, 0.22) * size) & (up > JAW) & (up < 0.75) & ~arm
    ring = (r > 0.45) & (r > 1.3 * gr) & (gr > 1.4 * b)
    gem = (r > 0.3) & (r > 3 * gr)
    hard = (layer < -1.08) & ~ring & ~gem
    blade = hard & (b > r + 0.1) & (lum > 0.5) & (np.minimum(*(np.hypot(x - g.joints[q][0], y - g.joints[q][1]) for q in (8, 12))) < 0.5 * size) & (b > gr + 0.03)
    helm = hard & head & (lum > 0.3)
    plate = hard & ~helm & ~blade & (lum > 0.27)
    hide = ~hard & ~ring & ~gem & (r > b * 1.25) & (lum > 0.17)
    albedo = np.clip(g.colour, 0, 1) * [0.42, 0.36, 0.38]  # leather, strips, locks
    albedo[hide] = np.clip(g.colour[hide], 0, 1) ** 1.25 * [0.74, 0.60, 0.50]
    albedo[plate] = CRIMSON * (0.10 + 0.85 * lum[plate])[:, None]
    albedo[helm] = np.clip(lum[helm], 0, 1)[:, None] * [0.62, 0.68, 0.78]
    albedo[blade] = [0.55, 0.62, 0.70]
    albedo[ring] = [0.60, 0.36, 0.10]
    albedo[gem] = [0.5, 0.02, 0.04]
    strength = np.select([blade, helm, plate, ring, hide], [0.6, 0.45, 0.10, 0.3, 0.05], 0.05)
    power = np.select([blade, helm, plate, ring, hide], [30.0, 26.0, 44.0, 16.0, 9.0], 9.0)
    return albedo, strength, power, np.zeros(lum.shape), np.zeros(lum.shape)


def lamps(side, key=3.2):
    """The Dictator's light on one standing on `side` of him (-1 left, 1 right, 0 before him)."""
    return [Lamp((-side * 0.95, 0.8, -0.25 if side else -0.6), GOLD * key, 0.0, True),
            Lamp((-side * 0.75 if side else 0.6, 0.7, 0.85), np.array([1.0, 0.92, 0.82]) * 1.7, 0.05, True),
            Lamp((side * 0.95 if side else -0.9, 0.2, 0.45), np.array([0.44, 0.40, 0.46]) * 0.45, 0.15),
            Lamp((0, -1, 0.35), GOLD * 0.35, 0.2)]


SKY = ((0.17, 0.16, 0.24), (0.15, 0.10, 0.08))
LACQUERS = ('#1e040c', '#3a0816', '#5a0a24', '#7c0e2c', '#a01436', '#c41e50', '#de3c5c')
HIDES = ('#1c120c', '#33231a', '#4c3626', '#6a4e34', '#8a6a46', '#ac8a5e', '#ccae7e', '#e8d0a4')
STEELS = ('#16161e', '#2c2e3a', '#4a4c58', '#6c7080', '#9498a8', '#bcc0cc', '#e4e6f0')
BONES = ('#2a2018', '#574636', '#8a7860', '#b8a888', '#dccfb0', '#f6ecd0')
SANDS = ('#5e432c', '#7c5a38', '#98724a', '#b48c5c', '#ceaa76')


def tone(c, m, shade, cols):
    """The mask `m` in the colours `cols`, dark to light, by `shade` (0 to 1), in whole steps, cut dark round it."""
    out = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m
    c[out] = c[out] * 0.2
    table = np.array([hexf(k) for k in cols])
    c[m] = table[(np.clip(np.broadcast_to(shade, m.shape), 0, 0.999) * len(cols)).astype(int)][m]


def staff(c, foot, top, r=2.6):
    """A pole of knotted wood from its foot in the sand to its top, lit from the throne's side, bound in hide
    twice, the sand heaped round it."""
    y, x = grid(H, W)
    (fx, fy), (tx, ty) = foot, top
    L = np.hypot(tx - fx, ty - fy)
    dx, dy = (tx - fx) / L, (ty - fy) / L
    t = (x - fx) * dx + (y - fy) * dy
    s = (x - fx) * -dy + (y - fy) * dx + 0.8 * np.sin(t * 0.07)
    lit = 1 if fx < CX * 2 else -1
    m = (t > 0) & (t < L) & (np.abs(s) < r + 0.5 * np.sin(t * 0.21))
    tone(c, m, 0.42 + 0.30 * lit * s / r * np.sign(-dy or 1) + 0.08 * np.sin(t * 0.9), HIDES[:7])
    for k in (0.62, 0.70):
        band = (np.abs(t - L * k) < 4) & (np.abs(s) < r + 1.4)
        tone(c, band, 0.35 + 0.4 * ((t.astype(int) % 3) == 0) + 0.1 * lit * s, BONES[:4])


def mound(c, x0, y0, w=11):
    """The sand heaped where a pole is driven in, its shadow towards us."""
    y, x = grid(H, W)
    m = (np.hypot((x - x0) / w, (y - y0) / (w * 0.36)) < 1) & (y < y0 + 2)
    c[(np.hypot((x - x0) / (w + 5), (y - y0 - 3) / 3.5) < 1) & ~m] *= 0.55
    lit = 1 if x0 < CX * 2 else -1
    tone(c, m, 0.35 + 0.35 * lit * (x - x0) / w - 0.3 * (y - y0) / 4, SANDS)


def skull(c, x0, y0, s, lit, horns=False, tilt=0.0):
    """A skull run through on its pole, seen from the front, `s` its half width: the dome, the brow over deep
    sockets, the cheekbones, the nose, a row of teeth; `horns`, a beast's, long muzzled."""
    y, x = grid(H, W)
    ca, sa = np.cos(tilt), np.sin(tilt)
    u, v = ((x - x0) * ca + (y - y0) * sa) / s, (-(x - x0) * sa + (y - y0) * ca) / s
    shade = 0.50 + 0.30 * lit * u - 0.26 * v
    if horns:
        for d in (-1, 1):  # each sweeps out, then up, to a point
            q = np.clip(d * u, 0, 3)
            line = -0.35 - 0.12 * q - 0.62 * np.clip(q - 1.0, 0, 2) ** 1.6
            thick = 0.30 * np.clip(1.0 - (q - 0.6) / 1.5, 0.12, 1)
            h = (d * u > 0.6) & (d * u < 2.05) & (np.abs(v - line) < thick * (1 + 0.8 * np.clip(q - 1.1, 0, 1)))
            tone(c, h, 0.45 + 0.35 * lit * d * 0.5 - 0.9 * (v - line) + 0.10 * np.sin(q * 16), BONES[:5])
        head = (np.hypot(u / 0.95, (v + 0.15) / 0.8) < 1) | ((np.abs(u) < 0.72 - 0.22 * v) & (v > 0) & (v < 1.6))
    else:
        head = (np.hypot(u, (v + 0.25) / 0.95) < 1) | ((np.abs(u) < 0.70 - 0.24 * v) & (v > 0) & (v < 1.08))
    tone(c, head, shade, BONES[1:])
    dark = hexf('#100a0a')
    for d in (-1, 1):
        eye = np.hypot((u - d * 0.42) / 0.27, (v - 0.12 + d * u * 0.12) / 0.25) < 1
        c[eye & head] = dark
        brow = head & (np.hypot((u - d * 0.42) / 0.36, (v - 0.08) / 0.34) < 1) & ~eye & (v < 0.05)
        c[brow] = hexf(BONES[5])
        hollow = head & (np.abs(d * u - 0.62) < 0.12) & (v > 0.5) & (v < 0.85)
        c[hollow] = hexf(BONES[1])
    deep = 1.15 if horns else 0.56
    c[head & (np.abs(u) < 0.13 + 0.1 * (v - deep)) & (np.abs(v - deep) < 0.17)] = dark
    jaw = 1.6 if horns else 1.12
    teeth = head & (v > jaw - 0.30)
    c[teeth] = hexf(BONES[3])
    c[teeth & ((np.floor((x - x0)).astype(int) % 2) == 0)] = hexf(BONES[1])
    c[head & (np.abs(v - (jaw - 0.32)) < 0.5 / s)] = hexf(BONES[1])


def trophies(c):
    """What came with the band: two poles planted behind it, and one fallen before the chief."""
    for foot, top, s, horns, lit in (((640, 292), (646, 158), 11, True, -1), ((908, 290), (900, 172), 10, False, -1)):
        staff(c, foot, (top[0], top[1] - 14))
        mound(c, *foot)
        skull(c, top[0], top[1], s, lit, horns)
    y, x = grid(H, W)
    c[(np.abs(y - 337 + (x - 330) * 0.07) < 3) & (x > 282) & (x < 398)] *= 0.45  # its shadow
    staff(c, (280, 338), (392, 330))
    skull(c, 392, 326, 9, 1, False, 0.5)


# The three blades of each right bracer, over the model's own, a hair at this size: where they leave the
# bracer, their way, their length, their gap and their half width. The last is laid before the
# body, whose arm hides its root.
CLAWS = (((96, 67), (-0.20, -0.98), 56, 5.5, 1.8), ((558, 139), (0.80, -0.60), 38, 3.8, 1.2), ((706, 150), (-0.57, -0.82), 58, 6, 2.0))
# The slits of the two masks we see, dark, the steel's lip lit under them.
SLITS = ([(x, y, EYES[0]) for x, y in ((170, 83), (171, 83), (172, 83), (173, 84), (174, 84), (175, 85), (176, 85), (172, 84), (173, 85), (174, 85))]
         + [(x, y, EYES[2]) for x, y in ((171, 84), (172, 85), (173, 86), (174, 86), (175, 86))]
         + [(x, y, EYES[0]) for x, y in ((766, 140), (767, 140), (768, 139), (769, 139), (770, 139), (771, 139), (772, 138), (768, 140), (769, 140), (770, 140))]
         + [(x, y, EYES[2]) for x, y in ((767, 141), (768, 141), (769, 141), (770, 141), (771, 140))])


@with_masks
def intro_krigare():
    rnd = random.Random(17)
    c = background(rnd, ((82, 80), (398, 80)), (144, 320), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)))
    light(c, (), ())
    his = king(c, CX * 2, 12)
    left, middle, right = (182, 340), (492, 314), (792, 326)
    for at, reach in ((left, 100), (middle, 76), (right, 112)):
        pool(c, at, reach, rnd)
    beams(c, ((left[0], left[1], 192), (middle[0], middle[1], 140), (right[0], right[1], 212)))
    trophies(c)
    cover = np.zeros((H, W), bool)
    root, along, length, gap, width = CLAWS[2]
    blades(c, root, along, 3, length, gap, width)
    stand(c, cover, BODIES + 'roar', middle, 95, 205, dye, lamps(0), sky=SKY)
    stand(c, cover, BODIES + 'chief', left, 131, -28, dye, lamps(-1), sky=SKY)
    land = stand(c, cover, BODIES + 'land', right, 146, 62, dye, lamps(1), sky=SKY)
    for root, along, length, gap, width in CLAWS[:2]:
        blades(c, root, along, 3, length, gap, width)
    for x, y, colour in SLITS:
        c[y, x] = hexf(colour)
    for at, reach in ((left, 100), (middle, 76), (right, 112)):
        sparks(c, at, reach, rnd, cover)
    arriving(c, land, 1, 190, 262)
    streaming(c, land, cover, (0.86, -0.5), rnd, 40)
    keep = EYES + LACQUER_KEEP + tuple(SKIN_KEEP) + LACQUERS + HIDES + STEELS + BONES + SANDS + DRESS
    body = cover | his
    return Picture(quantise(np.clip(c, 0, 1), keep=tuple(dict.fromkeys(keep)), calm=(body, np.where(his, 0, 0.4)[body][:, None])))
