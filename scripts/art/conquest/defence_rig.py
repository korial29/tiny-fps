"""The defence's seven attackers in motion (2026-12-24). They are 30 to 56 pixels tall: a leg turned as a cut-out
would be three ragged pixels wide. So each man keeps his own head, arms, rifle and chest, cut from the user's
picture, and only his legs are laid again, each a thigh, a shin and a boot in the picture's manner: lit on the side
of the flare, dark on the other, a dark line round it. Pose 0 is the picture itself.

A run is one curve of the thigh and one of the knee against the stride, the two legs half a stride apart
(so they pass each other under the hips); the hips ride at the height the carrying leg gives them."""
from collections import namedtuple

import numpy as np

from .defence_given import FOES, RAMPS, channels, lumas
from .defence_plate import TRAILS, along
from .raid_given import H, W, poly, within
from .raid_plate import spread
from .realism import B4

# A man. `parts`: outlines of what is not pink on him, his rifle and his head; `waist`: the last row of him kept in a stride;
# `hip`: the joint; `ground`: his boots' lowest row; `leg`: its length; `girth`: the radii of hip, knee and ankle;
# `stride`: where the leg nearer to us is in its stride in the picture; `pace`: how long his stride is; `lean`: his shoulders' drift
# (pixels, a pose each after the first); `gait`: his own thigh and knee curves; `bow`: the rows above his waist that go only half
# as far as his shoulders, so that he leans.
Man = namedtuple('Man', 'parts waist hip ground leg girth stride pace lean gait bow', defaults=(None, 0))
# A stride: the thigh's angle, forward of straight down, and the knee's bend, in degrees, against the share of the stride
# since the foot came down.
STRIDE = (0, 0.15, 0.3, 0.45, 0.6, 0.8, 0.92)
THIGH = (30, 13, -27, -20, 14, 50, 44)
KNEE = (14, 38, 12, 74, 104, 74, 30)
# The near one's own (softened, 2026-12-24): where his legs pass, the one that carries him gives at the knee and the other's
# thigh is already coming forward, its shin hanging, not level.
NEAR = ((34, 23, -27, -8, 25, 50, 44), (36, 48, 12, 58, 88, 74, 30))
LINE = (38, 14, 24)  # the dark line round them; defence_moves.py gives it the palette's nearest
RIM = (226, 132, 118)  # the flare on their front edges

MEN = {
    'sixth': Man((((473, 198), (477, 196), (484, 196), (484, 201), (478, 203), (473, 200)), ((483, 192), (486, 190), (490, 192), (490, 196), (484, 197))),
                 205, (487.5, 206), 220, 15, (2.2, 1.6, 1.1), 0.3, 0.95, (0, -1, 0)),
    'fifth': Man((((594, 203), (599, 201), (609, 201), (609, 205), (604, 207), (603, 210), (599, 208), (594, 205)),
                  ((607, 195), (610, 193), (614, 194), (615, 201), (607, 201))),
                 214, (613.5, 214), 231, 17, (2.9, 2.0, 1.4), 0.02, 1.0, (-1, 0, -1)),
    'third': Man((((682, 198), (686, 196), (694, 196), (695, 202), (690, 205), (686, 202), (682, 201)),
                  ((693, 191), (698, 190), (700, 194), (700, 198), (693, 198))),
                 207, (699, 208), 224, 17, (2.6, 1.8, 1.3), 0.0, 1.05, (0, -1, -1)),
    'first': Man((((770, 193), (775, 191), (780, 194), (780, 200), (771, 202)),), 217, (777, 214), 231, 17, (2.8, 2.0, 1.4), 0.2, 1.0, (-1, 0, -1)),
    'second': Man((((830, 202), (835, 200), (845, 200), (845, 204), (840, 208), (836, 206), (830, 205)),
                   ((843, 193), (846, 191), (850, 193), (850, 200), (843, 200))),
                  213, (849, 214), 232, 18.5, (3.0, 2.1, 1.5), 0.02, 1.0, (-1, -1, 0)),
    'last': Man((((916, 194), (925, 194), (925, 198), (917, 198)), ((924, 189), (929, 189), (930, 194), (924, 195))),
                205, (929, 205), 218, 13, (2.0, 1.5, 1.1), 0.1, 0.8, (0, -1, 0)),
    'fourth': Man((((890, 209), (900, 206), (908, 205), (912, 208), (912, 211), (906, 213), (904, 217), (899, 215), (890, 213)),
                   ((909, 198), (914, 195), (919, 198), (919, 206), (914, 211), (909, 206))),
                  224, (918.5, 225), 252, 28.5, (3.8, 2.5, 1.9), 0.3, 1.0, (-2, -1, -2), NEAR, 8),
}


def silhouette(who, pic):
    """The man in the picture: his pink, his rifle and his head, and the dark line round them."""
    r, g, b = channels(pic)
    pink = (pic[:, :, None] == RAMPS[5:]).all(-1).any(-1) & within(FOES[who])
    y, x = np.mgrid[0:H, 0:W]
    beside = (x >= np.where(y < 204, 920, 924)) & (y < 218)  # the last stands behind the fourth's shoulder
    if who in ('last', 'fourth'):
        pink &= beside if who == 'last' else ~beside
    if who == 'fifth':  # a tracer passes behind him
        pink &= ~(along(TRAILS['third']) & ((x > 617) | (x < 608)))
    body = pink | np.logical_or.reduce([poly(p) for p in MEN[who].parts])
    near = spread(body, 2) & (lumas(pic) < 40) & within([v + d for v, d in zip(FOES[who], (-3, -2, 3, 3))])
    whole = spread(body) & near | body
    closed = spread(whole) & ~spread(~spread(whole))
    return whole | closed & (lumas(pic) < 200) & (r - b < 90)


