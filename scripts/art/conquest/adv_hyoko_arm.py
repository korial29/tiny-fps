"""The Hyoko advisor's two armoured arms, modelled as solids and painted over the trace (the user,
2026-12-23: "revoir l'image du mentor des Ninja, son visage, armure bras"). The traced arms were flat
black cloth without an elbow, in cuffs far wider than her wrists, one shoulder bare and the other
under a shapeless flap.

- One frame for both: her torso's own turn (TURN, to the scroll), the scroll's view of her
  bare hand (adv_hyoko_hand.py: x as in the picture, v towards us, h up from the table), so the
  forearm runs into the wrist the user approved on 2026-12-21, which does not move.
- One build for both arms, on her head (115 px high): upper arms 172 and 167 px (1.5 heads), forearms 136
  (1.18), slender: 44 px thick in the sleeve, the forearm guard 43 px tapering to 29 at the wrist.
- Japanese armour, the clan's slate lacquer: sode of laced lames hanging on the outside of
  each shoulder along its arm (adv_hyoko_pads.py), kote below: a quilted sleeve with splints on
  the upper arm, a small plate on the elbow, a guard of long splints closed on the wrist. The ice
  is in the cords only.
- The reaching arm: elbow over the table, low and on our side. The other arm hangs
  relaxed at her side, its hand under the frame (the user, 2026-12-23).
- Light: the candle low on our left, the moon's cool on the right, a dim fill from the front.
- The shoulders' joints are at the ends of her torso's line, outside the chest (adv_hyoko_torso.py; the
  user, 2026-12-23: the right arm lay too much over the breastplate); the reaching arm goes out and
  forward from there, the suit showing in the armhole."""
import numpy as np

from .adv_hyoko_hand import DEPTH, EYE, GROUND_Y, RISE, melt
from .adv_hyoko_pads import Guard, Sode, turned
from .adv_hyoko_torso import Torso
from .adv_krigare_solid import Frame, bone, clear, march, normal, unit
from .advisor_hd import H, W
from .dictator_hd import ramp
from .realism import blur, edge, grid

S = 3  # samples a pixel each way
BOX = (496, 112, 890, 360)
CLOTH, LACQUER, SASH, LINING = range(4)
SLEEVE = ('#040509', '#0b111b', '#18222f', '#2a3a4c', '#4a6078')
SLATE = ('#05070d', '#0f1826', '#22364a', '#3e6078', '#6f9ab0', '#a8ccd8')
OBI = ('#05070c', '#0e1826', '#1c2f42', '#31506a', '#5a86a0')
CORD = ('#0a2a38', '#0a4f60', '#1a8ca4', '#6fd0e0')
KEY = np.array([330.0, 250.0, 70.0])  # the candle, brought to our side so it rakes the plates' fronts
WARM = np.array([1.0, 0.72, 0.42])
MOON = np.array([0.42, 0.72, 0.92])


def at(x, y, v):
    """The point drawn at (x, y), v towards us from the roller."""
    return np.array([x, v, (GROUND_Y + DEPTH * v - y) / RISE])


class Arm:
    def __init__(self, shoulder, elbow, wrist, out, cop=None):
        self.sh, self.el, self.wr = shoulder, elbow, wrist
        self.up_n, self.n = np.linalg.norm(elbow - shoulder), np.linalg.norm(wrist - elbow)
        self.tip = unit(unit(elbow - shoulder) - unit(wrist - elbow))  # the way the bent elbow points
        self.fore = Frame(elbow, wrist - elbow, self.tip + (0, 0.5, 0.5))
        self.up = Frame(shoulder, elbow - shoulder, out)
        self.sode = Sode(self.up)
        self.brace = Guard(self.up, 44, self.up_n - 27, 23.0, 21.5, 7, 2.2)
        self.guard = Guard(self.fore, 24, self.n - 5, 21.5, 14.5, 10, 9.0, belly=2.2, flat=0.9)

        self.face = unit((self.tip if cop is None else cop) + 0.6 * EYE)  # the elbow plate's, turned a little to us

    def cop(self, P):
        r = P - (self.el + self.face * 20)
        along = r @ self.face
        return along, np.linalg.norm(r - along[:, None] * self.face, axis=-1)

    def sleeve(self, P):
        d = bone(P, self.sh, self.el, 22.5, 19.5)
        return melt(d, bone(P, self.el, self.fore.at(self.n - 10, 0, 0), 19, 12), 5)

    def elbow(self, P):
        """The small round plate on the elbow's point, a low cone."""
        along, side = self.cop(P)
        return np.maximum(np.abs(along + 0.030 * side ** 2 * 0.6 + 0.10 * side - 3.5) - 1.6, side - 16.5) * 0.7

    def parts(self):
        return [(CLOTH, self.sleeve), (LACQUER, self.sode), (LACQUER, self.brace), (LACQUER, self.elbow),
                (LACQUER, self.guard)]


