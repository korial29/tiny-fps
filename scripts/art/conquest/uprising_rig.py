"""The uprising's crowd (2026-12-24): the raised arms, each cut whole from the user's picture with what its hand holds, and the heads. An
arm bends at its joints: its rows slide with the shoulder, the elbow and the wrist, the ones between them share the way, and
the hand, its torch and its flame go whole. Nothing is redrawn, so every pixel is the user's own."""
from collections import namedtuple

import numpy as np

from .raid_given import H, W, poly, within
from .raid_plate import islands, spread
from .uprising_given import channels, lumas

# An arm: its outline; the box of its flame, taken by its colours (None: none); its joints' rows, top to bottom, the last its
# root, which stays; and in each pose after the picture's, how far each joint but the root goes (right, down) and how the
# flame licks. All above the first joint goes with it. `stick`: a straight stick runs between the first two joints, turned in one
# piece (the user, 2026-12-24: the red baton's bent): its painted axis there, given in the picture by its column at each joint.
Arm = namedtuple('Arm', 'outline flame joints poses')
Pose = namedtuple('Pose', 'by lick stick', defaults=(0, None))
ARMS = {
    # The armoured man's fist on the left, and the visored man's on the right: they pump, the elbow out.
    'pump': Arm(((353, 254), (363, 254), (363, 265), (365, 268), (366, 274), (366, 288), (365, 296), (361, 301), (351, 301), (352, 291), (356, 288),
                 (355, 266), (353, 264)), None, (265, 289, 301), (Pose(((0, 3), (2, 2))), Pose(((-1, 7), (3, 4))))),
    'tall': Arm(((738, 254), (747, 254), (747, 264), (745, 268), (745, 276), (745, 290), (747, 306), (740, 306), (737, 299), (735, 292), (732, 288),
                 (732, 280), (734, 272), (736, 265)), None, (265, 285, 306), (Pose(((0, 3), (-2, 1))), Pose(((1, 7), (-3, 3))))),
    'edge': Arm(((22, 259), (31, 259), (31, 267), (29, 269), (29, 280), (30, 290), (32, 298), (31, 312), (25, 312), (24, 300), (21, 292), (20, 283),
                 (21, 268), (22, 266)), None, (267, 288, 312), (Pose(((1, 2), (2, 1))), Pose(((-1, 6), (3, 3))))),
    # The torch held up under our banner: its last two poses are the first with the flame licking elsewhere.
    'sway': Arm(((535, 215), (540, 215), (541, 224), (544, 235), (545, 240), (546, 241), (545, 249), (546, 257), (542, 257), (538, 248), (538, 241),
                 (540, 239), (537, 228)), (526, 187, 548, 220), (217, 241, 250, 258),
                (Pose(((-3, 1), (-1, 0), (0, 0)), 1), Pose(((2, 2), (1, 1), (0, 1)), -1), Pose(((0, 0),) * 3, 2), Pose(((0, 0),) * 3, -2))),
    # The red baton beside it.
    'brand': Arm(((560, 221), (565, 219), (570, 224), (572, 230), (576, 238), (581, 246), (585, 251), (585, 255), (580, 255), (574, 243), (568, 233),
                  (561, 227)), None, (231, 250, 257), (Pose(((-3, 1), (0, 0))), Pose(((4, 0), (1, 1)), stick=(569.0, 580.5)))),
    # The torches of the middle rows, tipped from the hand.
    'back': Arm(((201, 247), (205, 247), (205, 260), (207, 262), (207, 266), (206, 272), (201, 272), (200, 263), (201, 260)), (195, 231, 208, 250),
                (249, 262, 267, 272), (Pose(((2, -1), (0, -1), (0, -1)), 1), Pose(((-3, 2), (-1, 2), (0, 2)), -1))),
    'under': Arm(((237, 251), (242, 251), (242, 266), (240, 270), (238, 277), (234, 279), (232, 276), (233, 270), (237, 266)), (229, 227, 249, 254),
                 (253, 268, 279), (Pose(((2, -1), (0, 0)), 1), Pose(((-3, 1), (-1, 0)), -1))),
    'deep': Arm(((488, 253), (492, 253), (492, 269), (495, 272), (495, 278), (488, 279), (487, 272), (488, 268)), (480, 233, 500, 256),
                (255, 271, 279), (Pose(((-2, 0), (0, 0)), 1), Pose(((3, 1), (1, 0)), -1))),
    'near': Arm(((661, 240), (664, 240), (664, 250), (666, 251), (666, 257), (669, 266), (671, 279), (664, 279), (663, 268), (657, 262), (657, 258),
                 (661, 255), (661, 250)), (656, 226, 669, 242), (241, 251, 257, 279),
                (Pose(((-2, -1), (-1, -1), (-1, -1)), 1), Pose(((3, 2), (1, 2), (0, 2)), -1))),
    'right': Arm(((804, 251), (808, 251), (808, 270), (804, 270)), (799, 231, 814, 255), (254, 268, 270),
                 (Pose(((-2, 0), (0, 0)), 1), Pose(((3, 1), (0, 0)), -1))),
}
# Heads: the box of each, let down or turned a pixel. The front row's breathe or look round, by themselves.
FRONT = {'cap': (135, 275, 151, 297), 'hood': (208, 276, 226, 298), 'goggles': (558, 276, 572, 295), 'mask': (777, 280, 794, 297)}
LOOKS = ((0, 0), (0, 1), (1, 0))
# The middle rows' bob in groups: each pose lets some of them down.
GROUPS = {
    'west': ((6, 267, 18, 282), (35, 256, 44, 266), (77, 255, 86, 265), (82, 266, 95, 281), (122, 255, 131, 266), (118, 268, 130, 281),
             (150, 257, 158, 266), (151, 269, 160, 283)),
    'middle': ((304, 267, 316, 283), (338, 254, 348, 266), (338, 268, 350, 278), (376, 268, 388, 280), (381, 255, 391, 267), (398, 254, 407, 267),
               (414, 255, 423, 266), (430, 254, 439, 266), (319, 267, 330, 279)),
    'east': ((670, 254, 679, 268), (684, 264, 695, 278), (701, 265, 712, 281), (718, 264, 729, 280), (708, 251, 719, 265), (763, 253, 772, 266),
             (777, 264, 789, 279), (820, 254, 830, 267), (832, 254, 842, 267), (816, 268, 828, 282)),
}
BOBS = ((), (0, 3, 6, 7), (1, 4, 6), (2, 3, 5, 8, 9))


