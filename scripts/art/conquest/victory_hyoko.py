"""The Hyōkō victory: the picture the user made (2026-12-24), in place of the drawn silence. The master
raises his blade before the empty throne, the Dictator on his knees on the carpet, the other factions'
champions falling back.

In motion (actors.py): the master and the Dictator breathe, one block of the drawing (two pixels). The rest
is cinema/data.ts: the stands, the fireworks, the light along the blade."""
from PIL import Image

from .actors import STILL, Actor
from .realism import Picture
from .victory_given import breathed, still
from .victory_king import WAIST, breast, replaced
from .victory_throne import enthroned

BELT = 194  # the row the master breathes above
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


def victory_hyoko(act=STILL):
    """The picture; `act`: another moment of it (actors.py)."""
    pic = still(act, 'victory-hyoko', lambda a: replaced(enthroned(a)))
    out = pic.copy()
    if act.pose('master'):
        breathed(out, pic, master(pic), BELT)
    if act.pose('king'):
        breathed(out, pic, breast(), WAIST)
    return Picture(Image.fromarray(out))