def bend(phase, man):
    """The thigh's angle and the shin's, in radians forward of straight down."""
    p = phase % 1
    at = (*STRIDE, 1.0)
    thigh, knee = man.gait or (THIGH, KNEE)
    t = np.interp(p, at, (*thigh, thigh[0])) * man.pace
    return np.radians(t), np.radians(t - np.interp(p, at, (*knee, knee[0])) * min(1, man.pace))


def reach(hip, phase, man):
    """A leg's joints from the hip: knee, ankle, toe. They run to the left."""
    t, s = bend(phase, man)
    knee = hip + man.leg * 0.47 * np.array([-np.sin(t), np.cos(t)])
    ankle = knee + man.leg * 0.45 * np.array([-np.sin(s), np.cos(s)])
    toe = s + np.radians(78 if s > -0.7 else 60)
    return knee, ankle, ankle + man.leg * 0.14 * np.array([-np.sin(toe), np.cos(toe)])


def bone(a, b, ra, rb):
    """A tapered limb: its mask and how much of the flare each of its pixels takes (-1 to 1)."""
    y, x = np.mgrid[0:H, 0:W]
    d = np.array(b) - a
    t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)
    vx, vy, r = x - a[0] - t * d[0], y - a[1] - t * d[1], ra + (rb - ra) * t
    return np.hypot(vx, vy) <= r, (vx * -0.88 + vy * -0.47) / r


def leg(out, hip, phase, man, far):
    knee, ankle, toe = reach(hip, phase, man)
    hipr, kneer, ankler = (g - (0.25 if far else 0) for g in man.girth)
    big = man.leg > 25
    boot = bone(ankle, toe, ankler * 1.05, ankler * 0.8)
    shin = bone(knee, ankle, kneer * 0.95, ankler)
    thigh = bone(np.array(hip, float), knee, hipr, kneer)
    whole = boot[0] | shin[0] | thigh[0]
    out[spread(whole) & ~whole] = LINE
    for k, (m, light) in enumerate((boot, shin, thigh)):
        if big and k:  # the plates' joint
            out[spread(m) & whole & ~m] = LINE
        y, x = np.mgrid[0:H, 0:W]
        light = light + B4[y & 3, x & 3] * 0.35 * big  # its shade falls off in the picture's dither
        tone = np.select([light > 0.95, light > 0.12, light > -0.6], [3, 2, 1], 0) - far
        if not big:
            tone = np.select([light > 0.45, light > -0.45], [2, 1], 0) + (0 if far else (light > 0.8).astype(int))
        out[m] = RAMPS[5 + np.clip(tone, 0, 3)][m]
        if not far and k:
            out[m & (light > (1.05 if big else 0.9))] = RIM
    if big:  # the thigh plate's end, the kneecap and its shine, as in the picture's pose
        t, _s = bend(phase, man)
        along_ = np.array([-np.sin(t), np.cos(t)])
        gap = bone(knee - along_ * 4 + [-5 * np.cos(t), -5 * np.sin(t)], knee - along_ * 4 + [5 * np.cos(t), 5 * np.sin(t)], 0.6, 0.6)[0]
        out[gap & thigh[0]] = LINE
        cap = bone(knee + [-0.8, -1.2], knee + [-0.8, 1.2], 1.9, 1.7)[0]
        out[spread(cap) & whole & ~cap] = LINE
        out[cap & whole] = RAMPS[5 + (1 if far else 2)]
        if not far:
            out[bone(knee + [-2.2, -1], knee + [-2.2, 0.6], 0.6, 0.6)[0] & whole] = RAMPS[8]


def hips(man, k):
    """How far the hips are from the picture's in pose k: down to where the carrying leg stands."""
    def height(j):
        low = max(reach(np.zeros(2), man.stride + 0.25 * j + half, man)[n][1] for half in (0, 0.5) for n in (1, 2))
        return man.ground - low - man.girth[2]
    return int(np.clip(round(height(k) - height(0)), -2, 2))


def moved(man, k):
    """Where pose k puts the man above his waist: right and down."""
    return ((man.lean[k - 1], hips(man, k)) if k else (0, 0))


def stand(out, pic, sil, who, k, kick=0, redrawn=False):
    """Lays the man on `out` in his pose k; `sil`: his silhouette; `kick`: his rifle's; `redrawn`: his legs laid again even in the
    picture's pose, where a flash crosses them."""
    man = MEN[who]
    y = np.mgrid[0:H, 0:W][0]
    top = sil & (y <= man.waist)
    if k or redrawn:
        dx, dy = moved(man, k)
        hip = np.array(man.hip) + (dx * 0.5, dy)
        phase = man.stride + 0.25 * k
        leg(out, hip + (0.6, -0.3), phase + 0.5, man, True)
        leg(out, hip, phase, man, False)
    else:
        dx, dy = 0, 0
        out[sil & ~top] = pic[sil & ~top]
    ys, xs = np.nonzero(top)
    lean = np.where(ys > man.waist - man.bow, round(dx / 2), dx)
    out[ys + dy, xs + lean + np.where(ys < man.waist - 3, kick, 0)] = pic[ys, xs]
