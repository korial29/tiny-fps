"""The Terran advisor's two arms and his joined hands, modelled as solids in the war table's own
space (adv_krigare_solid.py) and painted over the trace: the user, 2026-12-23, wanted his arms and
hands reworked again. The first ones (2026-12-21) were heights over the picture: balloons for
forearms, tubes for cuffs and a brown lump for hands. The game's marine has mittens, so no capture
gives fingers.

- The pose is the user's of 2026-12-21: both forearms on the table, the hands joined in front of
  him, a calm officer leaning on it, well right of the globe. Elbows out at the table's far edge,
  the forearms coming in and towards us.
- One build for both arms, the same measures, on his head (112 px high, 95 wide): forearm
  134 px from the elbow to the wrist (1.2 heads), drawn about 113; 50 px thick by the elbow, 38 at
  the wrist; a fist 54 wide (0.57 head width) and 62 long with its knuckles (0.55 head).
- The shoulder plates are adv_terran_pads.py's; the arms come out from under them.
- The hands: his right fist (our left) lies on its little finger's side, its back to us, the
  thumb's side up; his left hand is laid over it, its back to us too, its four fingers bent round
  the fist and lying over its back, one knuckle row. No thumbs seen (the user, 2026-12-21: one
  stuck out of the hand, one bulged on top): both are on the far side, between the hands and his chest.
- Cobalt plates in laps like the rest of his armour, the black undersuit at the elbow's bend,
  black leather gloves lit enough to part the fingers (the user, 2026-12-21: not lavender grey),
  their cuffs coming out of the vambraces, matte: no bright band at the wrist (the user, 2026-12-21).
- Light: the hologram on our left, the dawn on the tops, the screens' cool on the far side."""
import numpy as np

from .adv_hyoko_hand import melt
from .adv_krigare_solid import DEPTH, EYE, RISE, Bracer, Fist, Frame, bone, chain, clear, drawn, march, normal, rays, shrink, unit
from .adv_terran_pads import DAWN, HOLO_LIGHT, PLATE, SCREEN, SUIT, pauldrons
from .advisor_hd import H, W, noise
from .dictator_hd import ramp
from .realism import blur, grid, hexf

TOP = 300.0  # where the table's far edge is drawn (adv_terran.py)
BOX = (490, 196, 900, 350)
HOLO = np.array([388.0, 62.0, 94.0])  # the hologram's centre over its projector
CLOTH, COBALT, GLOVE = range(3)
LEATHER = ('#060608', '#161318', '#251f24', '#3a3439', '#5a5358', '#8a8288')
RAMPS = {CLOTH: SUIT, COBALT: PLATE, GLOVE: LEATHER}
HAND = 1.2  # a hand's pixels a unit


class Cupped(Fist):
    """A hand laid over the other fist: the four fingers bend at the knuckles and lie over it."""
    FINGERS = (((41, 16.5, 5), (59, 17.0, -6), (68, 16.5, -19), (69, 16, -29), (6.9, 6.7, 6.1, 5.2)),
               ((44, 5.5, 6.5), (64, 5.8, -5), (74, 5.5, -19), (75, 5, -30), (7.1, 6.9, 6.3, 5.4)),
               ((42.5, -5.5, 5.5), (61.5, -5.5, -5), (71, -5.5, -18), (72, -5.5, -28), (6.8, 6.6, 6.0, 5.2)),
               ((38, -15.5, 3), (53, -16.3, -5), (61, -16.3, -15), (62, -16, -24), (6.1, 5.9, 5.4, 4.7)))


