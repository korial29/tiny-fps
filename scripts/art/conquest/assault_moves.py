"""The assault briefing in motion, over the user's own picture (2026-12-24, assault_given.py): actors.py renders it
moment by moment. Our three run up at the fort (assault_rig.py), its two men and its right gun slit fire, the two flags fly and
our three behind the sandbags keep watch (assault_line.py), over a plate with none of them (assault_plate.py). The
explosion on the slope and the camp fire stay painted and flicker (cinema/data.ts), as in the scene this one replaces."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .assault_given import still
from .assault_line import WATCH as WAISTS
from .assault_line import flags, gunner, shot, watch
from .assault_plate import GUNNERS, RUNNERS, WATCH, cloths, lit, muzzled, plate, silhouettes
from .assault_rig import stand
from .defence_line import WAVES
from .defence_moves import own
from .raid_given import H, W
from .raid_plate import spread
from .realism import Picture

# No shot from the left slit (the user, 2026-12-24): the smoke hides it, and its flash came out of a bare wall.
ACTORS = (Actor('colours', WAVES, False), Actor('banner', WAVES, False), *(Actor(who, 1, True) for who in ('port', *GUNNERS)),
          *(Actor(who, 4, False) for who in WATCH), *(Actor(who, 4, who != 'rear') for who in RUNNERS))


def scene(pic, bare, armed, men, act, ours=True):
    """`ours`: with our six marines (False: the factions' versions, assault_fighters.py, lay their own)."""
    out = bare.copy()
    shooting = act.firing or ()
    y = np.mgrid[0:H, 0:W][0]
    # Whoever is in the picture's own pose is the picture's, ground and all, but for what the shots light.
    zones = dict(zip(('banner', 'colours'), cloths())) | {who: spread(m, 2) for who, m in men.items() if ours or who in GUNNERS}
    own_pose = np.logical_or.reduce([m for who, m in zones.items() if not act.pose(who) and who not in shooting])
    for who, (waist, _) in WAISTS.items() if ours else ():
        own_pose |= zones[who] & (y >= waist)
    own_pose &= ~lit()
    out[own_pose] = pic[own_pose]
    flags(out, pic, act)
    for who in GUNNERS:
        gunner(out, pic, men[who], who in shooting)
    for who in WATCH if ours else ():
        watch(out, pic, men[who], who, act.pose(who))
    for who in shooting:
        shot(out, pic, bare, men, who, act.pose(who))
    for who in RUNNERS if ours else ():
        stand(out, armed, men[who], who, act.pose(who), kick=int(who in shooting))
    return out


def briefing_assault(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still()
    pic = look['still']
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        look['men'] = silhouettes(pic)
        look['plate'] = plate(pic, look['men'])
        look['armed'] = muzzled(pic, look['men'])
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(pic))
    return Picture(Image.fromarray(own(scene(pic, look['plate'], look['armed'], look['men'], act), pic)))
