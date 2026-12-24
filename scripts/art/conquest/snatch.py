"""The Dictator snatches his fighters: the light of the three intros (the user, 2026-12-23: "celle où on
téléporte les participants devant le dictator ... améliorer les postures et réalisme"). Before it the
beams left the ends of the balcony and burnt the feet white.

- `beams`: a shaft from each of his fists and from the gem on his breast, thin and white where he
  throws it, wide and clear down to the sand where it sets a fighter down, always behind him: the feet
  stay dark on lit sand;
- `pool`: the ring on the sand, the sand's own grain lit round it, dust rolling off its edge;
- `stand`: a staged body (solid.py) lit by it all and put on the picture, its shadow thrown along the
  sand from its own feet, dark under its soles;
- `arriving`: one the light has not finished setting down, his back still drawn in scan lines."""
import numpy as np

from .arena import SANDY
from .realism import blur, edge, grid, paste, place, selout
from .solid import Lamp, SS, down, shade, unit, view

W, H = 960, 360
GOLD = np.array([1.0, 0.80, 0.46])
WHITE = np.array([1.0, 0.95, 0.82])
FISTS = ((431, 82), (529, 82))  # just past dictator_hd.king's fists on the armrests, at (480, 12)
GEM = (480, 66)  # the sun on his breast, under his beard
SKY = ((0.10, 0.10, 0.19), (0.11, 0.075, 0.06))  # the stands' cool dark above, the lit sand below


def shaft(c, source, foot, w1, k=1.0, cover=None, bare=0.0):
    """A beam from `source` to `foot`, w1 wide there; `cover` keeps it off what stands before it.
    `bare`: the share of its length without the white core, where it passes over him."""
    y, x = grid(H, W)
    (sx, sy), (fx, fy) = source, foot
    L = np.hypot(fx - sx, fy - sy)
    ux, uy = (fx - sx) / L, (fy - sy) / L
    t = ((x - sx) * ux + (y - sy) * uy) / L
    d = np.abs((x - sx) * -uy + (y - sy) * ux) / (2 + (w1 / 2 - 2) * np.clip(t, 0, 1))
    # It ends on the pool's own ellipse, never short of it (the review of 2026-12-23: the beams died
    # halfway and nothing said the men had just been set down).
    end = np.sqrt(np.clip(1 - ((x - fx) / (w1 / 2)) ** 2, 0, 1)) * w1 * 0.135
    on = np.clip((fy + end - y) / 5, 0, 1) * (t > 0)
    fall = 0.40 + 0.45 * np.exp(-t * 3.4)
    # A shaft with an edge, brighter along it, fine rays inside: translucent, the stands show through.
    ray = 0.86 + 0.14 * np.sin(((x - sx) * -uy + (y - sy) * ux) / (2 + (w1 / 2 - 2) * np.clip(t, 0, 1)) * 11 + sx)
    body = (0.62 * np.exp(-(d ** 2) * 1.2) + 0.38 * np.exp(-((d - 0.9) / 0.12) ** 2)) * np.clip((1.12 - d) / 0.16, 0, 1) * ray
    core = np.exp(-(d / 0.3) ** 2) * np.exp(-t * 4.2) * np.clip(0.45 + t * 5, 0, 1)
    if bare:
        core = core * np.clip((t - bare) / 0.3, 0, 1)
        fall = fall * np.clip(0.3 + 0.7 * (t - bare) / 0.05, 0.3, 1)
    add = GOLD * (fall * body * on)[..., None] + WHITE * (0.85 * core * on)[..., None]
    if cover is not None:
        add[cover] = 0
    c += add * k


def beams(c, feet, k=1.0):
    """His three beams, `feet` (x, y, width) from left to right, and the light bursting where he holds them."""
    y, x = grid(H, W)
    for (sx, sy), (fx, fy, w1) in zip((FISTS[0], GEM, FISTS[1]), feet):
        gem = sx == GEM[0]
        shaft(c, (sx, sy), (fx, fy), w1, k, bare=0.12 if gem else 0.0)  # over his robe a veil, his belt whole
        r = np.hypot(x - sx, y - sy)
        c += WHITE * (0.9 * np.exp(-(r / (1.3 if gem else 2.0)) ** 2))[..., None]
        if gem:
            continue
        c += GOLD * (0.24 * np.exp(-(r / 7) ** 2))[..., None]
        ray = np.exp(-(np.minimum(np.abs(x - sx), np.abs(y - sy)) / 0.7) ** 2) * np.exp(-r / 6.0)
        c += WHITE * (0.6 * ray)[..., None]


