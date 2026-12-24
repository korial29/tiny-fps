"""The raid's runners cut out of the user's picture and jointed (2026-12-24: "les xeno courent", two of them on
trial, then all fifteen). A figure is a body, a tail and limbs, each limb a few pieces cut along its bones. A pose says
where the joints are; every piece is laid along its new bone, enlarged eight times by Scale2x before
it is turned, so its lines stay whole and no colour is mixed. What a turn would spoil, the rim of light and
the dark line round a limb, is taken off the pieces and put back by the way each edge faces: the rift is on
the right in every pose. Pose 0 is the picture itself, untouched."""
from collections import namedtuple

import numpy as np

from .raid_given import H, W, poly
from .raid_plate import rebuilt, spread

# A limb's piece: its outline in the picture and its bone there, from joint to joint.
Piece = namedtuple('Piece', 'outline a b')
# A limb's piece on the small ones, too thin to be cut (2026-12-24): drawn from joint to joint, its half width at
# each end, in the figure's own hide.
Stick = namedtuple('Stick', 'a b w0 w1')
# A spur, whole in every pose: its outline, the limb it grows from and which of its pieces it turns with.
Horn = namedtuple('Horn', 'outline limb piece')
# A shadow on the ground: its outline, and in each pose after the first how far right it goes with the foot.
Shade = namedtuple('Shade', 'outline shifts')
# A limb: its pieces from the root out, and how far from its root its edges stay unlit (where it joins the body).
Limb = namedtuple('Limb', 'pieces root')
# A runner. `body`: its outline; `tail`: its outline and its middle line from the root; `limbs` by name;
# `order`: from the farthest; `rim`: eight colours of its lit edge, by the way it faces, from the right
# clockwise; `line`: the dark one round it; `poses`: after the picture's own; `sway`: the tail's reach; `spurs`: what
# else of it the picture shows; `trim`: pixels its limbs' outlines hold of that dark line; `horns`; `shade`.
# No `rim`: read off the figure itself (lights()). `hide`: its sticks' colours, dark, middle and lit.
Runner = namedtuple('Runner', 'body tail limbs order rim line poses sway spurs trim horns shade hide',
                    defaults=((), 0, (), None, None))
# A pose: the body's place (dx, dy) and its nod (pixels down at the head for each up at the tail), the limbs'
# joints after the root, which follows the body, the tail's place in its wave (turns), and how far its back
# arches (pixels up at its middle).
Pose = namedtuple('Pose', 'move nod joints wave arch', defaults=(0,))
UP = 3  # Scale2x, three times


def packed(rgb8):
    return (rgb8[..., 0].astype(int) << 16) | (rgb8[..., 1].astype(int) << 8) | rgb8[..., 2]


def opened(c):
    return np.stack([c >> 16 & 255, c >> 8 & 255, c & 255], -1).astype(np.uint8)


def doubled(c):
    """Scale2x of whole numbers (realism.scale2x, on packed colours or a mask)."""
    p = np.pad(c, 1, mode='edge')
    b, d, f, h = p[:-2, 1:-1], p[1:-1, :-2], p[1:-1, 2:], p[2:, 1:-1]
    out = c.repeat(2, 0).repeat(2, 1)
    out[0::2, 0::2] = np.where((d == b) & (b != f) & (d != h), d, c)
    out[0::2, 1::2] = np.where((b == f) & (b != d) & (f != h), f, c)
    out[1::2, 0::2] = np.where((d == h) & (d != b) & (h != f), d, c)
    out[1::2, 1::2] = np.where((h == f) & (d != h) & (b != f), f, c)
    return out


def flooded(c, known, over):
    """The packed colours `c` carried from `known` out over `over`, each pixel from its nearest neighbour."""
    c, known = c.copy(), known.copy()
    while (over & ~known).any():
        before = known.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            take = np.roll(before, (dy, dx), (0, 1)) & ~known & over
            c[take] = np.roll(c, (dy, dx), (0, 1))[take]
            known |= take
        if (known == before).all():
            break
    return c


def hide(pic):
    """The hide itself: cold, where the rims and the ground are warm."""
    return pic[..., 2].astype(int) > pic[..., 0].astype(int) + 3


