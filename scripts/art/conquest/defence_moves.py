"""The defence briefing in motion, over the user's own picture (2026-12-24, defence_given.py): actors.py renders it
moment by moment. Their seven run at us (defence_rig.py), our three fire from the sandbags and the two flags fly
(defence_line.py), over a plate with none of them (defence_plate.py)."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .defence_given import RAMPS, lumas, still
from .defence_line import WAVES, fire, flag
from .defence_plate import TRAILS, along, cloths, flash, plate, standing
from .defence_rig import MEN, moved, silhouette, stand
from .raid_given import RESERVED
from .realism import Picture

# From the farthest. The wave keeps the names it had by place: the first behind our right man, the fourth the near one, the
# last behind him. The three who only run still do (cinema/data.ts).
WAVE = ('last', 'sixth', 'third', 'first', 'fifth', 'second', 'fourth')
SHOOT = ('second', 'third', 'fourth', 'fifth')
CROSSED = ('fifth', 'second')  # our flashes lie over their legs in the picture
LINE = ('left', 'middle', 'right')
ACTORS = (*(Actor(who, 4, who in SHOOT) for who in WAVE), Actor('colours', WAVES, False), Actor('banner', WAVES, False),
          *(Actor(who, 1, True) for who in LINE))


def scene(pic, bare, men, act, ours=True):
    """`ours`: with our three marines (False: the factions' versions, defence_fighters.py, lay their own)."""
    out = bare.copy()
    for who, zone in zip(('banner', 'colours'), cloths()):
        if act.pose(who):
            flag(out, pic, who, act.pose(who))
        else:
            out[zone] = pic[zone]
    for who in WAVE:
        shoots = bool(act.firing) and who in act.firing
        if shoots:
            shot(out, pic, bare, who, act.pose(who))
        stand(out, pic, men[who], who, act.pose(who), kick=int(shoots), redrawn=who in CROSSED)
    if ours:
        front = standing()
        out[front] = pic[front]
    for who in LINE if ours else ():
        if act.firing and who in act.firing:
            fire(out, pic, bare, who)
    return out


def shot(out, pic, bare, who, k):
    """One of theirs fires: his flash from the picture, where his rifle is in that pose, and his tracer."""
    dx, dy = moved(MEN[who], k)
    ys, xs = np.nonzero(flash(who, pic) & (lumas(pic) > lumas(bare) + 8) & ~silhouette(who, pic))
    out[ys + dy, xs + dx] = pic[ys, xs]
    if who in TRAILS and who != 'third':
        trail = along(TRAILS[who])
        out[trail] = pic[trail]
    if who == 'third':  # our middle man's flash lies over his in the picture: the same line, whole
        for x in range(574, 642):
            y = int(round(225 - (x - 574) * 0.224))
            out[y, x] = RAMPS[7 if x > 618 else 8 if x > 598 else 9]
            if x < 610:
                out[y + 1, x] = RAMPS[7]


def briefing_defence(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still()
    pic = look['still']
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        men = look['men'] = {who: silhouette(who, pic) for who in MEN}
        look['plate'] = plate(pic, [*men.values()])
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(pic))
    out = scene(pic, look['plate'], look['men'], act)
    return Picture(Image.fromarray(own(out, pic)))


def own(out, pic):
    """`out` in the picture's colours: those named by hand (the dark lines, the rims) take its nearest."""
    colours = {tuple(c) for c in np.unique(pic.reshape(-1, 3), axis=0)}
    inks = np.array([c for c in colours if c not in RESERVED])
    for c in map(tuple, np.unique(out.reshape(-1, 3), axis=0)):
        if c not in colours:
            out[(out == c).all(-1)] = inks[np.argmin(((inks - np.array(c, int)) ** 2).sum(-1))]
    return out
