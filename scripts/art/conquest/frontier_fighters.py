"""The frontier briefing with the player's own fighters (the user, 2026-12-25), on the user's own picture and in its own blocks of
three pixels: the camp, its two guards, the flags and the cliff are his; our two marines give way to two who watch the fort and
do not charge. Krigare: one leaning on his spear, one with the plasma pistol up. Hyoko: an archer with the bow half drawn, and one
crouched with a hand on his sheathed katana.

Each stands apart (actors.py), whole in every pose; our flag's cloth has an end of its own behind them (frontier_flags.py stopped
it where a marine hid it)."""
import numpy as np

from . import fighter_hyoko as hyoko
from . import fighter_krigare as krigare
from .actors import STILL, Actor
from .fighters import HAND_L, HAND_R, NECK, frame, laid, lean, longer, reach
from .fighter_scene import staged
from .frontier_flags import FLAGS, WAVES, flag
from .frontier_given import H, K, W, big, lumas, poly, still, within
from .frontier_moves import own
from .frontier_plate import SKYLINES, plate
from .frontier_rig import WATCHERS, silhouette, stand
from .raid_plate import patched, spread

OURS = ('scout', 'second')
THEIRS = ('pennant', 'west', 'east', 'banner')
# Where each stands, in blocks (his soles' middle), and his size.
PLACES = {'krigare': {'scout': (96, 174, 0.475), 'second': (142, 179, 0.46)},
          'hyoko': {'scout': (97, 173, 0.475), 'second': (145, 180, 0.475)}}
LIGHT = np.array([0.66, 0.36, 0.52])  # the low sun, ahead of them on the right
ARMS = 1.16
HORIZON = 136
# Our marines' legs, a block or so out, and the piece of the hills where the flag's end was rebuilt with sand.
LEGS = (((86, 120), (108, 120), (109, 135), (112, 146), (109, 152), (110, 161), (113, 166), (114, 170), (99, 170), (99, 147), (97, 140), (94, 147),
         (91, 160), (90, 166), (90, 174), (80, 174), (80, 165), (82, 152), (85, 141), (85, 133)),
        ((126, 132), (145, 132), (147, 141), (155, 153), (155, 160), (153, 172), (159, 176), (159, 182), (142, 182), (142, 160), (141, 160), (133, 170),
         (136, 173), (136, 177), (122, 177), (122, 171), (126, 167), (128, 159), (131, 155), (129, 141), (126, 140)))
STRIP = (70, 112, 99, 125)


def krigare_watch(who, k):
    size = PLACES['krigare'][who][2]
    if who == 'scout':  # both fists on the spear: at rest, a breath, looking along the walls, his weight on it
        breath, ahead, nod = ((0, 0, (0, 0)), (1.5, 0, (0, 0)), (0.6, 1.2, (1, 0)), (-1.2, 3, (0, 1)))[k]
        j = longer(frame('hunter-idle', 0), ARMS)
        j[1:13, 1] += breath
        j[1:13, 0] += ahead
        pole = np.array([50, 148, 7])  # the shaft stands still: he moves
        reach(j, 'l', pole + (-4, -14 + breath, -5), (0.2, -1, -0.7))
        reach(j, 'r', pole + (-5, -34 + breath, 5), (-0.5, -1, 0.5))
        f = krigare.body(j, size, (0.12, 0.2, 0.28, 0.1)[k], (0, 0, 0.1, 0.05)[k], krigare.SMALL, nod=nod, light=LIGHT)
        krigare.spear(f, pole + (0, -22, 0), (0.05, -1), ahead=36, behind=62, lift=1)
        return f
    j = longer(frame('hunter-idle', 3), ARMS)  # the pistol in both hands: aimed, turned up the wall, a breath, let down
    lean(j, (4, 3, 3, 7)[k])
    j[1:13, 1] += (0, 0.4, 1.5, -1)[k]
    n = j[NECK]
    reach(j, 'r', n + ((58, -9, 8), (57, 0, 8), (58, -7.5, 8), (52, -27, 8))[k], (0, -1, 0.5))
    reach(j, 'l', n + ((55, -16, 1), (54, -8, 1), (55, -14.5, 1), (49, -34, 1))[k], (0, -1, -0.5))
    f = krigare.body(j, size, (0.2, 0.26, 0.3, 0.14)[k], (0, 0.05, 0.05, -0.05)[k], krigare.SMALL, nod=((0, 0), (0, -1), (0, 0), (0, 1))[k], light=LIGHT)
    krigare.pistol(f, j)
    return f


