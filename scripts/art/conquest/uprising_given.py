"""The uprising briefing (deathmatch against rebels): the picture the user made and gave to replace the drawn one
(2026-12-24). Night in a town we hold: our banner hangs torn and burning from the hall, and the crowd stands behind its
barricade, torches, fists and glow sticks up, under its own brown rag.

It sits on the raid's grid, 960 x 360 blocks 3.467 pixels wide, the sky, the town, the crowd and the barricade alike
(measured on each, 2026-12-24): each block gives its middle pixel and nothing is averaged.

Only our banner is laid on brief_kit.OURS, the colours the game swaps for the player's faction, by mask, each pixel by its
lightness, so its folds and its dither stay where the user drew them. The neon, the ships' lights, the visors and the tower are
as blue but nobody's: they keep their painted colours, and none of those is one of the ten.

What moves on it is in uprising_moves.py."""
import os

import numpy as np

from scene import KEYS, REFS

from .given import fitted, nearest, oklab
from .raid_given import H, RAMP, RESERVED, W, poly, sampled
from .realism import B4

SOURCE = os.path.join(REFS, 'conquest-art/briefing-uprising-2026-12-24/intro.png')
# The banner, its shreds and the torch's flame that eats it.
BANNER = ((489, 91), (553, 91), (553, 160), (552, 200), (546, 206), (527, 200), (520, 170), (516, 185), (500, 219), (494, 224), (486, 223), (487, 200), (490, 170))
STEPS = (66, 104, 146, 196)  # the lumas between the ramp's steps on its cloth
# Hues that die when the palette is shared by area, on a picture mostly of browns and night: each has its inks, fitted apart. The
# cyan of the neon, the glow sticks and the visors; the green of the tags and signs; the olive of the crates and the hoods; the
# pink neon; the red of the lamps and the drone's beams, or they burn orange; then the calm parts, the night's blue and the walls.
INKS = {'cyan': 8, 'green': 2, 'olive': 5, 'pink': 4, 'red': 6, 'night': 17, 'wall': 13}
AREA = 0.45  # the palette's fit (given.fitted): the small vivid parts count
CALM_AREA = 0.8  # the same for the night and the walls, whose slow falls of light would band
HUE = 1.8
TOWN = 234  # the last row of smooth walls, sky and smoke, dithered between two inks; under it faces, kept flat
CALM = 0.075  # in Oklab, how far apart two such inks may lie
STRAY = 0.2  # what a far second ink costs


def channels(a):
    return np.moveaxis(a.astype(int), -1, 0)


def lumas(a):
    return a @ np.array([0.3, 0.59, 0.11])


def worn(a):
    """The banner's cloth and its emblem."""
    r, g, b = channels(a)
    return poly(BANNER) & ((b - r > 24) & (b > 52) | (lumas(a) > 196) & (b > 200))


def hues(a):
    """The pixels of each of INKS; one that two would take goes to the first."""
    r, g, b = channels(a)
    luma = lumas(a)
    vivid = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    town = np.mgrid[0:H, 0:W][0] < TOWN
    return {'cyan': (b > r + 28) & (g > r + 12) & (luma > 78), 'green': (g > r + 14) & (g > b + 3) & (luma > 50),
            'olive': (g >= r - 3) & (g > b + 7) & (luma > 30), 'pink': (b > g + 14) & (r > g + 14) & (vivid > 24),
            'red': (r > g + 60) & (b > g - 22) & (r > 110) | town & (r > g + 24) & (b > g - 5), 'night': b > r + 5, 'wall': town & (luma < 105) & (vivid < 75)}


def dithered(lab, inks, own):
    """`own`, each pixel's nearest ink, or where a second one close to it brings it nearer, the ordered dither of the two."""
    y, x = np.mgrid[0:H, 0:W]
    flat, p = lab.reshape(-1, 3), own.ravel()
    q, part, best = p.copy(), np.zeros(len(p)), np.sqrt(((flat - inks[p]) ** 2).sum(-1))
    for k, ink in enumerate(inks):
        way = ink - inks[p]
        long = (way ** 2).sum(-1)
        t = np.clip(((flat - inks[p]) * way).sum(-1) / np.maximum(long, 1e-9), 0, 1)
        miss = np.sqrt(((flat - inks[p] - t[:, None] * way) ** 2).sum(-1)) + STRAY * np.sqrt(long)
        closer = (miss < best) & (long > 0) & (long < CALM ** 2)
        q[closer], part[closer], best[closer] = k, t[closer], miss[closer]
    return np.where(part > B4[y & 3, x & 3].ravel() + 0.5, q, p).reshape(H, W)


def still():
    """The picture as shown: its bytes (H x W x 3), at most len(KEYS) colours."""
    a = sampled(SOURCE)
    ours = worn(a)
    hue, left, pal = hues(a), ~ours, []
    for name, n in INKS.items():
        pal.append(fitted(a[hue[name] & left][None], n, CALM_AREA if name in ('night', 'wall') else AREA, HUE))
        left = left & ~hue[name]
    pal.append(fitted(a[left][None], len(KEYS) - len(RAMP) - sum(map(len, pal)), AREA, HUE))
    pal = np.concatenate(pal)
    assert not RESERVED & {tuple(int(v) for v in c) for c in pal}
    lab, inks = oklab(a, HUE), oklab(pal, HUE)
    own = nearest(lab.reshape(-1, 3), inks)[0].reshape(H, W)
    town = np.mgrid[0:H, 0:W][0] < TOWN
    own = np.where(town, dithered(lab, inks, own), own)
    return np.where(ours[..., None], RAMP[np.digitize(lumas(a), STEPS)], pal[own]).astype(np.uint8)
