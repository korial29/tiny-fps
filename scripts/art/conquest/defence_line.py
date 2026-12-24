"""What moves on our side of the defence and on the poles (2026-12-24): the two flags and the three marines who
fire. A flag keeps the picture's own folds: a wave runs down the cloth from the pole, lifting it and passing its light
over them, the chevron riding on it; the tones are laid with the picture's ordered dither in the side's three
steps. A shot is the picture's own flash and tracer, and a kick that ends at the belt."""
from collections import namedtuple

import numpy as np

from .defence_given import COLOURS, FLAG, RAMPS, lumas
from .defence_plate import MEN, TRAILS, along, flash
from .raid_given import H, W, poly, within
from .raid_plate import spread
from .raid_rig import flooded
from .realism import B4

WAVES = 6
# A cloth: its first ramp step, the column by the pole and the way it flies from it, the wave's length and lift in pixels,
# how far from the pole it is free, its light's swing in steps, and how much the folds slant.
Cloth = namedtuple('Cloth', 'base pole way length lift free light slant')
FLAGS = {'banner': Cloth(0, 404, -1, 96, 3.4, 40, 0.55, 0.45), 'colours': Cloth(5, 809, 1, 38, 1.7, 10, 0.5, 0.15)}
LINE = {'banner': (17, 19, 45), 'colours': (62, 24, 34)}  # the cloth's dark edge
KICK = 2
BELT = {'left': 258, 'middle': 262, 'right': 256}  # the first row a shot leaves still


def cloth(who, pic):
    """The flag's pixels, its chevron's, and the smooth tone of its cloth."""
    zone, mark = (poly(FLAG), (303, 92, 384, 132)) if who == 'banner' else (within(COLOURS), (816, 166, 842, 180))
    return toned(pic, FLAGS[who].base, zone, mark)


def toned(pic, base, zone, mark, top=2):
    """The pixels of a cloth on the ramp from `base` in `zone`, its chevron's in `mark`, and the smooth tone of its cloth in
    steps, its dither taken out; `top`: the lightest step of its folds."""
    step = np.full((H, W), -1)
    for k in range(5):
        step[(pic == RAMPS[base + k]).all(-1)] = k
    on = (step >= 0) & zone
    sign = on & (step > top) & within(mark)
    tone = flooded(np.minimum(step, top) * 1000, on & ~sign, spread(on, 9)) / 1000
    for axis in (0, 1):
        tone = sum(np.roll(tone, k, axis) for k in (-1, 0, 1, 2)) / 4
    return on, sign, step, tone


def even(line, r=3):
    """A cloth's edge without the drawing's steps, which would beat against the wave's own and tear it."""
    return np.convolve(np.pad(line.astype(float), r, mode='reflect', reflect_type='odd'), np.ones(2 * r + 1) / (2 * r + 1), 'valid')


def flag(out, pic, who, k):
    """The flag in pose k >= 1, on `out`, where there is none."""
    unfurl(out, FLAGS[who], cloth(who, pic), LINE[who], k)


def unfurl(out, f, parts, dark, k, most=2, notched=False):
    """The cloth `f` in pose k >= 1, on `out`; `parts`: toned(); `dark`: its edge; `most`: the lightest step of its
    folds; `notched`: its loose end keeps its own curve, not a straight edge."""
    on, sign, step, tone = parts
    y, x = np.mgrid[0:H, 0:W]
    d = (x - f.pole) * f.way
    grip = np.clip(d / f.free, 0, 1)
    turn = k / WAVES + 0.015 * np.sin(2.6 * k)  # never quite even

    def wave(at, t):
        return np.cos(2 * np.pi * (at / f.length - t))

    ys, xs = np.nonzero(on)
    mid = (ys.min() + ys.max()) / 2
    lift = f.lift * grip * (wave(d, turn) - wave(d, 0))
    m, sy = np.zeros((H, W), bool), y.copy()
    cols = np.arange(xs.min(), xs.max() + 1)
    first, last = (np.array([edge(ys[xs == c]) for c in cols]) for edge in (min, max))
    for c, top, low, a, b in zip(cols, even(first), even(last), first, last):
        up = lift[0, c]
        if np.abs(xs - f.pole).max() - abs(c - f.pole) < 7:  # the loose end keeps its corners
            top, low = a, b
        rows = np.arange(int(round(top - up)), int(round(low - up)) + 1)
        m[rows, c], sy[rows, c] = True, np.clip(np.round(rows + up), a, b)
    if notched:
        m &= on[sy, x] | (np.abs(d) < np.abs(xs - f.pole).max() - 12)
    mark = m & sign[sy, x]
    slant = d + (sy - mid) * f.slant
    t = tone[sy, x] + f.light * grip * (wave(slant, turn + 0.2) - wave(slant, 0.2))
    s = np.clip(np.floor(t + B4[y & 3, x & 3] * 0.9 + 0.5), 0, most).astype(int)
    s = np.where(mark, step[sy, x], s)
    edge = spread(m) & ~m & (d > 0)
    out[edge] = dark
    out[m] = RAMPS[f.base + s][m]


def upper(who):
    """A marine above his belt, with his rifle."""
    y = np.mgrid[0:H, 0:W][0]
    return poly(MEN[who]) & (y < BELT[who])


def fire(out, pic, bare, who):
    """`who` fires on `out`: his kick, his flash, his tracer. `bare`: the plate."""
    man = upper(who)
    ys, xs = np.nonzero(man)
    far = np.where(ys < BELT[who] - 18, KICK, 1)
    # What he uncovers, on his right: the ground there carried in.
    for row in np.unique(ys):
        end = xs[ys == row].max()
        out[row, end - KICK:end + 1] = out[row, end + 1:end + 2 + KICK]
    star = flash(who, pic) & ~man
    if who == 'left':
        out[star] = pic[star]
    else:
        lit = star & (lumas(pic) > lumas(bare) + 8)
        out[lit] = pic[lit]
    if who in TRAILS:
        trail = along(TRAILS[who])
        out[trail] = pic[trail]
    if who == 'middle':  # their tracer runs behind his flash in the picture
        cross = (pic[:, :, None] == RAMPS[5:]).all(-1).any(-1) & star
        out[cross] = bare[cross]
    if who == 'right':  # the picture shows him none: the middle one's, farther on
        out[218:221, 866:904] = np.where((lumas(pic[223:226, 647:685]) > 120)[..., None], pic[223:226, 647:685], out[218:221, 866:904])
    out[ys, xs - far] = pic[ys, xs]

