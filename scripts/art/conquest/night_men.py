"""The fort's men in the infiltration's picture (night.py): the officer at his window, his sentries and the guard on his
round, from the game's own bodies staged in scripts/art/pose/night.ts (dumped by pose/dump.mjs to REFS/POSE)."""
from functools import lru_cache

import numpy as np

from .solid import Lamp, down, shade, view

W, H = 960, 360
POSE = 'conquest-art/night-2026-12-28/pose/'
REST = -1  # in a picture's tags: no banner colour here

# The officer from the thighs up, his hands behind his back, a pixel a mark: '#' his coat, 'l' its side to the lamp, 'd' his face
# in shadow, 'f' its lit cheek, 'g' gold, '*' the gold that catches the light, '.' nothing. After the staged body
# (pose/night.ts, `officer`), traced at 25 pixels a metre and squared by hand: his head is 7 high, his shoulders 14 wide.
OFFICER = (
    '.....#######.....', '....####*####....', '.....ggggggg.....', '....#########....', '......ddddf......', '......dddff......',
    '......ddddf......', '.......ddd.......', '.....#######.....', '...##########l...', '..#ggg####gggl...', '.##g#######*##l..',
    '.#############l..', '.#####*#######ll.', '.##########*##ll.', '.#############ll.', '.#############ll.', '.###########*#ll.',
    '..############l..', '..##ggg**ggg#l...', '...##########l...', '...##########l...', '..###########ll..', '..###########ll..',
    '..######.####ll..', '..######.####ll..', '..######.####ll..', '..######.####ll..', '..######.####ll..', '..######.####ll..',
    '..######.####ll..',
)
COAT = {'#': (0.075, 0.045, 0.055), 'l': (0.36, 0.17, 0.075), 'd': (0.2, 0.1, 0.075), 'f': (0.78, 0.46, 0.24), 'g': (0.8, 0.53, 0.14), '*': (1.0, 0.9, 0.52)}


def officer(c, glass, x, y):
    """The target against his lamp, his cap's top at (x, y)."""
    for j, row in enumerate(OFFICER):
        for i, k in enumerate(row):
            if k != '.' and glass[y + j, x - 8 + i]:
                c[y + j, x - 8 + i] = COAT[k]


@lru_cache(maxsize=16)
def body(name, scale, deg, lamps=((-0.7, 0.6, 0.35), (0.5, 0.64, 1.0))):
    """A far figure: its light as one tone, how much of each pixel it covers, its joints in pixels."""
    g = view(POSE + name, scale, deg, eye=1.6, pad=3)
    c = shade(g, np.clip(g.colour, 0, 1), (0.1, 20), [Lamp(lamps[0], lamps[1], 0, True)], ((0.2, 0.24, 0.4), (0.06, 0.07, 0.12)))
    a, cover = down(c, g.on)
    return a, cover, g.joints


def small(c, tags, name, scale, deg, foot, clip=None, dim=1.0, flip=False):
    """A man of the fort's, `scale` pixels a metre: the rival's colour on his plates, dark under, a line round him."""
    a, cover, joints = body(name, scale, deg)
    if flip:
        a, cover = a[:, ::-1], cover[:, ::-1]
    m = cover > 0.45
    ys, _xs = np.nonzero(m)
    h, w = m.shape
    ox, oy = int(round(foot[0] - w / 2)), int(round(foot[1] - ys.max() - 1))
    full = np.zeros((H, W), bool)
    colour = np.zeros((H, W, 3))
    full[oy:oy + h, ox:ox + w] = m
    colour[oy:oy + h, ox:ox + w] = a
    if clip is not None:
        full &= clip
    ring = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ring |= np.roll(full, (dy, dx), (0, 1))
    ring &= ~full
    if clip is not None:
        ring &= clip
    c[ring] = c[ring] * 0.25
    tags[ring | full] = REST
    red = full & (colour[..., 0] > 2.2 * colour[..., 1] + 0.05)
    luma = colour @ np.array([0.3, 0.59, 0.11])
    c[full] = np.clip(luma[full][:, None] * np.array([0.8, 0.95, 1.4]) * 1.7 + 0.03, 0, 1) * dim
    tone = colour[..., 0]
    tags[red] = np.where(tone[red] * dim > 0.8, 2, np.where(tone[red] * dim > 0.3, 1, 0))
    left = full & ~np.roll(full, 1, 1)
    keep = left & ~red
    c[keep] = c[keep] * 1.5 + np.array([0.05, 0.07, 0.12])
    return full
