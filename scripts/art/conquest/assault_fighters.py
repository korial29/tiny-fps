"""The assault briefing with the player's own fighters (the user, 2026-12-25): the scenery, the fort, its men and their fire are the
user's picture of the assault, pixel for pixel; our six marines, their rifles and their shots give way to hunters or to ninja, at
their places and on their ground. Krigare: one charges with the spear, one runs with his claws out, one fires his plasma pistol.
Hyoko: one with the blade of light, one bent low with his kunai, one who draws and looses the bow. Three keep watch
behind the sandbags. A shot is a figure of its own that crosses the sky, timed on his shooter's round (cinema/data.ts).

Every one of them stands apart (actors.py): each pose is laid whole over a picture with none of them."""
import numpy as np
from PIL import Image

from . import fighter_hyoko as hyoko
from . import fighter_krigare as krigare
from .actors import STILL, Actor
from .assault_given import still
from .assault_line import WATCH as WAISTS
from .assault_moves import ACTORS as TERRAN
from .assault_moves import scene
from .assault_plate import POLES, RUNNERS, SLOPE, TRAILS, WATCH, flash, line, plate, silhouettes
from .defence_moves import own
from .defence_plate import along
from .fighters import HAND_L, HAND_R, NECK, frame, laid, lean, reach, stride
from .fighter_palette import haze, thinned
from .raid_given import H, W, within
from .raid_plate import spread
from .realism import Picture

OURS = (*WATCH, *RUNNERS)
# Where each stands (his soles' middle), his size (pixels a centimetre) and his place in the run's cycle in pose 0.
PLACES = {'rear': (177, 302, 0.5, 0.5), 'lead': (299, 303, 0.62, 0.3), 'point': (415, 261, 0.44, 0.78),
          'west': (30, 312, 0.35, 0), 'mid': (87, 312, 0.35, 0), 'east': (131, 318, 0.33, 0)}
BIG = 0.595  # the leading hunter's size: a tenth over the marine he stands for, no more
SHOT = {'krigare': 'bolt', 'hyoko': 'arrow'}
# The three on watch: their breath, their weapon's lift and their weight ahead, in each pose.
REST = ((0, 0, 0), (1.6, 0.6, 0), (1.6, 5, 0.6), (0, -5, 2.4))


def running(role, who, k):
    _x, _y, size, turn = PLACES[who]
    size = BIG if role is krigare and who == 'lead' else size
    j = stride('hunter-sprint' if role is krigare else 'ninja-sprint', turn + k % 4 / 4)
    swing = 0.6 + 0.35 * np.cos(4 * np.pi * (turn + k % 4 / 4))  # the belt's cloth, twice a cycle, as the knees
    blown = 0.75 + 0.25 * np.sin(4 * np.pi * (turn + k % 4 / 4) - 0.9)  # a beat after the body
    return j, size, blown, swing


def hunter(who, k):
    j, size, blown, swing = running(krigare, who, k)
    if who == 'lead':
        lean(j, 10)
        n, bob = j[NECK], (0, 2.5, -1, 3)[k]
        reach(j, 'r', n + (-11 + bob, 35, 27), (-1, 0.1, 0.5))
        reach(j, 'l', n + (38 - bob, -14 + bob, -26), (0, -1, -0.3))
        f = krigare.body(j, size, blown, swing, krigare.MASK, lift=34)
        krigare.spear(f, j[HAND_R] + (3, 3, 0), (1, -0.17 - 0.012 * bob), lift=36)
    elif who == 'rear':
        f = krigare.body(lean(j, 13), size, blown, swing, krigare.SMALL)
        krigare.claws(f, j, True)
        krigare.claws(f, j, False)
    else:
        lean(j, 4)
        n, kick = j[NECK], k > 3
        reach(j, 'r', n + ((48, 14, 16) if kick else (56, 4, 16)), (0, -1, 0.2))
        f = krigare.body(j, size, blown, swing, krigare.TINY, nod=(-int(kick), 0))
        krigare.pistol(f, j)
        krigare.claws(f, j, False)
    return f


