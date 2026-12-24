"""The raid briefing in motion, over the user's own picture (2026-12-24, raid_given.py): actors.py renders it moment
by moment. A trial first, for the user to judge: the flag, the two gunners, and two of the xenos, the big
one on the left and the one below the rift. The others stand as painted until then."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .raid_given import RESERVED, still
from .raid_plate import plate, spread
from .raid_rig import run, silhouette
from .raid_runners import RUNNERS
from .raid_wall import GUNNERS, WAVES, flag, shot
from .realism import Picture

ACTORS = (Actor('banner', WAVES, False), *(Actor(who, 4, False) for who in RUNNERS), *(Actor(who, 1, True) for who in GUNNERS))


def briefing_raid(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still().astype(np.uint8)
    pic = look['still']
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        look['plate'] = plate(pic, [silhouette(r) for r in RUNNERS.values()])
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(pic))
    bare, out = look['plate'], pic.copy()
    # The picture with no shot in the air: the plate, but what stands still in its other holes.
    kept = np.logical_or.reduce([spread(silhouette(r), 3) for r in RUNNERS.values()])
    kept[:60, 836:] = True
    out[~kept] = bare[~kept]
    for who, runner in RUNNERS.items():
        if act.pose(who):
            zone = spread(silhouette(runner), 3)
            out[zone] = bare[zone]
            out = run(out, pic, runner, act.pose(who))
    if act.pose('banner'):
        out[:53, 838:901] = bare[:53, 838:901]
        flag(out, pic, act.pose('banner'))
    for who in GUNNERS:
        if act.firing and who in act.firing:
            shot(out, pic, bare, who)
    colours = {tuple(c) for c in np.unique(pic.reshape(-1, 3), axis=0)}
    odd = [c for c in map(tuple, np.unique(out.reshape(-1, 3), axis=0)) if c not in colours]
    if odd:  # the rims' and the tracers' colours, named by hand: the picture's nearest
        inks = np.array([c for c in colours if c not in RESERVED])
        for c in odd:
            out[(out == c).all(-1)] = inks[np.argmin(((inks - np.array(c, int)) ** 2).sum(-1))]
    return Picture(Image.fromarray(out))
