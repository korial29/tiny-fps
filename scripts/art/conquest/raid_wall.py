"""What moves on the raid's wall (2026-12-24): our flag and the two gunners, cut from the user's picture. The
flag's wave runs down the cloth from the pole, the chevron riding on it; its light and dark are the folds', laid
with the picture's own ordered dither in brief_kit.OURS alone. A shot is the picture's own flash for one
frame, a tracer leaving the muzzle, and a kick that stops at the hips."""
import numpy as np

from .raid_given import APART, FLAG, H, RAMP, W, worn
from .raid_plate import lit, spread, upper
from .realism import B4

POLE = 900  # the cloth's last column, at the pole
WAVES = 6
LENGTH = 52  # a wave's, in pixels: read off the picture's folds, light at the pole and 50 pixels from it
KICK = 2
# The gunners: how far from the left one, where his fire is, and his tracer's flight (from, to).
GUNNERS = {'left': (0, (672, 746), ((700, 139), (557, 166))), 'right': (APART, (758, 800), ((721, 149), (604, 187)))}
TRACER = ((172, 125, 121), (240, 190, 144), (250, 219, 145), (252, 238, 180), (246, 164, 98), (230, 76, 56))


def even(line):
    """A line of the drawing without its steps: they would beat against the wave's own."""
    return np.convolve(np.pad(line, 3, mode='reflect', reflect_type='odd'), np.ones(7) / 7, 'valid')


def flag(out, pic, k):
    """The flag in pose k >= 1, on `out`, where there is none."""
    cloth, _suits, step = worn(pic)
    cols = np.arange(FLAG[0], POLE + 1)
    high = cloth[:, cols][:, ::-1]  # by the distance from the pole
    ends = int(np.nonzero(high.any(0))[0].max())
    high = high[:, :ends + 1]
    top, tall = high.argmax(0).astype(float), int(np.median(high.sum(0)))
    top[:3] = top[4]  # not the pole's own pixels
    top = even(top)
    white = (cloth & (step == 4))[:, cols][:, ::-1][:, :ends + 1]
    rows = np.arange(H)[:, None]
    own = np.nonzero(white.any(0))[0]
    sign = dict(zip(own, even((white * rows).sum(0)[own] / white.sum(0)[own])))  # the chevron's middle line
    phase = k / WAVES + 0.02 * np.sin(2.6 * k)  # never quite even

    def rise(d, p):
        return min(1, d / 26) * (2.9 + 0.5 * np.sin(p * 9)) * np.cos(2 * np.pi * ((d - 42) / LENGTH - p))

    for d in range(0, ends + 1 - (k in (2, 3))):
        lift = rise(d, phase) - rise(d, 0)
        y0, x = int(round(top[d] - lift)), POLE - d
        fold = 2.1 + 0.98 * np.cos(2 * np.pi * (d / LENGTH - phase - 0.03))
        mark = int(round(sign[d] - lift - 1)) if d in sign else H
        for y in range(y0, y0 + tall):
            tone = fold - 0.25 * (y - y0) / tall + (0.35 if y == y0 else 0)
            s = int(np.floor(tone + B4[y & 3, x & 3] + 0.5))
            out[y, x] = RAMP[4 if mark <= y < mark + 3 else min(3, max(1, s))]


def shot(out, still, bare, who):
    """`who` fires on `out`: his flash and its glow from the picture, his tracer, his kick. `bare`: the plate."""
    px, (x0, x1), (a, b) = GUNNERS[who]
    flash, _trail = lit(still)
    own = flash.copy()
    own[:, :x0], own[:, x1:] = False, False
    if who == 'right':
        own[:, :760] &= ~spread(upper(0))[:, :760]
    man = upper(px)
    ys, xs = np.nonzero(man)
    far = np.where(ys < 147, KICK, 1)  # less at the waist: his legs stay
    out[man] = behind(bare, man)[man]
    fy, fx = np.nonzero(own)
    out[fy, fx + KICK] = still[fy, fx]
    out[ys, np.minimum(W - 1, xs + far)] = still[ys, xs]
    # The tracer: the picture's own colours, dim where it left, hot at its head.
    n = a[0] - b[0]
    for i in range(n + 1):
        x, y = a[0] - i, int(round(a[1] + (b[1] - a[1]) * i / n))
        t = i / n
        c = TRACER[0 if t < 0.2 else 1 if t < 0.4 else 2 if t < 0.6 else 3 if t < 0.88 else 4 if t < 0.95 else 5]
        if who == 'right' and spread(upper(0))[y, x]:
            continue
        out[y, x] = c
        if 0.6 < t < 0.93 and y + 1 < H:
            out[y + 1, x] = TRACER[4]


def behind(bare, man):
    """The sky and the beam behind a man, carried in from his left: two pixels of it show when he is thrown back."""
    out = bare.copy()
    for y in np.nonzero(man.any(1))[0]:
        xs = np.nonzero(man[y])[0]
        out[y, xs] = bare[y, np.maximum(0, xs.min() - 2 - (np.arange(len(xs)) % 2))]
    return out
