"""The assault's three runners, cut out of the user's picture and jointed (2026-12-24), the raid's way (raid_rig.py). A
man keeps his own body from the belt up; each leg is his own thigh and shin (its knee plate with it), cut
along their bones and laid along the new ones, so that his armour stays the user's. What a turn would spoil, the sun's rim and
the dark line, is taken off the pieces and put back by the way each edge faces: the sun is behind them, on the left.
Pose 0 is the picture itself, untouched.

A run has two moments, each with either leg in front: `drive`, one foot pushing off behind and the other knee high, and
`pass`, one foot under the man, its knee giving, the other leg swinging through with its shin hanging."""
from collections import namedtuple

import numpy as np

from .assault_given import RAMPS
from .raid_given import H, W, poly
from .raid_plate import spread
from .raid_rig import UP, Piece, deep, doubled, facing, flooded, laid, opened, packed

# A leg: thigh and shin from the hip out; its boot is drawn (BOOT). A man: his legs, his hips' outline (kept as painted, between the two legs),
# the last row of him above them, how many rows over it lean half as far, the shine on his nearer leg's front, and his poses after the picture's own.
Man = namedtuple('Man', 'near far hips waist bow shine poses')
# A pose: the body's place (right, down), then each leg: its ankle from the hip as the picture has it, and how its sole lies
# (degrees from level, toe down).
Pose = namedtuple('Pose', 'move near far')

MEN = {
    'lead': Man(
        (Piece(((284, 249), (297, 249), (297, 263), (288, 273), (279, 272), (277, 270), (279, 262), (281, 256)), (291, 252), (283, 272)),
         Piece(((279, 269), (286, 270), (289, 274), (287, 277), (281, 283), (270, 294), (262, 294), (256, 290), (266, 280)), (283, 272), (264, 291))),
        (Piece(((299, 249), (311, 249), (321, 257), (320, 268), (312, 268), (300, 264)), (301, 254), (319, 262)),
         Piece(((319, 256), (325, 258), (325, 268), (313, 283), (308, 285), (300, 281), (308, 264), (318, 264)), (319, 262), (305, 282))),
        ((285, 249), (306, 249), (305, 256), (299, 262), (290, 262), (285, 258)), 249, 12, (58, 92, 255),
        (Pose((1, 2), ((-19, 33), 81), ((9, 39), -5)),
         Pose((2, -1), ((15, 29), 22), ((-31, 38), 38)),
         Pose((0, 1), ((14, 40), -5), ((-28, 30), 88)))),
    'rear': Man(
        (Piece(((168, 259), (181, 259), (187, 269), (189, 273), (184, 277), (177, 277), (168, 269)), (174, 263), (186, 276)),
         Piece(((184, 272), (190, 273), (191, 283), (196, 295), (189, 297), (181, 286), (180, 277)), (186, 276), (192, 295))),
        (Piece(((166, 260), (178, 262), (180, 277), (178, 281), (167, 281)), (172, 264), (173, 281)),
         Piece(((154, 277), (168, 277), (178, 281), (178, 287), (168, 287), (154, 286)), (173, 282), (153, 281))),
        ((165, 259), (181, 259), (182, 266), (176, 270), (168, 270)), 259, 9, (124, 148, 255),
        (Pose((2, -2), ((-20, 31), 42), ((13, 22), 24)),
         Pose((0, 1), ((-15, 23), 76), ((10, 32), -5)),
         Pose((1, -1), ((13, 24), 18), ((-22, 29), 46)))),
    'point': Man(
        (Piece(((413, 222), (423, 222), (429, 231), (431, 235), (425, 239), (419, 239), (411, 230)), (416, 226), (428, 237.5)),
         Piece(((426, 235), (432, 236), (433, 243), (438, 254), (431, 256), (424, 246), (423, 239)), (428, 237.5), (433.5, 254))),
        (Piece(((411, 223), (420, 226), (422, 239), (420, 242), (412, 242)), (415, 227), (417, 242)),
         Piece(((401, 238), (412, 238), (421, 241), (421, 248), (411, 247), (401, 247)), (417, 243), (400, 242))),
        ((410, 222), (424, 222), (425, 228), (419, 232), (411, 231)), 222, 7, (124, 148, 255),
        (Pose((1, -2), ((-19, 27), 46), ((12, 18), 20)),
         Pose((-1, 1), ((-12, 20), 80), ((9, 28), -5)),
         Pose((1, -1), ((11, 20), 26), ((-18, 26), 38)))),
}
# A boot, from the ankle, in the leader's pixels along his sole and down to it: those of the picture, whole at any slant.
BOOT = ((-3.8, -4), (4, -4), (4.6, 0), (8, 1.6), (10.3, 3.4), (10.6, 6), (-4.4, 6.2), (-4.8, 3))
VAMP = ((1, -1.6), (4.2, -1.6), (4.6, 0.6), (9.4, 3.2), (9.4, 4), (3.6, 3))  # its lit top
CUFF = ((-6, -2.9), (6, -2.9), (6, -1.8), (-6, -1.8))  # the dark line under the shin plate
DARK = (13, 13, 24)
SUN = {3: (165, 121, 84), 4: (205, 158, 115), 5: (226, 180, 134), 6: (188, 160, 140)}  # the rim, by the way an edge faces


