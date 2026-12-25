"""The raid briefing with the player's own fighters (the user, 2026-12-25), on the user's own picture: the xenos, the rift, the
searchlight, the flag and the wall are his; our two gunners, their flashes and their tracers give way to two hunters with their
plasma pistols, or to two archers. They stand on the walk behind the rail, face the rift, and never shoot together.

Each of ours stands apart (actors.py), whole in every pose; the palisade goes on behind them."""
import numpy as np

from . import fighter_hyoko as hyoko
from . import fighter_krigare as krigare
from .actors import STILL, Actor
from .fighters import FLOOR, HAND_L, HAND_R, NECK, ROOM, frame, laid, lean, longer, reach
from .fighter_scene import FLIGHT, shot, staged
from .raid_given import APART, H, W, poly, still, within
from .raid_moves import ACTORS as TERRAN
from .raid_moves import scene
from .raid_plate import fade, lit, plate, spread
from .raid_rig import covered, silhouette
from .raid_runners import RUNNERS

# The shots end on the xenos by the rift.
# From the back: the right one's shot flies behind the left one.
ORDER = {'krigare': ('ball', 'right', 'left', 'bolt'), 'hyoko': ('shaft', 'right', 'left', 'arrow')}
KIND = {'ball': 'bolt', 'shaft': 'arrow'}
# Where each stands (his soles' middle, behind the wall) and his size; the rail's row hides what is under it.
PLACES = {'left': (759, 186, 0.345), 'right': (812, 186, 0.345)}
RAIL = 168
LIGHT = np.array([0.7, 0.25, 0.55])  # the rift they face
ARMS = 1.16
WAYS = {'krigare': {'bolt': ((731, 142), (410, 232)), 'ball': ((785, 142), (462, 238))},
        'hyoko': {'arrow': ((730, 144), (410, 232)), 'shaft': ((784, 144), (462, 238))}}
SUN, SKY = ('#fa8656', '#aa3f38'), ('#6b727f', '#3c4658')
# A gunner of ours and his rifle, a pixel out, and the boot he had over the wall's end.
MAN = ((720, 133), (744, 133), (744, 124), (756, 124), (759, 133), (761, 158), (758, 168), (739, 168), (740, 152), (727, 147), (720, 143))
SLOPE = 0.6  # the searchlight's, rows a column
BOOT = (737, 160, 744, 188)


def hunter(who, k):
    size, near = PLACES[who][2], who == 'left'
    j = longer(frame('hunter-idle', 1 if near else 3), ARMS)
    lean(j, (7, 3, 6)[k] if near else (2, -1, 3)[k])
    j[1:13, 1] += (0, 0.5, 1.8)[k]
    n = j[NECK]
    reach(j, 'r', n + ((65, -20, 10), (57, -6, 10), (65, -18, 10))[k], (0, -1, 0.5))
    if near:  # both fists on it, or his claws held back
        reach(j, 'l', n + ((57, -28, 2), (53, -14, 2), (57, -26, 2))[k], (0, -1, -0.5))
    else:
        reach(j, 'l', n + ((26, -52, -10), (22, -46, -12), (27, -50, -10))[k], (-1, -0.3, -0.4))
    f = krigare.body(j, size, (0.15, 0.5, 0.25)[k], 0, krigare.MICRO, light=LIGHT)
    krigare.pistol(f, j)
    if not near:
        krigare.claws(f, j, False, 15)
    return f


def ninja(who, k):  # drawn, loosed, a hand to the quiver, the arrow on the string, drawn with a breath
    size = PLACES[who][2]
    j = longer(frame('hunter-idle', 0 if who == 'left' else 2), ARMS)
    lean(j, 5 if who == 'left' else 1)
    j[1:13, 1] += (0, 0.4, 0.8, 0.4, 1.8)[k]
    n = j[NECK]
    reach(j, 'l', n + ((64, -20, -4), (64, -18, -4), (52, -28, -6), (56, -26, -6), (64, -18.5, -4))[k], (0, -1, -0.2))
    reach(j, 'r', n + ((6, 0, 12), (-14, 0, 22), (-8, 20, 16), (34, -20, 8), (5, 1, 12))[k], (-1, 0.1, 0.3))
    f = hyoko.body(j, size, (0.15, 0.4, 0.25, 0.15, 0.2)[k], 0, hyoko.MICRO, light=LIGHT)
    hyoko.bow(f, j[HAND_L] + (4, 0, 0), None if k in (1, 2) else j[HAND_R] + (4, 0, 0), long=58)
    return f