class Arm:
    """One arm: the shoulder, the elbow, the wrist, the hand's way; both backs turned up and to us."""

    def __init__(self, shoulder, elbow, wrist, point, back, right):
        self.sh, self.el, self.wr = (np.array(p, float) for p in (shoulder, elbow, wrist))
        self.n = np.linalg.norm(self.wr - self.el)
        self.fore = Frame(self.el, self.wr - self.el, back)
        self.up = Frame(self.sh, self.el - self.sh, (0, 0.5, 1))
        self.len = np.linalg.norm(self.el - self.sh)
        hf = Frame(self.wr, point, back)
        # q must run to the index, up: on a right hand s x d points to it, on a left one away from it.
        self.hand = Fist(hf, HAND) if right else Cupped(hf.flip(), HAND)
        self.vambrace = Bracer(self.fore, 19, self.n - 17, 24.5, 19.0, laps=3)
        self.brace = Bracer(self.up, 0, self.len - 22, 28.5, 25.5, laps=2)
        self.out = unit(unit(self.el - self.sh) - unit(self.wr - self.el))  # the way the bent elbow points

    def cloth(self, P):
        d = bone(P, self.sh, self.el, 25, 22)
        return melt(d, bone(P, self.el, self.fore.at(40, 0, 0), 22.5, 21), 6)

    def elbow(self, P):
        """The elbow's cop: a cap on the joint's point, open at the bend."""
        at = self.el + self.out * 1.5
        return np.maximum(bone(P, at, at, 25, 25), -13 - (P - self.el) @ self.out)

    def palm(self, P):
        """The glove's body, one skin with the wrist."""
        f, r = self.hand, self.fore.at(self.n - 14, 0, 0)
        wrist = melt(bone(P, r, f.pt((12, 5, -2)), 13, 11), bone(P, r, f.pt((12, -5, -2)), 13, 11), 6)
        return melt(f.palm(P), wrist, 7)

    def cuff(self, P):
        """The glove's cuff, close round the wrist, out of the vambrace: a rolled hem at its end."""
        f = self.fore
        d = bone(P, f.at(self.n - 26, 0, 0), f.at(self.n - 4, 0, 0), 18.5, 16.5)
        return np.maximum(d, (P - f.at(self.n - 3, 0, 0)) @ f.s)

    def parts(self):
        f = self.hand
        return [(CLOTH, self.cloth), (COBALT, self.brace), (COBALT, self.elbow), (COBALT, self.vambrace),
                (GLOVE, self.cuff), (GLOVE, self.palm)] + [(GLOVE, lambda P, i=i: f.finger(P, i)) for i in range(4)]


BACK = (0, 0.74, 0.67)
RIGHT = Arm((585, -110, 54), (531, -7, 23.5), (640, 71, 27), (1, 0.12, -0.06), BACK, True)
LEFT = Arm((800, -110, 54), (855, -7, 23.5), (746, 71, 27), (-0.92, 0.36, 0.13), BACK, False)
ARMS = (RIGHT, LEFT)
EACH = 10  # the parts of an arm