def pool(c, at, reach, rnd):
    """The sand where a beam lands: lit in its own grain, the ring's thin line, scorched outside it."""
    y, x = grid(H, W)
    px, py = at
    sand = y >= SANDY * 2 + 4
    q = np.hypot((x - px) / reach, (y - py) / (reach * 0.27))
    noise = np.random.default_rng(int(px)).random((H, W))
    grain = 0.82 + 0.36 * blur(noise, 1) + 0.25 * (noise - 0.5)
    glow = np.exp(-(q ** 4) * 0.35) * np.exp(-q * 0.25) * sand
    c *= (1 + 0.8 * glow)[..., None]
    c += GOLD * np.array([1.0, 0.92, 0.85]) * (0.20 * glow * grain)[..., None]
    a = np.arctan2((y - py) / 0.27, x - px)
    wob = 1 + 0.012 * np.sin(a * 7 + px) + 0.008 * np.sin(a * 17)
    for r, w, k in ((1.0, 0.03, 0.62), (0.86, 0.014, 0.26)):
        ring = np.exp(-((q / wob - r) / w) ** 2) * sand
        c += (GOLD * 0.75 + WHITE * 0.25) * (k * ring)[..., None]
    burnt = np.exp(-((q - 1.16) / 0.1) ** 2) * sand * (0.6 + 0.4 * np.sin(a * 23 + noise))
    c *= (1 - 0.35 * np.clip(burnt, 0, 1))[..., None]
    for side in (-1, 1):  # dust rolling off the ring, low, lit from within
        for k in range(9):
            t = rnd.uniform(-0.7, 0.35)
            ox, oy = px + side * reach * (1.02 + 0.03 * k) * np.cos(t), py + reach * 0.27 * np.sin(t) - rnd.uniform(0, 7)
            rr = rnd.uniform(4, 10)
            puff = np.exp(-((x - ox) / (rr * 1.5)) ** 2 - ((y - oy) / (rr * 0.6)) ** 2)
            c += np.array([0.95, 0.72, 0.45]) * (0.085 * puff * (0.7 + 0.6 * noise))[..., None]


def sparks(c, at, reach, rnd, cover, n=46):
    """Grains of sand and light thrown up round him, never over him."""
    px, py = at
    for _ in range(n):
        a, d = rnd.uniform(0, 2 * np.pi), rnd.uniform(0.75, 1.3)
        x = round(px + np.cos(a) * d * reach)
        y = round(py + np.sin(a) * d * reach * 0.27 - rnd.random() ** 2 * 60)
        if 0 <= x < W and 0 <= y < H and not cover[y, x]:
            c[y, x] = c[y, x] * 0.35 + GOLD * rnd.uniform(0.4, 0.75)


def crumple(g, strength=0.5):
    """The normals of cloth creased across the limbs: fine folds in three sizes, laid in the body's own space."""
    p = g.place
    f = (np.sin(p[..., 1] * 95 + 2.2 * np.sin(p[..., 0] * 27) + 1.7 * np.sin(p[..., 2] * 31))
         + 0.7 * np.sin(p[..., 1] * 43 + p[..., 0] * 38 + 2 * np.sin(p[..., 2] * 17))
         + 0.5 * np.sin(p[..., 0] * 80 - p[..., 1] * 60 + 3 * np.sin(p[..., 1] * 21)))
    swell = 0.5 + 0.5 * np.sin(p[..., 1] * 13 + p[..., 0] * 9 + 1.3)
    f = f * swell
    n = g.normal.copy()
    n[..., 0] -= strength * 0.25 * f
    n[..., 1] += strength * 0.85 * f
    return unit(n)


