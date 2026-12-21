"""The Terran advisor's arms and clasped hands, modelled instead of traced. The traced fist was
"ugly", a slab striped like a radiator on a forearm with broken edges (the user, 2026-12-21: "more
human and natural"); then both arms on the war table, the hands joined, a calm officer leaning on
it (the user, 2026-12-21, which replaced the single planted fist of 2026-12-16). The game's marine
has mittens for hands, so no capture gives fingers: what reaches the table is built here as
rounded volumes, each a height over the picture, lit by the hologram as a point light, the dawn on
the tops and the screens on the far side, like the traced body round it.

- His right arm (our left) from under the shoulder plate: the black undersuit down to the elbow
  at the table's edge, the forearm lying on the table in to the hands. His left arm keeps the
  traced shoulder and upper arm; its forearm comes in from the elbow at the table's edge. The
  forearms are cobalt vambraces with an elbow cop, not mirrored: the left one longer (he turns
  three quarters to the globe), the hands a little to his right of his middle.
- The hands joined, fingers laced: the backs of both hands turned out to us, each knuckle row in
  the middle, each hand's fingers lying over the other's back between its fingers, the tips
  curling down; both thumbs on top, the right one over the left. Black leather gloves, cuffs
  over the vambraces; their shadow on the table on the side away from the globe.
- The globe stays clear: the hands lie under his face, well right of it."""
import numpy as np

from .advisor_hd import H, W, noise
from .dictator_hd import ramp
from .realism import blur, grid, hexf

