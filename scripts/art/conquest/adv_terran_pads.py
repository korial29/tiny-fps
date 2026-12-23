"""The Terran advisor's shoulder plates, solids in the table's view like his arms. The first ones
(the user, 2026-12-21: whole, curved, at one height, no box) were pieces of a sphere seen face on:
"too round and turned too much to the front" (the user, 2026-12-23). Now one build for both, turned
with his torso: a plate over the top and the outside of the shoulder, its crest a low keel facing
outward and up, its rim bevelled, and two lames lapped under it down the upper arm. They stop at
the shoulder, so the suit shows between them and the breastplate, whose ends are drawn again. No longer at one height on the
picture: the near shoulder (our right) comes lower and larger, the perspective's due (the user,
2026-12-23, over the decision of 2026-12-21)."""
import numpy as np
from PIL import Image, ImageDraw

from .adv_krigare_solid import Frame
from .adv_terran_light import PLATE, SUIT, View, lip, turned
from .advisor_hd import H, W, noise
from .dictator_hd import ramp
from .realism import grid, hexf

BOX = (510, 150, 880, 285)
# The joints: his right (our left, the far one), his left (the near one).
JOINTS = (np.array([592.0, -113, 54]), np.array([794.0, -25, 73]))
# The elbows, their 3D measures the same on both sides (adv_terran_arm.py).
MIDDLE = np.array([671.0, 4.0, 0.0])  # between them, on the table
ELBOWS = tuple(MIDDLE + turned(side * 154, 0, 23.5) for side in (-1, 1))
# Each piece from the shoulder down, along the upper arm from the joint: where it starts and ends,
# its radius round the arm, how far round it reaches each way (radians).
PIECES = ((-44, 23, 42.0, 1.45), (11, 36, 39.5, 1.38), (24, 49, 37.0, 1.3))
# The traced breastplate: its lower part, its upper one between the shoulders, where the shoulder
# plates' going leaves it a new edge (CUTS), and the undersuit's shoulders beside it.
BREAST = ((619, 223), (605, 230), (595, 250), (593, 262), (598, 278), (606, 300), (760, 300), (738, 268), (702, 226),
          (660, 241), (645, 239), (633, 229))
UPPER = ((627, 180), (646, 192), (690, 194), (734, 184), (746, 188), (743, 196), (734, 200), (727, 201), (690, 224), (660, 235), (640, 229),
         (625, 213), (620, 200))
CUTS = (((627, 180), (622, 190), (621, 200), (627, 212)), ((746, 188), (743, 196), (734, 201)))
SUIT_FAR = ((648, 173), (628, 179), (596, 192), (572, 215), (566, 250), (590, 300), (650, 300), (650, 180))
SUIT_NEAR = ((730, 176), (776, 180), (806, 195), (812, 240), (800, 300), (736, 300), (700, 226), (734, 200))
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


def plates(limbs):
    """Both pads' colours and coverage over BOX, and the faces that take the wear; `limbs`, the
    arms' own solids, hide what lies behind them."""
    own = [lambda P, p=p, i=i: p.piece(P, i) for p in PADS for i in range(len(PIECES))]
    v = View(BOX, own + limbs)
    s = v.s.copy()
    rim = np.zeros(len(s), bool)
    for k in range(len(own)):
        *_, e = PADS[k // len(PIECES)].local(v.Q, k % len(PIECES))
        on = v.which == k
        rim |= on & (e < 1.6)
        s[on & (e > BEVEL - 0.8) & (e < BEVEL + 0.8)] -= 0.12  # the groove where the rim bends
    col = ramp(s, PLATE)
    lip(col, rim, s)
    v.gloss(col, 1.0)
    img, _ = v.image(col)
    return img, v.mask(v.which < len(own)), v.mask(~rim)


def poly(*pts):
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).polygon(pts, fill=1)
    return np.array(im)


def stroke(c, pts, colour, k):
    """A line one pixel wide through the points."""
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).line(pts, fill=1)
    m = np.array(im)
    c[m] = c[m] * (1 - k) + hexf(colour) * k


def bare_shoulders(c, body, back):
    """The capture's own shoulder plates, seen face on, and its arms taken out: the breastplate ends
    at each shoulder on a bevelled edge, the black undersuit runs from the collar down into the
    arm. Returns the body's new mask."""
    y, x = grid(H, W)
    chest = poly(*BREAST) | poly(*UPPER)
    old = body & ~chest & (((x < 646) & (y > 160)) | ((x > 732) & (y > 196)) | ((x > 746) & (y > 176)) | ((x > 727) & (y > 203)))
    c[old] = back[old]
    suit = (poly(*SUIT_FAR) | poly(*SUIT_NEAR)) & ~chest & (old | ~body)
    s = 0.44 - 0.22 * np.clip((y - 176) / 70, 0, 1) - 0.08 * np.clip((x - 640) / 160, 0, 1) + 0.03 * noise(H, W, 73, 2)
    s += 0.09 * np.sin((x - 690) * 0.16 + (y - 190) * 0.24) * np.clip((x - 700) / 40, 0, 1)  # its folds, drawn to the armpit
    side = np.clip(np.maximum((646 - x) / 30, (x - 728) / 45), 0, 1)  # out of the trace's black, no seam
    s = 0.13 + (s - 0.13) * side
    c[suit] = ramp(s, SUIT)[suit]
    lum = c @ np.array([0.3, 0.59, 0.11])
    # The old plates' glare on the breastplate's ends, faded out to its middle.
    k = (0.85 * poly(*UPPER) * np.clip(np.maximum(668 - x, x - 716) / 24, 0, 1))[..., None]
    c[:] = c * (1 - k) + ramp(np.clip(0.30 + 0.30 * np.clip(lum, 0, 0.5) - 0.06 * (x > 700), 0, 1), PLATE) * k
    # The breastplate's lit top edge up to its far corner; its end there dark against the arm; the far
    # shoulder's edge quiet, no dashed line (the user, 2026-12-23: a contour that is not logical).
    stroke(c, CUTS[0], '#0c1338', 0.8)
    stroke(c, ((627, 180), (636, 186), (647, 191)), '#7b8cc1', 0.85)
    stroke(c, CUTS[1], '#7b8cc1', 0.85)
    stroke(c, SUIT_FAR[:3], '#1c263a', 0.8)
    stroke(c, ((764, 176), (782, 182), (792, 187)), '#684637', 0.7)
    return (body & ~old) | suit


def pauldrons(c, body, back, limbs):
    """The traced shoulders bared, the plates to lay over the arms. Returns the body's mask, the
    plates', their colours, the faces that take the wear and what the far arm's root stays behind."""
    body = bare_shoulders(c, body, back)
    y, x = grid(H, W)
    # The breastplate, and the room over the shoulder's line.
    before = poly(*BREAST) | poly(*UPPER) | ((x > 583) & (y < 179 + (628 - x) * 0.41))
    img, a, face = plates(limbs)
    x0, y0, x1, y1 = BOX
    m, col, faces = np.zeros((H, W), bool), np.zeros((H, W, 3)), np.zeros((H, W), bool)
    win = (slice(y0, y1), slice(x0, x1))
    m[win], col[win], faces[win] = a, img, face
    return body, m, col, faces, before & (x < 660)