def emptied(bare, glow):
    """The plate without our two nor their fire's `glow`: the sky and the searchlight behind them, then the palisade they hid."""
    out = bare.copy()
    y, x = np.mgrid[0:H, 0:W]
    men = poly(MAN) | poly([(a + APART, b) for a, b in MAN]) | within(BOOT)
    spikes = (x > 756) & (y > 148)
    hole = men | glow & (x > 740) & ~spikes
    carried(out, hole, spikes | (x > 743) & (y >= RAIL))
    fade(out, hole, spikes, turns=0)  # its dither alone
    out[RAIL:BOOT[3], 743] = bare[BOOT[3] + 2, 743]
    # A spike every twelve pixels, a tall one in two: the hidden ones are those 24 further.
    for x0, x1, by in ((744, 763, 24), (790, 804, -24), (804, 814, 24)):
        part = np.s_[148:RAIL, x0:x1]
        there = bare[148:RAIL, x0 + by:x1 + by]
        drawn = spike(x0, x1)
        out[part][drawn] = there[drawn]
    return out


def carried(out, hole, solid):
    """The hole filled along the searchlight's own slope, from the light on either side of it: it goes on straight behind the men."""
    shut = (hole | solid).astype(float)
    pad = [np.pad(v, ((2, 2), (2, 2), (0, 0)), mode='edge') for v in (out * (1 - shut[..., None]), 1 - shut[..., None])]
    total, count = (np.lib.stride_tricks.sliding_window_view(v, (5, 5), axis=(0, 1)).sum((-1, -2)) for v in pad)
    for y, x in zip(*np.nonzero(hole)):
        ends = []
        for way in (1, -1):
            for t in range(1, 160):
                a, b = x + way * t, int(round(y - way * t * SLOPE))
                if not (0 <= a < W and 0 <= b < H):
                    break
                if not shut[b, a] and count[b, a] > 14:
                    ends.append((t, total[b, a] / count[b, a]))
                    break
        weights = np.array([1 / t for t, _ in ends])
        out[y, x] = np.round(sum(w * c for w, (_, c) in zip(weights, ends)) / weights.sum())


def spike(x0, x1):
    """Where the palisade is from column x0 to x1, above the rail: its points, a tall one in two."""
    y, x = np.mgrid[148:RAIL, x0:x1]
    off = np.abs((x - 762.5 + 6) % 12 - 6)
    tall = np.round((x - 762.5) / 12) % 2 == 1
    return y >= np.minimum(np.where(tall, 148, 151) + np.maximum(0, off - 0.5) * 2.1, 160)


def setup():
    """The picture with neither gunner nor any of their fire, the plate with nothing that moves."""
    pic = still().astype(np.uint8)
    flash, trail = lit(pic)
    empty = emptied(plate(pic, [covered(r) for r in RUNNERS.values()]), flash)
    ours = flash | trail | poly(MAN) | poly([(a + APART, b) for a, b in MAN]) | within(BOOT) | within((744, 148, 763, RAIL)) | within((790, 148, 814, RAIL))
    ours |= within((720, 134, 736, 142)) | within((772, 134, 788, 142))
    ours &= ~np.logical_or.reduce([silhouette(r) for r in RUNNERS.values()])
    return np.where(ours[..., None], empty, pic), empty, {}


def behind(look, act):
    return scene(look['still'], look['plate'], act, ours=False)


def lay(out, role, who, k, look):
    name = 'krigare' if role is krigare else 'hyoko'
    if who in WAYS[name]:
        return shot(out, who, WAYS[name][who], k, KIND.get(who), 0.7, 0.42 if who in KIND else 0.45)
    x, y, _size = PLACES[who]
    f = (hunter if role is krigare else ninja)(who, k)
    ink, m = f.done(role.INK, SUN, SKY, ahead=True)
    under = out.copy()
    on = laid(out, (ink[:, ::-1], m[:, ::-1]), x - (ROOM[0] - 1 - 2 * FLOOR[0]), y)  # they face the other way
    out[RAIL:] = under[RAIL:]
    on[RAIL:] = False
    return on


def briefing_raid_krigare(act=STILL):
    return staged('krigare', act, setup, behind, lay, ORDER['krigare'])


def briefing_raid_hyoko(act=STILL):
    return staged('hyoko', act, setup, behind, lay, ORDER['hyoko'])


def cast(name, poses):
    return (*(a for a in TERRAN if a.name not in PLACES), *(Actor(who, poses if who in PLACES else FLIGHT, False, apart=True) for who in ORDER[name]))


KRIGARE, HYOKO = cast('krigare', 3), cast('hyoko', 5)