def ninja(who, k):
    j, size, blown, swing = running(hyoko, who, k)
    if who == 'lead':
        lean(j, 13)
        bob = (0, 2.5, -1, 3)[k]
        hands = j[NECK] + (30 + bob, -17 + bob, 10)
        reach(j, 'r', hands, (-0.3, -1, 0.5))
        reach(j, 'l', hands + (-6, -6, -6), (0, -0.35, -1))
        f = hyoko.body(j, size, blown, swing, hyoko.LARGE)
        hyoko.blade(f, j[HAND_R] + (3, 2, 0), (0.8, -0.62 - 0.02 * bob))
    elif who == 'rear':
        f = hyoko.body(lean(j, 33), size, blown, swing, hyoko.SMALL)
        hyoko.kunai(f, j, True)
        hyoko.kunai(f, j, False)
    else:
        lean(j, 2)
        n, act = j[NECK], k // 4  # drawn, loosed, an arrow taken from his back, on the string again
        reach(j, 'l', n + ((54, 8, -12), (55, 9, -12), (44, -12, -12), (47, -6, -12))[act], (0, -1, -0.2))
        hand = n + ((6, 5, 14), (-9, 6, 22), (-9, 20, 16), (30, -4, 6))[act]
        reach(j, 'r', hand, (-1, 0.25, 0.5))
        f = hyoko.body(j, size, blown, swing, hyoko.TINY)
        hyoko.bow(f, j[HAND_L] + (3, 0, 0), None if act in (1, 2) else j[HAND_R] + (4, 0, 0))
    return f


def watching(role, who, k):
    _x, _y, size, _t = PLACES[who]
    breath, lift, ahead = REST[k]
    j = frame('hunter-idle' if role is krigare else 'ninja-idle', {'west': 0, 'mid': 2, 'east': 3}[who])
    if role is hyoko:  # the ninja's guard is a deep crouch: up to look over the bags
        j[:, 1] += {'west': 27, 'mid': 25, 'east': 26}[who]
    j[1:13, 1] += breath
    j[1:13, 0] += ahead
    n = j[NECK]
    if role is krigare:
        if who == 'west':
            reach(j, 'r', n + (40, -20 + lift, 20), (-0.2, -1, 0.5))
            f = krigare.body(j, size, 0.1, 0, krigare.MICRO, turn=0.7)
            krigare.spear(f, j[HAND_R] + (4, 3, 0), (0.1 + ahead * 0.03, -1), ahead=46, behind=40, lift=12)
        elif who == 'mid':
            reach(j, 'r', n + (36, -14 + lift, 14), (-0.2, -1, 0.5))
            reach(j, 'l', n + (34, -24 + lift * 0.4, -16), (0, -1, -0.4))
            f = krigare.body(j, size, 0.1, 0, krigare.MICRO, turn=0.6)
            krigare.claws(f, j, True)
            krigare.claws(f, j, False)
        else:
            reach(j, 'r', n + (50, -3 + lift, 14), (0, -1, 0.3))
            f = krigare.body(j, size, 0.1, 0, krigare.MICRO, turn=0.5)
            krigare.pistol(f, j)
    elif who == 'west':
        hands = n + (24, -28 + lift, 8)
        reach(j, 'r', hands, (-0.3, -1, 0.6))
        reach(j, 'l', hands + (-5, -6, -6), (0, -1, -0.6))
        f = hyoko.body(j, size, 0.15, 0, hyoko.MICRO, turn=0.6)
        hyoko.blade(f, j[HAND_R] + (3, 2, 0), (0.45 + ahead * 0.06, -1), long=60)
    elif who == 'mid':
        reach(j, 'l', n + (46, -16 + lift, -10), (0, -1, -0.3))
        reach(j, 'r', n + (24, -18 + lift, 6), (-1, -0.2, 0.6))
        f = hyoko.body(j, size, 0.15, 0, hyoko.MICRO, turn=0.5)
        hyoko.bow(f, j[HAND_L] + (3, 0, 0), j[HAND_R] + (4, 0, 0), long=58)
    else:
        reach(j, 'r', n + (32, -4 + lift, 16), (-0.2, -1, 0.5))
        f = hyoko.body(j, size, 0.15, 0, hyoko.MICRO, turn=0.5)
        hyoko.kunai(f, j, True, (0.8, -0.5))
    return f


