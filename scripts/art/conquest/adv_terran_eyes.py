"""The Terran advisor's eyes and brows (the user, 2026-12-23: "rework the eyes", "and their
perspective too"): the first ones had no round iris, no gaze, did not match and were seen face on.

- One head, turned `YAW` to the globe, measured on what does not move: the face's far edge at
  x 634, the nose's bridge at 659, the mouth's middle at 658, the near ear at 721. The eyes are two
  equal balls in it, their corners on the curved face, so the turn alone narrows the far one (our
  left), brings it to the bridge and runs the near one back to the temple.
- The lines through the eyes and the brows lean with the mouth's, meeting it on the far side.
- Both irises are discs on their balls, aimed at one point on the globe's side, `GAZE` from us. At 32
  degrees they sat in the corners, a wary sidelong look: brought back to the middle (the user,
  2026-12-23), white on both sides, a little more away from the globe.
- Each: a thin brown line of lashes thinning to the corners, a soft fold over it, a grey-green iris
  with a dark rim, its top under the lid, its pupil in its middle, one pixel of the globe's light; warm
  dim whites, darker in the near eye (his shadow side); a lower lid faintly lit, a slight bag."""
import numpy as np

from .advisor_hd import dot
from .realism import hexf

YAW = np.radians(23.5)
AXIS = 679  # the skull's axis on the picture
LINE = 100.0  # the eyes' line on the axis, and its slope: down to the far side, more than the mouth's 0.046
SLOPE = 0.05
GAZE = np.radians(12)  # the irises' turn from us, both to one point `FAR_OFF` px away
FAR_OFF = 330
BALL = (15.5, 42.0, 6.6)  # an eyeball's middle from the head's middle plane, before the axis; its radius
INNER, OUTER = (7.6, 44.0), (23.0, 40.5)  # the corners: from the middle plane, before the axis
BRIDGE = 653  # the last column seen of the far eye: the nose's bridge hides its inner corner
OPEN = (2.5, 1.45)  # the lids' reach over and under the corners' line
IRIS = 3.1

# Five colours of their own; the finished palette gave up five near-blacks for them (LOOK).
EYES_LOOK = {'rim': '#26322e', 'iris': '#4e6a5c', 'light': '#748c7c', 'white': '#b8a08e', 'dim': '#806a5c'}
LASH, THIN, PUPIL, CATCH = '#251819', '#4e2a24', '#06060e', '#fff8f0'
# Each side's own skin and whites, the far one lit by the globe, the near one in shade.
FAR = dict(white='#b8a08e', dim='#806a5c', fold='#a26a52', lid='#cc9478', low='#e0ac90', bag='#b87e64')
NEAR = dict(white='#806a5c', dim='#684637', fold='#64382c', lid='#8e5644', low='#a26a52', bag='#7a4636')
BROW = ('#46464e', '#7c7c84')


def across(side, x, z):
    """Where a point of the head, x from its middle plane and z before its axis, falls."""
    return AXIS + side * x * np.cos(YAW) - z * np.sin(YAW)


def level(x):
    return LINE - SLOPE * (x - AXIS)


def lids(side):
    """The columns an eye opens over, and its upper and lower lids there: curves round the ball."""
    t = np.linspace(0, 1, 200)
    x = INNER[0] + (OUTER[0] - INNER[0]) * t
    bx, bz, r = BALL
    ball = bz + np.sqrt(np.clip(r * r - (x - bx) ** 2, 0, None))
    z = np.maximum(ball, INNER[1] + (OUTER[1] - INNER[1]) * t)
    px = across(side, x, z)
    bow = np.sin(np.pi * t ** 0.9)
    up, low = OPEN[0] * bow ** 0.9, OPEN[1] * np.sin(np.pi * t ** 1.15) ** 1.1
    o = np.argsort(px)
    last = int(np.floor(px.max()))
    cols = np.arange(int(np.ceil(px.min())), (min(last, BRIDGE) if side < 0 else last) + 1)
    return cols, level(cols) - np.interp(cols, px[o], up[o]), level(cols) + np.interp(cols, px[o], low[o])


def iris(side):
    """An iris's middle and its half width: a disc on the ball, seen from its side."""
    bx, bz, r = BALL
    at = across(side, bx, bz)
    turn = GAZE + (at - across(0, 0, bz)) * np.cos(GAZE) / FAR_OFF
    x = at - r * np.sin(turn) * 0.93
    return x, level(at) - 0.1, IRIS * np.cos(turn)


def eyes(im):
    """The two eyes on the picture `im`, its colours already cut."""
    a = np.array(im)

    def put(x, y, h):
        a[int(y), int(x)] = np.round(hexf(h) * 255)

    for side, own in ((-1, FAR), (1, NEAR)):
        cols, up, low = lids(side)
        ix, iy, rx = iris(side)
        ix, iy = round(ix), round(iy)
        top, bot = np.round(up).astype(int), np.round(low).astype(int)
        n = len(cols)
        for i, x in enumerate(cols):
            end = min(i, n - 1 - i)
            for y in range(top[i], bot[i] + 1):
                d = np.hypot((x - ix) / rx, (y - iy) / IRIS)
                if d < 0.98:
                    k = 'rim' if d > 0.68 or y == top[i] else 'light' if y > iy else 'iris'
                    put(x, y, EYES_LOOK[k])
                else:
                    put(x, y, own['dim'] if y == top[i] or end < 2 else own['white'])
            put(x, top[i] - 1, THIN if end < 1 else LASH)
            if end > 0:
                put(x, bot[i] + 1, own['low'])
                put(x, top[i] - 2, own['lid'])
                put(x, top[i] - 3, own['fold'])
            if 2 < end:
                put(x, bot[i] + 3, own['bag'])
        for i, x in ((0, cols[0] - 1), (n - 1, cols[-1] + 1)):  # the corners, where the lids meet
            put(x, round(level(x)), THIN)
        for y in (iy - 1, iy):
            put(ix, y, PUPIL)
        put(ix - 1, iy - 1, CATCH)
    return a


def sockets(c):
    """The capture's own eyes out: their place filled from the lid above to the cheek below."""
    for x0, x1, y0, y1 in ((638, 653, 96, 106), (665, 685, 95, 106)):
        t = np.linspace(0, 1, y1 - y0 + 1)[:, None, None]
        old = c[y0:y1 + 1, x0:x1]
        w = np.clip(np.minimum(np.arange(x1 - x0) + 1, x1 - x0 - np.arange(x1 - x0)) / 2, 0, 1)[None, :, None]
        c[y0:y1 + 1, x0:x1] = old * (1 - w) + (old[:1] * (1 - t) + old[-1:] * t) * w


def brows(c):
    """The brows on the same head: grey hair, thick and low at the nose, thin at the temple; the far
    one shorter by the turn."""
    for side in (-1, 1):
        a, b = across(side, 6.5, 49), across(side, 25.5, 40)
        for x in range(int(round(min(a, b))), int(round(max(a, b))) + 1):
            q = (x - a) / (b - a)
            y = 91.0 - (SLOPE + 0.015) * (x - AXIS) + 0.9 * (1 - q) - 0.9 * np.sin(np.pi * q) + 0.8 * q
            for j in range(2 if q < 0.72 else 1):
                dot(c, x, y - j, BROW[(x + j) % 3 == 0], 0.7)
