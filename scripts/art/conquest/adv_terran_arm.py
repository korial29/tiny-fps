"""The Terran advisor's two arms and his joined hands, modelled as solids in the war table's own
space (adv_krigare_solid.py) and painted over the trace: the user, 2026-12-23, wanted his arms and
hands reworked again. The first ones (2026-12-21) were heights over the picture: balloons for
forearms, tubes for cuffs and a brown lump for hands. The game's marine has mittens, so no capture
gives fingers.

- The pose is the user's of 2026-12-21: both forearms on the table, the hands joined in front of
  him, a calm officer leaning on it, right of the globe.
- He is turned slightly to the globe and the arms follow (the user, 2026-12-23: "the perspective
  does not follow at the arms and shoulders"): one turn, one camera (adv_terran_light.py), one
  posture (adv_terran_body.py). His left side (our right) is the near one: its elbow low on the table,
  its forearm across it at nearly full length; the far elbow is on the table's edge.
- One build for both arms, the same measures, on his head (112 px high, 95 wide): forearm
  134 px from the elbow to the wrist (1.2 heads);
  50 px thick by the elbow, 38 at the wrist; upper arm 62 thick (0.65 head width) at the shoulder;
  a fist 46 wide (0.48 head width) and 53 long with its knuckles (0.47 head).
- The shoulder plates are adv_terran_pads.py's, lapped on the upper arms.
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
from .adv_krigare_solid import Bracer, Fist, Frame, bone, clear, unit
from .adv_terran_body import ELBOWS, JOINTS, TRUNK, WHOLE, WRISTS, marks
from .adv_terran_light import HOLO, PLATE, SUIT, TOP, View, ground, lip, turned, worn
from .adv_terran_pads import BEVEL, PADS
from .advisor_hd import H, W
from .dictator_hd import ramp
from .realism import grid, hexf

BOX = (460, 155, 910, 356)
CLOTH, COBALT, GLOVE = range(3)
LEATHER = ('#060608', '#161318', '#251f24', '#3a3439', '#5a5358', '#8a8288')
RAMPS = {CLOTH: SUIT, COBALT: PLATE, GLOVE: LEATHER}
# A hand's pixels a unit; 1.2 looked large by his face (the user, 2026-12-23: a little smaller).
HAND = 1.02


class Cupped(Fist):
    """A hand laid over the other fist: the four fingers bend at the knuckles and lie over it.
    The little one is held a touch higher, clear of the table's front edge (2026-12-23)."""
    FINGERS = (((41, 16.5, 5), (59, 17.0, -6), (68, 16.5, -19), (69, 16, -29), (6.9, 6.7, 6.1, 5.2)),
               ((44, 5.5, 6.5), (64, 5.8, -5), (74, 5.5, -19), (75, 5, -30), (7.1, 6.9, 6.3, 5.4)),
               ((42.5, -5.5, 5.5), (61.5, -5.5, -5), (71, -5.5, -18), (72, -5.5, -28), (6.8, 6.6, 6.0, 5.2)),
               ((38, -15.2, 3), (53, -14.4, -5), (61, -13.8, -14), (62, -13.4, -22), (6.1, 5.7, 5.1, 4.5)))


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
        self.brace = Bracer(self.up, 0, self.len - 22, 31.0, 25.5, laps=2)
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
        wrist = melt(bone(P, r, f.pt((12, 5, -2)), 12, 9.5), bone(P, r, f.pt((12, -5, -2)), 12, 9.5), 6)
        return melt(f.palm(P), wrist, 7)

    def cuff(self, P):
        """The glove's cuff, close round the wrist, out of the vambrace: a rolled hem at its end."""
        f = self.fore
        d = bone(P, f.at(self.n - 26, 0, 0), f.at(self.n - 4, 0, 0), 18.5, 15.5)
        return np.maximum(d, (P - f.at(self.n - 3, 0, 0)) @ f.s)

    def parts(self):
        f = self.hand
        return [(CLOTH, self.cloth), (COBALT, self.brace), (COBALT, self.elbow), (COBALT, self.vambrace),
                (GLOVE, self.cuff), (GLOVE, self.palm)] + [(GLOVE, lambda P, i=i: f.finger(P, i)) for i in range(4)]


