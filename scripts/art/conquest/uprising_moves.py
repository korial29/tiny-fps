"""The uprising briefing in motion, over the user's own picture (2026-12-24, uprising_given.py): an angry crowd, and no shot. actors.py renders
it moment by moment: the two cloths (uprising_flags.py), the raised arms and the heads (uprising_rig.py), over a plate rebuilt behind
the cloths and the arms. The city, its ships and its neon, the guns and the far rows stand still. Our banner and the torch that
burns it cross, so each stands apart from the picture (Actor.apart) and is laid whole in every pose, the flame over the cloth."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .frontier_moves import own
from .raid_given import H, W, within
from .raid_plate import patched, spread
from .realism import Picture
from .uprising_flags import WAVES, flag
from .uprising_given import channels, lumas, still
from .uprising_rig import ARMS, BOBS, FRONT, GROUPS, LOOKS, hidden, nodded, raised, silhouette

CLOTHS = ('banner', 'rag')
APART = ('banner', 'sway')
ACTORS = (Actor('banner', WAVES, False, apart=True), Actor('rag', WAVES, False), *(Actor(who, len(BOBS), False) for who in GROUPS),
          *(Actor(who, len(LOOKS), False) for who in FRONT),
          *(Actor(who, len(arm.poses) + 1, False, flame=arm.flame is not None and who not in APART, apart=who in APART)
            for who, arm in ARMS.items()))
LIT = ((445, 85, 463, 118), (551, 90, 562, 118), (586, 130, 598, 145), (586, 185, 598, 204), (631, 130, 642, 145), (608, 214, 620, 234))  # windows: no wall to copy


def plate(pic):
    """The picture without its cloths, its arms and what they hold."""
    flame = silhouette('sway', pic)
    hole = hidden(pic) | np.logical_or.reduce([spread(flag(pic, who, 0, flame)[1]) for who in CLOTHS])
    hole &= ~(within((633, 130, 640, 270)) | within((480, 80, 560, 92)) | np.logical_or.reduce([within(box) for box in LIT]))  # pole, bar, windows
    r, _, b = channels(pic)
    low = np.mgrid[0:H, 0:W][0] > 200
    bright = spread((lumas(pic) > 105) & (r > b + 30) | low & (b > r + 6))  # no flame, spark, lit face or glow stick is copied
    return patched(pic, hole, bright | np.logical_or.reduce([within(box) for box in LIT]))


def briefing_uprising(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still()
    pic = look['still']
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        look['plate'] = plate(pic)
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(pic))
    bare, flame = look['plate'], silhouette('sway', pic)
    out, mask = pic.copy(), None
    for who in (*GROUPS, *FRONT):
        if act.pose(who):
            nodded(out, pic, who, act.pose(who))
    for who in (*CLOTHS, *ARMS):
        k = act.pose(who)
        if not k and who not in APART:
            continue
        cut = flag(pic, who, 0, flame)[1] if who in CLOTHS else silhouette(who, pic)
        out[cut] = bare[cut]
    for who in (*CLOTHS, *ARMS):
        k = act.pose(who)
        if who in act.gone or not k and who not in APART:
            continue
        colours, m = flag(pic, who, k, flame) if who in CLOTHS else raised(pic, who, k)
        out[m] = own(colours, pic)[m]
        mask = m if who in APART else mask
    picture = Picture(Image.fromarray(out))
    picture.mask = mask
    return picture
