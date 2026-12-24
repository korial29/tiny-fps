"""The frontier's two flags (2026-12-24), ours by the scouts and the camp's dark one on its tower. A wave runs down the cloth from the
pole: it lifts the user's own cloth a column at a time and passes a light over its folds, laid with an ordered dither in the
cloth's own few tones; the emblem rides on it. The poles stand still. Pose 0 is the picture's."""
from collections import namedtuple

import numpy as np

from scene import rgb

from .frontier_given import FLAG, H, RAMP, W, lumas, poly, within
from .raid_plate import spread
from .raid_rig import flooded
from .raid_wall import even
from .realism import B4

WAVES = 6
# A cloth: the column by its pole and the way it flies from it; its tones, dark to light, the first for its edge; the lumas between
# them; the wave's length and lift in blocks, how far from the pole it is free, its light's swing in tones, and the folds' slant.
Cloth = namedtuple('Cloth', 'pole way tones steps length lift free light slant')
FLAGS = {'banner': Cloth(48, 1, tuple(map(tuple, RAMP[:4])), None, 34, 2.1, 16, 0.6, 0.35),
         'pennant': Cloth(493, -1, tuple(map(rgb, ('#352f2a', '#45413f', '#4f4a45', '#665849'))), (52, 78, 92), 21, 1.25, 9, 0.5, 0.2)}
PENNANT = ((469, 20), (472, 19), (476, 18), (479, 19), (482, 20), (485, 21), (488, 23), (491, 23), (493, 22), (493, 38), (491, 39), (487, 39),
           (483, 37), (480, 36), (475, 35), (472, 36), (471, 37), (469, 37), (469, 33), (470, 31), (471, 28), (470, 24), (469, 22))
RING = (479, 24, 489, 34)  # the camp's emblem, its dark heart too
BEHIND = 92  # how far our cloth goes on behind the first scout: he hides its end


def cloth(who, pic, front):
    """The cloth's blocks, its emblem's, and the tone of each, 0 to 3. `front`: the scout who stands before it."""
    if who == 'pennant':
        on = poly(PENNANT)
        y, x = np.mgrid[0:H, 0:W]
        return on, on & within(RING) & (np.hypot(x - 483.6, y - 28.8) < 5.2), np.digitize(lumas(pic), FLAGS[who].steps)
    step = np.full((H, W), -1)
    for k, c in enumerate(RAMP):
        step[(pic == c).all(-1)] = k
    seen = (step >= 0) & within((48, FLAG[1], BEHIND + 1, FLAG[3])) & ~front
    on = seen.copy()
    # Behind the scout: on from its last whole columns.
    rows = seen[:, 80:87].any(1)
    for col in range(80, BEHIND + 1):
        low = np.nonzero(rows)[0][-1]
        top = np.nonzero(seen[:, min(col, 91)])[0][0]
        if col < 87:
            low = np.nonzero(seen[:, col])[0][-1]
        on[top:low + 1, col] = True
    step = flooded(step, seen, on)
    mark = on & (step == 4)
    return on, mark & seen, np.minimum(step, 3)


def unspiked(line):
    """An edge without the lone blocks that stick out of it."""
    line = line.copy()
    line[1:-1] = np.median(np.stack([line[:-2], line[1:-1], line[2:]]), 0)
    return line


def flag(pic, who, k, front):
    """The flag in its pose k: its colours and its mask, behind nobody."""
    on, mark, step = cloth(who, pic, front)
    f = FLAGS[who]
    if not k:
        return np.where(on[..., None] & ~front[..., None], pic, np.array(f.tones, np.uint8)[step]), on
    y, x = np.mgrid[0:H, 0:W]
    d = (x - f.pole) * f.way
    grip = np.clip(d / f.free, 0, 1)
    turn = k / WAVES + 0.015 * np.sin(2.6 * k)  # never quite even

    def wave(at, t):
        return np.cos(2 * np.pi * (at / f.length - t))

    ys, xs = np.nonzero(on)
    cols = np.arange(xs.min(), xs.max() + 1)
    calm = 1 - 0.65 * np.clip((d - 33) / 10, 0, 1) if who == 'banner' else 1  # or its end would show over the scout's helmet
    lift = f.lift * grip * calm * (wave(d, turn) - wave(d, 0))
    first, last = (np.array([edge(ys[xs == c]) for c in cols]) for edge in (min, max))
    m, sy = np.zeros((H, W), bool), y.copy()
    tops, lows = (even(v.astype(float)) if who == 'banner' else v for v in (first, last))  # the small one's steps are its own
    # The loose end keeps its corners, and the ties their place.
    kept = (np.abs(cols - f.pole).max() - np.abs(cols - f.pole) < 5) | (np.abs(cols - f.pole) < 3)
    ups = lift[0, cols]
    tops, lows = (unspiked(np.round(np.where(kept, v, w) - ups).astype(int)) for v, w in ((first, tops), (last, lows)))
    for c, up, top, low, a, b in zip(cols, ups, tops, lows, first, last):
        rows = np.arange(top, low + 1)
        sy[rows, c] = np.clip(np.round(rows + up), a, b)
        m[rows, c] = on[sy[rows, c], c]
    # The cloth keeps its painted tone wherever the light changes it by less than half a one: its own folds and dither stay.
    inner = on & ~mark & ~spread(~on)
    own = flooded(np.clip(step, 1, 3), inner, spread(on, 6))[sy, x]
    slant = d + (sy - (ys.min() + ys.max()) / 2) * f.slant
    light = f.light * grip * (wave(slant, turn + 0.2) - wave(slant, 0.2))
    s = np.clip(own + np.floor(light + B4[y & 3, x & 3] * 0.7 + 0.5).astype(int), 1, 3)
    rim = m & spread(~m) & (d > 0)
    out = np.array(f.tones, np.uint8)[np.where(rim, 0, s)]
    asis = m & ~rim & (s == own) & inner[sy, x]
    out[asis] = pic[sy, x][asis]
    if who == 'pennant':  # its ring goes whole: a column at a time it lost its round
        ys, xs = np.nonzero(mark)
        out[ys - int(round(lift[0, int(xs.mean())])), xs] = pic[ys, xs]
        return out, m
    ride = m & mark[sy, x]
    out[ride] = pic[sy, x][ride]
    return out, m
