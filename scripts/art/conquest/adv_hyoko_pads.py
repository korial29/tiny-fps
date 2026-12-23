"""The Hyoko advisor's plates (adv_hyoko_arm.py): the sode on her shoulders and the splinted guards
of her kote, as solids on a limb's frame. The sode are flat, hardly curved panels of lames
hanging outside the arm and following it, not round caps turned to us (the user turned those down
on the Terran, 2026-12-23)."""
import numpy as np

TURN = np.radians(24)  # her torso's turn to the scroll, read on the breastplate's middle line


def turned(out, front, up=0.0):
    """A way in her torso's frame (to her left, to her front, up) as one in the table's space."""
    c, s = np.cos(TURN), np.sin(TURN)
    return np.array([out * c - front * s, out * s + front * c, up])


class Sode:
    """`N` lames from over the shoulder down the upper arm, each one's lower edge over the next."""
    # Sized to the chest, the top lame closed over the shoulder's round (the user, 2026-12-23:
    # "harmoniser les épaules avec le buste"; 68 px wide, 82 long and standing off it before).
    N, START, LAME = 5, -33.0, 16.0
    R, OFF = 56.0, 31.0  # the panel's curve, and how far inside the arm its middle lies
    HALF = 30.0
    THICK = 1.6

    def __init__(self, frame):
        self.f = frame

    def local(self, P):
        s, q, d = self.f.of(P)
        r = np.hypot(q, d + self.OFF)
        w = np.arctan2(q, d + self.OFF) * self.R
        # Over the joint the panel turns in round it: s goes on along the turn.
        h, back = r - self.OFF, np.minimum(s, 0)
        r = np.where(h > 0, np.hypot(h, back), h) + self.OFF
        s = np.where(s < 0, np.arctan2(back, np.maximum(h, 1e-3)) * (self.R - self.OFF), s)
        k = np.clip((s - self.START) / self.LAME, 0, self.N - 0.001)
        lap = k - np.floor(k)
        return s, w, r, k, lap

    def __call__(self, P):
        s, w, r, k, lap = self.local(P)
        half = self.HALF + 0.5 * np.floor(k) - 3 * np.clip(1 - k, 0, 1)
        face = np.abs(r - self.R - 2.6 * lap - 0.5 * np.floor(k)) - self.THICK
        end = self.START + self.N * self.LAME
        rim = np.maximum(np.abs(w) - half, np.maximum(self.START - s, s - end))
        return np.maximum(face, rim) * 0.6

    def top(self, w, turn):
        """The point of the top lame at w across it, `turn` radians over the shoulder."""
        h = self.R - self.OFF + 4.0
        return self.f.at(-h * np.sin(turn), w, h * np.cos(turn))

    def marks(self, P):
        """The light its laps add, and where the cords show: two pairs of them over each joint."""
        s, w, r, k, lap = self.local(P)
        px = lap * self.LAME
        first = k < 1
        a, b = (w * 1.15 + s) / 13.0, (w * 1.15 - s) / 13.0  # the top one is quilted as the cuirass
        cell = 0.5 - np.maximum(np.abs(a - np.round(a)), np.abs(b - np.round(b)))
        side = self.HALF + 0.5 * np.floor(k) - 3 * np.clip(1 - k, 0, 1) - np.abs(w)
        rim = np.minimum(side, s - self.START)
        ds = -0.20 * ((px < 2.4) & ~first) + 0.15 * (px > self.LAME - 1.7) - 0.07 * ((px <= self.LAME - 1.7) & (px > self.LAME - 3.2))
        ds = ds + first * (px < self.LAME - 3.2) * (0.13 * (b - np.round(b)) * -0.9 - 0.15 * (cell < 0.075)) * (rim > 4)
        ds = ds + 0.17 * (rim < 2.2) - 0.14 * ((rim >= 2.8) & (rim < 4.0))  # piped as the cuirass is
        cord = np.zeros(len(s), bool)
        for c in (-13, 13):
            for e in (-2.6, 2.6):
                cord |= np.abs(w - c - e) < 1.25
        cord &= (px > 5) & (px < self.LAME - 1.7) & ~first
        return ds, cord


class Guard:
    """A guard of long splints round a limb from `start` to `end`, `n` of them round it, `ra` to `rb`."""

    def __init__(self, frame, start, end, ra, rb, n, reach, belly=0.0, flat=1.0):
        self.f, self.start, self.end, self.ra, self.rb = frame, start, end, ra, rb
        self.n, self.reach, self.belly, self.flat = n, reach, belly, flat

    def local(self, P):
        s, q, d = self.f.of(P)
        u = (s - self.start) / (self.end - self.start)
        ang = np.arctan2(q, d / self.flat)
        cell = ang / (2 * np.pi) * self.n
        return s, u, ang, np.abs(cell - np.round(cell)) * 2, np.hypot(q, d / self.flat)  # 0 on a splint's middle, 1 between two

    def __call__(self, P):
        s, u, ang, cell, r = self.local(P)
        uu = np.clip(u, 0, 1)
        top = self.ra + (self.rb - self.ra) * uu + self.belly * np.sin(np.pi * np.clip(uu * 1.5, 0, 1)) + 1.5
        top = top - 1.6 * np.clip((cell - 0.7) / 0.3, 0, 1)
        out = np.maximum(r - top, np.maximum(self.start - s, s - self.end))
        return np.maximum(out, (np.abs(ang) - self.reach) * r) * 0.75

    def marks(self, P):
        s, u, ang, cell, _ = self.local(P)
        a, b = s - self.start, self.end - s
        rim = (a < 2.2) | (b < 2.2)
        ds = 0.15 * rim - 0.12 * ((a >= 2.2) & (a < 3.6) | (b >= 2.2) & (b < 3.6)) - 0.20 * (cell > 0.84) * ~rim
        ds = ds + 0.05 * (cell < 0.4)
        cord = np.zeros(len(s), bool)
        for k in (0.3, 0.72):
            cord |= np.abs(s - self.start - k * (self.end - self.start)) < 1.5
        return ds, cord & (cell < 0.84)