# Her shoulders' line, which the trunk and the collar hang from; the joints lie on it, 5 px further in
# since the chest is hers (the user, 2026-12-23: "harmoniser les épaules avec le buste"; at 10 px they were
# narrow under her head: "harmoniser la tete / buste / épaules / bras").
LINE = at(667, 176, 125), at(818, 184, 185)
RIGHT = Arm(at(671, 180, 127), at(621, 299, 86), at(518, 302, 9), turned(-0.8, 0.6, 0.15))
# Relaxed, hanging down at her side, its hand under the frame (the user, 2026-12-23: "je veux pas voir
# sa main, relache son bras vers le bas", "sa main gauche en bas"; it had rested on her sash).
LEFT = Arm(at(812, 187, 183), at(843, 329, 176), at(836, 465, 236), turned(0.8, 0.6, 0.15), turned(0.9, 0.0))
ARMS = (RIGHT, LEFT)
TORSO = Torso(*LINE, (RIGHT.sh, LEFT.sh))


def ties(P):
    """The ice cords that tie each sode to its strap, two a side, over the armhole."""
    return np.min([bone(P, a, b, 1.2, 1.2) for a, b in TIES], axis=0)


TIES = []
for arm_, side_ in zip(ARMS, (-1, 1)):
    ends = [arm_.sode.top(w, 0.95) for w in (-7, 6)]
    ends.sort(key=lambda p: TORSO.f.of(p)[2])
    TIES += [(TORSO.strap(side_ * 44, d), p) for d, p in zip((0, 12), ends)]

PARTS = RIGHT.parts() + LEFT.parts() + [(CLOTH, TORSO.suit), (LACQUER, TORSO.cuirass), (SASH, TORSO.sash), (LACQUER, TORSO.collar), (LACQUER, ties)]
TRUNK, PLATE, BELT, COLLAR, TIE = 10, 11, 12, 13, 14


# Round bounds of the parts, (from, to, radius): far outside one, its distance stands for the parts'.
BOUNDS = [b for arm in ARMS for b in (
    (arm.sh, arm.wr, 60, arm.el), (arm.up.at(-14, 0, 0), arm.up.at(48, 0, 0), 48, None), (arm.up.at(44, 0, 0), arm.el, 27, None),
    (arm.el, arm.el + arm.face * 20, 26, None), (arm.el, arm.wr, 28, None))]
BOUNDS += [None] * 5


def dists(P):
    out = np.empty((len(PARTS), len(P)))
    for i, ((_, fn), b) in enumerate(zip(PARTS, BOUNDS)):
        if b is None:
            out[i] = fn(P)
            continue
        p0, p1, r, mid = b
        far = bone(P, p0, p1, r, r) if mid is None else np.minimum(bone(P, p0, mid, 27, 27), bone(P, mid, p1, 27, 27))
        near = far < 6
        out[i] = np.maximum(far, 6)
        if near.any():
            out[i, near] = fn(P[near])
    return out


def scene(P):
    return dists(P).min(0)


