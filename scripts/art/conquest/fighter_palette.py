"""The colours of a scene that takes a faction's fighters: the picture has KEYS' 90 already, so its rarest and closest colours
give up their places to those the fighters need, the scenery's change being the least the eye can see."""
import numpy as np

from scene import KEYS, rgb

from .given import nearest, oklab
from .raid_given import RESERVED

HAZE, THICK = np.array((74, 58, 84)), 0.3  # the dusk between us and those behind the sandbags


class Near:
    """Every colour at its nearest of the palette (a class, not a closure: cels() sends it to its processes)."""
    def __init__(self, palette):
        self.palette = palette
        # A figure never takes a banner's colour: the game swaps those (demo/conquest/recolour.ts).
        self.free = np.array([c for c in palette if tuple(int(v) for v in c) not in RESERVED], np.uint8)

    def __call__(self, a):
        flat, back = np.unique(a.reshape(-1, 3), axis=0, return_inverse=True)
        own = {tuple(c) for c in self.palette.tolist()}
        k, _d = nearest(oklab(flat), oklab(self.free))
        out = np.array([c if tuple(c.tolist()) in own else self.free[i] for c, i in zip(flat, k)], np.uint8)
        return out[back.ravel()].reshape(a.shape)


def thinned(pic, wanted):
    """The scenery with room made for the colours `wanted`, and what brings a figure to the palette they then share."""
    colours, count = np.unique(pic.reshape(-1, 3), axis=0, return_counts=True)
    kept = {tuple(c): n for c, n in zip(colours.tolist(), count.tolist())}
    new = [c for c in (rgb(w) for w in wanted) if c not in kept]
    own = {rgb(w) for w in wanted}
    swap, lab = {}, {c: oklab(np.array(c, np.uint8)) for c in [*kept, *new]}
    while len(kept) + len(new) > len(KEYS):
        cost, gone, to = min((n * ((lab[c] - lab[o]) ** 2).sum(), c, o) for c, n in kept.items() if c not in RESERVED | own
                             for o in [*kept, *new] if o != c and o not in RESERVED)
        if to in kept:
            kept[to] += kept[gone]
        del kept[gone]
        swap = {c: to if o == gone else o for c, o in swap.items()} | {gone: to}
    out = pic.copy()
    for c, o in swap.items():
        out[(pic == c).all(-1)] = o
    return out, Near(np.array([*kept, *new], np.uint8))


def haze(ink):
    """A far figure's colours, the dusk over them."""
    return np.round(ink * (1 - THICK) + HAZE * THICK).astype(np.uint8)
