"""The defence briefing with the player's own fighters (the user, 2026-12-25), on the user's own picture: the wave, its fire, the
flags, the sandbags and the ground are his, pixel for pixel; our three marines and their shots give way to hunters or to ninja,
seen from behind as they were. Krigare: a plasma pistol, a spear brandished between two shouts, the laser at the wrist. Hyoko: two
archers who never loose together, and one on guard with the blade of light between them.

Each stands apart (actors.py), whole in every pose, behind the sandbags."""
import numpy as np

from . import fighter_hyoko as hyoko
from . import fighter_krigare as krigare
from .actors import STILL, Actor
from .defence_given import lumas, still
from .defence_moves import ACTORS as TERRAN
from .defence_moves import own, scene
from .defence_plate import HORIZON, MEN, STRAY, TRAILS, along, flash, plate, rays, sparks
from .defence_rig import MEN as WAVE
from .defence_rig import silhouette
from .fighters import HAND_L, HAND_R, NECK, frame, laid, longer, reach
from .fighter_scene import FLIGHT, shot, staged
from .raid_given import H, RESERVED, W, poly, within
from .raid_plate import patched, spread

LINE = ('left', 'middle', 'right')
# The sandbags' upper edge where our three stand, column and row: they hide what is under it.
BAGS = ((175, 284), (180, 283.3), (196, 283), (205, 284.5), (212, 286.5), (217, 290), (219, 293), (221, 290), (224, 286.5), (229, 285), (240, 284.5),
        (500, 285), (515, 286.5), (523, 284), (545, 284), (551, 286), (559, 292), (560.5, 294), (562, 289), (567, 286.5), (575, 285), (590, 284),
        (715, 284), (725, 286), (731, 288), (734.5, 292), (735.5, 294), (736, 292), (743, 287), (755, 284), (779, 283.5), (785, 285), (795, 287))
# Where each stands (his soles' middle, far under the bags) and his size.
PLACES = {'left': (198, 347, 0.84), 'middle': (539, 354, 0.83), 'right': (752, 346, 0.85)}
TURN = -0.62  # their backs to us
LIGHT = np.array([0.42, 0.72, 0.5])  # the flare, high on the right of the first two; the fires' light is under it
ARMS = 1.14
# Who shoots what, from where to where.
SHOTS = {'krigare': {'bolt': ('left', ((264, 227), (470, 204))), 'laser': ('right', ((816, 228), (912, 208)))},
         'hyoko': {'arrow': ('left', ((259, 221), (468, 203))), 'shaft': ('right', ((815, 220), (910, 207)))}}
KIND = {'shaft': 'arrow'}


def stance(who, breath=0.0, ahead=0.0, sink=0.0):
    """A hunter's upright stance, or a ninja's: the game's two stand the same height; the ninja's own guard is a crouch the
    sandbags would hide."""
    j = longer(frame('hunter-idle', {'left': 0, 'middle': 2, 'right': 3}[who]), ARMS)
    j[1:13, 1] += breath
    j[1:13, 0] += ahead
    j[:, 1] -= sink
    return j


def hunter(who, k):
    size = PLACES[who][2]
    if who == 'left':  # aims, thrown back by the shot, a breath
        j = stance(who, *((0, 0), (0.6, -2.4), (1.6, 0.4))[k])
        n = j[NECK]
        reach(j, 'r', n + ((67, -13, 14), (60, 0, 14), (67, -11.5, 14))[k], (0, -1, 0.35))
        reach(j, 'l', n + ((42, -26, 4), (39, -17, 4), (42, -25, 4))[k], (0, -1, -0.2))
        f = krigare.body(j, size, (0.12, 0.42, 0.16)[k], 0, krigare.MASK, nod=(-(k == 1), 0), turn=TURN, light=LIGHT)
        krigare.pistol(f, j)
    elif who == 'middle':  # the spear drawn back, up, thrust out over the bags, and low again
        breath, ahead, hand, tilt = ((0, 0, (-30, 32, 18), -0.12), (1.8, 1, (-24, 39, 18), -0.18), (0.5, 5, (16, 33, 22), -0.05), (-0.6, -1.5, (-37, 28, 18), -0.14))[k]
        j = stance(who, breath, ahead)
        n = j[NECK]
        reach(j, 'r', n + hand, (-0.9, -0.3, 0.6) if k != 2 else (0.4, -1, 0.8))
        reach(j, 'l', n + ((44, -10, -14), (40, 0, -16), (26, -24, -18), (48, -6, -14))[k], (0, -1, -0.4))
        f = krigare.body(j, size, (0.12, 0.3, 0.05, 0.4)[k], 0, krigare.MASK, turn=TURN, lift=30, light=LIGHT)
        krigare.spear(f, j[HAND_R] + (3, 3, 0), (1, tilt), lift=36)
    else:  # the arm out, palm down, the other holding it up
        j = stance(who, *((0, 0), (0.4, -1.5), (1.5, 0.3))[k])
        n = j[NECK]
        reach(j, 'r', n + ((68, -15, 16), (62, -11, 16), (68, -13, 16))[k], (0, -1, 0.5))
        reach(j, 'l', n + ((46, -30, 4), (43, -26, 4), (46, -28, 4))[k], (0, -1, -0.2))
        f = krigare.body(j, size, (0.12, 0.34, 0.16)[k], 0, krigare.MASK, turn=TURN, light=LIGHT)
        krigare.gauntlet(f, j)
    return f


