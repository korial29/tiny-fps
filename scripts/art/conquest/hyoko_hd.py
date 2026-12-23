"""The Hyōkō intro, realistic, at 960 x 360: the clan taken from its ruined chapel, the broken arch
come with them. Redrawn on 2026-12-23 (the user, for the three intros: "refaire les 3 versions,
corriger ce qui ne va pas, améliorer les postures et réalisme"): before, the archer hung off his
pillar with the string across his face, the crouched one balanced on his toes and the swordsman held
his blade limp at arm's length. Now, in the clan's stillness, each has his weapon on the Dictator:

- left, on a wide ledge of the chapel's wall under its broken arch, the archer, both feet flat, side-on, at
  full draw, the string at his cheek and his elbow behind the arrow; the last stones of the arch are
  still coming down the light;
- in the middle, one just landed: low, the front foot flat, a fist on the paving, the katana held back;
- right, the last to come, his back still in the beam's scan lines: a two-handed guard, the blade and
  the eyes up at the throne;
- the bodies are the game's ninja staged for the picture (scripts/art/pose/hyoko.ts), lit by the Dictator's
  own light (solid.py, snatch.py); slate suits, the sash and the edges in the clan's ice.

MATERIALS, ninja_kinds and ICE_KEEP, how a ninja's capture is traced, serve the other Hyōkō pictures."""
import random

import numpy as np

from .arena import CX, rests, seat
from .arena_hd import background, light, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, DRESS, king
from .realism import Picture, blur, grid, hexf, quantise
from .snatch import GOLD, WHITE, arriving, beams, pool, sparks, stand, streaming
from .solid import SS, Lamp

W, H = 960, 360
BODIES = 'conquest-art/intro-hyoko-2026-12-23/'  # pose/dump.mjs hyoko
# The clan's ice: the sash and the lit gear take few pixels, and a palette cut by counts would
# swallow them into the slate: kept as they are.
ICE_KEEP = ('#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff')

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts.
MATERIALS = {
    'suit': (('#06070e', '#1e2e44', '#56789a'), 3.4, 2.0),
    'plate': (('#0a1424', '#2c4c66', '#9ccce0'), 1.35, 0.8),
    'sash': (('#06202c', '#1a8ca4', '#c8f8ff'), 2.6, 0.9),
    'skin': (('#3a2028', '#a87660', '#f4d4b8'), 2.6, 2.0),
    'glow': (('#1a8ca4', '#4fe6ff', '#e8fcff'), 1.0, 0.9),
}


