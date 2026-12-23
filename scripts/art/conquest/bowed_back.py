"""The shoulder and the back of the Terran intro's kneeling marine (terran_hd.py), remade in relief (the
user, 2026-12-23: "une partie de son épaule gauche qui touche le sol est cropé au niveau de l'épaule",
then "il faut reprendre l'épaule et une partie du dos"). With the arm straight down from a level chest
the game's skinning folds the shoulder in: the front of the deltoid sinks into the jacket, leaving the
stands seen between chest and sleeve, the sleeve's back stretches into a flat flap, and the uniform's
dark side panel lies behind it like a hole.

`mould(view, at)` lays one relief over that part of the staged body before it is lit: a few rounded volumes
melted together (the shoulder, the arm, the chest, the ribs), then the shoulder blade, the armhole's
seam and the folds pulled from the armpit to the belt. The scene's lamps then light it as the rest.
Places are the picture's pixels, z too, towards us from his feet's origin."""
import numpy as np

from .realism import blur
from .solid import SS, unit

SCALE = 158  # terran_hd's `stand(... 'land' ...)`

# Where the relief takes over, clear of the collar's seam, the arm's patch, the belt and the hem.
PART = ((757, 190), (770, 189), (779, 196), (790, 202), (806, 212), (824, 227), (819, 236), (812, 247), (801, 259), (789, 253),
        (780, 247), (779, 246), (750, 246), (750, 254), (745, 253), (741, 240), (737, 232), (739, 227.5), (748, 227), (754, 222), (757, 211))
# His back's outline, pushed up a little over the shoulder that carries him.
HUMP = ((756, 200), (756, 194.4), (760, 193.6), (765, 193.4), (769, 194.4), (775, 198), (783, 203.6), (789, 208), (780, 212))
# Rounded limbs, each a run of (x, y, z, radius). The shoulder stands 13 px over the game's joint, which
# hung it level with his mouth on an upper arm of 1.2 heads (the user, 2026-12-23: "l'épaule est trop
# basse par rapport au cou et tête ?"): on a straight arm the ground pushes it up beside the neck. The
# game's arm is at its full reach there, so the pose could not raise it with the fist in the sand.
LIMBS = (
    ((769, 220, 39, 15.5), (766, 236, 42, 14.5), (762, 262, 44, 13.5)),  # the deltoid into the arm
    ((752, 211, 28, 18.0), (767, 212, 24, 19.0)),  # the trapezius, short from the neck
    ((770, 221, 10, 25.0), (795, 234, 4, 25.0), (824, 247, -7, 25.0)),  # the ribs, down to the belt
    ((751, 229, 14, 18.0), (766, 236, 12, 18.0)),  # the chest, behind the arm
)
MELT = 3.0
ARMHOLE = ((748, 249), (748, 240), (751, 228), (754, 217), (760, 208), (768, 204), (777, 206), (783, 214), (784, 224), (782, 234), (778, 244))
# The jacket's front in the arm's shade, between the shoulder and the rifle's butt.
CHEST = ((735, 232), (737, 226), (748, 226), (754, 219), (751, 228), (748, 240), (749, 256), (743, 256), (740, 240))
# Folds of the cloth: a run, its height, its half width.
FOLDS = (
    (((781, 238), (791, 244), (804, 249)), 3.2, 1.9),
    (((783, 232), (795, 235), (811, 241)), 3.0, 2.0),
    (((785, 226), (795, 226), (807, 231)), 2.0, 2.0),
    (((752, 238), (760, 242), (770, 240)), 1.4, 1.7),
    (((776, 245), (768, 249), (758, 248)), 1.4, 1.6),
)
# The uniform's darker side panel, bent round the ribs.
PANEL = ((784, 229), (792, 226), (802, 228), (811, 233), (819, 239), (812, 247), (803, 253), (795, 247), (787, 243), (781, 240))


def inside(poly, x, y):
    """Whether each (x, y) lies in the polygon."""
    hit = np.zeros(x.shape, bool)
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if ay != by:
            hit ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return hit