# The shots: how far along its way each pose has them, from the muzzle to the wall: first the picture's, then none.
WAY = {'bolt': ((452, 188), (614, 141)), 'arrow': ((460, 193), (614, 143))}
FAR = (0.24, None, 0.03, 0.7, 1.0)


def shot(out, who, k):
    """The plasma's ball and its tail, or the arrow and its light, on its way; at 0.03 it leaves, at 1 it strikes the wall."""
    m = np.zeros((H, W), bool)
    if FAR[k] is None:
        return m
    (ax, ay), (bx, by) = WAY[who]
    y, x = np.mgrid[0:H, 0:W].astype(float)
    d = np.array([bx - ax, by - ay]) / np.hypot(bx - ax, by - ay)
    px, py = ax + (bx - ax) * FAR[k], ay + (by - ay) * FAR[k]
    u, v = (x - px) * d[0] + (y - py) * d[1], (y - py) * d[0] - (x - px) * d[1]
    r = np.hypot(u, v)
    odd = (np.mgrid[0:H, 0:W].sum(0) % 2) == 0
    warm = who == 'bolt'
    tones = ('#dd5a24', '#fa8656', '#f9cd79', '#fcfae8') if warm else hyoko.GLOW

    def dab(where, tone):
        out[where] = [int(tone[i:i + 2], 16) for i in (1, 3, 5)]
        m[where] = True
    if FAR[k] == 1:  # a burst on the stones
        rays = np.minimum.reduce([np.abs(np.sin(np.arctan2(y - py, x - px) * 2.5 + 0.4))])
        dab((r < 9) & odd, tones[0])
        dab(r < 7 - 5 * rays, tones[1])
        dab(r < 4.4 - 2 * rays, tones[2])
        dab(r < 2, tones[3])
        return m
    long = 7 if FAR[k] < 0.1 else 34 if warm else 30
    tail = (u <= 0) & (u > -long)
    if warm:
        thin = 3.4 * np.clip(1 + u / long, 0, 1)
        dab((r < 7) & odd | tail & (np.abs(v) < thin + 1) & odd, tones[0])
        dab((r < 5) | tail & (np.abs(v) < thin), tones[1])
        dab((r < 3.9) | tail & (np.abs(v) < thin * 0.6) & (u > -long * 0.6), tones[2])
        dab(r < 2.3, tones[3])
    else:
        dab(tail & (np.abs(v) < 2.2) & odd, tones[0])
        dab(tail & (np.abs(v) < 1) & (u > -long * 0.8), tones[1])
        dab((u <= 5) & (u > -13) & (np.abs(v) < 0.75), '#c2c2be')
        dab((u <= 7) & (u > 1) & (np.abs(v) < 2.4 - np.clip(u - 1, 0, 6) * 0.36), tones[2])
        dab((u <= 5) & (u > 1) & (np.abs(v) < 0.75), tones[3])
    if FAR[k] < 0.1:  # leaving: a flash at the muzzle
        dab((np.hypot((x - ax) * 0.7, y - ay) < 6) & odd, tones[0])
        dab(np.hypot((x - ax) * 0.8, y - ay) < 3.6, tones[2])
        dab(np.hypot(x - ax, y - ay) < 2, tones[3])
    return m


