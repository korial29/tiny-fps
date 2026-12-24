"""The Terran intro, realistic, at 960 x 360: the soldiers snatched from their fleet, set down in the
arena by the Dictator's light. Redrawn on 2026-12-23 (the user, for the three intros: "refaire les 3
versions, corriger ce qui ne va pas, améliorer les postures et réalisme"): the figures before wore the
old bodysuit, burnt by the game's sun, and aimed at nothing. Now they wear the game's combat uniform,
each reacts in his own way, two looking up at the one who took them, the third spent, at the sand:

- left, the last to come, his back still in the beam's scan lines: braced over a bent knee, helmet on, the
  rifle shouldered and trained on the throne;
- in the middle, farther, seen from behind: on his feet, his weight on one leg, the rifle low, a fist
  closed, his head lifted to the throne;
- right, down on a knee, a fist in the sand, his head hanging, his eyes on the ground before that fist,
  the rifle laid along his raised thigh, its muzzle low, the forearm that holds it on his knee: bald, the
  blunt profile (the approved identity). His head was lifted and the rifle held out level at arm's length
  until the user, later on 2026-12-23: "le marine de droite ne va pas du tout, sa main avec son arme et sa
  tête relevée, il vaut mieux qu'il regarde le sol". His near shoulder
  and his back are remade in relief (bowed_back.py);
- the bodies are the game's model staged for the picture (scripts/art/pose/terran.ts) and lit by the
  Dictator's own light (solid.py, snatch.py); the arena and its crowd are arena_hd.py's, he
  dictator_hd.py's, unchanged.

MATERIALS and marine_kinds, how a marine's capture is traced, serve the other Terran pictures."""
import random

import numpy as np

from .arena import CX, rests, seat
from .arena_hd import background, light, with_masks
from .bowed_back import mould
from .dictator_hd import KEEP as SKIN_KEEP, DRESS, king
from .realism import Picture, hexf, quantise
from .snatch import GOLD, arriving, beams, pool, sparks, stand, streaming
from .solid import Lamp

W, H = 960, 360
BODIES = 'conquest-art/intro-terran-2026-12-23b/'  # pose/dump.mjs terran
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


COBALT = np.array([0.026, 0.060, 0.38])  # the plates' #1c32a8, as light


