"""The uprising's two cloths (2026-12-24). Our banner, torn and burning, hangs from its bar and sways: whole rows of the user's own
cloth slide, nothing at the bar and the most at the shreds, which follow a little late; the emblem rides on it. The rebels'
brown rag flies from its pole: whole columns rise and fall, the more the farther from it. Bar and pole stand still. Pose 0 is the picture's."""
import numpy as np

from .raid_given import H, W, poly, within
from .raid_plate import spread
from .raid_rig import flooded, opened, packed
from .uprising_given import BANNER, lumas

WAVES = 6
BAR, HEM = 92, 222  # the banner's first and last rows
SWAY, LATE = 4.0, 0.7  # how far its hem goes, in blocks, and how late it follows, in radians
EATEN = (534, 188, 546, 203)  # where the torch's flame hides the end of its shreds
POLE = 632  # the rag's last free column
LIFT, LENGTH, FREE = 1.9, 38, 26  # its wave: height, length, and how far from the pole it is free
RAG = ((571, 148), (578, 147), (588, 146), (589, 143), (599, 143), (601, 146), (607, 148), (613, 148), (614, 147), (624, 147), (625, 146), (632, 146),
       (632, 192), (624, 191), (616, 191), (610, 190), (605, 188), (600, 185), (595, 182), (592, 180), (588, 178), (582, 176), (581, 173),
       (588, 173), (588, 169), (571, 169), (570, 163), (573, 161), (588, 161), (588, 156), (571, 156), (570, 151))


def wave(k, late, amp):
    """How far a point `late` radians behind is in the pose k, from where the picture has it; never quite even."""
    turn = 2 * np.pi * k / WAVES + 0.12 * np.sin(2.6 * k)
    return amp * (np.sin(turn - late) - np.sin(-late))


def cloth(who, pic, flame):
    """The cloth's packed colours and its mask, whole behind the `flame` that eats our banner."""
    if who == 'rag':
        return packed(pic), poly(RAG)
    r, b = pic[..., 0].astype(int), pic[..., 2].astype(int)
    y, _ = np.mgrid[0:H, 0:W]
    blue = poly(BANNER) & ((b - r > 60) | (lumas(pic) > 196) & (b > 200)) & ~flame
    eaten = flame & within(EATEN)
    # Its dark edge, the slits between its shreds and the sparks on it go with it.
    m = (spread(blue) | eaten) & (y >= BAR) & ~(flame & ~eaten)
    return flooded(packed(pic), blue, eaten), m


def flag(pic, who, k, flame):
    """The cloth in its pose k: its colours and its mask."""
    c, m = cloth(who, pic, flame)
    y, x = np.mgrid[0:H, 0:W]
    if who == 'rag':
        d = np.clip(POLE - x, 0, None)
        by = np.round(wave(k, 2 * np.pi * d / LENGTH, LIFT) * np.clip(d / FREE, 0, 1) ** 1.3).astype(int)
        sy, sx = np.clip(y + by, 0, H - 1), x
    else:
        u = np.clip((y - BAR) / (HEM - BAR), 0, 1)
        by = np.round(wave(k, LATE * u, SWAY) * u ** 1.4).astype(int)
        sy, sx = y, np.clip(x - by, 0, W - 1)
    return opened(c[sy, sx]), m[sy, sx]
