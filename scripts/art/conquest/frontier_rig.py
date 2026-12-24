"""The frontier's four watchers in motion (2026-12-24): a calm watch, their rifles turning slowly and a breath now and then,
nothing below their belts. They are 28 and 85 blocks tall and their outline one block wide: turned as a cut-out, it tore. So a
pose only slides whole columns and whole rows of the user's own drawing by whole blocks: a rifle that tips is
its columns let down one after the other from the shoulder to the muzzle, and each line stays closed."""
from collections import namedtuple

import numpy as np

from .frontier_given import H, W, lumas, poly
from .raid_plate import spread
from .raid_rig import flooded, opened, packed

# A watcher. `outline`: him above `belt`, the first row that never moves; `arms`: the outline of what turns with his rifle (what
# lies left or right of `shoulder`, the column it turns about, the way he faces, `way`); `head`: his helmet's;
# `ribs`: the row his chest rises from when he breathes; `poses`: after the picture's own.
Watcher = namedtuple('Watcher', 'outline arms head shoulder way belt ribs poses')
# A pose: the columns from which his rifle goes one block further, from his shoulder out, each between two of its parts (a step in the
# scope broke it), and which way (`tip`: 1 down, -1 up), how far his head goes (right, down), how far his chest rises, and how
# far his shoulders turn (blocks to the right, above `ribs`).
Pose = namedtuple('Pose', 'steps tip head rise turn', defaults=((), 1, (0, 0), 0, 0))

WATCHERS = {
    'west': Watcher(
        ((328, 120), (330, 120), (331, 121), (331, 123), (332, 124), (334, 125), (335, 127), (335, 128), (334, 129), (334, 130), (333, 131), (332, 132),
         (334, 133), (334, 134), (326, 134), (327, 132), (325, 131), (323, 131), (323, 129), (322, 128), (321, 127), (318, 126), (317, 125),
         (318, 124), (326, 124), (327, 123), (327, 121)),
        ((317, 123), (326, 123), (328, 125), (330, 127), (330, 130), (326, 131), (323, 132), (321, 128), (317, 127)),
        ((327, 119), (331, 119), (332, 123), (327, 123)), 330, -1, 135, 132,
        (Pose((326, 321), turn=-1), Pose((326, 320), -1))),
    'east': Watcher(
        ((561, 123), (563, 123), (564, 124), (564, 127), (566, 128), (567, 129), (568, 130), (568, 133), (567, 134), (567, 136), (561, 136),
         (561, 135), (560, 134), (556, 134), (554, 133), (552, 132), (550, 131), (547, 130), (547, 129), (549, 128), (555, 128),
         (555, 127), (556, 127), (557, 128), (560, 128), (560, 126), (559, 126), (559, 125), (560, 124)),
        ((546, 126), (558, 126), (560, 129), (563, 130), (563, 134), (556, 135), (550, 133), (546, 131)),
        ((559, 122), (564, 122), (564, 127), (559, 128)), 563, -1, 137, 133,
        (Pose((557, 551)), Pose((557, 550), -1, turn=1))),
    'scout': Watcher(
        ((96, 89), (101, 89), (103, 91), (105, 92), (105, 95), (104, 96), (104, 98), (107, 98), (107, 97), (108, 96), (113, 96), (115, 98),
         (122, 98), (122, 97), (123, 97), (124, 99), (127, 99), (128, 100), (128, 101), (126, 101), (124, 104), (120, 105), (118, 107),
         (117, 109), (117, 114), (115, 117), (111, 117), (109, 115), (107, 114), (106, 118), (105, 119), (105, 122), (90, 122),
         (90, 119), (88, 117), (88, 115), (87, 114), (87, 112), (84, 109), (83, 108), (83, 104), (84, 102), (86, 100), (88, 99),
         (93, 98), (92, 97), (92, 93), (93, 92), (95, 90)),
        ((93, 101), (104, 99), (107, 95), (130, 95), (130, 102), (119, 109), (118, 118), (110, 118), (107, 110), (100, 110), (92, 112),
         (90, 108), (93, 105)),
        ((92, 88), (106, 88), (106, 96), (103, 100), (95, 100), (91, 97)), 92, 1, 123, 118,
        (Pose((106, 121)), Pose((99, 106, 121), head=(0, 1)), Pose(rise=1))),
    'second': Watcher(
        ((140, 101), (145, 101), (148, 103), (149, 105), (150, 106), (150, 107), (149, 108), (149, 114), (153, 114), (154, 113), (156, 111),
         (163, 111), (164, 113), (175, 114), (175, 113), (176, 113), (177, 115), (181, 115), (182, 116), (182, 117), (177, 118),
         (176, 120), (170, 121), (168, 123), (164, 124), (161, 126), (158, 128), (157, 129), (155, 130), (152, 130), (150, 129), (146, 130),
         (143, 133), (130, 133), (130, 130), (129, 128), (127, 124), (127, 119), (128, 117), (129, 114), (130, 113), (132, 111), (137, 111),
         (136, 108), (136, 106), (137, 104), (139, 102)),
        ((143, 115), (152, 115), (155, 110), (184, 110), (184, 119), (165, 126), (156, 131), (150, 130), (147, 128), (142, 129), (139, 123), (143, 121)),
        ((135, 100), (151, 100), (151, 114), (141, 114), (136, 110)), 139, 1, 134, 129,
        (Pose((152, 171), -1), Pose((144, 152, 171), -1), Pose(rise=1))),
}