def fire(pic, box):
    """The flame in the box, whole, its pale heart and the dark flecks in it too, without the sparks and the lit heads round it."""
    x0, y0, x1, y1 = box
    part = pic[y0:y1, x0:x1]
    r, _, b = channels(part)
    hot = (r > b + 85) & (lumas(part) > 118) | (r > b + 24) & (lumas(part) > 205)
    flame = max(islands(hot), key=np.sum)
    open_ = np.pad(~flame, 1, constant_values=True)
    out = np.zeros_like(open_)
    out[0, 0] = True
    while True:  # what the outside does not reach is inside
        grown = spread(out) & open_
        if (grown == out).all():
            break
        out = grown
    m = np.zeros((H, W), bool)
    m[y0:y1, x0:x1] = ~out[1:-1, 1:-1]
    return m


def silhouette(who, pic):
    arm = ARMS[who]
    m = poly(arm.outline)
    return m if arm.flame is None else m | fire(pic, arm.flame)


def raised(pic, who, k):
    """The arm in its pose k: its colours and its mask."""
    arm, m = ARMS[who], silhouette(who, pic)
    if not k:
        return pic, m
    pose = arm.poses[k - 1]
    y, x = np.arange(H), np.arange(W)
    by = np.array((*pose.by, (0, 0)), float)
    rows = np.array(arm.joints, float)
    down = np.interp(y, rows, by[:, 1])
    sy = np.clip(np.round(np.interp(y, y + down, y)).astype(int), 0, H - 1)  # the row each one shows
    sy[y >= rows[-1]] = y[y >= rows[-1]]
    right = np.interp(sy, rows, by[:, 0])
    if pose.stick:
        # Each row's painted middle goes to the turned axis: rounded once, not the axis and the bend each by itself.
        (top, foot), ends = rows[:2], np.array(pose.stick)
        on = (sy >= top) & (sy <= foot)
        turned = np.interp(y, (top + pose.by[0][1], foot + pose.by[1][1]), ends + [pose.by[0][0], pose.by[1][0]])
        painted = np.floor(np.interp(sy, rows[:2], ends) + 0.5)
        right = np.where(on, np.floor(turned + 0.5) - painted, right)
    if arm.flame:
        up = np.clip((rows[0] - 4 - sy) / (rows[0] - arm.flame[1]), 0, 1)  # its foot stays on the torch
        right = right + pose.lick * up * (1 + np.sin(sy * 0.55))
    sx = np.clip(x - np.round(right).astype(int)[:, None], 0, W - 1)
    return pic[sy[:, None], sx], m[sy[:, None], sx]


def oval(box):
    """The box, its corners cut."""
    x0, y0, x1, y1 = box
    y, x = np.mgrid[0:H, 0:W]
    return within(box) & (((x - (x0 + x1 - 1) / 2) / ((x1 - x0) / 2)) ** 4 + ((y - (y0 + y1 - 1) / 2) / ((y1 - y0) / 2)) ** 4 < 1.15)


def nodded(out, pic, who, k):
    """The heads of `who` in their pose k, written into `out`: a pixel of what stands behind closes in after each."""
    heads, (right, down) = ([FRONT[who]], LOOKS[k]) if who in FRONT else ([GROUPS[who][n] for n in BOBS[k] if n < len(GROUPS[who])], (0, 1))
    for box in heads:
        ys, xs = np.nonzero(oval(box))
        out[ys, xs] = pic[ys - down, xs - right]
    return out


def hidden(pic):
    """All that the arms leave bare when they move."""
    return np.logical_or.reduce([spread(silhouette(who, pic)) for who in ARMS])