def shade():
    """Both arms seen from the table's view: their colours and coverage over BOX, the plates' mask,
    the gloves', and the scene for the shadows."""
    P, shape = rays(BOX, TOP)
    parts = [p for a in ARMS for p in a.parts()]

    def dists(p):
        return np.stack([fn(p) for _, fn in parts])

    def scene(p):
        return dists(p).min(0)

    t, hit = march(P, -EYE, 420, scene)
    hit &= (P - EYE * t[:, None])[:, 2] > -1
    Q = (P - EYE * t[:, None])[hit]
    ds = dists(Q)
    which = ds.argmin(0)
    mats = np.array([m for m, _ in parts])[which]
    n = normal(Q, scene)
    ao = np.zeros(len(Q))
    for r, k in ((2, 0.4), (5, 0.35), (11, 0.25)):
        ao += k * np.clip(1 - np.minimum(scene(Q + n * r), Q[:, 2] + n[:, 2] * r) / r, 0, 1)
    L = HOLO - Q
    dist = np.linalg.norm(L, axis=-1)
    L /= dist[:, None]
    att = np.exp(-dist / 420)
    holo = np.clip((n * L).sum(-1) + 0.1, 0, 1) / 1.1 * clear(Q + n * 1.2, L, 120, scene)
    s = 0.12 + 0.16 * np.clip(n @ unit((-0.2, 0.7, 0.7)), 0, 1) + 0.78 * holo * att - 0.2 * ao
    dawn = np.clip(n @ unit((-0.1, -0.35, 0.95)), 0, 1) ** 3
    cool = np.clip(n @ unit((0.9, 0.1, 0.25)), 0, 1) ** 2
    s += 0.10 * dawn
    glove = mats == GLOVE
    s[glove] = leather(s, Q, ds, which)[glove]
    lips = np.zeros(len(Q))
    for a, arm in enumerate(ARMS):  # the cops' rims at the bend, a rolled lip and its groove
        far = 13 + (Q - arm.el) @ arm.out
        on = which == a * EACH + 2
        lips[on & (far < 1.8)] = 1
        s[on & (far >= 1.8) & (far < 3.2)] -= 0.12
    for a, arm in enumerate(ARMS):
        for k, br in ((1, arm.brace), (3, arm.vambrace)):
            on = which == a * EACH + k
            u, lap, _ = br.local(Q)
            w = (br.end - br.start) / br.laps
            s[on & (lap < 2.6 / w) & (u > 0.05)] -= 0.22  # under the next plate's edge
            lips[on & (lap > 1 - 1.6 / w)] = 1
            s[on & (lap < 1 - 1.6 / w) & (lap > 1 - 3.0 / w)] -= 0.10  # the groove inside its lip
    col = np.zeros((len(Q), 3))
    for m, cols in RAMPS.items():
        k = mats == m
        col[k] = ramp(s[k], cols)
    on = lips > 0
    col[on] = col[on] * 0.55 + hexf('#a8b8ff') * (0.1 + 0.6 * np.clip(s[on], 0, 1))[:, None]
    soft = np.choose(mats, (0.2, 1.0, 0.25))[:, None]  # the plates shine, the suit and the leather hardly
    refl = np.clip((2 * (n * L).sum(-1, keepdims=True) * n - L) @ EYE, 0, 1)
    col += (0.22 * refl ** 14 * att)[:, None] * HOLO_LIGHT * soft
    col += (0.12 * dawn)[:, None] * DAWN * soft + (0.10 * cool)[:, None] * SCREEN * soft
    img = np.zeros((len(P), 3))
    img[hit] = col
    a = shrink(hit.reshape(shape).astype(float))
    img = shrink(img.reshape(shape + (3,))) / np.maximum(a, 1e-3)

    def mask(k):
        full = np.zeros(len(P))
        full[hit] = k
        return shrink(full.reshape(shape))[..., 0] > 0.5
    return img, a[..., 0], mask((mats == COBALT) & ~on), mask(glove), scene


def leather(s, Q, ds, which):
    """The gloves' own shading: a dark line between two fingers, a tendon to each knuckle, the
    knuckles and the fingers' middle joints catching the light."""
    s = s * 1.15 + 0.16
    s = np.where(which % EACH == 4, s - 0.1, s)  # the cuffs, darker
    for a, arm in enumerate(ARMS):
        own = which // EACH == a
        hand = ds[a * EACH + 5:(a + 1) * EACH]
        two = np.sort(hand, axis=0)
        s = s - 0.24 * np.clip(1 - (two[1] - two[0]) / 1.5, 0, 1) * own * (which % EACH > 5)
        hs, hq, hd = (v / HAND for v in arm.hand.f.of(Q))
        for i, ((ks, kq, kd), (ps, pq, pd), *_) in enumerate(arm.hand.FINGERS):
            way = kq * (0.45 + 0.55 * np.clip(hs / ks, 0, 1))
            along = np.clip((hs - 10) / 14, 0, 1) * np.clip((ks + 2 - hs) / 6, 0, 1) * (hd > -4) * own
            s = s + along * (0.04 * np.exp(-((hq - way) / 1.8) ** 2) - 0.08 * np.exp(-((hq - way + 5.5) / 2.0) ** 2))
            s = s + own * 0.30 * np.exp(-(((hs - ks) / 4) ** 2 + ((hq - kq) / 4) ** 2)) * (hd > -4)
            if arm is LEFT:
                s = s + own * 0.08 * np.exp(-(((hs - ps) / 3.5) ** 2 + ((hq - pq) / 3.5) ** 2 + ((hd - pd - 5) / 6) ** 2))
    return s


