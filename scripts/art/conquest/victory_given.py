"""What the victories the user made (2026-12-24) share: the picture read once, the Dictator on his knees at the
same place in each, and a breath, a figure's upper body a step lower."""
import numpy as np
from PIL import Image, ImageDraw

from .given import SIZE, given

W, H = SIZE
WAIST = 240  # the row the Dictator breathes above
# His outline above it: his collar and his pauldron have the throne's own colours, no colour tells them apart.
KING = ((466, 187), (479, 187), (486, 196), (488, 204), (497, 205), (503, 212), (503, 222), (506, 228), (508, 239),
        (460, 239), (460, 227), (458, 222), (458, 216), (452, 211), (452, 205), (456, 198), (460, 193))


def still(act, name):
    """The user's picture for `name`, kept in the act's look from moment to moment."""
    look = {} if act.look is None else act.look
    if 'still' not in look:
        look['still'] = np.asarray(given('conquest-art/%s-2026-12-24/victory' % name, hue=1.8, area=0.35).im.convert('RGB'))
    return look['still']


def poly(points):
    """The pixels a polygon holds, its line too."""
    im = Image.new('1', SIZE)
    ImageDraw.Draw(im).polygon(points, fill=1, outline=1)
    return np.asarray(im).copy()


def breathed(out, pic, m, floor, by=2):
    """The figure `m` of `pic` `by` pixels lower in `out`, down to the row `floor`; what it uncovers takes the
    scenery just above it. Two pixels are a block of the drawing where it is painted coarsely."""
    low = np.zeros_like(m)
    low[by:floor] = m[:floor - by]
    both = low | m
    both[:by] = False
    out[both] = np.roll(pic, by, 0)[both]