def silhouette(who, pic):
    """The watcher above his belt; the ground and the sky his outline's corners take in are left out."""
    m = poly(WATCHERS[who].outline)
    if WATCHERS[who].way > 0:
        r, b = pic[..., 0].astype(int), pic[..., 2].astype(int)
        open_ = (r - b > 14) & (lumas(pic) > 88)
        for _ in range(3):
            m = m & ~(open_ & spread(~m))
    return m


def slid(c, m, down=None, right=None):
    """A layer (packed colours and mask) with each column let `down` or each row moved `right`, by whole blocks."""
    ys, xs = np.nonzero(m)
    to = ys + (down[xs] if down is not None else 0), xs + (right[ys] if right is not None else 0)
    out, on = np.zeros_like(c), np.zeros_like(m)
    out[to], on[to] = c[ys, xs], True
    return out, on


def stand(pic, who, k):
    """The watcher in his pose k: his colours and his mask. Pose 0 is the picture's."""
    man, c, whole = WATCHERS[who], packed(pic), silhouette(who, pic)
    if not k:
        return pic, whole
    pose = man.poses[k - 1]
    x, y = np.arange(W), np.arange(H)
    arms = whole & poly(man.arms)
    head = whole & poly(man.head) & ~arms
    chest = whole & ~arms & ~head
    # What his arms and his chin hid of his chest: its own dark.
    reach = (x - man.shoulder) * man.way
    hidden = (arms | head) & spread(chest, 3) & (reach < (17 if man.way > 0 else 4))
    layers = [(flooded(c, chest & (lumas(pic) < 60), chest | hidden), hidden), (c, chest)]
    dx, dy = pose.head
    layers.append(slid(c, head, np.full(W, dy), np.full(H, dx)))
    layers.append(slid(c, arms, pose.tip * sum((((x - at) * man.way >= 0).astype(int) for at in pose.steps), np.zeros(W, int))))
    out, on = np.zeros((H, W), int), np.zeros((H, W), bool)
    for colours, m in layers:
        out[m] = colours[m]
        on |= m
    turn = np.where(y < man.ribs, pose.turn, 0)
    out, on = slid(out, on, None, turn)
    if pose.rise:  # all above his ribs, the row there twice
        up = np.minimum(y + pose.rise, H - 1)
        up = np.where(y <= man.ribs, np.minimum(up, man.ribs), y)
        out, on = out[up], on[up]
    return opened(out), on