def deep(m, r):
    return ~spread(~m, r)


def cut(pic, piece, figure, over):
    """The piece's colours and mask, enlarged, its rim of light replaced by the hide just inside it, and so what
    another limb hid of it (`over`)."""
    m = poly(piece.outline)
    ys, xs = np.nonzero(m)
    box = slice(max(0, ys.min() - 4), ys.max() + 5), slice(max(0, xs.min() - 4), xs.max() + 5)
    for r in (3, 2, 1):  # a thin limb is all rim: as deep as leaves it something
        core = m & deep(figure, r) & hide(pic) & ~over
        if core.sum() > 0.25 * m.sum():
            break
    dim = core & (pic @ np.array([0.3, 0.59, 0.11]) < 110)  # a shine stays where it is
    c = np.where(core, packed(pic), flooded(packed(pic), dim, spread(m, 4)))[box]
    k = m[box].astype(int)
    for _ in range(UP):
        c, k = doubled(c), doubled(k)
    return c, k > 0, (box[1].start, box[0].start)


def strip(points, w0, w1):
    """The outline of a ribbon along the points, its half width from w0 to w1."""
    p = np.array(points, float)
    way = np.gradient(p, axis=0)
    side = np.stack([-way[:, 1], way[:, 0]], -1) / np.hypot(*way.T)[:, None] * np.linspace(w0, w1, len(p))[:, None]
    return [tuple(v) for v in (*(p + side), *(p - side)[::-1])]


def across(a, b, w0, w1):
    """How deep each pixel is in a stick from a to b (1 at its middle, 0 at its edge), and which side of it."""
    (ax, ay), (bx, by) = a, b
    y, x = np.mgrid[0:H, 0:W]
    dx, dy = bx - ax, by - ay
    long = max(1e-6, dx * dx + dy * dy)
    t = np.clip(((x - ax) * dx + (y - ay) * dy) / long, 0, 1)
    off = np.hypot(x - ax - t * dx, y - ay - t * dy)
    return 1 - off / (w0 + (w1 - w0) * t), (x - ax) * dy - (y - ay) * dx


def shape(piece):
    """The pixels a limb's piece covers in the picture."""
    return poly(piece.outline) if isinstance(piece, Piece) else across(*piece)[0] >= 0


def lights(pic, figure):
    """The light on a figure, read off its own edge: the colour met most for each way it faces."""
    rim, way, ink = figure & ~deep(figure, 2), facing(figure), packed(pic)
    luma = pic @ np.array([0.3, 0.59, 0.11])
    rims = []
    for k in range(8):
        c, n = np.unique(ink[rim & (way == k) & (luma > 34) & (luma < 150)], return_counts=True)
        rims.append(tuple(int(v) for v in opened(c[np.argmax(n)])) if len(c) and n.max() > 1 else None)
    return [c or rims[k - 1] or rims[(k + 1) % 8] or (60, 40, 60) for k, c in enumerate(rims)]


def drawn(canvas, on, piece, hide, a, b):
    """Draws a stick along the bone a-b, lit down one side of its middle."""
    depth, side = across(a, b, piece.w0, piece.w1)
    dark, mid, lit = (packed(np.array(c)) for c in hide)
    m = depth >= 0
    canvas[m] = np.where(side <= 0, dark, np.where(depth > 0.65, lit, mid))[m]
    return on | m


def laid(canvas, on, stock, piece, a, b):
    """Lays the piece along the bone a-b."""
    c, k, (x0, y0) = stock
    p, q, a, b = (np.array(v, float) for v in (piece.a, piece.b, a, b))
    L, M = np.hypot(*(q - p)), np.hypot(*(b - a))
    d, e = (q - p) / L, (b - a) / M
    y, x = np.mgrid[0:H, 0:W]
    vx, vy = x - a[0], y - a[1]
    u, v = (vx * e[0] + vy * e[1]) * L / M, -vx * e[1] + vy * e[0]
    s = 1 << UP
    sx = np.floor((p[0] + u * d[0] - v * d[1] - x0 + 0.5) * s).astype(int)
    sy = np.floor((p[1] + u * d[1] + v * d[0] - y0 + 0.5) * s).astype(int)
    hit = (sx >= 0) & (sy >= 0) & (sx < k.shape[1]) & (sy < k.shape[0])
    hit[hit] = k[sy[hit], sx[hit]]
    canvas[hit] = c[sy[hit], sx[hit]]
    return on | hit