def ninja_kinds(head):
    """How a ninja's capture splits into materials: the blade's and the gear's ice glow, skin in the
    hood's slit (rows above `head`), the brown sash and collar in the clan's ice, the grey plates,
    the dark suit."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        kind = np.full(luma.shape, 'suit', dtype=object)
        kind[(rgbf.max(-1) > 0.28) & (b > r - 0.05)] = 'plate'
        kind[(r > 0.11) & (r > g * 1.08) & (r > b * 1.18)] = 'sash'
        kind[(v < head) & (r > 0.2) & (r > g * 1.25) & (r > b * 1.6)] = 'skin'
        kind[(b > 0.58) & (g > 0.55) & (b > r + 0.1)] = 'glow'
        return kind
    return classify


SLATE = np.array([0.40, 0.86, 1.75])  # the suit's #1e2e44, as a tint of the model's black
ICE = np.array([0.30, 0.95, 1.15])


def dye(g):
    """The staged ninja's materials (solid.view): his black suit to the clan's slate, light enough for his
    folds to read before the stands; the sash, the crests and the grip in ice; the plates lacquered."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    layer = g.layer
    lum = g.colour.clip(0, 1).mean(-1)
    glow = np.where(layer < -1.9, 1.15, 0.0)
    crest = (r > 0.3) & (r > 4 * gr) & (layer > -1.9)
    skin = (r > 0.25) & (r > 1.2 * gr) & (gr > 0.3 * r) & (gr > b) & (layer > -1.05)
    sash = ~crest & ~skin & (r > 0.12) & (r > 1.35 * b) & (layer > -1.05) & (r < 0.3)
    violet = (b > 1.7 * gr) & (r > 1.2 * gr)
    steel = ~skin & ~sash & (lum > 0.35)
    plate = (layer < -1.1) & (layer > -1.2)
    albedo = SLATE * (0.006 + 0.30 * lum)[..., None]
    albedo[plate] = SLATE * (0.015 + 0.42 * lum[plate])[:, None]
    albedo[steel] = np.clip(g.colour[steel], 0, 1) * [0.62, 0.74, 0.86]
    albedo[sash] = np.array([0.005, 0.30, 0.40]) * (0.2 + 2.8 * lum[sash])[:, None]
    albedo[violet] = np.array([0.03, 0.22, 0.30]) * (0.3 + 3 * lum[violet])[:, None]
    albedo[crest] = [0.05, 0.55, 0.70]
    albedo[skin] = np.clip(g.colour[skin], 0, 1) * [0.52, 0.40, 0.40]
    # His gloves: smooth leather, a shade up from the sleeves, so that the fingers read.
    y, x = np.mgrid[0:lum.shape[0], 0:lum.shape[1]] / SS
    reach = 0.13 * np.hypot(*(g.joints[7] - g.joints[8])) / 0.27  # against his forearm's length as seen
    glove = np.zeros(lum.shape, bool)
    for q in (8, 12):
        glove |= np.hypot(x - g.joints[q][0], y - g.joints[q][1]) < max(reach, 9)
    glove &= ~(steel | plate | skin | sash | violet | (glow > 0))
    albedo[glove] = np.array([0.50, 0.86, 1.4]) * (0.02 + 0.75 * lum[glove])[:, None]
    strength = np.select([steel, plate, skin, sash], [0.5, 0.22, 0.05, 0.04], 0.035)
    power = np.select([steel, plate, skin, sash], [30.0, 26.0, 10.0, 10.0], 9.0)
    cloth = np.where(steel | plate | skin | violet | glove, 0.0, 0.6)
    return albedo, strength, power, cloth, glow


def lamps(side, key=3.4):
    """The Dictator's light on one standing on `side` of him (-1 left, 1 right): high, from the throne
    behind; the beam round him; the clan's cold on his other side."""
    return [Lamp((-side * 0.95, 0.8, -0.25), GOLD * key, 0.0, True),
            Lamp((-side * 0.8, 0.7, 0.85), np.array([1.0, 0.92, 0.82]) * 1.9, 0.05, True),
            Lamp((side * 0.95, 0.25, 0.45), np.array([0.25, 0.62, 0.95]) * 0.9, 0.15),
            Lamp((0, -1, 0.35), GOLD * 0.35, 0.2)]


SKY = ((0.20, 0.24, 0.36), (0.16, 0.12, 0.10))
STONES = ('#17161c', '#26242c', '#38353e', '#504b52', '#6c6464', '#8a7e74', '#a89884', '#c8b494', '#e2d0a8')
SLATES = ('#0a0e18', '#101826', '#182336', '#223148', '#2e425e', '#3d5676', '#507090', '#6e90ae', '#9cbcd2')
SANDS = ('#5e432c', '#7c5a38', '#98724a', '#b48c5c', '#ceaa76')


def noise(seed, r):
    n = blur(np.random.default_rng(seed).random((H, W)), r)
    return (n - n.mean()) / n.std()


def carve(c, m, n, joint, seed, k=1.0):
    """Pale stone `m` with the normals `n` (nx, ny), its joints `joint` cut dark with a lit lower lip, worn
    and stained, lit from the throne on our right."""
    nx, ny = (np.broadcast_to(a, (H, W)) for a in n)
    chip, stain = noise(seed, 1), noise(seed + 1, 7)
    nx = nx + 0.10 * (chip - np.roll(chip, 1, 1))
    ny = ny + 0.10 * (chip - np.roll(chip, 1, 0))
    nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0.02, 1))
    to = np.array([0.72, -0.52, 0.46])
    key = np.clip(nx * to[0] + ny * to[1] + nz * to[2], 0, 1)
    cool = np.clip(-nx * 0.8 + nz * 0.35, 0, 1)
    alb = np.array([0.62, 0.62, 0.70]) * (1 + 0.05 * chip + 0.10 * stain)[..., None]
    col = alb * (np.array([1.0, 0.86, 0.62]) * 0.95 * key[..., None] + np.array([0.30, 0.38, 0.52]) * 0.55 * cool[..., None] + 0.05)
    joint = joint & m
    col[joint] *= 0.30
    lip = np.roll(joint, 1, 0) & m & ~joint
    col[lip] *= 1.35
    top = m & ~np.roll(m, 1, 0)
    col[top] = col[top] * 0.5 + GOLD * 0.42
    c[m] = np.clip(col * k, 0, 1)[m]
    out = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m
    c[out] *= 0.35


