"""How the Terran advisor's modelled solids (his arms, adv_terran_arm.py; his shoulder plates,
adv_terran_pads.py) are seen and lit. One frame: his torso is turned TURN to the globe, and all of
it is built in that turned frame (`turned`). One camera, the table's own: it looks down 25 degrees
as adv_krigare_solid.py's, from the distance at which the table's grid lines meet (adv_terran.table:
they spread 6 % from the far edge to the near one). Lit by the hologram on our left as a point
light, the dawn on the tops, the screens' cool on the far side."""
import numpy as np

from .adv_krigare_solid import DEPTH, EYE, RISE, S, clear, march, normal, shrink, unit
from .advisor_hd import H, W, noise
from .realism import grid, hexf

TOP = 300.0  # where the table's far edge is drawn (adv_terran.py)
# The turn of his torso (the user, 2026-12-23: he is turned slightly to the side, the arms and the
# shoulders must follow). The capture stood at 24 to 28 degrees; with level shoulders and both elbows
# on a table 105 px deep, 15 is what the reach allows (his decision too: never lift a joint).
TURN = np.radians(15)
FAR = 1780.0  # from the table's far edge to the eye, on the picture's middle line
MID = 480.0
CAMERA = np.array([MID, 0, 0]) + EYE * FAR
HOLO = np.array([388.0, 62.0, 94.0])  # the hologram's centre over its projector
PLATE = ('#03061c', '#0c1a66', '#1c32a8', '#3a5ad8', '#6a88ff', '#b8c8ff')
SUIT = ('#030408', '#0a0c14', '#171a26', '#262a3a', '#3a4054')
HOLO_LIGHT = np.array([0.45, 0.75, 1.0])
DAWN = np.array([1.0, 0.66, 0.38])
SCREEN = np.array([0.30, 0.42, 0.85])


def turned(out, front, up=0.0):
    """A way in his torso's frame (to his left, to his front, up) as one in the table's."""
    c, s = np.cos(TURN), np.sin(TURN)
    return np.array([out * c - front * s, out * s + front * c, up])


def sight(x, y):
    """The picture's points (x, y) in space, on the plane through the table's far edge, and the way
    the eye looks through each."""
    A = np.stack([x, DEPTH * (y - TOP), -RISE * (y - TOP)], -1).reshape(-1, 3)
    D = A - CAMERA
    return A, D / np.linalg.norm(D, axis=-1, keepdims=True)


def drawn(p):
    """Where a point of the table's space falls on the picture."""
    r = np.asarray(p, float) - (MID, 0, 0)
    k = FAR / (FAR - r @ EYE)
    return np.array([MID + r[0] * k, TOP + (DEPTH * r[1] - RISE * r[2]) * k])


def ground(x, y):
    """The table's points seen at (x, y)."""
    A, D = sight(x, y)
    return A - D * (A[:, 2] / D[:, 2])[:, None]


class View:
    """A window of the picture on a scene of solids: the points seen (Q), their normals (n), their
    light (s, before the material's own marks)."""

    def __init__(self, box, parts):
        x0, y0, x1, y1 = box
        gy, gx = grid((y1 - y0) * S, (x1 - x0) * S)
        self.shape = gx.shape
        P, D = sight(x0 + (gx + 0.5) / S - 0.5, y0 + (gy + 0.5) / S - 0.5)
        P = P - D * 220
        self.parts = parts
        t, hit = march(P, D, 480, self.scene, 130)
        hit &= ((P + D * t[:, None])[:, 2] > -1) | (y0 + gy.reshape(-1) / S < TOP - 0.5)  # under the table's top, not before it
        self.hit, self.eye = hit, -D[hit]
        Q = self.Q = (P + D * t[:, None])[hit]
        self.ds = self.dists(Q)
        self.which = self.ds.argmin(0)
        n = self.n = normal(Q, self.scene)
        ao = np.zeros(len(Q))
        for r, k in ((2, 0.4), (5, 0.35), (11, 0.25)):
            ao += k * np.clip(1 - np.minimum(self.scene(Q + n * r), Q[:, 2] + n[:, 2] * r) / r, 0, 1)
        L = HOLO - Q
        dist = np.linalg.norm(L, axis=-1)
        self.L = L = L / dist[:, None]
        self.att = np.exp(-dist / 420)
        holo = np.clip((n * L).sum(-1) + 0.1, 0, 1) / 1.1 * clear(Q + n * 1.2, L, 120, self.scene)
        self.dawn = np.clip(n @ unit((-0.1, -0.35, 0.95)), 0, 1) ** 3
        self.cool = np.clip(n @ unit((0.9, 0.1, 0.25)), 0, 1) ** 2
        self.s = 0.12 + 0.16 * np.clip(n @ unit((-0.2, 0.7, 0.7)), 0, 1) + 0.78 * holo * self.att - 0.2 * ao + 0.10 * self.dawn

    def dists(self, p):
        return np.stack([fn(p) for fn in self.parts])

    def scene(self, p):
        return self.dists(p).min(0)

    def gloss(self, col, soft):
        """The hologram's sheen, the dawn and the screens added to the colours, `soft` of each."""
        n, L = self.n, self.L
        refl = np.clip(((2 * (n * L).sum(-1, keepdims=True) * n - L) * self.eye).sum(-1), 0, 1)
        col += (0.22 * refl ** 14 * self.att)[:, None] * HOLO_LIGHT * soft
        col += (0.12 * self.dawn)[:, None] * DAWN * soft + (0.10 * self.cool)[:, None] * SCREEN * soft

    def image(self, col):
        """The colours of the points seen as the window's pixels, and their coverage."""
        img = np.zeros((len(self.hit), 3))
        img[self.hit] = col
        a = shrink(self.hit.reshape(self.shape).astype(float))
        return shrink(img.reshape(self.shape + (3,))) / np.maximum(a, 1e-3), a[..., 0]

    def mask(self, k):
        full = np.zeros(len(self.hit))
        full[self.hit] = k
        return shrink(full.reshape(self.shape))[..., 0] > 0.5


def lip(col, on, s):
    """A plate's rolled lip, pale where the light falls on it."""
    col[on] = col[on] * 0.55 + hexf('#a8b8ff') * (0.1 + 0.6 * np.clip(s[on], 0, 1))[:, None]


def worn(col, m, seed, on=None):
    """The plates' wear as on the traced armour round them (the user, 2026-12-21: not smooth
    plastic): a grain, scuffs, pale scratches; laid out over `m`, drawn where `on` is."""
    on = m if on is None else on & m
    col *= (1 + 0.08 * noise(H, W, 22, 1) * on)[..., None]
    rnd = np.random.default_rng(seed)
    ys, xs = np.nonzero(m)
    for i in rnd.choice(len(xs), len(xs) // 260, replace=False):
        for k in range(rnd.integers(1, 4)):
            p = ys[i], xs[i] + k
            if on[p]:
                col[p] = col[p] * 0.35 + hexf('#050a2a') * 0.4
    for i in rnd.choice(len(xs), len(xs) // 600, replace=False):
        ang = rnd.uniform(-0.6, 0.6) + (rnd.random() < 0.5) * np.pi / 2
        for k in range(rnd.integers(3, 7)):
            p = int(round(ys[i] + np.sin(ang) * k)), int(round(xs[i] + np.cos(ang) * k))
            if on[p]:
                col[p] = col[p] * 0.5 + hexf('#9ab0ff') * 0.4
