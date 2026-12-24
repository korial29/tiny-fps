"""The Terran victory: the picture the user made (2026-12-24), in place of the drawn one. The Dictator on his
knees before his empty throne, the marines' rifles on him, four of them raising the cobalt banner.

In motion (actors.py): the banner waves, the Dictator breathes, and so does the marine who aims at him from
the left. The rest is cinema/data.ts: the stands, the fireworks, the gold sun."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .realism import Picture
from .victory_given import H, KING, W, WAIST, breathed, poly, still

WAVES = 6  # the banner's poses, one wave down its cloth
CLOTH = (597, 66, 684, 152)  # its box (x0, y0, x1, y1), the tie on the pole left out
POLE, SLANT = (665, 69), 0.51  # the pole's top tie, and how far it leans a row
LENGTH, FREE, LIFT = 62, 55, 2.6  # a wave's length, where the cloth is wholly free, how far it lifts: pixels
# The marine who aims, above his belt, his rifle and both arms with him.
AIM = ((366, 146), (373, 144), (380, 147), (384, 152), (384, 160), (382, 168), (388, 168), (400, 172), (404, 176), (420, 179),
       (426, 183), (433, 186), (433, 190), (420, 190), (414, 192), (404, 198), (398, 202), (390, 202), (384, 195), (380, 199),
       (358, 199), (346, 192), (342, 182), (344, 172), (352, 164), (362, 164), (360, 154))
BELT = 204
ACTORS = (Actor('banner', WAVES, False), Actor('king', 2, False), Actor('aim', 2, False))


def cold(pic):
    """The cobalt and its dark line, on a wall all red."""
    a = pic.astype(int)
    return a[..., 2] > a[..., 0] * 0.6


def spread(m, by):
    """`m` grown by `by` pixels, up, down and sideways."""
    for _ in range(by):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def waved(out, pic, k):
    """The banner in its pose k, `out` in place: each pixel of the cloth rides the wave up or down, the more the
    farther from the pole; what it uncovers, its dark rim too, takes the red wall nearest in its column."""
    x0, y0, x1, y1 = CLOTH
    box = np.zeros((H, W), bool)
    box[y0:y1, x0:x1] = True
    box[126:, 660:] = False  # the fist raised under it
    on = cold(pic) & box
    men = spread(cold(pic) & ~spread(on, 2), 1)
    y, x = np.mgrid[0:H, 0:W]
    d = np.clip(POLE[0] + (y - POLE[1]) * SLANT - x, 0, None)
    grip = np.clip(d / FREE, 0, 1) ** 1.3
    wave = lambda t: np.cos(2 * np.pi * (d / LENGTH - t))
    lift = np.round(LIFT * grip * (wave(k / WAVES + 0.015 * np.sin(2.6 * k)) - wave(0))).astype(int)
    from_y = np.clip(y + lift, 0, H - 1)
    cloth, trace = spread(on, 1), spread(on, 3) & ~men & (d > 6)
    wall = ~spread(on, 3) & ~men & (pic[..., 1] < 45)
    for c in np.unique(np.nonzero(trace)[1]):
        rows, red = np.nonzero(trace[:, c])[0], np.nonzero(wall[y0 - 12:y1 + 8, c])[0] + y0 - 12
        out[rows, c] = pic[red[np.abs(red[:, None] - rows).argmin(0)], c]
    m = cloth[from_y, x] & ~men & (d > 6)
    out[m] = pic[from_y, x][m]


def victory_terran(act=STILL):
    """The picture; `act`: another moment of it (actors.py)."""
    pic = still(act, 'victory-terran')
    out = pic.copy()
    if act.pose('banner'):
        waved(out, pic, act.pose('banner'))
    if act.pose('king'):
        breathed(out, pic, poly(KING), WAIST)
    if act.pose('aim'):
        breathed(out, pic, poly(AIM), BELT, 1)
    return Picture(Image.fromarray(out))
