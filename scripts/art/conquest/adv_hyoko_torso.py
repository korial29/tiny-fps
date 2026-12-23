"""The Hyoko advisor's cuirass, standing collar and sash, as solids in the frame of her arms (the
user, 2026-12-23: "le plastron et le col a revoir, son bras droit passe un peu trop par dessus le
plastron et mauvaise perspective"). The breastplate and the collar were still the capture's, seen
from the front between limbs turned to the scroll. Now the trunk hangs from the shoulders' own line
and turns with it: the breastbone goes to the side she faces, the far half is foreshortened, the
sides wrap round the ribs.

- The cuirass keeps the clan's design: dark slate, quilted in lozenges laid on the volume, open in
  a V over the suit, the ice sign on her left breast. Its armholes are round the shoulders' joints
  and leave a band of the suit, so no arm lies on the plate.
- Its straps run quilted and piped from the collar over the shoulders, the sode tied to them by two
  ice cords a side, so collar, cuirass and sode are one armour (the user, 2026-12-23: "harmoniser les
  épaules avec le buste").
- The collar: one piece round the neck, both wings from the same measures, a finger thick, lined
  with the clan's ice, open in front over the V. Her neck and the cloth round her throat stand in it."""
import numpy as np

from .adv_hyoko_hand import melt
from .adv_hyoko_pads import turned
from .adv_krigare_solid import Frame, bone, unit

SHELL = 4.0  # the plate's height over the suit
# The sign as strokes on the unrolled chest (px to her left, px up, from its middle).
SIGN_AT = (28.5, -52.0)
SIGN = (((-13, 17), (13, 17), (11, 5), (7, 3)), ((-1, 17), (-4, 9), (-13, 2)), ((-10, 10), (-6, 6)),
        ((-14, -6), (-16, -13)), ((-7, -3), (-6, -13), (0, -17), (9, -16), (10, -11)), ((0, -2), (4, -7)), ((12, -3), (17, -10)))


