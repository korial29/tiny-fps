"""The frontier briefing in motion, over the user's own picture (2026-12-24, frontier_given.py): a calm watch, no shot. actors.py
renders it moment by moment: the two flags (frontier_flags.py), the two guards on the wall and our two scouts
(frontier_rig.py), over a plate with none of them (frontier_plate.py). Each stands apart from the picture (Actor.apart) and is laid
whole in every pose, from the farthest to the nearest, so our flag goes on behind the scout whatever either does."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .frontier_flags import FLAGS, WAVES, flag
from .frontier_given import K, RESERVED, big, still
from .frontier_plate import plate
from .frontier_rig import WATCHERS, silhouette, stand
from .realism import Picture

ORDER = ('pennant', 'west', 'east', 'banner', 'scout', 'second')
ACTORS = tuple(Actor(who, WAVES if who in FLAGS else len(WATCHERS[who].poses) + 1, False, apart=True) for who in ORDER)


def briefing_frontier(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still()
    full = look['still']
    blocks = full[K // 2::K, K // 2::K]
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        look['plate'] = plate(full, blocks)
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(full))
    out, mask = look['plate'].copy(), None
    front = silhouette('scout', blocks)
    for who in ORDER:
        if who in act.gone:
            continue
        colours, m = flag(blocks, who, act.pose(who), front) if who in FLAGS else stand(blocks, who, act.pose(who))
        mask = big(m)
        out[mask] = big(own(colours, blocks))[mask]
    picture = Picture(Image.fromarray(out))
    picture.mask = mask
    return picture


def own(out, pic):
    """`out` in the picture's colours: those named by hand (the dark cloth's tones) take its nearest."""
    colours = {tuple(int(v) for v in c) for c in np.unique(pic.reshape(-1, 3), axis=0)}
    inks = np.array([c for c in sorted(colours) if c not in RESERVED])
    out = out.copy()
    for c in map(tuple, np.unique(out.reshape(-1, 3), axis=0)):
        if tuple(int(v) for v in c) not in colours:
            out[(out == c).all(-1)] = inks[np.argmin(((inks - np.array(c, int)) ** 2).sum(-1))]
    return out