def facing(m):
    """The way the edge of the mask faces at each pixel, outwards: an angle in eighths of a turn from the right, clockwise."""
    f = np.pad(m.astype(float), 3, mode='edge')
    for axis in (0, 1):
        f = sum(np.roll(f, k, axis) for k in (-2, -1, 0, 1, 2))
    gy, gx = np.gradient(-f)
    return (np.round(np.arctan2(gy, gx)[3:-3, 3:-3] / (np.pi / 4)).astype(int)) % 8


def limb(out, pic, figure, over, runner, part, joints, horns=()):
    """Draws a limb with its joints there, its light and its line put back."""
    c, on = np.zeros((H, W), int), np.zeros((H, W), bool)
    for piece, a, b in reversed(list(zip(part.pieces, joints, joints[1:]))):
        if isinstance(piece, Stick):
            on = drawn(c, on, piece, runner.hide, a, b)
        else:
            on = laid(c, on, cut(pic, piece, figure, over), piece, a, b)
    whole = deep(deep(spread(on, 1), 1) | on, runner.trim)  # the joints' notches closed
    c = flooded(c, on, whole)
    for horn in horns:  # after the closing and the trim, which ate their points
        bone = part.pieces[horn.piece]
        grown, tip = np.zeros((H, W), int), np.zeros((H, W), bool)
        tip = laid(grown, tip, cut(pic, bone._replace(outline=horn.outline), figure, tip), bone, *joints[horn.piece:horn.piece + 2])
        c = np.where(tip & ~whole, grown, c)
        whole |= tip
    m = np.pad(whole, 1, mode='edge')
    rim = whole & ~(m[:-2, 1:-1] & m[2:, 1:-1] & m[1:-1, :-2] & m[1:-1, 2:])
    y, x = np.mgrid[0:H, 0:W]
    free = np.hypot(x - joints[0][0], y - joints[0][1]) > part.root
    line = spread(whole) & ~whole & free
    out[line] = runner.line
    out[whole] = opened(c)[whole]
    light = np.array(runner.rim)[facing(whole)]
    out[rim & free] = light[rim & free]


def middle(points, n=160):
    """A smooth line through the points: n places along it, evenly, and its direction at each."""
    p = np.array(points, float)
    for _ in range(3):  # corners cut (Chaikin)
        q = np.empty((2 * len(p) - 2, 2))
        q[0::2], q[1::2] = p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75
        p = np.concatenate([p[:1], q, p[-1:]])
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    at = np.linspace(0, run[-1], n)
    line = np.stack([np.interp(at, run, p[:, k]) for k in (0, 1)], -1)
    way = np.gradient(line, axis=0)
    return line, way / np.hypot(*way.T)[:, None]


def tail(out, pic, runner, pose):
    """Draws the tail, bent along its line: a wave runs down it, wider to the tip, its root on the body."""
    outline, points = runner.tail
    line, way = middle(points)
    s = np.linspace(0, 1, len(line))
    reach, turns = runner.sway

    def swing(t):
        return np.stack([np.sin(2 * np.pi * (t - turns * s) + 0.9), np.sin(2 * np.pi * (t - turns * s))], -1) * reach

    bent = line + (swing(pose.wave) - swing(0)) * (s ** 1.3)[:, None] + np.array(pose.move) * (1 - s * 0.6)[:, None]
    bent[:, 0] = np.maximum(bent[:, 0], np.minimum(line[:, 0], 6))  # inside the picture
    to = np.gradient(bent, axis=0)
    to /= np.hypot(*to.T)[:, None]
    m = spread(poly(outline))
    y, x = np.mgrid[0:H, 0:W]
    lo, hi = bent.min(0).astype(int) - 14, bent.max(0).astype(int) + 15
    box = slice(max(0, lo[1]), min(H, hi[1])), slice(max(0, lo[0]), min(W, hi[0]))
    px, py = x[box].ravel(), y[box].ravel()
    k = np.argmin((px[:, None] - bent[:, 0]) ** 2 + (py[:, None] - bent[:, 1]) ** 2, axis=1)
    dx, dy = px - bent[k, 0], py - bent[k, 1]
    u, v = dx * to[k, 0] + dy * to[k, 1], dy * to[k, 0] - dx * to[k, 1]
    sx = np.round(line[k, 0] + u * way[k, 0] - v * way[k, 1]).astype(int)
    sy = np.round(line[k, 1] + u * way[k, 1] + v * way[k, 0]).astype(int)
    hit = (sx >= 0) & (sy >= 0) & (sx < W) & (sy < H)
    hit[hit] = m[sy[hit], sx[hit]]
    out[py[hit], px[hit]] = pic[sy[hit], sx[hit]]