def ninja(who, k):
    size = PLACES[who][2]
    if who == 'middle':  # his guard: high, a breath, lowered to the wave, drawn back
        breath, ahead, hands, way = ((0, 0, (28, -16, 6), (0.62, -1)), (1.6, 0, (28, -14, 6), (0.58, -1)),
                                     (0.4, 4, (38, -14, 6), (1, -0.62)), (-0.8, -2, (20, -10, 8), (0.3, -1)))[k]
        j = stance(who, breath, ahead)
        hands = j[NECK] + hands
        reach(j, 'r', hands, (-0.3, -1, 0.7))
        reach(j, 'l', hands + (-6, -7, -5), (0, -0.7, -1))
        f = hyoko.body(j, size, (0.2, 0.25, 0.1, 0.4)[k], 0, hyoko.LARGE, turn=TURN, light=LIGHT)
        hyoko.blade(f, j[HAND_R] + (3, 2, 0), way)
        return f
    # Drawn, loosed, a hand to the quiver, the arrow on the string, drawn with a breath.
    j = stance(who, *((0, 0), (0.4, -1), (0.8, 0), (0.4, 0.5), (1.4, 0))[k])
    n = j[NECK]
    reach(j, 'l', n + ((68, 5, -4), (68, 6, -4), (54, -14, -6), (58, -8, -6), (68, 6.5, -4))[k], (0, -1, -0.2))
    reach(j, 'r', n + ((0, 2, 14), (-16, 4, 22), (-10, 24, 18), (36, -8, 8), (-1, 3, 14))[k], (-1, 0.1, -0.1) if k in (0, 1, 4) else (-1, 0.2, 0.6))
    f = hyoko.body(j, size, (0.15, 0.4, 0.25, 0.15, 0.2)[k], 0, hyoko.LARGE, turn=TURN, light=LIGHT)
    hyoko.quiver(f, j)
    hyoko.bow(f, j[HAND_L] + (4, 0, 0), None if k in (1, 2) else j[HAND_R] + (4, 0, 0))
    return f


def bags():
    y, x = np.mgrid[0:H, 0:W]
    return y >= np.interp(x, *zip(*BAGS))


def setup():
    """The picture with none of our three nor of their shots, the plate with nobody at all, and the wave's outlines."""
    pic = still()
    men = {who: silhouette(who, pic) for who in WAVE}
    empty = plate(pic, [*men.values()])
    y, x = np.mgrid[0:H, 0:W]
    r, _g, b = np.moveaxis(pic.astype(int), -1, 0)
    sand = bags()
    three = np.logical_or.reduce([spread(poly(m), 2) for m in MEN.values()])
    three &= ~sand | (b > r + 6) | spread((b > r + 20) & three)
    radio, pole = within((598, 254, 634, 292)), within((806, 156, 810, 214))
    three &= ~pole
    out = empty
    near = np.logical_or.reduce([within((a - 60, 0, c + 90, H)) for a, c in ((182, 253), (522, 589), (731, 817))])
    for rows, barred in ((np.s_[160:HORIZON], ~near), (np.s_[HORIZON:300], (y > 279) & ~three & ~sand | radio | pole | (lumas(empty) > 118) & ~sand)):
        out[rows] = patched(out[rows], three[rows], barred[rows] | three[rows])
    # Ours in the air, all but the pink of theirs that crosses it.
    ours = three | rays(pic) | np.logical_or.reduce([spread(flash(who, pic)) for who in LINE] + [along(TRAILS[who]) for who in ('left', 'middle')] +
                                                    [along(t) for t in STRAY]) | sparks(pic) & (b > r) & (x > 320) & (x < 351)
    theirs = np.logical_or.reduce([(pic == np.array(c, np.uint8)).all(-1) for c in RESERVED]) & (r > b) & (x > 440) & ~poly(MEN['right'])
    own_men = np.logical_or.reduce([*men.values()]) & ~three
    ours &= ~(theirs | own_men | pole)
    return np.where(ours[..., None], out, pic), out, {'men': men, 'sand': sand}


def behind(look, act):
    return own(scene(look['still'], look['plate'], look['men'], act, ours=False), look['still']), None


def lay(out, role, who, k, look):
    if who not in LINE:
        by = next(shots[who] for shots in SHOTS.values() if who in shots)
        return shot(out, who, by[1], k, KIND.get(who))
    x, y, _size = PLACES[who]
    f = (hunter if role is krigare else ninja)(who, k)
    under = out.copy()
    m = laid(out, f.done(role.INK, ('#ecbd7d', '#957253') if role is krigare else ('#957253', '#4b5361'), role.SKY if role is krigare else (), ahead=True), x, y)
    out[look['sand']] = under[look['sand']]
    return m & ~look['sand']


def briefing_defence_krigare(act=STILL):
    return staged('krigare', act, setup, behind, lay, (*LINE, *SHOTS['krigare']))


def briefing_defence_hyoko(act=STILL):
    return staged('hyoko', act, setup, behind, lay, (*LINE, *SHOTS['hyoko']))


def cast(poses, shots):
    return (*(a for a in TERRAN if a.name not in LINE), *(Actor(who, n, False, apart=True) for who, n in zip(LINE, poses)),
            *(Actor(who, FLIGHT, False, apart=True) for who in shots))


KRIGARE, HYOKO = cast((3, 4, 3), SHOTS['krigare']), cast((5, 4, 5), SHOTS['hyoko'])
