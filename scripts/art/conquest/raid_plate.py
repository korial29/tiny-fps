"""The raid's clean plate (2026-12-24): the user's picture without what moves in it, the ground, the hills and
the sky rebuilt behind the runners, the flag, the flashes and the tracers. It is patched from the
picture's own pixels, the nearest in height and distance first, so its dither, its cracks and its fall of light go on;
nothing is averaged, so no colour is new."""
import numpy as np

from .raid_given import APART, FLAG, H, HALOS, W, poly, within
from .realism import B4

# The tracers in the air in the picture (from, to).
TRACERS = (((643, 143), (687, 141)), ((574, 167), (632, 157)), ((494, 208), (543, 194)), ((616, 222), (683, 186)))
# The drone and its light: no sky to copy.
BARRED = ((575, 60, 632, 95),)
# What the wall and its men cover, clear of the flashes' glow: it stays as painted.
WALL = ((727, 136), (746, 136), (745, 126), (753, 126), (754, 135), (759, 138), (759, 158), (756, 168), (745, 168), (745, 164),
        (747, 150), (740, 150), (727, 142))
# The cliff's edge, to the picture's corner: it stays as painted, and no ground is copied from it.
ROCK = ((722, 212), (717, 228), (716, 250), (709, 257), (704, 262), (699, 278), (691, 290), (687, 305), (683, 315), (676, 319), (660, 340),
        (655, 360), (960, 360), (960, 212))
# Where the searchlight falls on the plain: a smooth light, carried across the holes and not patched.
BEAM = ((536, 262), (560, 246), (610, 222), (730, 205), (730, 262), (700, 300), (690, 320), (640, 320), (536, 300))
HALF = 4  # a patch's half width
REACH = (150, 8)  # how far a patch may come from, across and down: the light falls with the height


def spread(m, r=1):
    """The mask grown by r pixels, corners cut."""
    for k in range(r):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        if k % 2:
            m = m | p[:-2, :-2] | p[2:, 2:] | p[:-2, 2:] | p[2:, :-2]
    return m


def lit(pic):
    """The flashes, their glow in the sky and the tracers."""
    y, x = np.mgrid[0:H, 0:W]
    glow = np.logical_or.reduce([np.hypot(x - cx, y - cy) < r + 1 for cx, cy, r in HALOS])
    r, b = pic[..., 0].astype(int), pic[..., 2].astype(int)
    men = poly(WALL) | poly([(px + APART, py) for px, py in WALL])
    spikes = (y > 149) & (x > 754)
    beam = (y - 152) > (x - 757) * -0.6  # the searchlight's, behind the right one: only its warm pixels go
    flash = glow & ~men & ~spikes & ~(beam & (x > 757) & (r <= b))
    flash |= within((696, 128, 723, 149)) | within((760, 131, 775, 146))
    trail = np.zeros((H, W), bool)
    for (ax, ay), (bx, by) in TRACERS:
        t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
        d = np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))
        trail |= (d < 3) | (d < 11) & (t < 0.6) & (y < 212) & (abs(ax - 616) > 9)  # the last has no glow
    return flash, trail


def windows(a, h, w):
    return np.lib.stride_tricks.sliding_window_view(a, (h, w), axis=(0, 1))


def rebuilt(pic, hole, barred, reach=REACH, stray=1.0):
    """`pic` with its `hole` filled, a patch at a time from its rim inwards, the surest place first
    (Criminisi's order: where most is known and a line runs in). `barred`: never copied from.
    `stray`: how much a far patch costs."""
    out, todo = pic.astype(int).copy(), hole.copy()
    H, W = hole.shape
    out[todo] = 0
    trust = (~hole).astype(float)
    source = ~(hole | barred)
    n = 2 * HALF + 1
    while todo.any():
        rim = todo & spread(~todo)
        ys, xs = np.nonzero(rim)
        luma = np.where(todo, np.nan, out @ np.array([0.3, 0.59, 0.11]))
        best, at = -1, None
        for y, x in zip(ys, xs):
            box = slice(max(0, y - HALF), y + HALF + 1), slice(max(0, x - HALF), x + HALF + 1)
            part = luma[box]
            line = np.nanstd(np.nanmean(part, axis=1)) if (~np.isnan(part)).any(1).all() else 0
            score = np.where(todo[box], 0, trust[box]).mean() * (4 + line)
            if score > best:
                best, at = score, (y, x)
        y, x = at
        # The patch, kept inside the picture.
        y0, x0 = min(max(0, y - HALF), H - n), min(max(0, x - HALF), W - n)
        want, known = out[y0:y0 + n, x0:x0 + n], ~todo[y0:y0 + n, x0:x0 + n]
        for grow in (1, 2, 4):  # farther where all is barred near
            top, left = max(0, y0 - reach[1] * grow), max(0, x0 - reach[0] * grow)
            end, right = min(H, y0 + n + reach[1] * grow), min(W, x0 + n + reach[0] * grow)
            fit = windows(source[top:end, left:right], n, n).all((-1, -2))
            if fit.any():
                break
        cy, cx = np.nonzero(fit)
        looks = windows(pic[top:end, left:right].astype(int), n, n)[cy, cx]  # each: channel, row, column
        d = ((looks - want.transpose(2, 0, 1)) ** 2 * known).sum((1, 2, 3)) / max(1, known.sum())
        d = d + stray * (0.35 * np.abs(cx + left - x0) + 6.0 * np.abs(cy + top - y0))
        k = int(np.argmin(d))
        new = todo[y0:y0 + n, x0:x0 + n]
        want[new] = looks[k].transpose(1, 2, 0)[new]
        trust[y0:y0 + n, x0:x0 + n][new] = best / 30
        new[:] = False
    return out.astype(np.uint8)


