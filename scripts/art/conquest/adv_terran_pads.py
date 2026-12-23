"""The Terran advisor's shoulder plates, solids in the table's view like his arms. The first ones
(the user, 2026-12-21: whole, curved, at one height, no box) were pieces of a sphere seen face on:
"too round and turned too much to the front" (the user, 2026-12-23). Now one build for both, turned
with his torso: a plate over the top and the outside of the shoulder, its crest a low keel facing
outward and up, its rim bevelled, and two lames lapped under it down the upper arm. They lap
over the breastplate's ends (adv_terran_body.py), so arm and body join (2026-12-23). The joints are
level in space; on the picture the near shoulder (our right) comes lower and larger, the
perspective's due (the user, 2026-12-23, over the "one height" of 2026-12-21)."""
import numpy as np

from .adv_krigare_solid import Frame
from .adv_terran_body import ELBOWS, JOINTS
from .adv_terran_light import turned

# Each piece from the shoulder down, along the upper arm from the joint: where it starts and ends,
# its radius round the arm, how far round it reaches each way (radians).
PIECES = ((-44, 23, 42.0, 1.45), (11, 36, 39.5, 1.38), (24, 49, 37.0, 1.3))
THICK = 1.7  # half a plate's thickness
BEVEL = 6.0


class Pad:
    """One shoulder's plates on its upper arm, from the joint to the elbow; `side` -1 for his right,
    1 for his left. Their crest faces outward and up, whatever the arm does."""

    def __init__(self, joint, elbow, side):
        self.f = Frame(joint, elbow - joint, turned(side * 0.72, -0.1, 0.7))

    def local(self, P, i):
        """Along the arm, off the plate's middle surface, how far inside its rim."""
        s, q, d = self.f.of(P)
        s0, s1, R, reach = PIECES[i]
        back = np.minimum(s, 0) * 1.15  # the top one closes over the shoulder's end
        r = np.sqrt(q * q + d * d + back * back)
        ang = np.arctan2(np.abs(q), d)
        mid, half = (s0 + s1) / 2, (s1 - s0) / 2
        u = np.abs((s - mid) / half)
        e = (1 - (u ** 4 + np.abs(ang / reach) ** 4) ** 0.25) * np.minimum(half, 26)
        lap = np.clip((s - s0) / (s1 - s0), 0, 1)
        top = R + 2.0 * lap - 3.2 * np.minimum(ang, 1.2)  # flared to its lower edge; a low keel along the crest
        return s, r - top + 0.35 * np.clip(BEVEL - e, 0, BEVEL), e

    def piece(self, P, i):
        _, d, e = self.local(P, i)
        return np.maximum(np.abs(d) - THICK, -e) * 0.7


PADS = (Pad(JOINTS[0], ELBOWS[0], -1), Pad(JOINTS[1], ELBOWS[1], 1))