def dye(g):
    """The staged soldier's materials (solid.view): his jacket's red to the Terrans' cobalt, matte cloth;
    the helmet and the webbing harder; the rifle a pale steel, apart from the sleeves that hold it."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    layer = g.layer
    team = (r > 6 * gr + 0.02) & (r > 6 * b + 0.02)
    skin = ~team & (r > gr * 1.25) & (r > 0.2) & (layer > -1.5)
    steel = ~team & ~skin & (layer < -1.2) & (layer > -1.9)
    hard = (layer < -1.05) & (layer > -1.2)
    grey = ~team & ~skin & ~steel & (np.abs(r - b) < 0.035) & (r > 0.14)  # the helmet's band, the rifle's plates
    glow = np.where(layer < -1.9, np.clip(g.colour.max(-1) / 2.6, 0, 1) * 1.1, 0.0)
    albedo = np.clip(g.colour, 0, 1) * 1.0
    # The darker cloth (the yoke, the patches, the trousers) stays blue, not black.
    albedo[team] = COBALT * (0.10 + 0.90 * np.clip(r[team], 0, 1))[:, None]
    leather = ~team & ~skin & ~steel & ~grey
    albedo[leather] = albedo[leather] * [0.30, 0.31, 0.42]
    albedo[skin] = albedo[skin] * [0.84, 0.64, 0.66]
    albedo[steel] = np.clip(albedo[steel] * 0.85 + 0.035, 0, 0.6) * [0.74, 0.92, 1.35]
    albedo[grey] = albedo[grey] * [0.55, 0.66, 0.95]
    strength = np.select([steel | grey, hard, skin, leather], [0.28, 0.25, 0.05, 0.07], 0.0)
    power = np.select([steel | grey, hard, skin, leather], [26.0, 34.0, 10.0, 14.0], 8.0)
    cloth = np.where(team & ~hard, 0.75, 0.0)
    return albedo, strength, power, cloth, glow


def lamps(side, key=3.0):
    """The Dictator's light on one standing on `side` of him (-1 left, 1 right, 0 before him): high,
    from the throne behind; the beam round him; the lit sand under him."""
    return [Lamp((-side * 0.95, 0.8, -0.30 if side else -0.7), GOLD * key, 0.0, True),
            Lamp((-side * 0.9 if side else 0.7, 0.7, 0.75), np.array([1.0, 0.9, 0.78]) * 1.25, 0.0, True),
            Lamp((side * 0.9, 0.1, 0.5), np.array([0.32, 0.30, 0.62]) * 0.35, 0.2),
            Lamp((0, -1, 0.35), GOLD * 0.3, 0.2)]


# Kept through the palette's cut, which the crowd's browns would otherwise fill: the cobalt from its
# shade to its light, the steel, the skin (a cut by numbers gave the three uniforms four blues).
BLUES = ('#070a22', '#0b1035', '#10184a', '#152161', '#1a2a7a', '#1f3593', '#2843ac', '#3553c4', '#4a68d6', '#6a86e6')
STEELS = ('#141a26', '#232c3c', '#364256', '#4e5c74', '#6e7e98', '#98a6bc')
SKINS = ('#3a2020', '#5c3830', '#825444', '#a8745c', '#c8967a', '#e6bc9c')
SANDS = ('#5e432c', '#7c5a38', '#98724a', '#b48c5c', '#ceaa76')


DEEP, FOLD, SHADE, WARM, PALE = (hexf(k) for k in ('#2a1416', '#5c3830', '#825444', '#c8967a', '#f0c8a8'))


def features(at, dots, way=1):
    """`touch` (snatch.stand) for a face: `dots` (x, y, colour, how much) from the pixel `at` of his nose's
    tip, x going back into the head, which is to the picture's right for `way` 1."""
    def touch(put, joints):
        for x, y, colour, k in dots:
            put(at[0] + way * x, at[1] + y, colour, k)
    return touch


# The one on his knee, his head hanging, in profile: the brow down over a lowered lid, the nostril, a shut
# mouth, the jaw, the ear. Laid by hand, in the picture's pixels: at this size the model's are a pixel.
BOWED = ([(708, 211, FOLD, 0.7), (709, 210, FOLD, 0.9), (710, 209, DEEP, 0.7), (711, 208, FOLD, 1), (712, 207, FOLD, 1), (713, 206, FOLD, 0.9), (714, 206, SHADE, 0.9), (715, 205, SHADE, 0.7)]
         + [(710, 211, FOLD, 0.7), (711, 210, FOLD, 0.8), (712, 209, SHADE, 0.9), (713, 208, SHADE, 0.8)]
         + [(711, 212, WARM, 0.9), (712, 211, WARM, 1), (713, 210, WARM, 1), (714, 209, WARM, 0.8)]
         + [(712, 213, DEEP, 1), (713, 212, DEEP, 1), (714, 211, DEEP, 1), (715, 210, FOLD, 1), (716, 209, FOLD, 0.8), (717, 208, SHADE, 0.7)]
         + [(715, 211, hexf('#b8b4b8'), 0.9), (713, 213, DEEP, 0.9), (714, 212, DEEP, 0.9), (716, 210, SHADE, 0.9), (715, 212, FOLD, 0.7), (714, 213, SHADE, 0.7), (716, 211, SHADE, 0.7)]
         + [(714, 216, FOLD, 0.6), (715, 217, DEEP, 0.9), (716, 216, FOLD, 0.9), (716, 215, SHADE, 0.8), (715, 214, SHADE, 0.5)]
         + [(718, 215, SHADE, 0.7), (719, 214, SHADE, 0.6), (719, 216, SHADE, 0.4)]
         + [(718, 219, DEEP, 0.8), (719, 219, DEEP, 1), (720, 218, DEEP, 0.9), (721, 218, FOLD, 1), (722, 219, FOLD, 0.7)]
         + [(720, 220, WARM, 0.6), (721, 220, WARM, 0.4)]
         + [(728, 220, SHADE, 0.6), (729, 218, SHADE, 0.6), (730, 216, SHADE, 0.6), (730, 214, SHADE, 0.5), (731, 212, SHADE, 0.5)]
         + [(724, 199, PALE, 0.8), (725, 199, PALE, 0.8), (726, 200, PALE, 0.8), (727, 201, PALE, 0.7), (727, 202, WARM, 0.9), (728, 203, WARM, 0.9), (728, 204, WARM, 0.9), (728, 205, WARM, 0.9), (727, 206, PALE, 0.6), (728, 206, WARM, 0.8)]
         + [(723, 200, FOLD, 0.7), (723, 201, FOLD, 0.8), (724, 203, FOLD, 0.8), (724, 204, FOLD, 0.7), (725, 205, FOLD, 0.8), (726, 206, FOLD, 0.8), (727, 207, FOLD, 0.8), (728, 207, FOLD, 0.8)]
         + [(724, 201, SHADE, 0.7), (725, 201, FOLD, 0.8), (725, 202, DEEP, 0.7), (726, 203, DEEP, 0.7), (726, 204, FOLD, 0.8), (729, 202, FOLD, 0.7), (729, 204, FOLD, 0.7), (729, 206, FOLD, 0.7)])
