"""The Terran advisor's right arm and fist, modelled instead of traced (the user, 2026-12-21: the
traced fist was "ugly", a slab striped like a radiator on a forearm with broken edges; "more human
and natural"). The game's marine has a mitten for a hand, so no capture gives fingers: the arm
from under the shoulder plate down is built here as rounded volumes, each a height over the
picture, and lit by the hologram as a point light, the dawn on its tops and the screens on its
far side, like the traced body round it.

- The pose stays the user's (demo/shots-pins.ts, terran, 2026-12-16): the elbow bent out above the
  table's edge, the forearm down at a slant, a vertical fist planted on the table, little finger
  down, thumb on top, its knuckles out to the globe and the curled fingers in to his body.
- What shows of the fist: the back of the hand turned to us, the knuckle row on its globe side,
  the four fingers folded over it, index to little each a little thinner and set back, the thumb
  lying along the top with its tip over the index; the glove's cuff at the wrist; the fist's
  shadow on the table on the side away from the globe.
- The upper arm is the black undersuit, the elbow and the forearm cobalt plates (a cop and a
  vambrace), the glove black leather."""
import numpy as np

from .advisor_hd import H, W
from .dictator_hd import ramp
from .realism import blur, grid, hexf

LIGHT = np.array([388.0, 240.0, 140.0])  # the hologram's centre, in front of the table
SHOULDER, ELBOW, WRIST = (592, 220), (565, 268), (514, 287)
KNUCKLE = (476, 302)  # the middle of the knuckle row
PLATE = ('#03061c', '#0c1a66', '#1c32a8', '#3a5ad8', '#6a88ff', '#b8c8ff')
SUIT = ('#030408', '#0a0c14', '#171a26', '#262a3a', '#3a4054')
LEATHER = ('#040508', '#0e1018', '#1c2030', '#323a54', '#5a6a90', '#9ab4e0')
HOLO_LIGHT = np.array([0.45, 0.75, 1.0])
DAWN = np.array([1.0, 0.66, 0.38])
SCREEN = np.array([0.30, 0.42, 0.85])


