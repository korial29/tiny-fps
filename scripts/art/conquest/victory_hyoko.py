"""The Hyōkō victory: the picture the user made (2026-12-24), in place of the drawn silence. The master
raises his blade before the empty throne, the Dictator on his knees on the carpet, the other factions'
champions falling back.

In motion (actors.py): the master and the Dictator breathe, one block of the drawing (two pixels). The rest
is cinema/data.ts: the stands, the fireworks, the light along the blade."""
import numpy as np
from PIL import Image, ImageDraw

from .actors import STILL, Actor
from .given import SIZE, given
from .realism import Picture

W, H = SIZE
BLOCK = 2  # the drawing's blocks, in pixels: a figure that moves by less leaves their grid
BELT, WAIST = 194, 240  # the rows the master and the Dictator breathe above
# The Dictator's outline above his waist: his collar and his pauldron have the throne's own colours.
KING = ((466, 187), (479, 187), (486, 196), (488, 204), (497, 205), (503, 212), (503, 222), (506, 228), (508, 239),
        (460, 239), (460, 227), (458, 222), (458, 216), (452, 211), (452, 205), (456, 198), (460, 193))
ACTORS = (Actor('master', 2, False), Actor('king', 2, False))


def master(pic):
    """His pixels above the belt, his blade's too: cold ones, on a wall and pillars all warm; and his eyes."""
    a = pic.astype(int)
    m = a[..., 2] > a[..., 0] * 0.5
    m[BELT:] = False
    m[:, :580] = m[:, 750:] = False  # the slash in the air on his right, the near pillar's lit edge
    m[102:, :600] = False
    m[106:122, 654:680] = True
    return m


def king(pic):
    im = Image.new('1', SIZE)
    ImageDraw.Draw(im).polygon(KING, fill=1, outline=1)
    return np.asarray(im).copy()


def breathed(out, pic, m, floor):
    """The figure `m` of `pic` a block lower in `out`, down to the row `floor`; what it uncovers takes the
    scenery just above it."""
    low = np.zeros_like(m)
    low[BLOCK:floor] = m[:floor - BLOCK]
    both = low | m
    both[:BLOCK] = False
    out[both] = np.roll(pic, BLOCK, 0)[both]


def victory_hyoko(act=STILL):
    """The picture; `act`: another moment of it (actors.py)."""
    look = {} if act.look is None else act.look
    if 'still' not in look:  # kept from moment to moment
        look['still'] = np.asarray(given('conquest-art/victory-hyoko-2026-12-24/victory', hue=1.8, area=0.35).im.convert('RGB'))
    pic = look['still']
    out = pic.copy()
    for who, own, floor in (('master', master, BELT), ('king', king, WAIST)):
        if act.pose(who):
            breathed(out, pic, own(pic), floor)
    return Picture(Image.fromarray(out))