KNUCKLE = hexf('#7a6a58')
# His left fist in the sand, its back to us: the four knuckles, dark between them.
FIST = ([(x, y + k, DEEP, 0.75) for x, y in ((734, 331), (737, 333), (740, 335)) for k in (0, 1, 2)]
        + [(x, y, KNUCKLE, 1) for x, y in ((732, 330), (733, 330), (735, 332), (736, 332), (738, 334), (739, 334), (741, 336), (742, 336))])
# His right hand round the grip, as large as the planted fist, seen from the palm's side, past the steel:
# the forefinger's tip on the trigger, the thumb over, three fingers closed under it, bare past the cut
# gloves, the grip between their tips and the heel of the hand; then his sleeve, on both sides of the
# magazine, up to the elbow behind the rifle. The model's hand was lost in the steel's shade, and the
# first one laid here half the other's size (the user, 2026-12-23: "cohérent avec un corps humain").
HOLD = ("....xxxxx............................",
        "...xhhssx..........................DD",
        "...xmmSSx..........................DD",
        "....xxxxx..........................DD",
        "........xxxxxxxxxxxxxxxxx..........DD",
        "..xxxxxxsshhhhhhmmmxxbBBB..........DD",
        ".xhhhssxssShhhmmmmmmxbBBB..........Dx",
        ".xhmmSSxxxxxhhmmmmmmxbBBD..........x.",
        ".xxxxxxx...xxhmmmmmmxBBBD............",
        ".xhhhssx....xhmmmmmmxBBDD............",
        ".xhmmSSx....xhmmmmmdxBBDD............",
        ".xxxxxxx....xhmmmmddxBDDx............",
        "..xhhhssx...xmmmmddxBBDDx............",
        "..xhmmSSx...xmmmddxxBDDx.............",
        "..xxxxxxx...xxddxx.xxxx..............",
        "...xhhssx....xxx.....................",
        "...xmmSSx............................",
        "....xxxxx............................")
TINTS = {'x': hexf('#1c1512'), 'h': hexf('#8a7660'), 'm': hexf('#5e4e40'), 'd': hexf('#3a2e27'), 's': PALE, 'S': SHADE,
         'b': hexf(BLUES[6]), 'B': hexf(BLUES[5]), 'D': hexf(BLUES[3])}


