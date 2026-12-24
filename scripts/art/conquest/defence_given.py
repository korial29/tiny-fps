"""The defence briefing (capture the flag, defended): the picture the user made and gave to replace the drawn
one (2026-12-24, defence_hd.py). Our three marines behind the sandbags under our flag, their wave running at
us beneath a falling flare.

It sits on the same grid as the raid's, 960 x 360 blocks 3.467 pixels wide (raid_given.py): each block gives its
middle pixel, so the picture is the user's own, as sharp as given.

Both sides are here, each by mask on its own five colours, which the game swaps for the factions': our flag and the
marines' armour on brief_kit.OURS, their flag and their seven men on THEIRS, and the tracers with the side that
fires them. Each pixel takes the step of the ramp nearest to it in lightness, so the plates, the folds and
the ordered dither stay where the user drew them. The rims lit by the flare, the visors, belts, rifles and
outlines keep the painted colours, and none of those is one of the ten.

What moves on it is in defence_moves.py."""
import os

import numpy as np

from scene import KEYS, REFS, rgb

from .brief_kit import OURS, THEIRS
from .given import fitted, nearest, oklab
from .raid_given import H, RESERVED, W, poly, sampled, within

SOURCE = os.path.join(REFS, 'conquest-art/briefing-defence-2026-12-24/intro.png')
RAMPS = np.array([rgb(c) for c in (*OURS, *THEIRS)], np.uint8)  # ours 0 to 4, theirs 5 to 9
# The lumas between the steps, half way from one to the next.
OUR_STEPS, THEIR_STEPS = (43, 78, 128, 188), (54, 92, 142, 190)
# Our flag's cloth, its outline out, and its chevron, whose shaded half is a step under its lit one.
FLAG = ((288, 84), (330, 78), (344, 76), (371, 76), (404, 79), (404, 154), (380, 152), (344, 150), (320, 155), (288, 159), (286, 140), (291, 112))
# The marines' blue: a box each, and what of it stays as painted (the visor, the ear and the rifle's lights, the pack's lamp).
MARINES = {'left': (181, 194, 241, 293), 'middle': (522, 202, 577, 293), 'right': (729, 192, 794, 292)}
NEUTRAL = ((214, 205, 220, 216), (192, 228, 199, 232), (552, 213, 558, 226), (531, 235, 538, 240), (762, 204, 770, 214), (736, 226, 743, 231),
           (766, 215, 800, 223), (781, 209, 798, 216), (221, 218, 254, 226), (560, 219, 590, 232))
# Their men and their flag.
FOES = {'sixth': (478, 189, 501, 223), 'fifth': (602, 193, 627, 232), 'third': (685, 190, 712, 226), 'first': (770, 191, 785, 217),
        'second': (836, 191, 865, 234), 'fourth': (903, 195, 940, 254), 'last': (917, 188, 934, 217)}
COLOURS = (809, 157, 847, 190)
AREA = 0.5  # the palette's fit (given.fitted), as on the raid


def channels(a):
    return np.moveaxis(a.astype(int), -1, 0)


def lumas(a):
    return a @ np.array([0.3, 0.59, 0.11])


def boxes(all_):
    return np.logical_or.reduce([within(b) for b in all_])


def ours(a):
    """The pixels in our colours: the flag, the armour, the blue tracers."""
    r, g, b = channels(a)
    cloth = poly(FLAG) & ((b - r > 20) & (b > 48) | (lumas(a) > 128))
    suits = boxes(MARINES.values()) & (b - r > 22) & (b > 44) & ~boxes(NEUTRAL)
    shots = boxes(((318, 216, 392, 226), (342, 232, 434, 262), (326, 233, 340, 258))) & (b - r > 36) & (lumas(a) > 92)
    head = boxes(((320, 219, 352, 223), (344, 246, 392, 254))) & (lumas(a) > 170)  # their white core
    return cloth | suits | shots | head


def theirs(a):
    """The pixels in theirs: the flag and its chevron, the seven men, the pink tracers and flashes."""
    r, g, b = channels(a)
    pink = (b - g > 11) & (r - g > 36)
    flag = within(COLOURS) & (pink | (within((816, 166, 842, 180)) & (np.abs(r - b) < 40) & (lumas(a) > 85)))
    men = boxes(FOES.values()) & pink & (r > 78)
    y, x = np.mgrid[0:H, 0:W]
    trail = np.abs(y - 252 + (x - 630) * 0.247) < 4  # the long one, clear of the orange one over it
    shots = (b - g > 18) & (r - g > 70) & (lumas(a) > 82) & (boxes(((575, 208, 641, 226), (725, 254, 737, 264), (768, 236, 802, 252),
                                                                  (864, 204, 891, 221), (464, 195, 474, 204))) | trail & within((630, 230, 712, 255)))
    core = (boxes(((768, 244, 777, 251), (727, 257, 734, 262))) | trail & within((630, 236, 692, 254))) & (lumas(a) > 160)
    return (flag | men | shots | core | patch(a)) & ~ours(a)


def patch(a):
    """The pink light of a shot on the ground, in their two darkest steps."""
    r, g, b = channels(a)
    return within((640, 254, 692, 270)) & (b - g > 18) & (r - g > 60)


def still():
    """The picture as shown: its bytes (H x W x 3), at most len(KEYS) colours."""
    a = sampled(SOURCE)
    us, them = ours(a), theirs(a)
    worn, luma = us | them, lumas(a)
    pal = fitted(a[~worn][None], len(KEYS) - len(RAMPS), AREA)
    assert not RESERVED & {tuple(int(v) for v in c) for c in pal}
    own, _d = nearest(oklab(a).reshape(-1, 3), oklab(pal))
    r, _g, b = channels(a)
    mine, his = np.digitize(luma, OUR_STEPS), np.digitize(luma, THEIR_STEPS)
    cloth = poly(FLAG)  # its blue in three steps, its chevron in the two over them
    mine = np.where(cloth, np.where(luma > 138, np.maximum(3, mine), np.minimum(2, mine)), mine)
    his = np.where(within((816, 166, 842, 180)) & (np.abs(r - b) < 40), np.maximum(3, his), his)
    step = np.where(us, mine, 5 + np.where(patch(a), luma > 88, his))
    return np.where(worn[..., None], RAMPS[step], pal[own.reshape(H, W)]).astype(np.uint8)