def bare(pic, men, empty):
    """The picture without our six and their shots: from `empty`, its plate, where they were."""
    ours = np.logical_or.reduce([spread(men[who], 2) for who in OURS] + [flash(who) | along(TRAILS[who]) for who in ('lead', 'point')])
    foe = np.logical_or.reduce([along(TRAILS[who]) for who in ('slit', 'gunner', 'sentry', 'port')])
    r, g, b = np.moveaxis(pic.astype(int), -1, 0)
    ours &= ~(foe & (r > 215) & (b > 120) & (b - g > 6))  # the pink of theirs stays where the leader's shot crossed it
    return np.where(ours[..., None], empty, pic)


def emptied(pic, men):
    """The assault's plate, the legs of the two behind the sandbags taken off too: the marines' own never move, so it kept them."""
    out = plate(pic, men)
    y, x = np.mgrid[0:H, 0:W]
    legs = (spread(men['west'], 2) | spread(men['mid'], 2)) & (y > 278) & (y < 298) & ~within(POLES[0])
    bags = legs & (y > 290) & (pic[..., 2].astype(int) > pic[..., 0].astype(int) + 8)  # their dark line on the sandbags' edge
    legs &= y < 291
    dusk, ground = legs & (y < line(SLOPE)), legs & (y >= line(SLOPE))
    ys, xs = np.nonzero(dusk)
    out[ys, xs] = out[ys - 16, xs]
    ys, xs = np.nonzero(ground)
    out[ys, xs] = pic[ys, xs + 24]
    out[bags] = out[290, 60]
    return out


def hidden():
    """What stands before our three on watch: the sandbags, the slope and the pole."""
    y = np.mgrid[0:H, 0:W][0]
    return (y > 290) | (y >= line(SLOPE)) | within(POLES[0])


def paint(name, act):
    """The assault with `name`'s fighters; `act`: another moment of it (actors.py)."""
    role = {'krigare': krigare, 'hyoko': hyoko}[name]
    look = {} if act.look is None else act.look
    if 'still' not in look:
        pic = still()
        look['men'] = silhouettes(pic)
        empty = emptied(pic, look['men'])
        look['still'], look['near'] = thinned(bare(pic, look['men'], empty), role.COLOURS)
        look['plate'] = look['near'](empty)
        look['hidden'] = hidden()
    pic, near = look['still'], look['near']
    if act.firing is None and not any(act.poses.values()):
        out = pic.copy()
    else:
        out = own(scene(pic, look['plate'], None, look['men'], act, ours=False), pic)
    mask = None
    for who in (*OURS, SHOT[name]):
        if who in act.gone:
            continue
        k = act.pose(who)
        if who in OURS:
            f = watching(role, who, k) if who in WATCH else (hunter if role is krigare else ninja)(who, k)
            sun = role.SUN if who not in WATCH else role.SUN[-1:]
            ink, m = f.done(role.INK, sun, role.SKY)
            top = out.copy()
            m = laid(top, (haze(ink) if who in WATCH else ink, m), *PLACES[who][:2])
            if who in WATCH:
                m &= ~look['hidden']
            out[m] = near(top[m])
        else:
            m = shot(out, who, k)
            out[m] = near(out[m])
        mask = m if act.poses.get(who) is not None else mask
    pic = Picture(Image.fromarray(out))
    pic.mask = mask
    return pic


def briefing_assault_krigare(act=STILL):
    return paint('krigare', act)


def briefing_assault_hyoko(act=STILL):
    return paint('hyoko', act)


def cast(shot_, point):
    """The fort's and the flags' actors, then ours: the pistol's shooter has his run twice over, plain and thrown back; the
    archer's arms go through four moments."""
    return (*(a for a in TERRAN if a.name not in OURS), *(Actor(who, 4, False, apart=True) for who in ('west', 'mid', 'east', 'rear', 'lead')),
            Actor('point', point, False, apart=True), Actor(shot_, len(FAR), False, apart=True))


KRIGARE, HYOKO = cast('bolt', 8), cast('arrow', 16)
assert set(WAISTS) == set(WATCH)
