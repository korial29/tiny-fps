"""The opening screen's one grid (the user, 2026-12-23: "j'aimerais que l'écran d'intro soit plus
pixelisé en mode pixel art mais respecter les détails"): 480 x 270 pixels, no smaller one anywhere.

The picture was composed at 960 x 540 (2026-12-21) and its places stay written in those units, U of
them a pixel. The scenery is computed once a pixel, at the pixel's middle, never averaged down from a
larger picture; a figure keeps the main tone of what each of its pixels covers (heroes.py)."""
import numpy as np

from conquest import lost_hd
from conquest.realism import grid, hexf

W, H = 960, 540  # the composition's units
U = 2  # units a pixel
COLS, ROWS = W // U, H // U
CX = 480
HORIZON = 432
BACK, FRONT = 456, 494  # the roof's far and near edges


def at():
    """Each pixel's middle (y, x), in units."""
    y, x = grid(ROWS, COLS)
    return y * U + 0.5, x * U + 0.5


def noise(h, w, cells, rnd, octaves=3):
    """lost_hd.noise at the composition's size, so its clouds and its broken edges stay where they
    were, read once a pixel."""
    n = lost_hd.noise(h, w, cells, rnd, octaves)
    return n[::U if h > 1 else 1, ::U]


def nearest(c, pal):
    """The colour of `pal` (hexes) nearest to each pixel of c, and the runner-up: their indices and
    how far c is on the way from the first to the second (0..0.5)."""
    p = np.array([hexf(h) for h in pal])
    k = np.array([0.9, 1.77, 0.33])
    d = np.stack([((c - q) ** 2 * k).sum(-1) for q in p], -1)
    a = d.argmin(-1)
    np.put_along_axis(d, a[..., None], np.inf, -1)
    b = d.argmin(-1)
    v = p[b] - p[a]
    t = ((c - p[a]) * v * k).sum(-1) / np.maximum((v * v * k).sum(-1), 1e-9)
    return a, b, t


def tidy(ix, m, passes=2):
    """The index map ix (inside mask m) without its stray pixels: one with fewer than two of its
    eight neighbours in its own colour takes the commonest colour round it."""
    ix = np.where(m, ix, -1)
    for _ in range(passes):
        near = np.stack([np.roll(ix, (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx], -1)
        lone = m & ((near == ix[..., None]).sum(-1) < 2)
        for y, x in zip(*np.nonzero(lone)):
            v = near[y, x][near[y, x] >= 0]
            if len(v):
                ix[y, x] = np.bincount(v).argmax()
    return ix
