"""Solid modelling for the Krigare advisor's arms (adv_krigare_arm.py): rounded bones,
lapped plates and fists as distances in the war table's own space (x as in the picture, v towards
us, h up from the table, in pixels), seen from the table's view. The table is drawn 44 px deep; at
the Krigare's scale (his mask 130 px high) its strip is about 105 px, so depth is drawn at DEPTH of its size
and the eye looks down 25 degrees. One view for both arms, so they are one build."""
import numpy as np

from .realism import grid

DEPTH = 0.42
RISE = np.sqrt(1 - DEPTH ** 2)
EYE = np.array([0, RISE, DEPTH])  # towards the eye
EDGE_Y = 284.0  # where v 0, the table's far edge, is drawn on the Krigare's picture
S = 3  # samples a pixel each way

HIDE, PLATE, SKIN, GLOVE, STEEL = range(5)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def drawn(p, edge=EDGE_Y):
    """Where a point of the table's space falls on the picture, the table's far edge at `edge`."""
    return p[0], edge + DEPTH * p[1] - RISE * p[2]


def melt(a, b, k):
    """The union of two volumes, their meeting filled over about k pixels, as skin does."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def bone(P, a, b, ra, rb):
    """The distance to a round bone from a to b, its radius from ra to rb."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=-1) - (ra + (rb - ra) * t)


def chain(P, joints, radii, k=1.0):
    out = None
    for a, b, ra, rb in zip(joints, joints[1:], radii, radii[1:]):
        d = bone(P, a, b, ra, rb)
        out = d if out is None else melt(out, d, k)
    return out


class Frame:
    """A limb's frame: `at` a point, s along it, q across it, d out of its back."""

    def __init__(self, o, s, d):
        self.o, self.s = np.asarray(o, float), unit(s)
        d = np.asarray(d, float)
        self.d = unit(d - (d @ self.s) * self.s)
        self.q = np.cross(self.s, self.d)

    def flip(self):
        self.q = -self.q
        return self

    def at(self, s, q, d):
        return self.o + self.s * s + self.q * q + self.d * d

    def of(self, P):
        r = P - self.o
        return r @ self.s, r @ self.q, r @ self.d


class Bracer:
    """A forearm's lacquered guard: `laps` plates from the elbow to the wrist, each one's lower end
    standing proud of the next, the section a little flatter than wide."""

    def __init__(self, frame, start, end, ra, rb, laps=4, flat=0.92):
        self.f, self.start, self.end, self.ra, self.rb, self.laps, self.flat = frame, start, end, ra, rb, laps, flat

    def local(self, P):
        s, q, d = self.f.of(P)
        u = (s - self.start) / (self.end - self.start)
        k = np.clip(u, 0, 0.9999) * self.laps
        return u, k - np.floor(k), np.arctan2(q, d / self.flat)

    def __call__(self, P):
        s, q, d = self.f.of(P)
        u, lap, _ = self.local(P)
        uu = np.clip(u, 0, 1)
        r = self.ra + (self.rb - self.ra) * uu + 1.6 * np.sin(np.pi * np.clip(uu * 1.25, 0, 1))
        r = r + 2.4 * lap  # each plate flares to its lower edge, over the next one's top
        side = np.hypot(q, d / self.flat) - r
        ends = np.maximum(self.start - s, s - self.end)
        out = np.hypot(np.maximum(side + 1.2, 0), np.maximum(ends + 1.2, 0)) - 1.2
        return np.maximum(out, np.minimum(np.maximum(side, ends), 0)) * 0.85