def outlines(runner):
    return [runner.body, runner.tail[0], *(p.outline for part in runner.limbs.values() for p in part.pieces if isinstance(p, Piece)),
            *runner.spurs, *(h.outline for h in runner.horns)]


def silhouette(runner):
    sticks = [shape(p) for part in runner.limbs.values() for p in part.pieces if isinstance(p, Stick)]
    return np.logical_or.reduce([poly(o) for o in outlines(runner)] + sticks)


def covered(runner):
    """What the figure and its shadow hide of the ground, for the plate."""
    m = silhouette(runner)
    return m | poly(runner.shade.outline) if runner.shade else m


def bared(pic, runner):
    """The body alone, what its limbs hid of it rebuilt from its own hide; and its mask."""
    m = poly(runner.body)
    over = np.logical_or.reduce([shape(p) for part in runner.limbs.values() for p in part.pieces])
    hidden = m & spread(over, 1)
    seen = m & ~hidden
    ys, xs = np.nonzero(m)
    if ys.max() - ys.min() > 60:
        own = m & hide(pic)
        warm = pic[..., 0].astype(int) > pic[..., 2].astype(int) + 12
        box = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
        out = pic.copy()
        out[box] = rebuilt(pic[box], hidden[box], (~spread(own) | warm)[box], reach=(60, 50), stray=0.05)
    else:
        out = opened(flooded(packed(pic), seen & deep(silhouette(runner), 2) & hide(pic), hidden))
        out = np.where(hidden[..., None], out, pic)
    return out, (spread(m) & ~spread(over, 1)) | m


def run(under, pic, runner, k):
    """`under` (the picture with nobody there) with the runner in its pose k >= 1."""
    pose, out, figure = runner.poses[k - 1], under.copy(), silhouette(runner)
    if runner.rim is None:
        runner = runner._replace(rim=lights(pic, figure))
    if runner.shade:
        m = poly(runner.shade.outline)
        ys, xs = np.nonzero(m)
        out[ys, xs + runner.shade.shifts[k - 1]] = pic[ys, xs]
    (mx, my), limbs = pose.move, runner.limbs
    for name in runner.order:
        if name == 'tail':
            tail(out, pic, runner, pose)
        elif name == 'body':
            # The small ones keep their hips as painted, under the legs.
            own, m = bared(pic, runner) if any(isinstance(p, Piece) for part in limbs.values() for p in part.pieces) else (pic, bared(pic, runner)[1])
            xs = np.nonzero(m)[1]
            mid, half = (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) / 2
            for x in range(xs.min(), xs.max() + 1):  # a column at a time: the nod costs each line one step
                t = (x - mid) / half
                dy = my + int(round(pose.nod * t - pose.arch * (1 - t * t)))
                ys = np.nonzero(m[:, x])[0]
                ys = ys[ys + dy < H]
                out[ys + dy, x + mx] = own[ys, x]
        else:
            root = np.array(limbs[name].pieces[0].a) + pose.move
            later = [shape(p) for other in runner.order[runner.order.index(name) + 1:] if other in limbs
                     for p in limbs[other].pieces]
            # An arm keeps all it shows: cut round the other one, the far hand had a dark hole.
            over = np.logical_or.reduce(later) if name in ('near', 'far') else np.zeros((H, W), bool)
            limb(out, pic, figure, over, runner, limbs[name], [tuple(root), *pose.joints[name]],
                 [h for h in runner.horns if h.limb == name])
    return out