BACK = turned(0, 0.74, 0.67)
# Mirrored in his turned frame but for the hands, the left one over the right.
RIGHT = Arm(JOINTS[0], ELBOWS[0], WRISTS[0], turned(1, 0.12, -0.06), BACK, True)
LEFT = Arm(JOINTS[1], ELBOWS[1], WRISTS[1], turned(-0.92, 0.36, 0.13), BACK, False)
ARMS = (RIGHT, LEFT)
EACH = 10  # the parts of an arm
LAPS = 6  # the shoulder plates' pieces, after both arms'; the trunk's suit and two plates last
SUIT_AT = 2 * EACH + LAPS


def shade(box=BOX, trunk=TRUNK):
    """The whole figure under his neck seen from the table's view: its colours and coverage over
    `box`, the masks of the plates that take the wear, the gloves and the breastplate, and the scene
    for the shadows."""
    parts = [p for a in ARMS for p in a.parts()]
    parts += [(COBALT, lambda P, p=p, i=i: p.piece(P, i)) for p in PADS for i in range(LAPS // 2)]
    parts += list(zip((CLOTH, COBALT, COBALT), trunk.parts()))
    v = View(box, [fn for _, fn in parts])
    Q, which, s = v.Q, v.which, v.s
    mats = np.array([m for m, _ in parts])[which]
    glove = mats == GLOVE
    s[:] = np.where((mats == COBALT) & (s > 0.6), 0.6 + 0.2 * (s - 0.6), s)  # no glare by the globe
    s[mats == CLOTH] = np.minimum(s[mats == CLOTH], 0.55)
    s[glove] = leather(s, Q, v.ds, which)[glove]
    lips = np.zeros(len(Q), bool)
    for a, arm in enumerate(ARMS):  # the cops' rims at the bend, a rolled lip and its groove
        far = 13 + (Q - arm.el) @ arm.out
        on = which == a * EACH + 2
        lips[on & (far < 1.8)] = True
        s[on & (far >= 1.8) & (far < 3.2)] -= 0.12
        for k, br in ((1, arm.brace), (3, arm.vambrace)):
            on = which == a * EACH + k
            u, lap, _ = br.local(Q)
            w = (br.end - br.start) / br.laps
            s[on & (lap < 2.6 / w) & (u > 0.05)] -= 0.22  # under the next plate's edge
            lips[on & (lap > 1 - 1.6 / w)] = True
            s[on & (lap < 1 - 1.6 / w) & (lap > 1 - 3.0 / w)] -= 0.10  # the groove inside its lip
    for k in range(LAPS):
        *_, e = PADS[k // (LAPS // 2)].local(Q, k % (LAPS // 2))
        on = which == 2 * EACH + k
        lips |= on & (e < 1.6)
        s[on & (e > BEVEL - 0.8) & (e < BEVEL + 0.8)] -= 0.12  # the groove where the rim bends
    for k, outline in ((1, trunk.upper), (2, trunk.lower)):
        on, e = which == SUIT_AT + k, outline(Q)
        lips |= on & (e < 1.5)
        s[on & (e >= 1.5) & (e < 3.0)] -= 0.10
    torso = which >= SUIT_AT
    s[which == SUIT_AT] *= 0.62  # the undersuit's black
    s += folds(Q) * (which == SUIT_AT)
    s[torso] += 0.10 * v.cool[torso] + 0.07 * (mats[torso] == COBALT)  # the near flank, by the screens
    col = np.zeros((len(Q), 3))
    for m, cols in RAMPS.items():
        k = mats == m
        col[k] = ramp(s[k], cols)
    lip(col, lips, s)
    v.gloss(col, np.choose(mats, (0.2, 1.0, 0.25))[:, None])  # the plates shine, the suit and the leather hardly
    img, a = v.image(col)
    return img, a, v.mask((mats == COBALT) & ~lips), v.mask(glove), v.mask(which == SUIT_AT + 2), v.scene


def folds(Q):
    """The undersuit between the upper plate's ends and the shoulder plates (2026-12-23): cloth drawn
    over the shoulder, three soft folds from the armpit up, not a black hole."""
    s, q, _ = TRUNK.f.of(Q)
    t = np.abs(q)
    at = np.clip(WHOLE.upper(Q) / 4, 0, 1)
    return at * (0.24 + 0.16 * np.cos((t - 78 + 0.35 * (s - 20)) * 2 * np.pi / 7.5))


def leather(s, Q, ds, which):
    """The gloves' own shading: a dark line between two fingers, a tendon to each knuckle, the
    knuckles and the fingers' middle joints catching the light."""
    s = s * 1.0 + 0.15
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


# The windows of the picture on the upper plate's ends.
ENDS = ((585, 184, 640, 240), (735, 190, 800, 245))


def on_table(c, scene, bare):
    """The arms' shadow on the table: dark where they touch, soft away from the globe."""
    x0, x1 = BOX[0] - 40, 960
    y, x = np.mgrid[int(TOP):344, x0:x1].astype(float)
    G = ground(x, y)
    gap = scene(G)
    L = HOLO - G
    L /= np.linalg.norm(L, axis=-1, keepdims=True)
    k = 0.6 * np.clip(1 - gap / 8, 0, 1) ** 1.3
    k += 0.55 * (1 - clear(G, L, 140, scene, 4.0)) * np.clip(1 - gap / 40, 0, 1) ** 1.5
    win = (slice(int(TOP), 344), slice(x0, x1))
    c[win] *= 1 - (np.clip(k, 0, 0.85).reshape(x.shape) * bare[win])[..., None]


def arm(c, body, back):
    """The capture taken out under his neck (the room behind it again), the modelled torso, arms
    and hands put in, their shadow on the table. Returns the body's new mask and the gloves'."""
    y, x = grid(H, W)
    was = c.copy()
    head = body & (y < 178) & (x > 620) & (x < 740) & ((c[..., 0] > c[..., 2] + 0.03) & (c @ np.array([0.3, 0.59, 0.11]) > 0.1) | (y < 158))
    head &= (y < 158) | ((x > 646) & (x < 719 - np.clip(y - 163, 0, 9)))
    old = body & ~head
    c[old] = back[old]
    x0, y0, x1, y1 = BOX
    win = (slice(y0, y1), slice(x0, x1))
    img, a, *masks, scene = shade()
    full, col = np.zeros((H, W)), np.zeros((H, W, 3))
    full[win], col[win] = a, img
    cobalt, gloves, breast = (np.zeros((H, W), bool) for _ in masks)
    for whole, part in zip((cobalt, gloves, breast), masks):
        whole[win] = part
    m = (full > 0.5) & ~head
    on_table(c, scene, ~m)
    # The wear stays where it was on every plate: laid out with the upper plate whole.
    wear = cobalt.copy()
    for X0, Y0, X1, Y1 in ENDS:
        wear[Y0:Y1, X0:X1] = shade((X0, Y0, X1, Y1), WHOLE)[2]
    worn(col, wear & m, 29, cobalt)
    marks(col, was, breast & m)
    c[m] = col[m]
    # The dawn along the near shoulder's edge, as on the capture.
    top = m & ~np.roll(m | head, 1, 0) & (x > 716) & (x < 800) & (y > 160) & (y < 200) & (c.max(-1) < 0.25)
    c[top] = c[top] * 0.35 + hexf('#a26a52') * 0.65
    return head | m, gloves & m