class Fist:
    """A closed fist on frame `f` (s from the wrist to the knuckles, q towards the index, d out of
    the back of the hand), at `k` pixels a unit. The four fingers bend square at the knuckles,
    fold back on the palm and tuck their tips in; the thumb comes from the heel of the hand on the
    index's side and lies across the index's and the middle finger's folded segments."""
    #         knuckle          middle joint       last joint        tip             radii
    FINGERS = (((41, 16.5, 5), (43, 17.5, -18), (32, 16.0, -25), (24, 15, -14), (7.0, 7.0, 6.5, 5.4)),
               ((44, 5.5, 6.5), (46, 6.0, -19), (33.5, 5.5, -26.5), (25, 5, -15), (7.2, 7.2, 6.7, 5.6)),
               ((42.5, -5.5, 5.5), (44.5, -5.5, -18), (32.5, -5.0, -25.5), (24, -5, -14), (6.9, 6.9, 6.4, 5.4)),
               ((38, -15.5, 3), (39.5, -16, -16), (29.5, -14.5, -22.5), (22, -14, -12), (6.2, 6.2, 5.7, 4.8)))
    THUMB = ((7, 13, -6), (17, 22, -17), (28, 17.5, -31), (31, 4.5, -35))
    THUMB_R = (9.0, 7.2, 6.3, 5.2)

    def __init__(self, f, k):
        self.f, self.k = f, k

    def pt(self, p):
        return self.f.at(*(np.array(p, float) * self.k))

    def palm(self, P):
        k, out = self.k, None
        for (mcp, *_, r), q in zip(self.FINGERS, (8, 3, -3, -8)):
            d = bone(P, self.pt((0, q, 0)), self.pt((mcp[0] - 2, mcp[1], mcp[2] - 1)), 10 * k, (r[0] + 0.6) * k)
            out = d if out is None else melt(out, d, 5 * k)
        out = melt(out, bone(P, self.pt((8, -11, -7)), self.pt((22, -12, -9)), 9 * k, 7 * k), 5 * k)  # the heel
        return melt(out, bone(P, self.pt((10, 0, -5)), self.pt((30, 0, -8)), 10 * k, 9 * k), 5 * k)

    def finger(self, P, i):
        *j, r = self.FINGERS[i]
        return chain(P, [self.pt(p) for p in j], [a * self.k for a in r], 1.4 * self.k)

    def thumb(self, P):
        return chain(P, [self.pt(p) for p in self.THUMB], [a * self.k for a in self.THUMB_R], 2.0 * self.k)

    def cap(self, P, i, r=5.6):
        """The steel cap on knuckle i."""
        s, q, d = self.FINGERS[i][0]
        return bone(P, self.pt((s + 1.5, q, d + 2.2)), self.pt((s + 1.5, q, d + 2.2)), r * self.k, r * self.k)


def rays(box, edge=EDGE_Y):
    """The samples of a window of the picture (x0, y0, x1, y1), S a pixel each way, as points before
    the scene to march from along -EYE; and the samples' shape."""
    x0, y0, x1, y1 = box
    gy, gx = grid((y1 - y0) * S, (x1 - x0) * S)
    x, y = x0 + (gx + 0.5) / S - 0.5, y0 + (gy + 0.5) / S - 0.5
    return np.stack([x, DEPTH * (y - edge), -RISE * (y - edge)], -1).reshape(-1, 3) + EYE * 190, x.shape


def march(P, D, far, scene, steps=60):
    """How far each ray goes from P along D before it meets the scene, and whether it did."""
    t = np.zeros(len(P))
    live = np.arange(len(P))
    hit = np.zeros(len(P), bool)
    for _ in range(steps):
        if not len(live):
            break
        d = scene(P[live] + (D if D.ndim == 1 else D[live]) * t[live, None])
        on = d < 0.06
        hit[live[on]] = True
        t[live] += np.where(on, 0, np.maximum(d, 0.05) * 0.9)
        live = live[~on & (t[live] < far)]
    return t, hit


def clear(P, D, far, scene, soft=6.0, steps=26):
    """How much of the light along D reaches P: 1 clear, 0 blocked, a soft edge between."""
    t = np.full(len(P), 1.0)
    near = np.ones(len(P))
    for _ in range(steps):
        d = scene(P + D * t[:, None])
        near = np.minimum(near, np.clip(soft * d / t, 0, 1))
        t = np.minimum(t + np.clip(d, 0.8, 14), far)
    return near


def normal(P, scene, e=0.4):
    n = np.stack([scene(P + np.eye(3)[k] * e) - scene(P - np.eye(3)[k] * e) for k in range(3)], -1)
    return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)


def shrink(a):
    h, w = a.shape[:2]
    return a.reshape(h // S, S, w // S, S, -1).mean((1, 3))