def run(points, x, y):
    """Each (x, y)'s distance to the polyline `points` and how far along it, 0 to 1; the values past the
    second of each point there, between its two ends."""
    best = np.full(x.shape, np.inf)
    far = np.zeros(x.shape)
    vals = np.zeros(x.shape + (len(points[0]) - 2,))
    n = len(points) - 1
    for i, (a, b) in enumerate(zip(points, points[1:])):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1)
        d = np.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
        near = d < best
        best[near], far[near] = d[near], ((i + t) / n)[near]
        for k in range(vals.shape[-1]):
            vals[..., k][near] = (a[k + 2] + t * (b[k + 2] - a[k + 2]))[near]
    return best, far, vals


def relief(x, y):
    """The height towards us at each (x, y)."""
    total = 0
    for limb in LIMBS:
        d, _, v = run(limb, x, y)
        z, r = v[..., 0], v[..., 1]
        q = np.clip(d / r, 0, 0.97)
        h = z + r * np.sqrt(1 - q * q) - np.clip(d - 0.97 * r, 0, None) * 4
        total = total + np.exp(np.clip(h / MELT, -60, 60))
    h = MELT * np.log(total)
    # The shoulder blade, drawn out by the arm, its lower corner the sharper; the hollow under it.
    u, w = (x - 793) * 0.88 + (y - 217) * 0.47, -(x - 793) * 0.47 + (y - 217) * 0.88
    h += 4.0 * np.exp(-(u / 9.5) ** 2 - (w / 6.5) ** 2) - 1.5 * np.exp(-((u - 3) / 11) ** 2 - ((w - 10) / 3) ** 2)
    d, _, _ = run(ARMHOLE, x, y)
    h -= 2.2 * np.exp(-(d / 1.2) ** 2)
    for line, high, wide in FOLDS:
        d, t, _ = run(line, x, y)
        h += high * np.exp(-(d / wide) ** 2) * (1 - 0.75 * t)
    return h


def mould(g, at):
    """The view `g` of the body standing at the pixel `at`, its shoulder and back remade."""
    ox, oy = round(at[0] - g.box[0]), round(at[1] - g.box[1])
    rows, cols = np.mgrid[:g.on.shape[0], :g.on.shape[1]]
    x, y = (cols + 0.5) / SS + ox, (rows + 0.5) / SS + oy
    r, gr, b = (g.colour[..., i] for i in range(3))
    cloth = (r > 4 * gr) & (r > 4 * b) & (g.layer > -1.05)
    part = inside(PART, x, y)
    gap = part & ~g.on
    gap &= ((y > 226) & (x < 770)) | inside(HUMP, x, y)  # the rest of his outline stays the model's
    lay = part & ((g.on & (cloth | (x < 800))) & (g.layer > -1.05) | gap)
    k = np.clip(blur(part.astype(float), 3) * 2 - 1, 0, 1)
    k = np.where(gap, 1.0, k) * lay
    h = relief(x, y)
    hy, hx = np.gradient(h, 1 / SS)
    n = unit(np.stack([-hx, hy, np.ones_like(h)], -1))
    dark = np.clip(blur(inside(PANEL, x, y).astype(float), 2), 0, 1)
    red = 0.95 - 0.5 * dark
    red = red - 0.7 * np.clip(blur(inside(CHEST, x, y).astype(float), 1), 0, 1)
    seam = np.exp(-(run(ARMHOLE, x, y)[0] / 0.8) ** 2)
    red = red * (1 - 0.8 * seam)
    colour = np.stack([red, red * 0.01, red * 0.01], -1)
    k = k[..., None]
    place = g.place.copy()
    place[gap] = np.stack([(x - at[0]) / SCALE, (at[1] - y) / SCALE, h / SCALE], -1)[gap]
    z = place[..., 2] * (1 - k[..., 0]) + h / SCALE * k[..., 0]
    depth = np.where(gap, 9 - h / SCALE, g.depth - (z - place[..., 2]))
    place[..., 2] = z
    return g._replace(colour=g.colour * (1 - k) + colour * k, normal=unit(g.normal * (1 - k) + n * k + 1e-9), place=place,
                      depth=np.where(lay, depth, g.depth), on=g.on | gap, layer=np.where(gap, -1.0, g.layer))