def on_table(c, scene, bare):
    """The arms' shadow on the table: dark where they touch, soft away from the globe."""
    x0, x1 = BOX[0] - 40, 960
    y, x = np.mgrid[int(TOP):344, x0:x1].astype(float)
    G = np.stack([x, (y - TOP) / DEPTH, 0 * x], -1).reshape(-1, 3)
    gap = scene(G)
    L = HOLO - G
    L /= np.linalg.norm(L, axis=-1, keepdims=True)
    k = 0.6 * np.clip(1 - gap / 8, 0, 1) ** 1.3
    k += 0.55 * (1 - clear(G, L, 140, scene, 4.0)) * np.clip(1 - gap / 40, 0, 1) ** 1.5
    win = (slice(int(TOP), 344), slice(x0, x1))
    c[win] *= 1 - (np.clip(k, 0, 0.85).reshape(x.shape) * bare[win])[..., None]


def worn(col, m):
    """The plates' wear, as on the pauldrons (adv_terran_pads.worn)."""
    col *= (1 + 0.08 * noise(H, W, 22, 1) * m)[..., None]
    rnd = np.random.default_rng(29)
    ys, xs = np.nonzero(m)
    for i in rnd.choice(len(xs), len(xs) // 260, replace=False):
        for k in range(rnd.integers(1, 4)):
            p = ys[i], xs[i] + k
            if m[p]:
                col[p] = col[p] * 0.35 + hexf('#050a2a') * 0.4
    for i in rnd.choice(len(xs), len(xs) // 600, replace=False):
        ang = rnd.uniform(-0.6, 0.6) + (rnd.random() < 0.5) * np.pi / 2
        for k in range(rnd.integers(3, 7)):
            p = int(round(ys[i] + np.sin(ang) * k)), int(round(xs[i] + np.cos(ang) * k))
            if m[p]:
                col[p] = col[p] * 0.5 + hexf('#9ab0ff') * 0.4


def arm(c, body, back):
    """The traced arms taken out (the room behind them again), the modelled ones put in under the
    shoulder plates, their shadow on the table. Returns the body's new mask and the gloves'."""
    y, x = grid(H, W)
    old = body & (((x < 563) & (y > 195)) | ((x > 800) & (y > 255)))
    c[old] = back[old]
    body, shell, plates = pauldrons(c, body & ~old, back)
    x0, y0, x1, y1 = BOX
    win = (slice(y0, y1), slice(x0, x1))
    img, a, cob, leath, scene = shade()
    full, col = np.zeros((H, W)), np.zeros((H, W, 3))
    full[win], col[win] = a, img
    cobalt, gloves = np.zeros((H, W), bool), np.zeros((H, W), bool)
    cobalt[win], gloves[win] = cob, leath
    m = (full > 0.5) & ~shell
    on_table(c, scene, ~m & ~shell)
    worn(col, cobalt & m)
    near = np.zeros((H, W))  # the shoulder plates' lower rims shade the arms under them
    for k in range(1, 9):
        near = np.maximum(near, np.roll(shell, k, 0) * (1 - k / 9))
    col *= (1 - 0.6 * near)[..., None]
    sh = blur(m.astype(float), 4) * (body & ~m & ~shell)  # the arms' shade on the chest behind them
    c *= (1 - 0.6 * np.clip(sh, 0, 1))[..., None]
    c[m] = col[m]
    c[shell] = plates[shell]
    return body | m | shell, gloves & m
