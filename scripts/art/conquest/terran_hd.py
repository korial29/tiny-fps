"""The Terran intro, realistic, at 960 x 360 (the user, 2026-12-19: every picture redone like the
Krigare pilot): the soldiers snatched from their fleet, set down in the arena by the Dictator's
light. The composition approved at 320 x 120 (the user, 2026-12-16; terran.py, coordinates doubled),
lit as one scene from the Dictator's halo (arena_hd.py):

- left, the marine aiming, bald, his blunt profile (the approved identity), traced from the game's
  capture at full size: cobalt plates that shine, the black undersuit, a steel rifle, its glow line;
- in the middle, a marine just set down, seen from behind, facing the throne: traced from a capture
  of the game's model from behind (the shots harness's `backfull` camera, 2026-12-19), no longer
  the drawn back with a hand shading his eyes;
- right, the third still being set down, his top half bands of light, the arena seen between them;
- the stands and their crowd drawn at full size, the Dictator modelled (dictator_hd.py)."""
import random

import numpy as np

from .arena import CX, FOOT, SANDY, landing, rests, seat
from .arena_hd import HALO, background, light, motes, trace, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, king
from .realism import Picture, quantise, selout, shadow

W, H = 960, 360
BEAMS = (((154, 320), 160), ((480, 320), 120), ((808, 320), 160))  # each beam's foot and width there
POOLS = ((154, 316, 76), (480, 316, 76), (808, 316, 76))  # where they strike the sand, and their reach
EYE_WHITE = '#f4f0ea'  # his eye's glint, too small for the palette's cut: kept as it is

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts. The capture's red plates are the Terrans' cobalt here (terran.py's).
MATERIALS = {
    'plate': (('#050a2a', '#1c32a8', '#6a88ff'), 1.1, 0.88),
    'suit': (('#04050a', '#171a26', '#3a4054'), 2.4, 2.0),
    'skin': (('#3a2028', '#a87660', '#f4d4b8'), 1.25, 0.95),
    'steel': (('#16161e', '#7c7e8c', '#e8eaf2'), 0.7, 0.92),
    'glow': (('#c8903c', '#ffd27a', '#fff2c8'), 1.0, 2.0),
}


def marine_kinds(head, crown=0.0, arm=None):
    """How a marine's capture splits into materials: skin on his head (rows above `head` of the
    capture), the rifle's orange line its glow, grey steel, the red plates (and their pink shine)
    cobalt, the dark undersuit; above `crown`, all skin. `arm` (u1, v0): the white shine on the
    arm under the rifle, left of u1 and below v0 of the capture, is plate, not the rifle's steel."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        sat = rgbf.max(-1) - rgbf.min(-1)
        kind = np.full(luma.shape, 'suit', dtype=object)
        kind[(sat < 0.13) & (luma > 0.22)] = 'steel'
        kind[(r > 0.27) & (r > g * 1.25)] = 'plate'
        kind[(r > b + 0.05) & (r > g + 0.03) & (luma > 0.4)] = 'plate'  # the plates' pink shine
        kind[(v < head) & (g > r * 0.5) & (b < g) & (r > b * 1.1) & (luma > 0.05)] = 'skin'
        kind[(r > 0.75) & (g > b * 1.35) & (r > g * 1.15) & (g > 0.4)] = 'glow'
        kind[(luma < 0.12) & (kind != 'skin')] = 'suit'
        if arm:
            kind[(kind == 'steel') & (us < arm[0]) & (v > arm[1])] = 'plate'
        kind[v < crown] = 'skin'  # a bald crown seen from behind: its dark speck of shade is skin too
        return kind
    return classify


def sky(rgbf, luma):
    """The title page's sky left round the marines' captures (mode-art)."""
    return (rgbf[..., 2] > rgbf[..., 0] + 0.06) & (luma > 0.45)


def face(glint):
    """A marine's face in profile, from his eye (0, 0), facing +x: the brow's shade over the eye, the
    iris and its glint, the nostril, the set of his mouth, the ear far back, the jaw's shade."""
    brow, deep, mid = '#5a3a34', '#3a2028', '#6e4440'
    return [(-1, -2, brow), (0, -2, brow), (1, -2, brow), (2, -2, mid), (-1, -1, mid),
            (0, 0, '#241418'), (1, 0, deep), (0, -1, deep), (1, -1, glint),
            (3, 4, deep), (2, 4, mid),  # the nostril
            (0, 8, mid), (1, 8, deep), (2, 8, mid),  # the mouth
            (-14, -2, mid), (-15, -1, deep), (-15, 0, deep), (-15, 1, deep), (-14, 2, deep), (-13, 3, mid),
            (-13, -1, '#d8a888'), (-14, 0, '#a87660'), (-14, 1, '#a87660')]  # the ear


def forming(c, body, before, top, cut, rnd):
    """A soldier still being set down: above `cut` he is bands of light, the arena (`before`) still
    seen between them, thinner and fewer towards his feet; motes still falling into him."""
    ys, xs = np.nonzero(body)
    for y, x in zip(ys, xs):
        if y >= cut:
            continue
        t = (y - top) / (cut - top)
        band = (y - top) % 6
        if band == 0:
            c[y, x] = np.array([1.0, 0.95, 0.80])
        elif band == 1:
            c[y, x] = c[y, x] * 0.3 + np.array([1.0, 0.82, 0.48]) * 0.7
        elif band in (2, 5) and rnd.random() < 0.25 + 0.6 * t:
            c[y, x] = c[y, x] * 0.6 + np.array([1.0, 0.82, 0.48]) * 0.25
        elif rnd.random() > 0.15 + 0.75 * t:
            c[y, x] = before[y, x] * 0.8 + np.array([1.0, 0.82, 0.48]) * 0.15
    for _ in range(160):
        k = rnd.randrange(len(ys))
        y, x = ys[k] - rnd.randint(2, 26), xs[k] + rnd.randint(-14, 14)
        if ys[k] < cut + 14 and 0 <= y < H and 0 <= x < W:
            c[y, x] = np.array([1.0, 0.95, 0.80])


def pads(p):
    """Where the light strikes the sand under each soldier, at 480 x 180 (terran.py's)."""
    rnd = random.Random(6)
    for fx in (77, CX, 404):
        landing(p, fx, 158, 32, rnd)


@with_masks
def intro_terran():
    rnd = random.Random(5)
    c = background(rnd, ((77, 80), (CX, 60), (404, 80)), (144, 320), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)), pads)
    light(c, BEAMS, POOLS)
    cover = np.zeros((H, W), bool)
    # The middle one first, the farthest: from behind, facing the throne.
    back = trace(c, cover, 'conquest-art/marine_back', 450, FOOT * 2 - 190, 190, False, marine_kinds(0.13, 0.095), MATERIALS)
    selout(c, back, 0.3)
    before = c.copy()
    # The third, right, still forming out of the light.
    chaser = trace(c, cover, 'mode-art/chaser2', 688, 88, 240, True, marine_kinds(0.13), MATERIALS, fringe=sky)
    selout(c, chaser, 0.25)
    forming(c, chaser, before, 88, 150, rnd)
    # The left one, aiming: the approved bald, blunt profile.
    aim = trace(c, cover, 'mode-art/aim_r', 96, 60, 264, False, marine_kinds(0.13, arm=(0.47, 0.172)), MATERIALS,
                marks=((0.307, 0.065, face(EYE_WHITE)),), fringe=sky,
                seams=(('steel', 'plate'),))  # the arm's bright top ran into the stock (the user, 2026-12-19)
    selout(c, aim, 0.25)
    for body in (aim, back, chaser):
        shadow(c, body, np.nonzero(body)[0].max(), HALO, SANDY * 2 + 2)
    king(c, CX * 2, 12)
    motes(c, cover, BEAMS, rnd, 60)
    return Picture(quantise(np.clip(c, 0, 1), keep=(EYE_WHITE,) + SKIN_KEEP))
