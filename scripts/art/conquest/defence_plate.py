"""The defence's clean plate (2026-12-24): the user's picture without what moves in it, the ground, the hills and the
sky rebuilt behind the two flags, their seven men, every flash, tracer and spark in the air. The fires, the
explosion's own blaze, the smoke, the flare and the scenery stay as painted. The rebuilding is the raid's
(raid_plate.rebuilt): patches of the picture's own pixels, so no colour is new."""
import numpy as np

from .defence_given import COLOURS, FLAG, FOES, boxes, channels, lumas
from .raid_given import H, W, poly, within
from .raid_plate import rebuilt, spread

# The tracers (from, to), how far their glow goes, and whose they are: the picture's lines run back to these muzzles.
TRAILS = {'left': ((319, 221), (393, 221), 6), 'middle': ((647, 225), (685, 224), 2), 'second': ((629, 252), (712, 232), 7),
          'third': ((574, 225), (641, 210), 4), 'fourth': ((725, 262), (802, 238), 5)}
# Those of nobody, seen on the still picture alone.
STRAY = (((343, 253), (432, 235), 7), ((599, 249), (684, 226), 5), ((425, 257), (464, 249), 6))
# The muzzle flashes: the centre and the reach of their glow, and the box of their dash or ray.
FLASHES = {'sixth': ((470, 199), 7, (455, 198, 464, 201)), 'fifth': ((590, 205), 13, (572, 204, 582, 207)),
           'third': ((678, 200), 12, (665, 199, 673, 202)), 'second': ((827, 203), 10, (813, 202, 822, 205)),
           'fourth': ((885, 212), 12, (864, 211, 876, 214)), 'middle': ((596, 228), 17, (610, 225, 643, 229)),
           'right': ((826, 219), 18, (840, 217, 861, 222))}
SPARKS = ((311, 226, 351, 264), (505, 206, 526, 226), (718, 206, 736, 222))
# Stakes and posts, never copied: a second one beside the first would show.
STAKES = ((610, 230, 625, 258), (693, 240, 706, 272), (815, 238, 895, 281), (880, 226, 893, 246), (75, 230, 135, 290), (344, 232, 352, 255),
          (416, 215, 426, 235), (640, 198, 668, 215))
PATCH = (636, 252, 696, 273)  # the pink light on the ground
HORIZON = 208  # the ground's first row
TONGUES = ((255, 5), (259, 12), (262, 6), (267, 19), (270, 11), (275, 25), (279, 14), (284, 21), (288, 9), (292, 14), (299, 4))  # its tops: column, height
BLAZE = (277, 234, 19, 17)  # the explosion's own fire: centre and radii
# What stands before the wave, never moved nor copied: our three and their rifles, the radio and the sandbags.
MEN = {'left': ((182, 281), (182, 262), (187, 259), (187, 251), (185, 249), (183, 231), (184, 224), (192, 218), (199, 218), (194, 211),
                (194, 204), (200, 196), (209, 195), (216, 198), (220, 204), (220, 218), (226, 217), (227, 213), (236, 213), (237, 218),
                (253, 218), (253, 226), (248, 227), (247, 233), (241, 238), (239, 246), (234, 250), (227, 249), (220, 243), (220, 253),
                (217, 258), (221, 261), (221, 272), (226, 286), (219, 292), (208, 284), (190, 283)),
       'middle': ((522, 283), (522, 267), (528, 264), (527, 258), (524, 247), (523, 232), (529, 226), (535, 225), (533, 219), (534, 212),
                  (541, 204), (550, 202), (557, 207), (559, 214), (558, 224), (566, 225), (566, 220), (575, 220), (575, 225), (589, 225),
                  (589, 232), (586, 239), (581, 242), (579, 251), (574, 257), (566, 255), (559, 250), (559, 258), (555, 262),
                  (559, 266), (559, 276), (563, 288), (560, 292), (548, 284)),
       'right': ((731, 284), (731, 262), (737, 258), (736, 250), (731, 243), (731, 224), (737, 218), (747, 213), (744, 210), (744, 200),
                 (752, 193), (763, 192), (768, 198), (769, 205), (769, 212), (768, 216), (781, 215), (783, 210), (798, 210), (798, 214), (817, 215),
                 (817, 222), (813, 225), (806, 226), (804, 231), (793, 235), (787, 239), (783, 243), (782, 248), (777, 249), (773, 245), (767, 246), (767, 254),
                 (766, 258), (769, 262), (769, 273), (775, 286), (764, 288), (748, 285), (736, 294))}


def along(line):
    (ax, ay), (bx, by), reach = line
    y, x = np.mgrid[0:H, 0:W]
    t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
    return np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= reach