def stand(c, cover, ref, at, scale, deg, dye, lamps, sky=SKY, eye=1.0, dark=0.72, touch=None, rim=0.55, gain=1.0,
          glowing=(1.0, 0.66, 0.25), mould=None):
    """The body `ref` (REFS) on the picture, its feet's origin at the pixel `at`, `scale` pixels a metre,
    seen from `deg`. `dye(view)` gives its albedo, its shine's strength and exponent, its cloth's share
    and what glows (of the colour `glowing`); `lamps[0]` is the light his shadow falls away from. `touch(put, joint)` paints his
    details over it. `mould(view, at)` remakes a part of him before the light. Returns his mask."""
    g = view(ref, scale, deg, eye)
    if mould:
        g = mould(g, at)
    albedo, strength, power, cloth, glow = dye(g)
    n = unit(g.normal * (1 - cloth[..., None]) + crumple(g) * cloth[..., None])
    lit = shade(g, albedo, (strength, power), lamps, sky, n) * gain
    lit = np.where(glow[..., None] > 0, glow[..., None] * np.array(glowing), lit)
    lin, full = down(lit, g.on)
    col = np.clip(lin / (1 + 0.18 * lin), 0, 1) ** (1 / 2.2)
    m = full > 0.5
    x, y = round(at[0] - g.box[0]), round(at[1] - g.box[1])
    body = place(m, x, y, H, W)
    # His shadow, thrown from the lamp along the sand, each part from its own height; then his weight.
    to = unit(lamps[0].to)
    p = g.place[g.on][::3]
    fallen = p - to * (np.clip(p[:, 1], 0, None) / max(to[1], 0.2))[:, None]
    s = np.zeros((H, W))
    k = np.zeros((H, W))
    sx, sy = g.cast(fallen)
    ix, iy = np.round(sx + x).astype(int), np.round(sy + y).astype(int)
    ok = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
    np.maximum.at(s, (iy[ok], ix[ok]), np.clip(1 - 0.35 * p[ok, 1], 0.3, 1))
    low = p[p[:, 1] < 0.035]
    sx, sy = g.cast(low * [1, 0, 1])
    ix, iy = np.round(sx + x).astype(int), np.round(sy + y + 1).astype(int)
    ok = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
    k[iy[ok], ix[ok]] = 1
    s = np.clip(blur(s, 1) * 1.25, 0, 1)
    k = np.clip(blur(k, 1) * 2.4, 0, 1) + 0.5 * np.clip(blur(k, 4) * 2, 0, 1)
    s[:SANDY * 2 + 3] = 0
    c *= (1 - dark * s * ~body)[..., None]
    c *= (1 - np.clip(0.8 * k, 0, 0.85) * ~body)[..., None]
    # The halo's thread of light on the edge turned to it, and a cool one opposite.
    side = 1 if to[0] > 0.12 else -1 if to[0] < -0.12 else 0
    hot = edge(m, 0, -1) | (edge(m, side, 0) if side else edge(m, 1, 0) | edge(m, -1, 0))
    rows = np.arange(m.shape[0])[:, None] / m.shape[0]
    a = rim * (1 - 0.65 * rows)
    col = np.where(hot[..., None], col * (1 - a[..., None]) + GOLD * a[..., None], col)
    if side:
        cool = edge(m, -side, 0) & ~hot
        col[cool] = col[cool] * 0.75 + np.array([0.42, 0.34, 0.66]) * 0.22
    paste(c, cover, col, m, x, y)
    selout(c, body, 0.3)
    if touch:
        def put(px, py, colour, k=1.0):
            """A pixel of detail at (px, py) of the picture, only on him."""
            if 0 <= px < W and 0 <= py < H and body[py, px]:
                c[py, px] = c[py, px] * (1 - k) + np.asarray(colour) * k
        touch(put, [(round(jx + x), round(jy + y)) for jx, jy in g.joints])
    return body


def arriving(c, body, side, top, bottom, deep=13, out=20, step=4):
    """He is still being set down: from `top` to `bottom` his back (to `side`, -1 left) is drawn in level
    scan lines, a row in `step`, that run on past him and die away; between them the cloth is still half light."""
    for y in range(top, bottom):
        xs = np.nonzero(body[y])[0]
        if not len(xs):
            continue
        a = min(1, (y - top + 1) / 14, (bottom - y) / 14)  # in and out over a few rows
        x0 = xs[0] if side < 0 else xs[-1]
        line = (y - top) % step == 0
        for k in range(-round(out * a) if line else 0, deep + 1):
            x = x0 - side * k
            if not 0 <= x < W or (k >= 0 and not body[y, x]):
                continue
            if line:
                b = a * (0.95 * (1 + k / (out * a + 1)) if k < 0 else 0.95 * (1 - k / (deep + 1)))
                c[y, x] = c[y, x] * (1 - b) + (GOLD * 0.45 + WHITE * 0.55) * b
            else:
                b = 0.55 * a * (1 - k / (deep * 0.8 + 1))
                if b > 0:
                    c[y, x] = c[y, x] * (1 - b) + GOLD * 0.75 * b


def streaming(c, body, cover, axis, rnd, n=70, far=34):
    """The last of the beam streaming off a body just set down: loose grains, big and warm at his edge,
    small and dim away from it along `axis`, over nobody (`cover`). His own shape stays whole: with his
    trailing side still dissolved, the edge read as a stain on his hip."""
    (dx, dy) = axis
    edge = body & ~np.roll(body, (round(-dy * 2), round(-dx * 2)), (0, 1))
    edge &= (np.arange(W) - np.nonzero(body)[1].mean()) * dx > 0  # his back, not the top of what he holds
    ys, xs = np.nonzero(edge)
    for _ in range(n):
        k = rnd.randrange(len(ys))
        d = 2 + rnd.random() ** 1.6 * far
        px, py = round(xs[k] + dx * d + rnd.uniform(-1, 1)), round(ys[k] + dy * d + rnd.uniform(-3, 3))
        z = 2 if d < far * 0.3 else 1
        if 0 <= px < W - z and 0 <= py < H - z and not cover[py:py + z, px:px + z].any():
            k = 0.85 * (1 - 0.75 * d / (far + 2))
            c[py:py + z, px:px + z] = c[py:py + z, px:px + z] * (1 - k) + (GOLD * 0.8 + WHITE * 0.2) * k
