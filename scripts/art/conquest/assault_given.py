"""The assault briefing (capture the flag against a rival faction): the picture the user made and gave to replace the
drawn one (2026-12-24). Ours charge from the sandbags where our flag stands, the low sun behind them, up to
the rival's fort and the flag to seize.

It sits on the raid's grid, 960 x 360 blocks 3.467 pixels wide, the figures, the fort and the sky alike (raid_given.py):
each block gives its middle pixel, so the picture is the user's own, as sharp as given.

Both sides are here, each by mask on its own five colours, which the game swaps for the factions': our flag and the armour
of our six on brief_kit.OURS, their flag, their two hangings, their two men and the pink tracers on THEIRS. Each pixel
takes the step of the ramp nearest to it in lightness, so the plates, the folds and the ordered dither stay where the
user drew them. The sun's rims, the visors, faces, belts, rifles and outlines keep the painted colours, and none of
those is one of the ten. Our own tracers are fire, as they were drawn.

What moves on it is in assault_moves.py."""
import os

import numpy as np

from scene import KEYS, REFS, rgb

from .brief_kit import OURS, THEIRS
from .defence_given import boxes, channels, lumas
from .given import fitted, nearest, oklab
from .raid_given import H, RESERVED, W, poly, sampled, within

SOURCE = os.path.join(REFS, 'conquest-art/briefing-assault-2026-12-24/intro.png')
RAMPS = np.array([rgb(c) for c in (*OURS, *THEIRS)], np.uint8)  # ours 0 to 4, theirs 5 to 9
# Where each side is worn. Our flag, its dark edge out; our six, a box each.
FLAG = (59, 170, 145, 231)
OURS_IN = {'rear': (146, 217, 209, 301), 'lead': (255, 198, 340, 304), 'point': (394, 187, 450, 260),
           'west': (11, 248, 48, 297), 'mid': (70, 248, 104, 294), 'east': (117, 258, 143, 278)}
# What of them stays as painted: the visors, the rifles over the hands, the belts' pouches.
NEUTRAL = [((182, 224), (187, 224), (187, 229), (182, 229)), ((178, 233), (200, 231), (221, 238), (221, 241), (190, 239), (180, 239)),
           ((304, 205), (311, 205), (311, 210), (304, 210)), ((303, 217), (330, 215), (356, 222), (356, 227), (320, 226), (303, 225)),
           ((424, 192), (429, 192), (429, 196), (424, 196)), ((422, 201), (432, 199), (440, 199), (458, 204), (458, 208), (436, 207), (422, 206)),
           ((31, 263), (52, 264), (52, 268), (40, 271), (24, 271)), ((89, 264), (108, 264), (108, 269), (92, 271), (82, 271)),
           ((128, 268), (150, 268), (150, 272), (126, 273))]
COLOURS = (734, 3, 800, 51)
HANGINGS = ((760, 81, 772, 147), (828, 81, 840, 147))
# Their two men, stood alike: the left one's outline, how far right the other is; of the first, the crenel hides a leg.
MAN = ((655, 98), (661, 98), (661, 104), (665, 106), (665, 131), (663, 131), (663, 120), (656, 119), (655, 117), (646, 115), (646, 111),
       (653, 109), (656, 106), (655, 102))
LEGS = ((890, 119), (898, 112), (898, 131), (886, 131), (888, 125))
APART = 232
TRACERS = ((495, 125, 573, 152), (496, 174, 586, 193), (536, 184, 596, 206), (587, 148, 682, 174))
OUR_STEPS, THEIR_STEPS = (43, 78, 128, 188), (54, 92, 142, 190)  # the lumas between the ramps' steps
AREA = 0.5  # the palette's fit (given.fitted), as on the raid


def ours(a):
    """The pixels in our colours: the flag and the armour."""
    r, g, b = channels(a)
    cloth = within(FLAG) & (b - r > 20) & (b > 60)
    suits = boxes(OURS_IN.values()) & (b - r > 18) & (b > 44) & ~np.logical_or.reduce([poly(p) for p in NEUTRAL])
    return cloth | suits


def foes():
    return poly(MAN) | poly([(x + APART, y) for x, y in MAN]) | poly(LEGS)


def theirs(a):
    """The pixels in theirs: the flag, the hangings, the two men, the pink tracers with their white core."""
    r, g, b = channels(a)
    flag = within(COLOURS) & ((r > 90) & (r - g > 14) | (lumas(a) > 120))
    hung = boxes(HANGINGS) & ((r - g > 30) & (r > 80) | (lumas(a) > 150))
    men = foes() & (r - g > 44) & (b - g > 2) & (r > 70)
    shots = boxes(TRACERS) & ((b - g > 6) & (r - g > 40) & (r > 215) & (b > 120) | (r > 240) & (b > 195) & (b - g > 8))
    under = within((560, 168, 588, 178)) & (b - g > 0) & (r - g > 40) & (r > 170)  # one's pink edge, beneath our own
    return flag | hung | men | shots | under


def still():
    """The picture as shown: its bytes (H x W x 3), at most len(KEYS) colours."""
    a = sampled(SOURCE)
    us, them = ours(a), theirs(a)
    worn, luma = us | them, lumas(a)
    pal = fitted(a[~worn][None], len(KEYS) - len(RAMPS), AREA)
    assert not RESERVED & {tuple(int(v) for v in c) for c in pal}
    own, _d = nearest(oklab(a).reshape(-1, 3), oklab(pal))
    step = np.where(us, np.digitize(luma, OUR_STEPS), 5 + np.digitize(luma, THEIR_STEPS))
    return np.where(worn[..., None], RAMPS[step], pal[own.reshape(H, W)]).astype(np.uint8)
