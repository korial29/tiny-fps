"""The frontier briefing (deathmatch against mercenaries): the picture the user made and gave to replace the drawn one
(2026-12-24, frontier_hd.py). Two of our scouts on the rocks under our flag size up a camp walled with scrap sheets,
its watchtower against the low sun.

Unlike the raid's and the defence's, this drawing has two grids. The figures, the camp, the buttes and the ground are
blocks 5.2 pixels wide, 640 x 240 of them; the sky is dithered finer, on 960 x 360. At 960 x 360 the men came out with
blocks of one and two pixels, their outlines torn; at 640 x 240 the sky's dither broke up. So the picture is kept at
1920 x 720, where a block is three pixels and a dot of the sky two, each from its own middle pixel: nothing is averaged
(the user on a picture averaged down, 2026-12-24: "un peu flou").

Our flag and the scouts' armour are laid on brief_kit.OURS, the colours the game swaps for the player's faction, by
mask. The camp's people and their dark flag are nobody's faction: they keep their painted colours.

What moves on it is in frontier_moves.py."""
import os

import numpy as np
from PIL import Image, ImageDraw

from scene import KEYS, REFS, rgb

from .brief_kit import OURS, THEIRS
from .given import fitted, nearest, oklab
from .realism import B4

SOURCE = os.path.join(REFS, 'conquest-art/briefing-frontier-2026-12-24/intro.png')
W, H = 640, 240  # the drawing's blocks
FINE = 960, 360  # the sky's dots
SIZE = 1920, 720
K = SIZE[0] // W
RAMP = np.array([rgb(c) for c in OURS], np.uint8)
RESERVED = {rgb(c) for c in (*OURS, *THEIRS)}
# In blocks from here on. Where our blue is worn: the flag, then the scouts; and the lumas between the ramp's steps there.
FLAG = (44, 86, 96, 124)
SCOUTS = ((81, 87, 118, 174), (121, 99, 162, 182))
FLAG_STEPS, SUIT_STEPS = (46, 80, 112, 135), (43, 70, 106, 150)
# What of them stays as painted: the rifles' steel and the belt's buckle.
NEUTRAL = ((94, 100, 105, 104), (106, 95, 130, 105), (97, 122, 106, 129), (142, 114, 152, 118), (150, 110, 184, 119))
AREA = 0.5  # the palette's fit (given.fitted), as on the raid
SKY_INKS = 36  # of the palette for the sky alone, its dither laid again between them
HUE = 2.0  # and SKY_HUE: how much more hue counts than lightness in the rest (given.fitted): or the tufts and the sandbags lose their green
PLAIN = 134  # the first row with no sky
SKY_HUE = 1.8
DITHER = 0.8  # how much of the way between two inks the sky's dither covers
BUTTE = ((0, 87), (4, 86), (12, 83), (61, 83), (66, 85), (74, 87), (90, 134), (0, 134))  # the left one's haze is close to the sky's: drawn in blocks
SMOOTH = 0.05  # in Oklab: how far a block of sky may lie from the sky round it
STRAY = 0.15  # what a far second ink costs in the sky's dither, or it would speckle


def within(box):
    m = np.zeros((H, W), bool)
    m[box[1]:box[3], box[0]:box[2]] = True
    return m


def poly(points):
    """The blocks whose centre a polygon holds, or that its line crosses."""
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).polygon([tuple(p) for p in points], fill=1, outline=1)
    return np.asarray(im).copy()


def big(a, k=K):
    """Blocks as the picture's pixels."""
    return a.repeat(k, 0).repeat(k, 1)


def around(m, r):
    """The square of 2r + 1 blocks round each: a view to take a mean or a maximum of."""
    return np.lib.stride_tricks.sliding_window_view(np.pad(m, r, mode='edge'), (2 * r + 1,) * 2)


def lumas(a):
    return a @ np.array([0.3, 0.59, 0.11])