def shade(box=BOX):
    """The arms, the flanks and the sash seen from the scroll's view: colours, coverage, what lies
    behind her neck, the collar's wings before it."""
    x0, y0, x1, y1 = box
    gy, gx = grid((y1 - y0) * S, (x1 - x0) * S)
    shape = gx.shape
    x, y = x0 + (gx + 0.5) / S - 0.5, y0 + (gy + 0.5) / S - 0.5
    P = np.stack([x, DEPTH * (y - GROUND_Y), -RISE * (y - GROUND_Y)], -1).reshape(-1, 3) + EYE * 330
    t, hit = march(P, -EYE, 420, scene, 90)
    Q = (P - EYE * t[:, None])[hit]
    ds = dists(Q)
    which = ds.argmin(0)
    mats = np.array([m for m, _ in PARTS])[which]
    wall, inside, d = TORSO.ring(Q)
    ring = which == COLLAR
    mats[ring & (wall < 0) & (inside > 1.2)] = LINING
    n = normal(Q, scene)
    ao = np.zeros(len(Q))
    for r, k in ((2, 0.4), (5, 0.35), (11, 0.25)):
        ao += k * np.clip(1 - scene(Q + n * r) / r, 0, 1)
    L = KEY - Q
    dist = np.linalg.norm(L, axis=-1)
    L /= dist[:, None]
    lit = clear(Q + n * 1.4, L, 130, scene)
    key = np.clip((n * L).sum(-1) + 0.12, 0, 1) / 1.12 * (0.25 + 0.75 * lit) * np.exp(-dist / 520)
    fill = np.clip(n @ unit((-0.25, 0.75, 0.6)), 0, 1)
    cool = np.clip(n @ unit((0.95, 0.0, 0.3)), 0, 1) ** 2
    s = 0.10 + 0.26 * fill + 0.62 * key - 0.22 * ao + 0.12 * cool
    refl = np.clip(((2 * (n * L).sum(-1, keepdims=True) * n - L) @ EYE), 0, 1) ** 16 * lit
    cord = np.zeros(len(Q), bool)
    for a, arm in enumerate(ARMS):
        s += folds(arm, Q) * (which == a * 5)
        for k, g in ((1, arm.sode), (2, arm.brace), (4, arm.guard)):
            on = which == a * 5 + k
            ds_, c_ = g.marks(Q)
            s += ds_ * on
            cord |= c_ & on
        _, side = arm.cop(Q)
        on = which == a * 5 + 3
        s += on * (0.16 * (side > 14.6) - 0.10 * ((side > 12.4) & (side <= 14.6)))
        s += on * (0.14 * (side < 3.2) - 0.12 * ((side >= 3.2) & (side < 4.8)))  # its boss
    suit = which == TRUNK  # her shoulders' cloth: soft folds
    s += suit * TORSO.drape(Q)
    ds_, sign = TORSO.quilt(Q)
    s += (which == PLATE) * np.where(sign, 0.22, ds_ - 0.05)
    s += ring * (0.20 * (inside < 1.8) - 0.10 * ((inside >= 1.8) & (inside < 3.4) & (wall > 0)))
    belt = which == BELT
    cord |= which == TIE
    plates = np.isin(which, (1, 2, 3, 4, 6, 7, 8, 9))  # the limbs' lacquer at the cuirass's value
    s[plates] = np.minimum(s[plates] * 0.95 - 0.02, 0.72)
    up = TORSO.f.of(Q)[0]
    s += belt * 0.07 * np.sin((up + 2.5 * np.sin(Q[:, 0] / 17)) * 2 * np.pi / 13)
    cord |= belt & (np.abs(up + 162) < 2.3) | (which == PLATE) & sign
    col = np.zeros((len(Q), 3))
    for m, cols in ((CLOTH, SLEEVE), (LACQUER, SLATE), (SASH, OBI), (LINING, CORD)):
        k = mats == m
        col[k] = ramp(s[k], cols)
    col[cord] = ramp(s[cord] * 1.1 + 0.08, CORD)
    shine = np.choose(mats, (0.15, 1.0, 0.3, 0.3))
    # The candle warms her body as it does her face: a tint of the slate, not another material.
    col *= 1 + (0.9 * key)[:, None] * np.array([0.34, 0.14, 0.0])
    col += ((0.07 * refl + 0.07 * key) * shine)[:, None] * WARM + (0.13 * cool * (1 - ao) * shine)[:, None] * MOON

    def image(v):
        full = np.zeros((len(hit),) + v.shape[1:])
        full[hit] = v
        full = full.reshape(shape + v.shape[1:])
        h, w = shape
        return full.reshape((h // S, S, w // S, S) + v.shape[1:]).mean((1, 3))
    a = image(np.ones(len(Q)))
    return image(col) / np.maximum(a, 1e-3)[..., None], a, \
        image(((which >= TRUNK) & (which < TIE) & (d < -5)).astype(float)), image((ring & (d >= -5)).astype(float))


def folds(arm, Q):
    """The sleeve: quilted in rings on the upper arm, creased inside the elbow."""
    s, q, d = arm.up.of(Q)
    near = np.exp(-(np.linalg.norm(Q - arm.el, axis=-1) / 26) ** 2)
    return 0.05 * np.sin(s * 2 * np.pi / 8) + 0.09 * near * np.sin((s * 0.8 + q * 0.5) * 2 * np.pi / 9)


def arms(c, body, grip, back):
    """Her arms and torso put in round her hand on the scroll (`grip`), the hand's old cuff taken out
    (`back`, the room again). Returns the body's mask, what of it lies behind her neck, and the
    collar's wings, before it."""
    out = body & ~grip
    c[out] = back[out]
    x0, y0, x1, y1 = BOX
    win = (slice(y0, y1), slice(x0, x1))
    col, a, *layers = shade()
    on_table(c, ~grip)
    c[win] = c[win] * (1 - a[..., None]) + col * a[..., None]
    m, behind, wings = (np.zeros((H, W), bool) for _ in range(3))
    for full, part in zip((m, behind, wings), (a, *layers)):
        full[win] = part > 0.5
    behind[148:] = False  # lower down the suit closes over her neck's foot
    whole = grip | m
    open_ = blur(whole.astype(float), 2) < 0.8  # no rim round a pinhole between arm and flank
    for side, col_, k in ((-1, WARM, 0.36), (1, MOON, 0.28), (0, MOON, 0.12)):
        e = (edge(whole, side, 0) if side else edge(whole, 0, -1)) & m & open_
        c[e] = c[e] * (1 - k) + col_ * k
    return whole, behind, wings


def on_table(c, bare):
    """The reaching arm's shadow on the table, away from the candle."""
    y, x = np.mgrid[270:360, 496:700].astype(float)
    v = (y - GROUND_Y) / DEPTH
    G = np.stack([x, v, 0 * v], -1).reshape(-1, 3)
    limbs = lambda P: np.minimum(RIGHT.sleeve(P), RIGHT.guard(P))
    k = 0.6 * np.clip(1 - limbs(G) / 45, 0, 1) ** 1.2
    win = (slice(270, 360), slice(496, 700))
    c[win] *= 1 - (k.reshape(x.shape) * bare[win])[..., None]
