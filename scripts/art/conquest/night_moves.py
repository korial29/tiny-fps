"""The infiltration's picture in motion (night.py; cinema/night.ts plays it): the searchlight's beam and its pool slide over the
slope and back, the guard walks his round along the wall, the gate's lamp fails now and then, and the fighter behind the
rock breathes. All calm, as the user wants the night (2026-12-28).

Three pictures, one scenery: the plate, with no one behind the rock, and what moves on it are stored once
(briefing-infiltration-plate.ts, -moves.ts), and each faction's fighter alone in a file of its own, laid over the plate
by story/infiltration.ts. Every pixel is in the one palette cut on the Terrans' picture, which stays as approved."""
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache

import numpy as np
from PIL import Image

from .actors import cel
from .night import coloured, guard, scene
from .night_hero import FIGHTERS
from .realism import Picture

BEAMS = 20  # the beam's places, from the still picture's to the far end
SWEEP = 4.6  # metres the pool goes, away from the fighter: never nearer him than in the still picture
STRIDES, STRIDE = 24, 81 / 24  # the guard's poses one way, and the pixels between two
TURN = (66, 20, -25, -66)  # degrees: he faces the left, us, then the right
LAMPS = (1.0, 0.5, 0.16)  # how strongly the gate's lamp burns
FAINT = 12  # a light's change this small on every channel does not show
REACH = 0.008  # nor does its light in the air under this


def sweep(k):
    return SWEEP * k / (BEAMS - 1)


@lru_cache(maxsize=1)
def palette():
    """The colours, cut on the Terrans' picture (approved, 2026-12-28)."""
    look = {}
    coloured(*scene(), look)
    return look


def moment(job):
    """The picture of `job` (a scene()'s arguments, the palette), and its light before the palette."""
    args, look = job
    c, tags = scene(**args)
    return coloured(c, tags, look), c.astype(np.float32)


def still(who):
    """The whole picture with `who` in it, `breath` or not: (the still one, breathing in, the plate)."""
    look = palette()
    bare = scene(hero=None)
    out = []
    for breath in (False, True):
        c, tags = scene(hero=who, breath=breath)
        fine = None if who == 'terran' else np.abs(c - bare[0]).max(-1) > 0.004
        out.append(coloured(c, tags, look, fine))
    return (*out, coloured(*bare, look))


def picture(who):
    return Picture(Image.fromarray(still(who)[0]))


def briefing_infiltration():
    return picture('terran')


def briefing_infiltration_krigare():
    return picture('krigare')


def briefing_infiltration_hyoko():
    return picture('hyoko')


def rounds():
    """The guard's round: (his place in pixels from the still one, his pose, his turn) a cel, out, the turn, back, the turn."""
    step = [('guard' if i % 8 == 0 else 'guard-%d' % (i % 8)) for i in range(STRIDES)]
    end = -round(STRIDES * STRIDE)
    return ([(-round(i * STRIDE), p, 66) for i, p in enumerate(step)] + [(end, 'halt', d) for d in TURN]
            + [(end + round(i * STRIDE), p, -66) for i, p in enumerate(step)] + [(0, 'halt', d) for d in reversed(TURN)])


def night(code):
    """What the export writes: the plate, the quiet cel (nothing that moves on it), the moving things' poses, and each
    fighter's two (over the plate, then over himself)."""
    look = palette()
    fighters = {who: still(who) for who in FIGHTERS}
    plate = fighters['terran'][2]
    rest = dict(hero=None, sweep=None, walk=None)
    jobs = [(rest, look), *(({**rest, 'sweep': sweep(k)}, look) for k in range(BEAMS)), *(({**rest, 'flicker': f}, look) for f in LAMPS[1:])]
    with ProcessPoolExecutor(4) as pool:
        quiet, *shots = pool.map(moment, jobs)

    def over(a, b):
        d = (a != b).any(-1)
        return d, cel(d, b, code)

    def light(shot):
        """A light's pose: past its reach a hair of it still tips the dither, a pixel here and there all over the picture."""
        im, c = shot
        d = (np.abs(im.astype(int) - quiet[0]).max(-1) > FAINT) & (np.abs(c - quiet[1]).max(-1) > REACH)
        return d, cel(d, im, code)
    moved, q = over(plate, quiet[0])
    poses = {'beam': [light(s) for s in shots[:BEAMS]],
             'lamp': [(moved & False, cel(moved & False, plate, code)), *(light(s) for s in shots[BEAMS:])]}
    canvas, tags = scene(**rest)
    walk = []
    for x, pose, deg in rounds():
        c, t = canvas.copy(), tags.copy()
        guard(c, t, x, pose, deg)
        walk.append(over(quiet[0], coloured(c, t, look)))
    poses['guard'] = walk
    # No two of them share a pixel, or one would leave its hole in the other: nor does the light reach the fighter.
    own = {who: over(plate, f[0]) for who, f in fighters.items()}
    reach = {n: np.logical_or.reduce([m for m, _ in p]) for n, p in poses.items()}
    reach['fighter'] = np.logical_or.reduce([over(plate, f)[0] for w in fighters.values() for f in w[:2]])
    names = list(reach)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            assert not (reach[a] & reach[b]).any(), (a, b, int((reach[a] & reach[b]).sum()))
    return (plate, q, {n: [c for _, c in p] for n, p in poses.items()},
            {who: (own[who][1], over(f[0], f[1])[1]) for who, f in fighters.items()})