LIGHT = np.array([388.0, 240.0, 140.0])  # the hologram's centre, in front of the table
SHOULDER = (588, 216)  # his right shoulder, under the traced plate
# The proportions measured on the picture against an adult canon (the user, 2026-12-21: arms small
# for his head and chest; keep a humanoid's proportions). His head is 112 px high (crown 40, chin
# 152) and 95 wide. Upper arm 0.65 head width thick (62 px at the shoulder), forearm 0.55 (52 px
# at the elbow, 42 at the wrist), a fist 0.6 head width across (57 px) and about half a head long
# from the wrist to the knuckles (an open hand would be 0.75). The upper arms lean forward to the
# table (91 px seen of about 168) and the forearms come towards us (about 85 px seen of 140).
ELBOW_R, WRIST_R, KNUCKLE_R = (552, 300), (640, 311), (693, 316)
ELBOW_L, WRIST_L, KNUCKLE_L = (834, 298), (752, 309), (702, 304)
# The hands' scale: armoured gauntlets to match the forearms, each about as wide as his face
# (the user, 2026-12-21: the arms far too thin, the hands to grow with them).
HAND = 1.55
PLATE = ('#03061c', '#0c1a66', '#1c32a8', '#3a5ad8', '#6a88ff', '#b8c8ff')
SUIT = ('#030408', '#0a0c14', '#171a26', '#262a3a', '#3a4054')
# Black leather, warm in its shade, lit enough to read on the table (the user, 2026-12-21: not the
# lavender grey of the first gauntlets).
LEATHER = ('#060606', '#121011', '#1f1b1c', '#332d2d', '#564c4a', '#8e807c')
# The glove's cuff, between the vambrace's dark cobalt and the leather, matte: no bright band at
# the wrist (the user, 2026-12-21: the wrists stood out).
CUFF = ('#05060c', '#10121e', '#1c2032', '#2a3048', '#3e4864', '#5c6886')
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
        self.dim = np.ones((H, W))
        self.count = 0
        self.folds = []  # (a, b, depth): a crease drawn across a volume
        self.trims = []  # (a, b): a plate's raised trim line along it
        self.shells = []  # (centre, u, a, b): the pauldrons, whole

    def put(self, inside, z, n, mat, dim=1.0):
        win = inside & (z > self.z)
        self.z[win], self.n[win], self.mat[win], self.id[win] = z[win], n[win], mat, self.count
        self.dim[win] = dim[win] if np.ndim(dim) else dim
        self.count += 1

    def tube(self, a, b, ra, rb, mat, z0=0.0, flat=1.0, fade=0.0):
        """A capsule from a to b, its radius ra to rb; `flat` under 1 flattens its section; `fade`
        darkens it towards b (a fingertip curling away into shade)."""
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
        self.put(inside, z0 + h, n, mat, 1 - fade * t ** 1.5)

    def dome(self, cx, cy, R, keep, mat, z0=0.0):
        """A piece of a sphere of radius R round (cx, cy), cut to the mask `keep`: shaded as the
        sphere, whatever its outline."""
        X, Y = (self.x - cx) / R, (self.y - cy) / R
        zz = np.sqrt(np.clip(1 - X * X - Y * Y, 0, None))
        n = np.stack([X, Y, zz + 1e-3], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        self.put(keep & (X * X + Y * Y < 1), z0 + zz * R, n, mat)

    def slab(self, centre, u, a, b, depth, mat, z0=0.0, p=3.0, keep=None):
        """A rounded slab (a superellipse a by b along u and its normal), domed by `depth`; `keep`
        a mask it is cut to."""
        ux, uy = u
        X, Y = self.x - centre[0], self.y - centre[1]
        s, q = (X * ux + Y * uy) / a, (-X * uy + Y * ux) / b
        d = (np.abs(s) ** p + np.abs(q) ** p) ** (1 / p)
        inside = d < 1
        h = depth * np.sqrt(np.clip(1 - d ** 2, 0, None))
        gy, gx = np.gradient(np.where(inside, h, 0))
        n = np.stack([-gx, -gy, np.ones_like(h)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        if keep is not None:
            inside = inside & keep
        self.put(inside, z0 + h, n, mat)


def forearm(v, elbow, wrist, side):
    """A forearm lying on the table from the elbow to the wrist: the vambrace, full by the elbow,
    its section a little flattened; the elbow's cop; the glove's cuff flaring over its end."""
    ex, ey = elbow
    dx, dy = wrist[0] - ex, wrist[1] - ey
    n = np.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    # An armoured forearm about as thick as his shoulder plate is tall (the user, 2026-12-21,
    # twice: still a little thin).
    cuff = (wrist[0] - dx * 13, wrist[1] - dy * 13)
    v.tube(elbow, cuff, 26, 21, 0, flat=0.8)
    v.tube((ex + dx * 9, ey + dy * 9), (ex + dx * 32, ey + dy * 32), 27, 25.5, 0, z0=0.5, flat=0.8)
    v.tube((ex - dx * 5 - side, ey + 3), (ex - dx * 5 - side, ey + 3), 19, 19, 0, z0=1, flat=0.8)
    v.tube(cuff, (wrist[0] + dx * 2, wrist[1] + dy * 2), 21.5, 21, 3, z0=0.5)
    g = (cuff[0] - dx * 6, cuff[1] - dy * 6)  # the vambrace's groove short of the cuff
    v.folds.append(((g[0] + dy * 20, g[1] - dx * 20), (g[0] - dy * 20, g[1] + dx * 20), 0.25))
    v.trims.append((elbow, cuff))


def frame(wrist, knuckle, scale):
    """A hand's frame: s from the wrist towards the knuckles, q down across it (the index at the
    top), in the hand's own units (`scale` pixels each). Returns at(s, q) and the length L."""
    ux, uy = knuckle[0] - wrist[0], knuckle[1] - wrist[1]
    L = np.hypot(ux, uy)
    ux, uy = ux / L, uy / L
    wx, wy = -uy, ux
    if wy < 0:
        wx, wy = -wx, -wy

    def at(s, q):
        return wrist[0] + (ux * s + wx * q) * scale, wrist[1] + (uy * s + wy * q) * scale
    return at, L / scale, (ux, uy), (wx, wy)


def fist(v, wrist, knuckle, scale):
    """His right hand closed, lying on its little finger, its forearm across his front: the back of
    the hand turned to us (the palm and the curled fingers face his chest, as a right fist does
    with the thumb up; the user, 2026-12-21: the first one showed its fingers to us, back to
    front), the knuckle row at its far end under the left hand, the fingers bent away from us
    beyond it; the back a calm dome from the cuff to the knuckles, the thumb tucked out of sight
    behind (the user, 2026-12-21: on top it read as a bulge across the hand)."""
    at, L, u, w = frame(wrist, knuckle, scale)

    def tube(a, b, ra, rb, z0=0.0, flat=1.0, fade=0.0):
        v.tube(a, b, ra * scale, rb * scale, 2, z0=z0 * scale, flat=flat, fade=fade)

    v.slab(at(L * 0.5, 0), u, L * 0.56 * scale, 18.5 * scale, 6 * scale, 2, z0=scale, p=2.6)
    for q, r in ((-12.0, 5.4), (-4.0, 5.4), (4.0, 5.0), (11.5, 4.4)):
        tube(at(L - 2, q), at(L - 2, q), r, r, z0=2.0, flat=0.45)  # the knuckles
        tube(at(L, q), at(L + 3, q + 0.5), r * 0.95, r * 0.85, z0=1.0, flat=0.8, fade=0.5)  # bent away


def cupped(v, wrist, knuckle, scale, z0):
    """His left hand laid over the right fist's knuckles: the back of the hand turned to us, its
    knuckle row, the four fingers lying over the fist's front and curling round it at the tips
    (sinking, a little lower each); its thumb out of sight behind (the user, 2026-12-21: it stuck
    out of the hand)."""
    at, L, u, w = frame(wrist, knuckle, scale)

    def tube(a, b, ra, rb, dz=0.0, flat=1.0, fade=0.0):
        v.tube(a, b, ra * scale, rb * scale, 2, z0=z0 + dz * scale, flat=flat, fade=fade)

    v.slab(at(L * 0.5, 1), u, L * 0.55 * scale, 16 * scale, 5 * scale, 2, z0=z0)
    # Shorter, the tips tucked behind the right fist (the user, 2026-12-21: the glove reached too far).
    for q, length, r, fan in ((-11.5, 19, 5.0, -1.0), (-3.6, 21, 5.0, 0.0), (4.2, 20, 4.7, 1.0), (11.4, 16, 4.1, 2.0)):
        mcp, pip, tip = at(L, q), at(L + length * 0.5, q + 1.2 + fan * 0.5), at(L + length, q + 5.5 + fan)
        tube(pip, tip, r * 0.93, r * 0.72, dz=-2.5, flat=0.85, fade=0.6)
        tube(mcp, pip, r * 0.98, r * 0.9, dz=1.9, flat=0.85)
        tube(mcp, mcp, r * 1.12, r * 1.12, dz=1.2, flat=0.5)  # the knuckle, proud on the back
        c0 = at(L + length * 0.5, q + 1.2)
        v.folds.append(((c0[0] - u[0], c0[1] - r * scale * 0.7), (c0[0] + u[0], c0[1] + r * scale * 0.6), 0.11))


def build():
    v = Volumes()
    # His right upper arm: the black undersuit at the elbow's bend.
    v.tube((ELBOW_R[0] + 10, ELBOW_R[1] - 32), ELBOW_R, 22, 22, 1, z0=-6)
    # Its cobalt plate, one smooth volume from under the shoulder plate, stopping short of the
    # elbow's bend (the user, 2026-12-21: the two bowed pieces read as a lumpy mass).
    v.tube(SHOULDER, (ELBOW_R[0] + 7, ELBOW_R[1] - 24), 31, 28, 0, z0=-3, flat=0.85)
    v.trims.append((SHOULDER, (ELBOW_R[0] + 7, ELBOW_R[1] - 24)))
    # His left upper arm: the traced one thickened to match, its plate from under the shoulder's.
    v.tube((802, 236), (ELBOW_L[0] - 2, ELBOW_L[1] - 18), 31, 28, 0, z0=-3, flat=0.85)
    v.trims.append(((802, 236), (ELBOW_L[0] - 2, ELBOW_L[1] - 18)))
    forearm(v, ELBOW_R, WRIST_R, 1)
    forearm(v, ELBOW_L, WRIST_L, -1)
    fist(v, WRIST_R, KNUCKLE_R, HAND)
    cupped(v, WRIST_L, KNUCKLE_L, HAND * 1.02, 12)
    # The pauldrons painted whole (the user, 2026-12-21: not cropped where the arm comes out; not
    # two round discs; then not stacked pancakes): each one shell wrapping the round of the
    # shoulder, a piece of a sphere about a head wide shaded as one, its top on the shoulder's
    # line, short of the neck, its lower edge curving down across the arm; one lame under it
    # following the same curve. Not mirrored: the left one bigger and lower, turned more to us.
    for (cx, cy, R), (ax, neck, top), (rim, sag, half), (tx, ty) in (
            ((582, 210, 44), (570, 622, 1), (238, 7, 40), (586, 174)),
            ((797, 213, 47), (812, 752, -1), (244, 7, 42), (792, 176))):
        X, Y = v.x, v.y
        edge_ = rim + sag * (1 - np.clip((X - ax) / half, -1, 1) ** 2)  # the lower edge, sagging over the arm
        crown = ty + 26 * ((X - tx) / R) ** 2  # its top, the shoulder's gentle arch, not the sphere's
        bow = 14 * ((Y - cy + 6) / R) ** 2  # the inner edge rounded towards the chest
        inner = (X < neck - bow) if top > 0 else (X > neck + bow)
        v.dome(cx, cy, R, inner & (Y < edge_) & (Y > crown), 0, z0=34)
        lame = inner & (Y >= edge_ - 1) & (Y < edge_ + 10) & (np.abs(X - ax) < half * 0.85)
        v.dome(cx, cy + 3, R + 2, lame, 0, z0=33.5)
        v.shells.append((edge_, inner))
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
    n = v.n.copy()
    # The glove's segments read as one skin: its normals taken half from the smoothed heights, so a
    # finger's joints round over instead of catching the light as beads.
    glove = m & (v.mat == 2)
    zs = blur(np.where(glove, v.z, 0), 2) / np.maximum(blur(glove.astype(float), 2), 1e-3)
    gy, gx = np.gradient(zs)
    ns = np.stack([-gx, -gy, np.ones_like(gx)], -1)
    ns /= np.linalg.norm(ns, axis=-1, keepdims=True)
    inner = glove & (blur(glove.astype(float), 1) > 0.99)
    n[inner] = n[inner] * 0.2 + ns[inner] * 0.8
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
    diff = np.clip((n * Ld).sum(-1), 0, 1)
    att = np.exp(-dist[..., 0] / 420)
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
    for mat, cols, gain, shine, power in ((0, PLATE, 0.78, 0.18, 14), (1, SUIT, 0.85, 0.18, 6), (2, LEATHER, 1.0, 0.04, 4),
                                         (3, CUFF, 0.85, 0.05, 4)):
        k = m & (v.mat == mat)
        s = (0.1 + 0.14 * (mat == 2)) + gain * diff * (0.35 + 0.9 * att) - (0.06 if mat == 2 else 0.25) * ao
        col = ramp(s, cols)
        col += (shine * spec ** power * att * 1.6)[..., None] * HOLO_LIGHT
        col += (0.18 * top ** 3)[..., None] * DAWN * (0.6 if mat == 2 else 1.0)
        col += (0.10 * far ** 2)[..., None] * SCREEN
        c[k] = col[k] * v.dim[k, None]
    # The creases: the edge of a volume where it meets one behind it.
    crease = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nid = np.roll(np.roll(v.id, dy, 0), dx, 1)
        nz = np.roll(np.roll(v.z, dy, 0), dx, 1)
        crease |= m & (nid >= 0) & (nid != v.id) & (nz > v.z + 1.0)
    # The creases, softer on the gloves (the user, 2026-12-21: the fingers' relief too strong, then halved again: gentle bumps on one smooth glove).
    c[crease] *= np.where(v.mat[crease] == 2, 0.85, 0.35)[:, None]
    # Under a volume well in front (the thumb over the fingers), the crease runs a pixel deeper.
    deep = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nz = np.roll(np.roll(np.where(crease, -1e9, v.z), dy, 0), dx, 1)
        deep |= m & ~crease & (np.roll(np.roll(crease, dy, 0), dx, 1)) & (nz < v.z + 0.5) & (v.z < np.roll(np.roll(v.z, 2 * dy, 0), 2 * dx, 1) - 3)
    c[deep] *= np.where(v.mat[deep] == 2, 0.93, 0.6)[:, None]
    return c, m


def pauldrons(c, body):
    """The traced shoulder plates (the cobalt reached from a point on each, holes of their shine
    filled): the modelled arms pass under them (the user, 2026-12-21: an arm drawn over its
    shoulder plate)."""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    cob = body & (b > r + 0.12) & (b > g + 0.03)
    out = np.zeros((H, W), bool)
    for seed, (x0, x1, y0, y1) in (((590, 195), (530, 630, 150, 300)), ((790, 200), (720, 850, 150, 300))):
        lim = np.zeros((H, W), bool)
        lim[y0:y1, x0:x1] = cob[y0:y1, x0:x1]
        m = np.zeros((H, W), bool)
        m[seed[1], seed[0]] = True
        while True:
            n = (m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & lim
            if (n == m).all():
                break
            m = n
        out |= m
    closed = blur(out.astype(float), 3) > 0.35
    return (closed & body) | out


def arm(c, body, back, top):
    """The traced arm taken out (the room behind it again) and the modelled one put in; its shadow
    on the table. Returns the body's new mask."""
    y, x = grid(H, W)
    old = body & (x < 563) & (y > 195)  # his traced right arm
    c[old] = back[old]
    body = body & ~old
    pads = pauldrons(c, body)
    v = build()
    col, m = light(v)
    shell = m & (v.z > 33)
    m &= ~(pads & ~shell)  # the arms come out from under the shoulder plates
    # What the lames leave of the traced plates is the undersuit's shoulder under them.
    lum = c @ np.array([0.3, 0.59, 0.11])
    grey = body & (np.abs(c[..., 0] - c[..., 2]) < 0.14) & (lum > 0.3) & (x > 560) & (x < 645) & (y > 165) & (y < 215)
    # Only on his right (our left): on his left the traced plate meets the collar (the user,
    # 2026-12-21: it had gone).
    rest = (pads | grey) & ~shell & (x < 700)  # with the traced plate's grey shine
    c[rest] = ramp(np.clip(lum * 1.3, 0, 1), SUIT)[rest]
    # The traced pad's tip left above the shell on his right is the room again (the user,
    # 2026-12-21: a dark spike over the pauldron by the neck).
    above = rest & (x < 618) & (np.cumsum(shell, axis=0) == 0)
    c[above] = back[above]
    body = body & ~above
    # The plates' lower rims shade the arms under them.
    over = pads | shell
    near = np.zeros((H, W))
    for k in range(1, 9):
        near = np.maximum(near, np.roll(over, k, 0) * (1 - k / 9))
    col[~shell] *= (1 - 0.6 * near[~shell])[..., None]
    # Each pauldron's rolled rim along its lower edge: a lit lip, a dark groove just inside it.
    # The shell's single trim, a little above its lower edge, and its edge's shade over the lame.
    for edge_, inner in v.shells:
        for off, k, colr in ((-6, 0.45, '#a8b8ff'), (-5, 0.5, '#050a2a')):
            t = shell & inner & (np.abs(y - (edge_ + off)) < 0.5)
            col[t] = col[t] * (1 - k) + hexf(colr) * k
        for k, f in ((0, 0.45), (1, 0.65), (2, 0.85)):
            t = shell & inner & (np.abs(y - (edge_ + 1 + k)) < 0.5)
            col[t] *= f
    # The shadow: the hands and the forearms cast away from the globe, down on the table.
    cast = np.roll(np.roll(m, 3, 0), 7, 1) | np.roll(np.roll(m, 1, 0), 3, 1)
    sh = blur((cast & (y >= top + 2)).astype(float), 3) * (y >= top + 2)
    c *= (1 - 0.7 * np.clip(sh * 1.6, 0, 1))[..., None]
    plate = m & (v.mat == 0)
    # The leather's grain; the plates' wear as on the traced armour round them (the user,
    # 2026-12-21: not smooth plastic): a grain, scuffs, pale scratches, the trim along the top,
    # each plate's bevel lit on its top and dark under it (plates() in adv_terran.py).
    col *= (1 + 0.05 * noise(H, W, 21, 2) * (v.mat == 2) + 0.1 * noise(H, W, 22, 1) * (v.mat == 0))[..., None]
    rnd = np.random.default_rng(29)
    ys, xs = np.nonzero(plate)
    for i in rnd.choice(len(xs), len(xs) // 110, replace=False):  # scuffs, a few pixels each
        for k in range(rnd.integers(1, 4)):
            px, py = xs[i] + k, ys[i] + rnd.integers(0, 2)
            if plate[py, px]:
                col[py, px] = col[py, px] * 0.35 + hexf('#050a2a') * 0.4
    for i in rnd.choice(len(xs), len(xs) // 420, replace=False):  # scratches, thin and pale
        ang, n = rnd.uniform(-0.6, 0.6) + (rnd.random() < 0.5) * np.pi / 2, rnd.integers(3, 7)
        for k in range(n):
            px, py = int(round(xs[i] + np.cos(ang) * k)), int(round(ys[i] + np.sin(ang) * k))
            if plate[py, px]:
                col[py, px] = col[py, px] * 0.45 + hexf('#9ab0ff') * 0.55
    for (ax, ay), (bx, by) in v.trims:  # a raised trim along the vambrace's top
        dx, dy = bx - ax, by - ay
        L = np.hypot(dx, dy)
        dx, dy = dx / L, dy / L
        for t in np.arange(4, L - 4, 0.5):
            for off, k, colr in ((-13.5, 0.5, '#a8b8ff'), (-12.5, 0.55, '#050a2a')):
                px, py = int(round(ax + dx * t + dy * off)), int(round(ay + dy * t - dx * off))
                if plate[py, px] and v.z[py, px] < 33:  # not across the pauldrons
                    col[py, px] = col[py, px] * (1 - k) + hexf(colr) * k
    lit = plate & ~np.roll(plate, 1, 0)
    col[lit] = col[lit] * 0.45 + hexf('#a8b8ff') * 0.55
    under = plate & ~np.roll(plate, -1, 0)
    col[under] = col[under] * 0.4 + hexf('#050a2a') * 0.4
    for (ax, ay), (bx, by), depth in v.folds:
        n = int(max(abs(bx - ax), abs(by - ay)) * 2) + 1
        for t in np.linspace(0, 1, n):
            px, py = int(round(ax + (bx - ax) * t)), int(round(ay + (by - ay) * t))
            if m[py, px]:
                col[py, px] *= 1 - depth
                if m[py, px - 1]:  # its lip catching the globe's light, on the left
                    col[py, px - 1] = col[py, px - 1] * (1 - depth * 0.1) + HOLO_LIGHT * 0.06 * depth
    # The gloves' local contrast halved: half of each pixel taken from the glove's own blur, so the
    # fingers read as gentle bumps on one smooth glove (the user, 2026-12-21).
    g = m & (v.mat == 2)
    w = blur(g.astype(float), 3)
    soft = np.stack([blur(np.where(g, col[..., k], 0), 3) for k in range(3)], -1) / np.maximum(w, 1e-3)[..., None]
    col[g] = col[g] * 0.5 + soft[g] * 0.5
    c[m] = col[m]
    return body | m, g