class Volumes:
    """Rounded volumes over the picture: each pixel keeps the nearest surface (its height z), its
    normal, its material and which volume it is (for the creases between them)."""

    def __init__(self):
        self.y, self.x = grid(H, W)
        self.z = np.full((H, W), -1e9)
        self.n = np.zeros((H, W, 3))
        self.mat = np.full((H, W), -1)
        self.id = np.full((H, W), -1)
        self.count = 0
        self.folds = []  # (a, b, depth): a crease drawn across a volume

    def put(self, inside, z, n, mat):
        win = inside & (z > self.z)
        self.z[win], self.n[win], self.mat[win], self.id[win] = z[win], n[win], mat, self.count
        self.count += 1

    def tube(self, a, b, ra, rb, mat, z0=0.0, flat=1.0):
        """A capsule from a to b, its radius ra to rb; `flat` under 1 flattens its section."""
        (ax, ay), (bx, by) = a, b
        dx, dy = bx - ax, by - ay
        t = np.clip(((self.x - ax) * dx + (self.y - ay) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
        px, py = self.x - ax - t * dx, self.y - ay - t * dy
        r = ra + (rb - ra) * t
        d2 = px * px + py * py
        inside = d2 < r * r
        h = np.sqrt(np.clip(r * r - d2, 0, None)) * flat
        n = np.stack([px, py, h / flat], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
        self.put(inside, z0 + h, n, mat)

    def slab(self, centre, u, a, b, depth, mat, z0=0.0, p=3.0):
        """A rounded slab (a superellipse a by b along u and its normal), domed by `depth`."""
        ux, uy = u
        X, Y = self.x - centre[0], self.y - centre[1]
        s, q = (X * ux + Y * uy) / a, (-X * uy + Y * ux) / b
        d = (np.abs(s) ** p + np.abs(q) ** p) ** (1 / p)
        inside = d < 1
        h = depth * np.sqrt(np.clip(1 - d ** 2, 0, None))
        gy, gx = np.gradient(np.where(inside, h, 0))
        n = np.stack([-gx, -gy, np.ones_like(h)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        self.put(inside, z0 + h, n, mat)


def build():
    v = Volumes()
    # The upper arm: the black undersuit from under the shoulder plate down to the elbow.
    v.tube(SHOULDER, ELBOW, 16, 13, 1, z0=-6)
    # The forearm: the muscle full by the elbow, slimmer to the wrist, the vambrace's section a
    # little flattened; the elbow's cop a dome over the joint's point.
    cuff = (WRIST[0] + 9, WRIST[1] - 3)
    v.tube((ELBOW[0] - 2, ELBOW[1]), cuff, 13.5, 10.5, 0, flat=0.85)
    v.tube((ELBOW[0] - 6, ELBOW[1] - 1), (ELBOW[0] - 16, ELBOW[1] + 3), 14, 13, 0, z0=0.5, flat=0.85)
    v.tube((ELBOW[0] + 4, ELBOW[1] + 5), (ELBOW[0] + 4, ELBOW[1] + 5), 10, 10, 0, z0=1, flat=0.8)
    # The glove's cuff flaring over the vambrace's end.
    v.tube(cuff, (WRIST[0] + 1, WRIST[1] - 1), 12.5, 12, 2, z0=1.5)
    # The hand's frame: u from the wrist to the knuckles, w from the thumb down to the little finger.
    ux, uy = KNUCKLE[0] - WRIST[0], KNUCKLE[1] - WRIST[1]
    L = np.hypot(ux, uy)
    ux, uy = ux / L, uy / L
    wx, wy = -uy, ux
    if wy < 0:
        wx, wy = -wx, -wy

    def at(s, q):
        return WRIST[0] + ux * s + wx * q, WRIST[1] + uy * s + wy * q

    # The palm's heel and the thumb's root behind the fingers, from the cuff to the middle joints.
    v.slab(at(L * 0.36, 0.5), (ux, uy), L * 0.42, 19, 6, 2, z0=1)
    # The four fingers seen from their front, index on top to little on the table: the knuckle on
    # the globe's side, the first bone back towards his body, the middle joint, the second bone
    # curling in to the palm (sinking); each finger a little thinner and shorter than the last.
    for q, k, r in ((-13.4, 1.0, 5.9), (-4.4, 1.0, 5.9), (4.5, 0.93, 5.5), (12.8, 0.8, 4.9)):
        mcp, pip, tip = at(L - 1 + 2 * (1 - k), q), at(L - 1 - 15 * k, q + 0.5), at(L - 1 - 24 * k, q + 1.2)
        v.tube(pip, tip, r * 0.95, r * 0.85, 2, z0=3)
        v.tube(mcp, pip, r * 1.02, r, 2, z0=5)
        v.tube(mcp, mcp, r * 1.06, r * 1.06, 2, z0=4.5, flat=0.7)  # the knuckle itself
        # The leather's folds over the middle joint, across the finger.
        for d, depth in ((1.5, 0.55), (-1.2, 0.35)):
            c0 = at(L - 1 - 15 * k + d, q + 0.5)
            v.folds.append(((c0[0] - wx * r * 0.7, c0[1] - wy * r * 0.7), (c0[0] + wx * r * 0.6, c0[1] + wy * r * 0.6), depth))
    # The thumb across the top, from its root by the wrist over the index's second bone, its tip
    # bent down by the index's middle joint.
    v.tube(at(4, -10), at(L - 20, -13.5), 7.6, 6.2, 2, z0=9)
    v.tube(at(L - 20, -13.5), at(L - 13, -9.5), 6.2, 5.0, 2, z0=10)
    c0 = at(L - 20, -13.5)  # the thumb's knuckle fold
    v.folds.append(((c0[0] + ux * 1 - wx * 5, c0[1] + uy * 1 - wy * 5), (c0[0] - ux * 1 + wx * 4, c0[1] - uy * 1 + wy * 4), 0.5))
    # The vambrace's groove short of the cuff, round the forearm's section.
    gx, gy = cuff[0] + (ELBOW[0] - cuff[0]) * 0.2, cuff[1] + (ELBOW[1] - cuff[1]) * 0.2
    v.folds.append(((gx - 3, gy - 10), (gx + 3, gy + 10), 0.6))
    return v


def light(v):
    """The volumes' colour: the hologram's point light (diffuse, a sheen), its fall-off with
    distance, the dawn on the tops, the screens' cool on the far side, the creases between them."""
    y, x = v.y, v.x
    m = v.id >= 0
    P = np.stack([x, y, v.z], -1)
    Ld = LIGHT - P
    dist = np.linalg.norm(Ld, axis=-1, keepdims=True)
    Ld = Ld / dist
    n = v.n
    diff = np.clip((n * Ld).sum(-1), 0, 1)
    att = np.exp(-dist[..., 0] / 230)
    R = 2 * (n * Ld).sum(-1, keepdims=True) * n - Ld
    spec = np.clip(R[..., 2], 0, 1)
    top = np.clip(n @ np.array([0.1, -0.9, 0.1]), 0, 1)
    far = np.clip(n @ np.array([0.9, 0.0, 0.2]), 0, 1)
    # Concave folds: where the surface sits below its neighbours.
    zf = np.where(m, v.z, np.nan)
    zz = np.where(m, v.z, 0)
    w = blur(m.astype(float), 2)
    ao = np.clip((blur(zz, 2) / np.maximum(w, 1e-3) - zf) / 7, 0, 1)
    ao = np.nan_to_num(ao)
    c = np.zeros((H, W, 3))
    for mat, cols, gain, shine, power in ((0, PLATE, 1.0, 0.22, 14), (1, SUIT, 0.85, 0.18, 6), (2, LEATHER, 0.95, 0.4, 9)):
        k = m & (v.mat == mat)
        s = 0.1 + gain * diff * (0.35 + 0.9 * att) - 0.25 * ao
        col = ramp(s, cols)
        col += (shine * spec ** power * att * 1.6)[..., None] * HOLO_LIGHT
        col += (0.18 * top ** 3)[..., None] * DAWN * (0.6 if mat == 2 else 1.0)
        col += (0.10 * far ** 2)[..., None] * SCREEN
        c[k] = col[k]
    # The creases: the edge of a volume where it meets one behind it.
    crease = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nid = np.roll(np.roll(v.id, dy, 0), dx, 1)
        nz = np.roll(np.roll(v.z, dy, 0), dx, 1)
        crease |= m & (nid >= 0) & (nid != v.id) & (nz > v.z + 1.0)
    c[crease] *= 0.35
    return c, m


def arm(c, body, back, top):
    """The traced arm taken out (the room behind it again) and the modelled one put in; its shadow
    on the table. Returns the body's new mask."""
    y, x = grid(H, W)
    old = body & (x < 563) & (y > 195)
    c[old] = back[old]
    body = body & ~old
    v = build()
    col, m = light(v)
    # The shadow: the fist and the forearm cast away from the globe, down on the table.
    cast = np.roll(np.roll(m, 3, 0), 7, 1) | np.roll(np.roll(m, 1, 0), 3, 1)
    sh = blur((cast & (y >= top + 2)).astype(float), 3) * (y >= top + 2)
    c *= (1 - 0.7 * np.clip(sh * 1.6, 0, 1))[..., None]
    # The vambrace's bevel on its lit top, as on the traced plates (plates() in adv_terran.py).
    plate = m & (v.mat == 0)
    lit = plate & ~np.roll(plate, 1, 0)
    col[lit] = col[lit] * 0.5 + hexf('#a8b8ff') * 0.5
    for (ax, ay), (bx, by), depth in v.folds:
        n = int(max(abs(bx - ax), abs(by - ay)) * 2) + 1
        for t in np.linspace(0, 1, n):
            px, py = int(round(ax + (bx - ax) * t)), int(round(ay + (by - ay) * t))
            if m[py, px]:
                col[py, px] *= 1 - depth
                if m[py, px - 1]:  # its lip catching the globe's light, on the left
                    col[py, px - 1] = col[py, px - 1] * (1 - depth * 0.4) + HOLO_LIGHT * 0.25 * depth
    c[m] = col[m]
    return body | m