def cut(pic, piece, figure, over):
    """The piece's colours and mask, enlarged, its rim and its dark line replaced by the armour just inside them, and so what
    the other leg hides of it (`over`)."""
    whole = poly(piece.outline)
    m = whole & figure
    warm = pic[..., 0].astype(int) > pic[..., 2].astype(int) - 4
    luma = pic @ np.array([0.3, 0.59, 0.11])
    pic = np.where(((pic[:, :, None] == RAMPS[3:5]).all(-1).any(-1) & ~deep(figure, 3))[..., None], RAMPS[2], pic)
    core = m & deep(figure, 1) & ~(warm & (luma > 45)) & ~over & ~(warm & ~deep(figure, 3))
    ys, xs = np.nonzero(whole)
    box = slice(ys.min() - 4, ys.max() + 5), slice(xs.min() - 4, xs.max() + 5)
    c = np.where(core, packed(pic), flooded(packed(pic), core & (luma > 24), spread(whole, 4)))[box]
    k = ((m | over) & whole & (deep(figure, 1) | over))[box].astype(int)
    for _ in range(UP):
        c, k = doubled(c), doubled(k)
    return c, k > 0, (box[1].start, box[0].start)


def shaded(pic):
    """The picture with our blue a step darker: the nearer thigh, for the farther one where the picture hides it."""
    out = pic.copy()
    for k in (1, 2, 3):
        out[(pic == RAMPS[k]).all(-1)] = RAMPS[k - 1]
    return out


def long(piece):
    return np.hypot(*(np.array(piece.b, float) - piece.a))


def joints(like, hip, ankle):
    """Hip, knee and ankle: the knee where the two bones, as long as those of `like`, meet, always in front."""
    a, b = long(like[0]), long(like[1])
    way = np.array(ankle, float) - hip
    d = min(np.hypot(*way), (a + b) * 0.985)
    way /= np.hypot(*way)
    ankle = hip + way * d
    u = (a * a - b * b + d * d) / (2 * d)
    v = np.sqrt(max(0, a * a - u * u))
    knee = hip + way * u + np.array([way[1], -way[0]]) * v
    return [tuple(hip), tuple(knee), tuple(ankle)]


def boot(c, on, ankle, sole, size):
    """Draws a boot with its sole at that slant."""
    t = np.radians(sole)
    turn = size * np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
    whole, vamp, cuff = (poly([tuple(p) for p in np.array(shape) @ turn + ankle]) for shape in (BOOT, VAMP, CUFF))
    c[whole] = packed(RAMPS[0])
    c[whole & vamp] = packed(RAMPS[1])
    c[whole & cuff] = packed(np.array(DARK))
    on |= whole