def hyoko_watch(who, k):
    size = PLACES['hyoko'][who][2]
    if who == 'scout':  # the arrow on the string, half drawn and held low, clear of the other: a breath, drawn a little more, eased
        j = longer(frame('hunter-idle', 1), ARMS)
        breath, ahead = ((0, 0), (1.5, 0), (0.8, 1), (-0.8, -1))[k]
        j[1:13, 1] += breath
        j[1:13, 0] += ahead
        n = j[NECK]
        reach(j, 'l', n + ((46, -47, -4), (46, -45.5, -4), (50, -40, -4), (43, -52, -4))[k], (0, -1, -0.3))
        reach(j, 'r', n + ((17, -25, 14), (17, -23.5, 14), (12, -15, 14), (20, -34, 14))[k], (-1, -0.2, 0.5))
        f = hyoko.body(j, size, (0.15, 0.22, 0.3, 0.12)[k], (0, 0.05, 0.05, -0.05)[k], hyoko.SMALL, nod=((0, 0), (0, 0), (1, 0), (0, 0))[k], light=LIGHT)
        hyoko.bow(f, j[HAND_L] + (4, 0, 0), j[HAND_R] + (4, 0, 0), long=60)
        return f
    # Crouched, a fist on the hilt and one on the sheath: a breath, a thumb's length of light, lower.
    j = longer(frame('ninja-idle', 2), ARMS)
    breath, ahead = ((0, 0), (1.4, 0.3), (0.4, 2), (-1.4, 1))[k]
    j[1:13, 1] += breath
    j[1:13, 0] += ahead
    hip = j[0] + (15, 7, 0)
    out = (0, 0, 7, 0)[k]
    reach(j, 'r', hip + (16 + out, 6 + out * 0.35, 8), (-0.6, -0.6, 1))
    reach(j, 'l', hip + (2, -1, -6), (-0.5, -1, -0.6))
    f = hyoko.body(j, size, (0.15, 0.2, 0.3, 0.12)[k], (0, 0.03, 0.08, -0.03)[k], hyoko.SMALL, nod=((0, 0), (0, 0), (1, 0), (0, 1))[k], light=LIGHT)
    hyoko.sheath(f, hip + (6, 2, 8), j[HAND_R], out)
    return f


def cleared(full, pic):
    """The picture's blocks with nothing that moves, our marines' legs taken out too."""
    q = plate(full, pic)
    y, x = np.mgrid[0:H, 0:W]
    over = (x <= SKYLINES[0][-1][0]) & (y < np.interp(x, *zip(*SKYLINES[0])))
    cloth, strip = within((44, 80, 96, 124)), within(STRIP)
    men = spread(poly(LEGS[0]) | poly(LEGS[1])) | np.logical_or.reduce([spread(poly(WATCHERS[w].outline), 2) for w in OURS]) | strip & ~over
    hills, ground = (men | cloth) & ~over & (y < HORIZON), men & (y >= HORIZON)
    # Not from the camp on the left, its posts and wire, nor from the fort.
    barred = (x < 62) & (y >= HORIZON) & (y < 172) | spread(lumas(pic) < 62, 2) & (y < 150) | (x > 186) & (y < HORIZON) | within((40, 0, 50, 175))
    vivid = np.ptp(pic.astype(int), axis=-1) > 70
    blocks = q[K // 2::K, K // 2::K].copy()
    new = patched(pic, hills, men | cloth | over | (y >= HORIZON) | barred | vivid & (y < HORIZON))
    hills &= ~cloth | strip
    blocks[hills] = new[hills]
    new = patched(pic, ground, men | (y < HORIZON) | barred)
    blocks[ground] = new[ground]
    m = big(hills | ground)
    q[m] = big(blocks)[m]
    return q


def moving(blocks, who, k, front):
    """One of what moves behind ours, in its pose k: its blocks and their mask; our flag with its own end."""
    if who not in FLAGS:
        return stand(blocks, who, k)
    colours, m = flag(blocks, who, k, front)
    if who == 'banner':
        x = np.nonzero(m)[1].max()
        end = m & (np.arange(W) == x)
        colours = colours.copy()
        colours[end | m & front & spread(~m)] = FLAGS[who].tones[0]
    return colours, m


def setup():
    full = still()
    blocks = full[K // 2::K, K // 2::K]
    empty = cleared(full, blocks)
    front = silhouette('scout', blocks)
    pic = full.copy()
    gone = big(spread(np.logical_or.reduce([poly(LEGS[0]), poly(LEGS[1]), *(poly(WATCHERS[w].outline) for w in OURS)]), 2) | within((86, 80, 100, 126)))
    pic[gone] = empty[gone]
    colours, m = moving(blocks, 'banner', 0, front)
    m = big(m & within((80, 0, W, H)))
    pic[m] = big(colours)[m]
    return pic, empty, {'blocks': blocks, 'front': front}


def behind(look, act):
    """The camp's guards and the flags, from the farthest."""
    out, mask = look['plate'].copy(), None
    for who in THEIRS:
        if who not in act.gone:
            colours, m = moving(look['blocks'], who, act.pose(who), look['front'])
            mask = big(m)
            out[mask] = look['near'](big(own(colours, look['blocks']))[mask])
    return out, mask


def lay(out, role, who, k, look):
    name = 'krigare' if role is krigare else 'hyoko'
    x, y, _size = PLACES[name][who]
    f = (krigare_watch if role is krigare else hyoko_watch)(who, k)
    room = np.zeros((H, W, 3), np.uint8)
    m = laid(room, f.done(role.INK, role.SUN, role.SKY if role is krigare else ('#1e6d7c', '#1b4954'), ahead=True), x, y)
    m = big(m)
    out[m] = big(room)[m]
    return m


def briefing_frontier_krigare(act=STILL):
    return staged('krigare', act, setup, behind, lay, OURS)


def briefing_frontier_hyoko(act=STILL):
    return staged('hyoko', act, setup, behind, lay, OURS)


KRIGARE = HYOKO = tuple(Actor(who, WAVES if who in FLAGS else len(WATCHERS[who].poses) + 1 if who in THEIRS else 4, False, apart=True)
                        for who in (*THEIRS, *OURS))
