"""The raid briefing in motion, over the user's own picture (2026-12-24, raid_given.py): actors.py renders it moment
by moment: the flag, the two gunners and the fifteen xenos (a trial on two of them first, then the user:
"wow parfait je valide"). The xenos stand apart from the picture (Actor.apart): the plate shows none of them,
and each is laid whole in every pose, from the farthest to the nearest, so those that cross never tear."""
import numpy as np
from PIL import Image

from .actors import STILL, Actor
from .raid_given import RESERVED, poly, still
from .raid_plate import plate, spread
from .raid_rig import covered, run, silhouette
from .raid_runners import RUNNERS
from .raid_wall import GUNNERS, WAVES, flag, shot
from .realism import Picture

ACTORS = (Actor('banner', WAVES, False), *(Actor(who, 4, False, apart=True) for who in RUNNERS),
          *(Actor(who, 1, True) for who in GUNNERS))


def stood(bare, pic, who, k):
    """The plate with that xeno alone in its pose k, and the pixels that are its own."""
    runner = RUNNERS[who]
    if k:
        out, other = run(bare, pic, runner, k), run(255 - bare, pic, runner, k)
        return out, (out == other).all(-1)
    names = list(RUNNERS)
    m = spread(silhouette(runner)) | (poly(runner.shade.outline) if runner.shade else False)
    for near in names[names.index(who) + 1:]:  # what a nearer one hides of it is not its own
        m &= ~silhouette(RUNNERS[near])
    return np.where(m[..., None], pic, bare), m


def scene(pic, bare, act, ours=True):
    """That moment, and the mask of the last xeno laid. `ours`: with our two gunners' fire (False: the factions' versions,
    raid_fighters.py, lay their own)."""
    out, mask = bare.copy(), None  # with no shot in the air
    out[:60, 836:] = pic[:60, 836:]
    for who in RUNNERS:
        if who not in act.gone:
            alone, mask = stood(bare, pic, who, act.pose(who))
            out[mask] = alone[mask]
    if act.pose('banner'):
        out[:53, 838:901] = bare[:53, 838:901]
        flag(out, pic, act.pose('banner'))
    for who in GUNNERS if ours else ():
        if act.firing and who in act.firing:
            shot(out, pic, bare, who)
    colours = {tuple(c) for c in np.unique(pic.reshape(-1, 3), axis=0)}
    odd = [c for c in map(tuple, np.unique(out.reshape(-1, 3), axis=0)) if c not in colours]
    if odd:  # the rims' and the tracers' colours, named by hand: the picture's nearest
        inks = np.array([c for c in colours if c not in RESERVED])
        for c in odd:
            out[(out == c).all(-1)] = inks[np.argmin(((inks - np.array(c, int)) ** 2).sum(-1))]
    return out, mask


def briefing_raid(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Every pixel is one of its own colours."""
    look = {} if act.look is None else act.look  # the picture and its plate, kept from moment to moment
    if 'still' not in look:
        look['still'] = still().astype(np.uint8)
    pic = look['still']
    if act.look is not None and 'plate' not in look:  # once, before cels() hands `look` to its processes
        look['plate'] = plate(pic, [covered(r) for r in RUNNERS.values()])
    if act.firing is None and not any(act.poses.values()):
        return Picture(Image.fromarray(pic))
    out, mask = scene(pic, look['plate'], act)
    picture = Picture(Image.fromarray(out))
    picture.mask = mask
    return picture