def islands(m):
    """The mask's separate pieces."""
    left = m.copy()
    while left.any():
        one = np.zeros_like(m)
        one[np.unravel_index(np.argmax(left), m.shape)] = True
        while True:
            grown = spread(one, 2) & m
            if (grown == one).all():
                break
            one = grown
        left &= ~one
        yield one


def patched(pic, hole, barred):
    """rebuilt(), each piece of the hole by itself: the same, many times faster."""
    out = pic.copy()
    for one in islands(hole):
        ys, xs = np.nonzero(one)
        box = (slice(max(0, ys.min() - 4 * REACH[1]), ys.max() + 4 * REACH[1] + 1),
               slice(max(0, xs.min() - 2 * REACH[0]), xs.max() + 2 * REACH[0] + 1))
        new = rebuilt(pic[box], one[box], (barred | hole)[box])
        out[one] = new[one[box]]
    return out


def fade(out, hole, solid, inks=(700, 100, 900, 150), turns=600):
    """The searchlight's soft edge behind the right gunner's fire: the light round the hole carried
    smoothly across it, then dithered between the picture's cold colours. `solid`: throws no light on it;
    `inks`: where its colours are taken; `turns`: how long it spreads."""
    c, open_ = out.astype(float), (~solid).astype(float)[..., None]
    ways = [(k, axis) for k in (1, -1) for axis in (0, 1)]
    count = np.maximum(1, sum(np.roll(open_, k, axis) for k, axis in ways))
    for _ in range(turns):
        mean = sum(np.roll(c * open_, k, axis) for k, axis in ways) / count
        c[hole] = mean[hole]
    near = out[inks[1]:inks[3], inks[0]:inks[2]].reshape(-1, 3)
    inks = np.unique(near[(near[:, 2] > near[:, 0]) & (near[:, 2] < near[:, 1] * 2.2)], axis=0).astype(float)
    for y, x in zip(*np.nonzero(hole)):
        p, q = np.argsort(((inks - c[y, x]) ** 2).sum(-1))[:2]
        way = inks[q] - inks[p]
        out[y, x] = inks[q] if (c[y, x] - inks[p]) @ way / (way @ way) > B4[y & 3, x & 3] + 0.5 else inks[p]


def plate(pic, runners):
    """The picture with none of what moves: no flash, glow or tracer, no flag, none of the `runners`
    (their silhouettes)."""
    flash, trail = lit(pic)
    y, x = np.mgrid[0:H, 0:W]
    cloth = within((FLAG[0], FLAG[1], FLAG[2], FLAG[3] + 2)) & ~within((896, 0, 910, 14)) & ~within((900, 51, 910, 60))  # the pole stays
    rock = poly(ROCK)
    hole = flash | trail | cloth | np.logical_or.reduce([spread(m, 3) for m in runners]) & ~rock
    barred = np.logical_or.reduce([within(box) for box in BARRED]) | (x > 725) & (y > 124) | (x > 893) & (y < 80) | rock
    out = patched(pic, hole, barred)
    fade(out, flash & (x > 757) & (y - 152 > (x - 757) * -0.6 - 16), spread(upper(APART), 2) & ~flash | (y > 149) & (x > 754))
    lit_ground = poly(BEAM) & np.logical_or.reduce([spread(m, 3) for m in runners]) & ~rock
    box = (530, 196, 736, 326)
    part = (slice(box[1], box[3]), slice(box[0], box[2]))
    new = out[part].copy()
    fade(new, lit_ground[part], rock[part], (0, 0, *new.shape[1::-1]), 2500)
    out[part] = new
    # The barrels, warm from their fire, as cold as their middle.
    for px in (723, 775):
        for col in range(px, px + 11):
            for row in (137, 138, 139):
                if int(out[row, col, 0]) > int(out[row, col, 2]) + 8:
                    out[row, col] = pic[row, px + 14 + (col - px) % 4]
    return out


def upper(px):
    """A gunner above his hips, `px` right of the left one: what his shot throws back."""
    return poly([(p + px, q) for p, q in ((722, 135), (744, 135), (744, 125), (754, 125), (755, 134), (758, 137), (758, 153), (746, 153),
                                          (745, 150), (740, 149), (727, 143), (722, 140))])