def sky_of(blocks):
    """The blocks that are sky, grown from the top row by row of its smooth light: past the drone, and through the tower's
    lattice. The clouds, the smoke's heart and all that is drawn stay out."""
    lab = oklab(blocks)
    sky = np.zeros((H, W), bool)
    sky[:4] = True
    free = (np.mgrid[0:H, 0:W][0] < PLAIN) & ~poly(BUTTE)
    for _ in range(4 * PLAIN):
        near = around(sky.astype(float), 3)
        count = near.sum((-1, -2))
        mean = np.stack([around(lab[..., k] * sky, 3).sum((-1, -2)) for k in range(3)], -1) / np.maximum(1, count)[..., None]
        grown = sky | free & (count >= 5) & (np.sqrt(((lab - mean) ** 2).sum(-1)) < SMOOTH)
        if (grown == sky).all():
            break
        sky = grown
    return sky


def drawing():
    """The source on each of its grids, from the middle pixel of each cell: the blocks and the sky's dots."""
    a = np.asarray(Image.open(SOURCE).convert('RGB'))
    h, w = a.shape[:2]
    assert w * H == h * W, 'not 8:3'
    return [a[((np.arange(gh) + 0.5) * h / gh).astype(int)][:, ((np.arange(gw) + 0.5) * w / gw).astype(int)] for gw, gh in ((W, H), FINE)]


def worn(a):
    """The blocks that wear our colours, and the step of OURS each takes."""
    r, _g, b = np.moveaxis(a.astype(int), -1, 0)
    luma = lumas(a)
    men = np.logical_or.reduce([within(box) for box in SCOUTS])
    flag = within(FLAG) & ~men | within((81, 86, 93, 124)) & (np.mgrid[0:H, 0:W][1] < 92) & (b - r > 60) & ~within(SCOUTS[0])
    blue = (flag | men) & (b - r > 22)
    white = (flag | men) & (luma > 135) & (b > r - 12)  # the chevron, the badge on the shoulder and the plates' shine
    step = np.where(flag, np.digitize(luma, FLAG_STEPS), np.digitize(luma, SUIT_STEPS))
    return (blue | white) & ~np.logical_or.reduce([within(box) for box in NEUTRAL]), step


def still():
    """The picture as shown: its bytes (720 x 1920 x 3), at most len(KEYS) colours."""
    blocks, dots = drawing()
    sky = sky_of(blocks)
    ours, step = worn(blocks)
    pal = fitted(dots[big(sky, 3)[::2, ::2]][None], SKY_INKS, AREA, SKY_HUE)
    pal = np.concatenate([pal, fitted(blocks[~ours & ~sky][None], len(KEYS) - len(OURS) - len(pal), AREA, HUE)])
    assert not RESERVED & {tuple(int(v) for v in c) for c in pal}
    own, _d = nearest(oklab(blocks, HUE).reshape(-1, 3), oklab(pal, HUE))
    out = big(np.where(ours[..., None], RAMP[step], pal[own.reshape(H, W)]))
    # The sky's dots, each between its nearest ink and the one that, with it, comes closest to it; not the few that
    # take in the edge of a thing drawn in blocks.
    lab, air = oklab(dots, SKY_HUE).reshape(-1, 3), oklab(pal[:SKY_INKS], SKY_HUE)
    p, _d = nearest(lab, air)
    q, part, best = p.copy(), np.zeros(len(lab)), np.full(len(lab), np.inf)
    for k, ink in enumerate(air):
        way = ink - air[p]
        long = (way ** 2).sum(-1)
        t = np.clip(((lab - air[p]) * way).sum(-1) / np.maximum(long, 1e-9), 0, 1)
        miss = np.sqrt(((lab - air[p] - t[:, None] * way) ** 2).sum(-1)) + STRAY * np.sqrt(long)
        closer = (miss < best) & (long > 0)
        q[closer], part[closer], best[closer] = k, t[closer], miss[closer]
    y, x = np.mgrid[0:FINE[1], 0:FINE[0]]
    fine = pal[np.where(part > B4[y & 3, x & 3].ravel() * DITHER + 0.5, q, p)].reshape(FINE[1], FINE[0], 3)
    under = (y * 2 + 1) // K, (x * 2 + 1) // K
    pure = sky[under] & (np.sqrt(((oklab(dots) - oklab(blocks)[under]) ** 2).sum(-1)) < SMOOTH)
    dotted = big(pure, 2) & big(sky)
    out[dotted] = big(fine, 2)[dotted]
    return out.astype(np.uint8)