def ragged(seed, amp, step=9):
    """A broken edge: how far it is off its line, along a row or a column, in facets `step` long."""
    rnd = np.random.default_rng(seed)
    n = W // step + 2
    return np.interp(np.arange(W), np.arange(n) * step, rnd.uniform(-amp, amp, n))


LEDGE = 262  # the near edge of the ledge's top


def chapel(c):
    """What came with them: a pillar of the chapel, the arch broken off over it, and the foot of its wall,
    wide enough to stand on."""
    y, x = grid(H, W)
    # The arch, struck from the right, springing off the capital: two mouldings round a hollow.
    ax, ay = 336, 106
    r = np.hypot(x - ax, (y - ay) / 0.44).clip(1)
    a = np.degrees(np.arctan2(-(y - ay) / 0.44, ax - x))
    arch = (r > 186) & (r < 240) & (y < ay) & (a > 0) & (a < 62 + ragged(3, 5)[np.clip(r.astype(int), 0, W - 1)])
    prof = np.interp(r, (186, 190, 200, 206, 214, 222, 234, 240), (0.9, 0.5, -0.2, -0.8, 0.7, 0.1, -0.1, -0.7))
    ux, uy = (x - ax) / r, (y - ay) / 0.44 / r
    carve(c, arch, (-ux * -prof * -1, -uy * prof * -1), (a % 9.5) < 0.42, 21)
    # The pillar: three engaged shafts, a capital, a base.
    shaft = (x >= 100) & (x < 150) & (y >= 118) & (y < 300)
    q = np.where(x < 114, (x - 107) / 7.5, np.where(x < 136, (x - 125) / 11.5, (x - 143) / 7.5))
    carve(c, shaft, (np.clip(q, -0.95, 0.95), 0), (y + (x > 114) * 3) % 27 < 1, 22)
    for y0, y1, half, ny in ((104, 109, 33, -0.6), (109, 113, 30, 0.7), (113, 119, 27, 0.3)):
        carve(c, (np.abs(x - 125) < half) & (y >= y0) & (y < y1), (np.clip((x - 125) / half, -1, 1) ** 3 * 0.8, ny), np.zeros((H, W), bool), 23)
    # The wall's foot: its top worn flat, its broken end to our right, its courses staggered.
    end = 322 + ragged(8, 7, 8)[np.clip(y.astype(int), 0, W - 1)] + (y - LEDGE) * 0.12
    c[(np.abs(x - 205) < 118) & (y >= 316) & (y < 327)] *= 0.45  # its weight on the sand
    top = (x > 92 + (LEDGE - y) * 0.8) & (x < end - (LEDGE - y) * 0.9) & (y >= LEDGE - 15) & (y < LEDGE)
    face = (x > 88) & (x < end) & (y >= LEDGE) & (y < 322 + ragged(9, 1.5)[x.astype(int)])
    carve(c, top, (0.0, -0.75), ((x + (LEDGE - y) * 0.6) % 46 < 1) | (y == LEDGE - 8), 24)
    row = ((y - LEDGE) // 20).astype(int)
    nx = 0.30 * (np.abs(x - end) < 7)
    carve(c, face, (nx, np.where((y - LEDGE) % 20 > 17, 0.5, 0)), ((y - LEDGE) % 20 < 1) & (y > LEDGE) | ((x + row * 23) % 46 < 1), 25, 0.62)
    # Its rubble on the sand.
    for bx, by, w, h in ((338, 316, 13, 9), (352, 322, 7, 5), (76, 320, 10, 7), (331, 324, 6, 4), (366, 319, 4, 3)):
        e = np.abs(x - bx + (y - by) * 0.3) / w + np.abs(y - by) / h
        carve(c, (e < 1) & (y < by + h * 0.55), (np.clip((x - bx) / w, -0.8, 0.8), np.where(y < by, -0.5, 0.1)), np.zeros((H, W), bool), 26, 0.85)


def paving(c, at, half):
    """The slab of the chapel's floor the middle one lands on, cracked, a hand thick on the sand."""
    y, x = grid(H, W)
    px, py = at
    e = half + ragged(5, 8, 7)[y.astype(int)]
    m = (np.abs(x - px + (y - py) * 0.7) < e) & (np.abs(y - py) < 13)
    crack = np.abs(x - px - 22 + 9 * np.sin(y * 0.5) + (y - py) * 1.5) < 0.6
    carve(c, m, (0.0, -0.7), crack | (np.abs(y - py + 2) < 0.6) | (np.abs(x - px + 38 + (y - py) * 1.2) < 0.7), 31, 0.62)
    side = (np.abs(x - px + 12 * 0.7) < half - 5) & (y >= py + 13) & (y < py + 18)
    carve(c, side, (0, 0.2), (x % 37) < 1, 32, 0.45)


def falling(c, x0, y0, half, tilt, tail, seed, cover):
    """A stone of the arch still coming down the light: turned in the air, the lines of the light over it as
    long as it is late, grains streaming up off it."""
    y, x = grid(H, W)
    ca, sa = np.cos(tilt), np.sin(tilt)
    u, v = (x - x0) * ca + (y - y0) * sa, -(x - x0) * sa + (y - y0) * ca
    w, h = half
    over = (np.abs(x - x0) < w * 0.95) & (y < y0) & (y > y0 - tail) & ~cover
    strand = np.random.default_rng(seed).random(W)[x.astype(int)] ** 2
    a = over * (x.astype(int) % 3 == 0) * strand * np.clip(1 - (y0 - y) / (tail * (0.4 + 0.6 * strand)), 0, 1)
    c += (GOLD * 0.7 + WHITE * 0.3) * (0.95 * a)[..., None]
    m = (np.abs(u) < w + 0.12 * v) & (np.abs(v) < h) & ~cover
    f = np.where(v < -h + 3, -0.8, 0.0)
    carve(c, m, (np.where(u > w - 3, 0.8, 0.1) + sa * f, f), np.abs(u - w * 0.3 - v * 0.4) < 0.5, seed, 1.15)


DEEP, FOLD, WARM, PALE = (hexf(k) for k in ('#2a1416', '#5c3830', '#c8967a', '#f0c8a8'))


LASH, IRIS, GLINT = hexf('#1a0e12'), hexf('#0a0e18'), hexf('#f4f0ea')
# Their eyes in the hood's slit, on the Dictator, laid by hand (at this size the model's are a pixel): the
# brow's shade, the lashes, the white, the iris towards him.
EYES = ([(x, 84, FOLD, 0.8) for x in (203, 204, 205, 206)] + [(203, 85, FOLD, 0.8), (204, 85, LASH, 1), (205, 85, LASH, 1), (206, 85, LASH, 0.9)]
        + [(204, 86, GLINT, 1), (205, 86, IRIS, 1), (206, 86, FOLD, 0.6)]
        + [(587, 181, FOLD, 0.8), (588, 181, LASH, 0.9), (589, 181, LASH, 0.9), (587, 182, FOLD, 0.7), (588, 182, GLINT, 1), (589, 182, IRIS, 1), (588, 183, WARM, 0.8)]
        + [(x, 90, FOLD, 0.85) for x in range(792, 801)] + [(x, 91, LASH, 1) for x in (793, 794, 795, 796, 797, 798)] + [(799, 92, FOLD, 0.9)]
        + [(794, 92, IRIS, 1), (795, 92, IRIS, 1), (796, 92, GLINT, 1), (797, 92, GLINT, 0.8), (798, 92, FOLD, 0.8), (793, 92, GLINT, 0.7)]
        + [(795, 93, FOLD, 0.7), (796, 93, FOLD, 0.6), (797, 93, FOLD, 0.5)])


# The parting of the fingers closed on each grip and on the stone, a lit knuckle beside each: from the
# fist's outer edge in across it, square to what it holds.
PARTING, KNUCKLE = hexf('#0a0e18'), hexf('#6e90ae')
GRIPS = [(x + i * dx, y + round(i * dy), PARTING, 0.85) for (dx, dy, at) in (
    (1, -0.9, ((741, 171), (744, 175), (747, 178), (752, 181), (754, 184), (757, 187))),
    (1, -1.4, ((509, 224), (511, 226), (513, 228))),
    (0, -1, ((590, 299), (592, 299), (594, 298))),
    (1, 0, ((279, 81), (279, 83), (280, 85)))) for x, y in at for i in range(4 if dx and dy else 3)]
GRIPS += [(x, y, KNUCKLE, 0.8) for x, y in ((742, 173), (745, 176), (753, 182), (755, 185), (510, 225), (512, 227), (589, 298), (591, 298), (593, 298), (595, 297))]


def strokes(c, cover, pts, colour, k=1.0, wide=0):
    """A line a pixel thick (`wide` more under it) through `pts`."""
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = int(max(abs(bx - ax), abs(by - ay))) + 1
        for t in np.linspace(0, 1, n):
            px, py = round(ax + (bx - ax) * t), round(ay + (by - ay) * t)
            for d in range(wide + 1):
                if 0 <= px < W and 0 <= py + d < H:
                    c[py + d, px] = c[py + d, px] * (1 - k) + np.asarray(colour) * k


@with_masks
def intro_hyoko():
    rnd = random.Random(11)
    c = background(rnd, ((82, 80), (398, 80)), (144, 320), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)))
    light(c, (), ())
    his = king(c, CX * 2, 12)
    left, middle, right = (212, 316), (492, 316), (806, 332)
    for at, reach in ((left, 142), (middle, 92), (right, 104)):
        pool(c, at, reach, rnd)
    beams(c, ((left[0], left[1], 230), (middle[0], middle[1], 150), (right[0], right[1], 196)))
    chapel(c)
    paving(c, (512, 311), 92)
    cover = np.zeros((H, W), bool)
    ice = dict(sky=SKY, glowing=ICE)
    bow = stand(c, cover, BODIES + 'bow', (206, LEDGE - 6), 106, -84, dye, lamps(-1), **ice)
    # The string, a hair on the model, from both tips to the nock at his cheek; the arrow laid on the throne.
    strokes(c, cover, ((231, 19), (207, 97), (276, 160)), hexf('#c8f8ff'), 0.75)
    strokes(c, cover, ((206, 97), (287, 72)), hexf('#e2d0a8'), 0.9)
    crouch = stand(c, cover, BODIES + 'crouch', (530, 316), 132, -98, dye, lamps(-1), **ice)
    guard = stand(c, cover, BODIES + 'guard', right, 152, 65, dye, lamps(1), **ice)
    for px, py, colour, k in EYES + GRIPS:
        c[py, px] = c[py, px] * (1 - k) + colour * k
    for x0, y0, half, tilt, tail, seed in ((268, 34, (11, 8), 0.5, 40, 41), (318, 62, (9, 6), -0.4, 74, 42), (352, 118, (7, 5), 0.9, 96, 43), (300, 14, (6, 4), -0.9, 20, 44)):
        falling(c, x0, y0, half, tilt, tail, seed, cover)
    for at, reach in ((left, 142), (middle, 92), (right, 104)):
        sparks(c, at, reach, rnd, cover)
    arriving(c, guard, 1, 112, 214)
    streaming(c, crouch, cover, (-0.4, -0.9), rnd, 40)
    keep = ICE_KEEP + tuple(SKIN_KEEP) + STONES + SLATES + SANDS + DRESS
    body = cover | his
    return Picture(quantise(np.clip(c, 0, 1), keep=keep, calm=(body, np.where(his, 0, 0.4)[body][:, None])))
