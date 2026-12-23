"""The Krigare intro, realistic, at 960 x 360 (the user, 2026-12-19: "un rendu encore plus
réaliste", this picture the pilot): the war band snatched whole, trophies and all, their chief
raising his claw at the throne. The composition of the 480 x 180 picture (krigare.py's layout,
coordinates doubled), lit as one scene:

- the key light is the Dictator's halo, high in the middle: his beams fall as shafts of dusty light
  and pool on the sand, every figure lit on the side that faces them, a gold rim on that edge, a cool
  bounce from the dark stands on the other, a soft shadow thrown towards us;
- the stands sink into a violet haze with height, the arena darkens away from the light;
- the hunters are traced from the game's captures at full size, each material its own: raspberry
  lacquer that shines, steel masks with dark eye slits, netted hide, dark cloth;
- the Dictator is modelled at full size (dictator_hd.py): a human face lit from his halo behind;
- the stands and their crowd are drawn at full size (arena_hd.py, 2026-12-19), no longer the
  480 x 180 crowd doubled; the chief's raised claw is a lacquered gauntlet, its blades running out
  from under his knuckles (the user, 2026-12-19)."""
import random

import numpy as np

from .arena import CX, SANDY, rests, seat
from .arena_hd import HALO, background, light, motes, ramp3, trace, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, ROBES, king
from .kit import INK, SAND
from .krigare import pole, skull
from .realism import Picture, grid, hexf, quantise, selout, shadow

W, H = 960, 360
BEAMS = (((208, 320), 200), ((736, 320), 336))  # each beam's foot and width there
POOLS = ((208, 348, 88), (736, 312, 136))  # where they strike the sand, and their reach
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


def props(p):
    """The trophy poles behind the band and the fallen one, its skulls, at 480 x 180 (krigare.py's)."""
    rnd = random.Random(23)
    for foot, top, hang in (((312, 156), (320, 72), ['beast', 'hide', 'man']), ((372, 164), (364, 88), ['man', 'man', 'hide']),
                            ((428, 158), (416, 68), ['man', 'hide', 'beast'])):
        pole(p, foot, top, rnd, hang)
    p.line([(196, 165), (272, 151)], INK, 6)
    p.line([(196, 165), (272, 151)], SAND[2], 4)
    p.line([(196, 163), (272, 149)], SAND[3])
    skull(p, 274, 141, 'beast')
    skull(p, 232, 160, 'man')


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


def gauntlet(c, fist, along):
    """The chief's claw gauntlet over the blades' roots: a lacquered cuff round the wrist, the fist's
    plated back, three knuckle ridges the blades leave from, lit from the halo on its right."""
    fx, fy = fist
    dx, dy = along
    nx, ny = -dy, dx
    y, x = grid(H, W)
    t = (x - fx) * dx + (y - fy) * dy  # along the forearm, + towards the blades
    s = (x - fx) * nx + (y - fy) * ny
    hand = (np.abs(s) < 8.5 - np.clip(t - 2, 0, 9) * 0.6) & (t > -9) & (t < 8)
    cuff = (np.abs(s) < 9.5) & (t > -20) & (t <= -9)
    shade = 0.55 + 0.35 * np.cos(np.clip(s / 9, -1, 1) * 1.4) + 0.12 * (s / 9) - np.clip(-t - 9, 0, 11) / 40
    lac = ramp3(shade, MATERIALS['lacquer'][0])
    c[hand | cuff] = lac[hand | cuff]
    for k in (-4.2, 0.0, 4.2):  # the knuckles
        kn = (np.hypot(s - k, t - 5) < 2.2) & hand
        c[kn] = ramp3(np.full(kn.sum(), 0.9), MATERIALS['lacquer'][0])
    seam = (np.abs(t + 9) < 0.7) & (hand | cuff)
    c[seam] = hexf('#2a040f')
    rivets = cuff & (np.abs(t + 15) < 1) & (np.abs(np.abs(s) - 5) < 1)
    c[rivets] = hexf('#e4e6f0')
    selout(c, hand | cuff, 0.25)


@with_masks
def intro_krigare():
    rnd = random.Random(17)
    c = background(rnd, ((104, 100), (368, 168)), (208, 280), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)), props)
    light(c, BEAMS, POOLS)
    cover = np.zeros((H, W), bool)
    # The band behind, smaller for the distance, a little hazed.
    side = trace(c, cover, 'conquest-art/hunter_side', 656, 152, 160, True, hunter_kinds((0.4, 0.0, 0.85, 0.2)), MATERIALS,
                 far=0.08, marks=((0.74, 0.1, EYE),))
    front = trace(c, cover, 'conquest-art/hunter_front', 760, 148, 168, False, hunter_kinds((0.22, 0.0, 0.62, 0.2)), MATERIALS,
                  far=0.08, marks=((0.37, 0.142, EYE), (0.52, 0.142, EYE)))
    selout(c, side | front, 0.3)
    # The chief, foreground, his claw raised.
    chief = trace(c, cover, 'conquest-art/hunter_claw', 140, 64, 294, True, hunter_kinds((0.31, 0.11, 0.58, 0.25)), MATERIALS,
                  marks=((0.39, 0.178, EYE), (0.49, 0.178, EYE)))
    selout(c, chief, 0.25)
    for body in (side, front, chief):
        shadow(c, body, np.nonzero(body)[0].max(), HALO, SANDY * 2 + 2)
    # His raised fist: the top of his figure's far arm; the blades, then the gauntlet over their roots.
    ys, xs = np.nonzero(chief[:64 + 40])
    fist = (xs[ys <= ys.min() + 10].mean(), ys.min() + 10)
    along = (-0.5, -0.866)
    blades(c, (fist[0] + along[0] * 4, fist[1] + along[1] * 4), along)
    gauntlet(c, fist, along)
    his = king(c, CX * 2, 12)
    motes(c, cover, BEAMS, rnd)
    return Picture(quantise(np.clip(c, 0, 1), keep=EYES + LACQUER_KEEP + ('#fff8e0',) + SKIN_KEEP + ROBES, calm=(his, 0.4)))
