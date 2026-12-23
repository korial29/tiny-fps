"""The Terran advisor's posture and his torso as solids, in the frame of his shoulders and arms
(adv_terran_light.turned). The capture's chest was seen from the front, at his own height, while
the modelled arms were turned and seen from above: a black void opened by the near arm and the far
shoulder stood up as if put out (the user, 2026-12-23: the body must hold together). So the
capture keeps only his head and neck, and the rest is built once, in one frame, under one camera.

- The posture: both shoulders at one height and as far from the neck, the projection alone sets
  the far one higher; both upper arms down, out and a little forward at one angle; both elbows on
  the table; the trunk leaning to it.
- The armour keeps the capture's design: the upper plate a crescent short of the shoulder
  plates, the undersuit's black band, the lower plate with its two crests, its badge and its marks (`marks`,
  taken from the capture); the lower one wraps round the ribs to the armpits."""
import numpy as np

from .adv_hyoko_hand import melt
from .adv_krigare_solid import Frame, bone
from .adv_terran_light import drawn, turned

# The middle between the shoulders' joints, on their line; the joints 104 px each way (a shoulder's
# width of about two heads' width with the plates).
CHEST = np.array([690.0, -38.0, 77.0])
JOINTS = tuple(CHEST + turned(side * 104, 0) for side in (-1, 1))
# The elbows on the table, their middle ahead of the shoulders'; the wrists from that middle.
MIDDLE = CHEST * (1, 1, 0) + turned(0, 84)
ELBOWS = tuple(MIDDLE + turned(side * 170, 0, 23.5) for side in (-1, 1))
WRISTS = tuple(MIDDLE + turned(side * 45, 48.5, 25) for side in (-1, 1))
LEAN = 0.32  # the trunk's lean to the table, forward for one up
SHELL = 3.0  # a plate's height over the suit
# How far the upper plate goes each side of the breastbone, and its ends' round corners: it stops
# short of the shoulder plates, a band of the undersuit between (the user, 2026-12-23: "shorten the
# blue piece near the neck on the sides, it touches the shoulder plates too much"; it went to 99).
REACH = 78.0
CORNER = 8.0


class Trunk:
    """The trunk: s up its axis (0 at the shoulders' line), q to his left, d to his front."""

    def __init__(self, reach=REACH, corner=CORNER):
        self.reach, self.corner = reach, corner
        up = turned(0, LEAN, 1)
        self.f = Frame(CHEST, up, turned(0, 1))
        if self.f.q @ turned(1, 0) < 0:
            self.f.flip()

    def ribs(self, P, grow=0.0):
        """The distance to the ribcage and the belly, an oval drawn in to the waist and closed over
        at the shoulders; `grow` px larger."""
        s, q, d = self.f.of(P)
        chest = np.clip((s + 95) / 75, 0, 1)
        chest = chest * chest * (3 - 2 * chest)
        a, b = 62 + 24 * chest + grow, 32 + 9 * chest + grow
        b = b + 5 * np.exp(-((s + 28) / 20) ** 2) * (d > 0)  # the chest's swell
        over = np.clip((s - 4) / (52 + grow), 0, None)
        k = np.sqrt((q / a) ** 2 + (d / b) ** 2 + over ** 2)
        return (k - 1) * 34 * 0.8

    def suit(self, P, grow=0.0):
        """The undersuit: the ribs, the shoulders' slope to the neck, the collar."""
        return melt(self.yoke(P, grow), self.collar(P, grow), 5)

    def yoke(self, P, grow=0.0):
        out = self.ribs(P, grow)
        for j, side in zip(JOINTS, (-1, 1)):
            out = melt(out, bone(P, self.f.at(36, side * 20, -6), j + (0, 0, 5), 20 + grow, 25 + grow), 12)
        return out

    def collar(self, P, grow=0.0):
        return np.maximum(bone(P, self.f.at(34, 0, 0), self.f.at(60, 0, 3), 42 + grow, 36.5 + grow), self.f.of(P)[0] - 55)

    def wrap(self, P):
        """Where a point of the ribs is on the unrolled chest: across it (px from the breastbone) and up."""
        s, q, d = self.f.of(P)
        return np.arctan2(q / 84, d / 42) * 66, s

    def upper(self, P):
        """How far inside the upper plate's outline: under the collar, over the band, out towards the shoulder plates."""
        s, q, d = self.f.of(P)
        t = np.abs(q)
        top = 47 - 0.33 * np.clip(t - 28, 0, None)
        low = -5 + 17 * np.clip((t - 14) / 66, 0, 1) ** 1.4
        e, end, r = np.minimum(top - s, s - low), np.minimum(d + 12, self.reach - t) * 0.8, self.corner
        if not r:
            return np.minimum(e, end)
        # An end's corners, an arc of r where both edges are near.
        arc = r - np.hypot(np.clip(r - e, 0, None), np.clip(r - end, 0, None))
        return np.where((e < r) & (end < r), arc, np.minimum(e, end))

    def lower(self, P):
        """The same for the lower plate: a crest under each breast, a dip between, the flanks."""
        w, s = self.wrap(P)
        t = np.abs(w)
        top = -17 + 12 * np.exp(-((t - 44) / 20) ** 2) + 8 * np.clip((t - 62) / 40, 0, 1)
        return np.minimum((top - s) * 0.8, (142 - t) * 0.8)

    def plate(self, P, outline, over):
        e = outline(P)
        return np.maximum(over(P, SHELL) + 0.35 * np.clip(3 - e, 0, 3), -e * 0.8)

    def parts(self):
        return [self.suit, lambda P: self.plate(P, self.upper, self.suit), lambda P: self.plate(P, self.lower, self.ribs)]


TRUNK = Trunk()
WHOLE = Trunk(99, 0)  # with the upper plate as it was, to the shoulder plates: where its wear was laid
# The capture's marks on the breastplate: their window on it, and where their middle goes on the
# trunk (up, to his left).
MARKS = (((672, 255, 694, 267), (-37, 22)), ((616, 244, 641, 258), (-27, -34)), ((643, 243, 668, 256), (-28, -6)),
         ((696, 252, 707, 260), (-30, 44)), ((656, 275, 672, 292), (-52, 4)), ((708, 262, 722, 276), (-44, 52)))


def marks(col, was, m):
    """The badge, the vents and the wear of the capture's breastplate, as the light they take from
    the plate or give, set on the modelled one (`m` its pixels)."""
    for (x0, y0, x1, y1), (s, q) in MARKS:
        patch = was[y0:y1, x0:x1]
        plain = np.median(patch.reshape(-1, 3), axis=0)
        on = np.abs(patch - plain).sum(-1) > 0.16
        px, py = drawn(TRUNK.f.at(s, q, 41 * np.sqrt(max(0.05, 1 - (q / 86) ** 2)) + SHELL))
        ox, oy = int(round(px - (x1 - x0) / 2)), int(round(py - (y1 - y0) / 2))
        win = (slice(oy, oy + y1 - y0), slice(ox, ox + x1 - x0))
        on &= m[win]
        col[win][on] = patch[on]