def blazing(more=0):
    """The explosion's fire, or `more` pixels round it: a round foot, and tongues of uneven heights over it."""
    y, x = np.mgrid[0:H, 0:W]
    cx, cy, rx, ry = BLAZE
    across = np.clip(1 - ((x - cx) / (rx + more)) ** 2, 0, 1) ** 0.5
    tongue = np.interp(x + 0.12 * (y - cy), *zip(*TONGUES))
    return np.where(y > cy, (y - cy) < (ry - 4 + more) * across, (cy - y) < (tongue + more) * np.minimum(1, across * 1.5)) & (across > 0)


def rays(pic):
    """The left marine's flash, which lies over the explosion: its white star and its long ray."""
    star = poly(((255, 214), (262, 206), (267, 206), (266, 214), (274, 215), (276, 219), (297, 220), (297, 224), (276, 225), (270, 230),
                 (266, 238), (261, 232), (255, 229)))
    return star & (lumas(pic) > 118)


def flash(who, pic):
    if who == 'left':
        return spread(rays(pic))
    (cx, cy), r, dash = FLASHES[who]
    y, x = np.mgrid[0:H, 0:W]
    glow = np.hypot(x - cx, y - cy) <= r
    if who in ('second', 'right'):  # one over the other
        glow &= (y < 208) == (who == 'second')
    return glow | within(dash)


def standing():
    return np.logical_or.reduce([poly(m) for m in MEN.values()])


def sparks(pic):
    """What the explosion throws, and the two small bursts on the ground."""
    r, _g, b = channels(pic)
    near = within((232, 192, 314, 256)) & ~blazing() & (lumas(pic) > 104) & (r > b + 40)
    burst = boxes(SPARKS) & ((lumas(pic) > 84) | (b > r + 4))
    return spread(near | burst) & ~standing()


def unfurled(out, pic, cloth):
    """The sky behind our flag: only a few rows and columns of it ever show, so it is the sky next to the cloth's edge, moved by
    whole periods of its dither."""
    ys, xs = np.nonzero(cloth)
    for y, x in zip(ys, xs):
        column, row = np.nonzero(cloth[:, x])[0], np.nonzero(cloth[y])[0]
        up, down, side = y - column.min(), column.max() - y, x - row.min()
        step = 8 * (1 + min(up, down, side) // 8)
        if side < min(up, down):
            out[y, x] = pic[y, x - step]
        else:
            out[y, x] = pic[y - step if up < down else y + step, x]


def cloths():
    ours = spread(poly(FLAG), 2) & within((280, 0, 405, H))
    theirs = within((809, 156, 849, 191))
    return ours, theirs


def plate(pic, men):
    """The picture with nobody running, no cloth on the poles and nothing in the air. `men`: the runners' silhouettes."""
    front = standing()
    hole = np.logical_or.reduce([spread(m, 2) for m in men] + [flash(who, pic) for who in ('left', *FLASHES)] +
                                [along(t) for t in (*TRAILS.values(), *STRAY)] + [sparks(pic), within(PATCH)])
    pole = within((405, 70, 411, 281)) | within((806, 156, 810, 233))
    radio = within((598, 254, 634, 292))
    hole &= ~(front | pole | radio)
    out = pic.copy()
    out[234:248, 404:412] = pic[222:236, 404:412]  # a tracer's light on the pole
    ours, theirs = cloths()
    unfurled(out, pic, ours)
    y, x = np.mgrid[0:H, 0:W]
    # Behind their flag the sky on its right, then the strip of it the picture shows under the cloth, over the hill.
    sky = np.s_[150:188]
    out[sky] = rebuilt(out[sky], theirs[sky], ((x < 811) | (x > 884))[sky], reach=(70, 6), stray=0.3)
    ys, xs = np.nonzero(theirs & (y >= 188))
    out[ys, xs] = pic[190, xs]
    # The left flash is filled from the blaze round it alone, the rest from the hills or from the open ground, which meet
    # in one straight line.
    blaze = blazing(3)
    fire = boxes(((412, 180, 444, 210), (930, 186, 960, 222)))
    barred = spread(front, 2) | pole | radio | (y > 279) | ours | theirs | fire | boxes(STAKES)
    heart = spread((lumas(pic) > 190) | (lumas(pic) < 78), 2)  # nor a second heart in it, nor its stake
    out = rebuilt(out, hole & blaze, barred | ~blaze | heart, reach=(30, 24), stray=0.2)
    barred |= blaze | (lumas(pic) > 118)
    hole &= ~blaze
    far, near = np.s_[160:HORIZON], np.s_[HORIZON:290]
    out[far] = rebuilt(out[far], hole[far], (barred & ~(y < 196))[far] | (theirs | fire)[far], reach=(150, 2))
    out[near] = rebuilt(out[near], hole[near], barred[near])
    return out