def hold(c, cover, x, y):
    for j, row in enumerate(HOLD):
        for i, k in enumerate(row):
            if k != '.':
                c[y + j, x + i] = TINTS[k]
                cover[y + j, x + i] = True


# The one at the sights: the visor's shade over his eye, the eye on the throne, the nostril, a hard mouth.
AIMING = ([(x, -5, DEEP, 0.75) for x in range(2, 11)] + [(x, -4, FOLD, 0.75) for x in range(2, 11)]
          + [(3, -3, FOLD, 0.8), (4, -3, DEEP, 1), (5, -3, hexf(EYE_WHITE), 1), (6, -3, DEEP, 0.9), (7, -3, FOLD, 0.8), (8, -3, SHADE, 0.8)]
          + [(4, -2, SHADE, 0.7), (5, -2, SHADE, 0.8), (6, -2, SHADE, 0.7), (7, -1, SHADE, 0.4)]
          + [(2, 1, DEEP, 0.7), (3, 1, FOLD, 0.7), (4, 0, SHADE, 0.6), (5, 2, SHADE, 0.5)]
          + [(1, 5, FOLD, 0.8), (2, 5, DEEP, 0.9), (3, 5, DEEP, 0.8), (4, 5, FOLD, 0.8), (5, 6, SHADE, 0.6), (2, 7, SHADE, 0.6), (3, 7, SHADE, 0.6)])
# The one seen from behind: his ear, the crease of the nape.
NAPE = ([(0, y, FOLD, 0.85) for y in range(0, 6)] + [(1, 0, WARM, 0.9), (1, 1, PALE, 0.9), (1, 2, PALE, 0.8), (1, 3, WARM, 0.9), (1, 4, WARM, 0.8), (1, 5, SHADE, 0.8)]
        + [(-x, 11 + (x > 6), SHADE, 0.55) for x in range(3, 12)])
# His left hand hanging half closed, its fingers curled in towards the thigh.
LOOSE = ([(x, y, DEEP, 0.7) for y in (204, 207, 210) for x in (450, 451, 452, 453)]
         + [(x, y, SHADE, 0.9) for y in (203, 206, 209) for x in (451, 452, 453)] + [(450, y, DEEP, 0.5) for y in range(200, 204)])
LOOSE = [(x - 490, y - 132, colour, k) for x, y, colour, k in LOOSE]


@with_masks
def intro_terran():
    rnd = random.Random(5)
    c = background(rnd, ((82, 80), (398, 80)), (144, 320), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)))
    light(c, (), ())
    his = king(c, CX * 2, 12)
    left, middle, right = (170, 333), (480, 306), (800, 331)
    for at, reach in ((left, 92), (middle, 62), (right, 104)):
        pool(c, at, reach, rnd)
    beams(c, ((left[0], left[1], 176), (middle[0], middle[1], 116), (right[0], right[1], 200)))
    cover = np.zeros((H, W), bool)
    stand(c, cover, BODIES + 'stand', middle, 104, 195, dye, lamps(0), touch=features((490, 132), NAPE + LOOSE))
    aim = stand(c, cover, BODIES + 'aim', left, 156, -84, dye, lamps(-1), touch=features((207, 96), AIMING, -1))
    land = stand(c, cover, BODIES + 'land', right, 158, 84, dye, lamps(1), touch=features((0, 0), BOWED + FIST), mould=mould)
    hold(c, cover, 689, 260)
    for at, reach in ((left, 92), (middle, 62), (right, 104)):
        sparks(c, at, reach, rnd, cover)
    arriving(c, aim, -1, 108, 206)
    streaming(c, land, cover, (0.86, -0.5), rnd)
    return Picture(quantise(np.clip(c, 0, 1), keep=(EYE_WHITE,) + tuple(SKIN_KEEP) + BLUES + STEELS + SKINS + SANDS + DRESS,
                            calm=(cover | his, np.where(his, 0, 0.4)[cover | his][:, None])))
