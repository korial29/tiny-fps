"""The raid briefing (survival against xenos): the picture the user made and gave to replace the drawn one
(2026-12-24), night over the plain, the rift torn open, the xenos racing for our wall.

It is a 960 x 360 drawing enlarged 3.467 times: the edges of its blocks fall on that grid within half a
pixel everywhere. So each block gives its middle pixel and nothing is averaged: the picture is the user's
own, block for block, as sharp as given (their word on the Hyoko intro averaged down: "un peu flou").

The flag and the two gunners' uniforms are laid on brief_kit.OURS, the colours the game swaps for the
player's faction, by mask: the night is blue too, and no pixel of it may take one.

What moves on it is in raid_moves.py."""
import os

import numpy as np
from PIL import Image, ImageDraw

from scene import KEYS, REFS, rgb

from .brief_kit import OURS, THEIRS
from .given import SIZE, fitted, nearest, oklab
from .realism import B4

W, H = SIZE
SOURCE = os.path.join(REFS, 'conquest-art/briefing-raid-2026-12-24/intro.png')
RAMP = np.array([rgb(c) for c in OURS], np.uint8)
RESERVED = {rgb(c) for c in (*OURS, *THEIRS)}
# Where our blue is worn: the flag's box, each gunner's outline (his helmet, his face and his rifle's
# barrel stay as painted), and the lumas between the ramp's steps there: the cloth is painted in flat
# tones, a uniform is darker and softly shaded.
FLAG = (838, 4, 901, 51)
SUIT = ((731, 139), (749, 139), (751, 136), (755, 136), (757, 139), (757, 143), (755, 146), (755, 152), (757, 156), (756, 161),
        (752, 166), (742, 167.5), (744, 163), (748, 159), (748, 149), (746, 147), (742, 147), (736, 144), (740, 141), (731, 140))
APART = 52  # from the left gunner to the right one, who stands as he does
FLAG_STEPS, SUIT_STEPS = (34, 62, 110, 190), (28, 54, 98, 165)
AREA = 0.5  # the palette's fit (given.fitted): the closest to the drawing on the beam, the xenos and the wall alike
STEEL_INKS = 11  # the cold steel of the xenos' hide and of the beam, fitted apart: shared, it turned violet
HALOS = ((712, 139, 34), (770, 138, 28))  # the muzzles' glow (x, y, radius): undithered, it broke into flat discs


def sampled(source=SOURCE):
    """The drawing at its own size: the middle pixel of each of its blocks."""
    a = np.asarray(Image.open(source).convert('RGB'))
    h, w = a.shape[:2]
    assert w * H == h * W, 'not 8:3'
    return a[((np.arange(H) + 0.5) * h / H).astype(int)][:, ((np.arange(W) + 0.5) * w / W).astype(int)]


def within(box):
    m = np.zeros((H, W), bool)
    m[box[1]:box[3], box[0]:box[2]] = True
    return m


def poly(points):
    """The pixels whose centre a polygon holds, or that its line crosses."""
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).polygon([tuple(p) for p in points], fill=1, outline=1)
    return np.asarray(im).copy()


def worn(a):
    """The pixels that wear our colours, and the step of OURS each takes."""
    r, g, b = np.moveaxis(a.astype(int), -1, 0)
    luma = 0.3 * r + 0.59 * g + 0.11 * b
    cloth = within(FLAG) & (b > 60) & (b - r > 22)
    body = poly(SUIT) | poly([(x + APART, y) for x, y in SUIT])
    suits = body & (b - r > 26) & (b > 48)
    step = np.where(cloth, np.digitize(luma, FLAG_STEPS), np.digitize(luma, SUIT_STEPS))
    return cloth, suits, step


def sky(a):
    """The dark blue of the night, which is no steel: far bluer than green."""
    r, g, b = np.moveaxis(a.astype(int), -1, 0)
    return (b - g > 1.1 * (g - r) + 30) | (b > 2 * g)


def still():
    """The picture as shown: its bytes (H x W x 3), at most len(KEYS) colours."""
    a = sampled()
    cloth, suits, step = worn(a)
    ours = cloth | suits
    r, g, b = np.moveaxis(a.astype(int), -1, 0)
    steel = fitted(a[(g - r >= 9) & (b > 48) & (b < 215) & ~ours & ~sky(a)][None], STEEL_INKS, AREA)
    pal = np.concatenate([steel, fitted(a[~ours][None], len(KEYS) - len(OURS) - len(steel), AREA)])
    assert not RESERVED & {tuple(int(v) for v in c) for c in pal}
    lab, inks = oklab(a), oklab(pal)
    own, _d = nearest(lab.reshape(-1, 3), inks)
    own = own.reshape(H, W)
    y, x = np.mgrid[0:H, 0:W]
    glow = np.logical_or.reduce([np.hypot(x - cx, y - cy) < r for cx, cy, r in HALOS]) & (lab[..., 0] < 0.42) & ~ours
    for j, i in zip(*np.nonzero(glow)):
        # Between its two nearest colours, by where it lies from the one to the other.
        p, q = np.argsort(((inks - lab[j, i]) ** 2).sum(-1))[:2]
        way = inks[q] - inks[p]
        t = (lab[j, i] - inks[p]) @ way / (way @ way)
        own[j, i] = q if t > B4[j & 3, i & 3] + 0.5 else p
    return np.where(ours[..., None], RAMP[step], pal[own])