class Torso:
    """s up the spine from the shoulders' line, q to her left, d to her front."""

    def __init__(self, right, left, joints):
        """`right` and `left` give the line she turns on, `joints` are the arms', on it."""
        self.joints = joints
        line = left - right
        self.half = np.linalg.norm(line) / 2
        up = unit(np.cross(unit(line), turned(0, 1)))
        up = up if up[2] > 0 else -up
        # The spine rights itself half of the shoulders' tilt; it leans a little to the scroll.
        self.f = Frame((right + left) / 2, unit(up + (0, 0, 1)) + turned(0, 0.06), turned(0, 1))
        if self.f.q @ turned(1, 0) < 0:
            self.f.flip()

    def sizes(self, s):
        k = np.clip((s + 140) / 90, 0, 1)
        k = k * k * (3 - 2 * k)
        return 55 + 12 * k, 34 + 5 * k  # 4 px more each side, to her head (the user, 2026-12-23: one last pass on the whole)

    def ribs(self, P, grow=0.0):
        s, q, d = self.f.of(P)
        a, b = self.sizes(s)
        b = b + 5 * np.exp(-((s + 52) / 24) ** 2) * (d > 0)
        over = np.clip(s + 6, 0, None) / (30 + grow)
        return (np.sqrt((q / (a + grow)) ** 2 + (d / (b + grow)) ** 2 + over ** 2) - 1) * 32

    def suit(self, P, grow=0.0):
        out = self.ribs(P, grow)
        for j in self.joints:
            out = melt(out, bone(P, self.f.at(12, 0, -4), j + (0, 0, 8), 20 + grow, 20 + grow), 12)
        return out

    def wrap(self, P):
        """A point's place on the unrolled chest: px from the breastbone, and up."""
        s, q, d = self.f.of(P)
        a, b = self.sizes(s)
        return np.arctan2(q / a, d / b) * 54, s

    def outline(self, P):
        """How far inside the cuirass's edge: the armholes, the V, the neck."""
        s, q, d = self.f.of(P)
        t = np.abs(q)
        arm = (np.hypot((t - self.half) / 37, np.minimum(s + 12, 0) / 50) - 1) * 34
        arm = arm + 11 * np.clip((s + 12) / 20, 0, 1)  # the straps widen over the shoulders
        neck = np.hypot(q + 3, d) - 38 + 2 * np.clip(-s - 4, 0, None)
        v = np.where(d > 0, (t - 0.27 * (s + 74)) * 0.965, 99.0)
        return np.minimum(np.minimum(arm, neck), v)

    def cuirass(self, P):
        e = self.outline(P)
        return np.maximum(self.suit(P, SHELL) + 0.4 * np.clip(3 - e, 0, 3), -e * 0.7) * 0.85

    def sash(self, P):
        s, q, d = self.f.of(P)
        side = (np.sqrt((q / 61) ** 2 + (d / 40.5) ** 2) - 1) * 36
        return np.maximum(side, np.abs(s + 166) - 32)

    RQ, RD, FLARE = 41.0, 34.0, 0.20

    def ring(self, P):
        """The collar's own measures: off its wall (out > 0), how far inside its edge, up its wall."""
        s, q, d = self.f.of(P)
        q = q + 5
        way = np.abs(np.arctan2(q / self.RQ, d / self.RD))  # 0 in front, pi behind
        x = np.clip((way - 0.34) / 1.25, 0, 1)
        rise = x * x * (3 - 2 * x)
        low, top = -6 + 18 * np.clip(way / 1.6, 0, 1), 6 + 40 * rise - 3 * np.clip(way - 2, 0, 2)
        grow = self.FLARE * (s - 10)
        wall = (np.hypot(q / (self.RQ + grow), d / (self.RD + grow)) - 1) * 36
        inside = np.minimum(np.minimum(top - s, s - low + 8), (way - 0.30) * 32)
        return wall, inside, d

    def collar(self, P):
        wall, inside, _ = self.ring(P)
        return np.maximum(np.abs(wall) - 1.6, -inside * 0.8) * 0.75

    def drape(self, P):
        """The suit's folds: hung from the collar to the breastbone in the V, along the shoulders outside."""
        s, q, d = self.f.of(P)
        t = np.abs(q + 2 * np.sin(s / 9))
        return 0.05 + 0.055 * np.sin((s - 0.9 * t) * 2 * np.pi / 14) * np.clip(1.2 - t / 60, 0, 1)

    def strap(self, q, d):
        """The point of the shoulder strap's top at q and d."""
        low, high = 0.0, 70.0
        for _ in range(24):
            s = (low + high) / 2
            low, high = (low, s) if self.suit(self.f.at(s, q, d)[None], SHELL)[0] > 0 else (s, high)
        return self.f.at(low + 1.2, q, d)

    def quilt(self, P):
        """The light of the quilted lozenges, the bound edge, and where the ice sign is."""
        w, s = self.wrap(P)
        e = self.outline(P)
        _, q, d = self.f.of(P)
        k = np.clip((s + 4) / 12, 0, 1)  # over the shoulder the lozenges follow the strap to the back
        x, y = w * (1 - k) + q * k, s + k * np.clip(24 - d, 0, None)
        a, b = (x * 1.15 + y) / 13.0, (x * 1.15 - y) / 13.0
        fa, fb = a - np.round(a), b - np.round(b)
        edge = 0.5 - np.maximum(np.abs(fa), np.abs(fb))
        ds = 0.15 * (fb * -0.9 + fa * 0.35) + 0.05 * np.clip(edge * 4, 0, 1) - 0.17 * (edge < 0.075)
        ds = np.where(e < 5.2, 0, ds)
        ds = ds + 0.17 * (e < 2.4) - 0.17 * ((e >= 4.0) & (e < 5.4))
        x, y = w - SIGN_AT[0], s - SIGN_AT[1]
        far = np.full(len(w), 99.0)
        for line in SIGN:
            for (x0, y0), (x1, y1) in zip(line, line[1:]):
                t = np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
                far = np.minimum(far, np.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0)))
        return ds, (far < 1.45) & (self.f.of(P)[2] > 0)