def limb(out, stocks, leg, at, sole, size, hips, waist, shine, behind=None):
    """Draws a leg with its joints there, its light and its line put back; `hips`: the colours and the mask of what it joins,
    under it, sharing its line; `behind`: the farther leg, which no sun edges it against. Returns the leg's mask."""
    c, on = np.zeros((H, W), int), np.zeros((H, W), bool)
    boot(c, on, at[2], sole, size)
    for stock, piece, a, b in reversed(list(zip(stocks, leg, at, at[1:]))):
        on = laid(c, on, stock, piece, a, b)
    if hips:
        c = np.where(on, c, hips[0])
        on |= hips[1]
    whole = deep(spread(on, 2), 2) | on  # the joints' notches closed, their spikes taken off
    whole &= spread(deep(whole, 1), 1)
    c = flooded(c, on, whole)
    y = np.mgrid[0:H, 0:W][0]
    line = spread(whole) & ~whole & (y > waist)
    out[whole] = opened(c)[whole]
    out[line] = DARK
    rim, way = whole & spread(~whole) & (y > waist + 1), facing(whole)
    if behind is not None:
        rim &= ~spread(behind, 1)
    for k, colour in SUN.items():
        out[rim & (way == k)] = colour
    if shine:
        out[rim & ((way == 7) | (way == 0))] = shine
    return whole


def moved(man, k):
    return man.poses[k - 1].move if k else (0, 0)


def stand(out, pic, sil, who, k, kick=0):
    """Lays the man on `out` in his pose k; `sil`: his silhouette; `kick`: how far his shot throws his shoulders back."""
    man = MEN[who]
    y = np.mgrid[0:H, 0:W][0]
    top = sil & (y <= man.waist)
    dx, dy = moved(man, k)
    if k:
        pose = man.poses[k - 1]
        half, none = np.array([round(dx / 2), dy]), np.zeros((H, W), bool)
        hidden = np.logical_or.reduce([poly(p.outline) for p in man.near[:2]])
        near, far = ([cut(pic, p, sil, over) for p in leg] for leg, over in ((man.near, none), (man.far, hidden)))
        thigh = man.far[0]
        edge = (pic[:, :, None] == RAMPS[3:5]).all(-1).any(-1) | (pic @ np.array([0.3, 0.59, 0.11]) > 90)
        plain = np.where(edge[..., None], RAMPS[1], pic)  # his hips without the light on their edges
        if who != 'lead':  # his farther thigh is all in shadow and half hidden: the nearer one's armour, a step darker
            thigh = man.near[0]
            far[0] = cut(shaded(pic), thigh, sil, none)
        root = np.array(man.far[0].a, float)
        # The feet stay on their ground whatever the body does.
        at = joints(man.near, root + half, root + (half[0], 0) + pose.far[0])
        size = long(man.near[1]) / long(MEN['lead'].near[1])
        behind = limb(out, far, (thigh, *man.far[1:]), at, pose.far[1], size, None, man.waist + dy, None)
        root = np.array(man.near[0].a, float)
        at = joints(man.near, root + half, root + (half[0], 0) + pose.near[0])
        c, m = (np.roll(v, (half[1], half[0]), (0, 1)) for v in (packed(plain), poly(man.hips) & deep(sil, 1)))
        limb(out, near, man.near, at, pose.near[1], size, (c, m), man.waist + dy, man.shine, behind)
    else:
        out[sil & ~top] = pic[sil & ~top]
    ys, xs = np.nonzero(top)
    lean = np.where(ys > man.waist - man.bow, round(dx / 2), dx)
    out[ys + dy, xs + lean - np.where(ys < man.waist - man.bow, kick, 0)] = pic[ys, xs]
