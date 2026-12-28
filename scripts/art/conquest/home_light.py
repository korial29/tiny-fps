"""What the three "at home" pictures share (the user, 2026-12-28: "Montre les terrans, krigare et hyoko sur leur
planete avant la téléportation"): a fighter's own world, seconds before the Dictator takes him. Terra Nova is
home_terran.py's; Shirayuki and Jaktmark come on the same model.

- one camera for all: the horizon at HORIZON, the eye EYE metres up, FOCAL pixels of lens, so a body `d`
  metres away stands `scale(d)` pixels a metre with its feet at `floor(d)`;
- `sky`, `stars`, `clouds`, `globe`: a world's air and what hangs in it;
- `solids`: small things built of boxes (a yard in orbit, a tower), lit as the bodies are;
- `stand`: a staged body (scripts/art/pose/, solid.py) put on the ground, its shadow from its own feet;
- `omen`: the first thin gold ring of the teleporter and its motes, the intros' gold, faint: the only
  warm light of the picture, the one thread the three share."""
import numpy as np
from PIL import Image

from .given import fitted, nearest, oklab
from .realism import B4, Picture, blur, edge, grid, paste, place, selout
from .solid import crumple, down, raster, shade, unit, view

W, H = 960, 360
HORIZON, EYE, FOCAL = 160, 1.15, 875.0
GOLD = np.array([1.0, 0.80, 0.46])  # the intros' own light
WHITE = np.array([1.0, 0.95, 0.82])


def scale(d):
    """Pixels a metre, `d` metres away."""
    return FOCAL / d


def floor(d):
    """The row of the ground `d` metres away."""
    return HORIZON + EYE * FOCAL / d


def ground():
    """Each pixel's place on the ground, metres: across from the picture's middle, and away (nan above the horizon)."""
    y, x = grid(H, W)
    with np.errstate(divide='ignore', invalid='ignore'):
        d = np.where(y > HORIZON, EYE * FOCAL / (y + 0.5 - HORIZON), np.nan)
    return (x + 0.5 - W / 2) * d / FOCAL, d


def mix(a, b, k):
    k = np.asarray(k)[..., None]
    return a * (1 - k) + b * k


def step(lo, hi, v):
    """0 below `lo`, 1 above `hi`, smooth between."""
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def ramped(t, stops):
    """The colour of each `t` along `stops` (at, colour), the colours in 0..1."""
    at = [s[0] for s in stops]
    return np.stack([np.interp(t, at, [s[1][k] for s in stops]) for k in range(3)], -1)


def fbm(x, y, seed, octaves=5):
    """Smooth noise at any (x, y), about 0 to 1, halved in size `octaves` times."""
    rnd = np.random.default_rng(seed)
    out, amp, total = np.zeros(np.broadcast(x, y).shape), 1.0, 0.0
    for k in range(octaves):
        lat = rnd.random((64, 64))
        u, v = x * 2 ** k + 7.3 * k, y * 2 ** k + 3.1 * k
        iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
        fu, fv = u - iu, v - iv
        fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
        n = ((lat[iv & 63, iu & 63] * (1 - fu) + lat[iv & 63, (iu + 1) & 63] * fu) * (1 - fv)
             + (lat[(iv + 1) & 63, iu & 63] * (1 - fu) + lat[(iv + 1) & 63, (iu + 1) & 63] * fu) * fv)
        out, total, amp = out + n * amp, total + amp, amp * 0.5
    return out / total


def sky(stops, glow=None):
    """The air from the top (0) to the horizon (1) and below it; `glow` (x, reach, colour): where the sun went down."""
    y, x = grid(H, W)
    c = ramped(np.clip(y / HORIZON, 0, 1), stops)
    if glow:
        gx, reach, colour = glow
        c = c + np.asarray(colour) * (np.exp(-((x - gx) / reach) ** 2) * np.exp(-((HORIZON - y) / 46.0) ** 2))[..., None]
    return c


def stars(c, seed, n=230, low=110):
    """Stars from the top down to the row `low`, fewer and fainter on the way, a few of them crosses."""
    rnd = np.random.default_rng(seed)
    for _ in range(n):
        x, y = int(rnd.integers(1, W - 1)), int(low * rnd.random() ** 1.5) + 1
        k = (0.25 + 0.75 * rnd.random() ** 3) * (1 - y / low) ** 0.7
        tint = np.array([0.80, 0.88, 1.0]) if rnd.random() < 0.8 else np.array([1.0, 0.92, 0.88])
        c[y, x] += tint * k
        if k > 0.62:
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                c[y + dy, x + dx] += tint * k * 0.28


def clouds(c, seed, rows, lit, dark, much=0.5, stretch=5.0):
    """Long clouds between `rows`, `dark` in their body and `lit` on the side of the low sun, under them."""
    y, x = grid(H, W)
    top, bottom = rows
    f = lambda dy: fbm(x / (26.0 * stretch), (y + dy) / 15.0 + 0.25 * fbm(x / 90.0, y / 40.0, seed + 1, 2), seed)
    band = step(top, top + 24, y) * (1 - step(bottom - 14, bottom, y))
    body = step(1 - much, 1 - much + 0.16, f(0)) * band
    under = np.clip((f(0) - f(3.0)) * 7, 0, 1)
    c[:] = mix(c, mix(np.asarray(dark), np.asarray(lit), under), body * 0.85)


def globe(c, at, r, colour, light, seed, dark=0.10, air=None):
    """A moon or a planet: its seas and its craters, lit from the way `light`; `air` its halo's colour."""
    y, x = grid(H, W)
    u, v = (x - at[0]) / r, (y - at[1]) / r
    q = np.hypot(u, v)
    z = np.sqrt(np.clip(1 - q * q, 0, 1))
    n = np.stack([u, -v, z], -1)
    rnd = np.random.default_rng(seed)
    tone = 0.72 + 0.5 * (fbm(u * 2.1 + 5, v * 2.1 + 5, seed, 4) - 0.5) * 1.6
    for _ in range(26):
        cx, cy = rnd.uniform(-0.8, 0.8, 2)
        cr = rnd.uniform(0.05, 0.2)
        d = np.hypot((u - cx) / max(0.35, np.sqrt(max(0, 1 - cx * cx))), v - cy) / cr
        tone += 0.10 * np.exp(-((d - 1) / 0.25) ** 2) - 0.13 * (d < 0.9)
    lam = np.clip(n @ unit(light), 0, 1) ** 0.7
    cover = np.clip((1 - q) * r + 0.5, 0, 1)
    body = np.asarray(colour) * (tone * lam)[..., None]
    c[:] = mix(c, c * (0.75 + dark) + body, cover)
    if air is not None:
        c += np.asarray(air) * (np.exp(-np.clip(q - 1, 0, None) * 2.4) * (q >= 1) * 0.35)[..., None]


def box(at, half, axes=np.eye(3)):
    """The 12 triangles (n, 3, 3) of a box round `at`, `half` its half sizes along `axes` (rows)."""
    out = []
    for k in range(3):
        a, b = (k + 1) % 3, (k + 2) % 3
        for s in (-1, 1):
            p = [np.asarray(at) + s * half[k] * axes[k] + i * half[a] * axes[a] + j * half[b] * axes[b]
                 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            out += [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]
    return np.array(out, float)


def solids(parts, at, size, turn, lights, dark, ss=4):
    """Boxes `parts` (triangles, colour, glow) turned by the matrix `turn`, `size` pixels a unit about the pixel
    `at`, seen from far. `lights` (way, colour) each. Returns its light, how much of each pixel it covers."""
    tri = np.concatenate([p for p, _c, _g in parts]) @ np.asarray(turn).T
    col = np.concatenate([np.tile(c, (len(p), 1)) for p, c, _g in parts])
    own = np.concatenate([np.full(len(p), g) for p, _c, g in parts])
    xy = np.stack([(tri[..., 0] * size + at[0]) * ss, (at[1] - tri[..., 1] * size) * ss], -1)
    _near, on, _w = raster(xy, -tri[..., 2], W * ss, HORIZON * ss)
    n = unit(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]))
    n *= np.where(n[:, 2:] < 0, -1, 1)
    lit = col * (np.asarray(dark) + sum(np.clip(n @ unit(to), 0, 1)[:, None] * np.asarray(k) for to, k in lights))
    lit = lit * (1 - own[:, None]) + col * own[:, None]
    m = (on >= 0).astype(float)
    a = lit[np.where(on < 0, 0, on)] * m[..., None]
    fold = lambda v: v.reshape(HORIZON, ss, W, ss, -1).mean((1, 3))
    share = fold(m)[..., 0]
    out, cover = np.zeros((H, W, 3)), np.zeros((H, W))
    out[:HORIZON] = fold(a) / share.clip(1e-6)[..., None]
    cover[:HORIZON] = share
    return out, cover


def fallen(c, g, x, y, body, to, dark, weight=True):
    """The shadow of the body `g`, its crop at (x, y), thrown along the ground from the lamp's way `to`, each part
    from its own height; then his weight under the soles. Nothing on `body` itself."""
    to = unit(to)
    p = g.place[g.on][::2]
    laid = p - to * (np.clip(p[:, 1], 0, None) / max(to[1], 0.2))[:, None]
    s, k = np.zeros((H, W)), np.zeros((H, W))

    def dots(q):
        sx, sy = g.cast(q)
        ix, iy = np.round(sx + x).astype(int), np.round(sy + y).astype(int)
        return ix, iy, (ix >= 0) & (ix < W) & (iy > HORIZON) & (iy < H)

    ix, iy, ok = dots(laid)
    np.maximum.at(s, (iy[ok], ix[ok]), np.clip(1 - 0.35 * p[ok, 1], 0.3, 1))
    low = p[p[:, 1] < 0.035]
    if weight and len(low):
        ix, iy, ok = dots(low * [1, 0, 1])
        k[np.minimum(iy[ok] + 1, H - 1), ix[ok]] = 1
    s = np.clip(blur(s, 1) * 1.25, 0, 1)
    k = np.clip(blur(k, 1) * 2.4, 0, 1) + 0.5 * np.clip(blur(k, 4) * 2, 0, 1)
    c *= (1 - dark * s * ~body)[..., None]
    c *= (1 - np.clip(0.8 * k, 0, 0.85) * ~body)[..., None]


def stand(c, cover, ref, x, d, deg, dye, lamps, air, rim, cool, dark=0.5, omen_k=0.0, touch=None, gain=1.0):
    """The body `ref` (dump.mjs home) on the picture, its feet's origin at the column `x`, `d` metres away, seen
    from `deg` round him. `dye(view)`: his albedo, his shine's strength and exponent, his cloth's share, what
    glows. `lamps[0]`: the light his shadow falls from; `rim` and `cool`: the threads of light on the edge
    turned to it and on the other. `omen_k`: the ring's gold on him, from his boots up. `touch(put, joints)`
    paints his details. Returns his mask."""
    g = view(ref, scale(d), deg, EYE, EYE, d)
    albedo, strength, power, cloth, glow = dye(g)
    n = unit(g.normal * (1 - cloth[..., None]) + crumple(g) * cloth[..., None])
    lit = shade(g, albedo, (strength, power), lamps, air, n) * gain
    if omen_k:
        up = g.place[..., 1]
        near = np.exp(-np.clip(up, 0, None) / 0.55) + 0.17
        lit = lit + albedo * GOLD * (omen_k * near * (0.12 + np.clip(n @ unit((0, -0.75, 0.5)), 0, 1)))[..., None]
    lit = np.where(glow[..., None] > 0, glow[..., None] * np.array((1.0, 0.66, 0.25)), lit)
    lin, full = down(lit, g.on)
    col = np.clip(lin / (1 + 0.18 * lin), 0, 1) ** (1 / 2.2)
    m = full > 0.5
    m &= sum(np.roll(m, k, a).astype(int) for k in (1, -1) for a in (0, 1)) >= 2  # no lone pixel on a crown
    px, py = round(x - g.box[0]), round(floor(d) - g.box[1])
    body = place(m, px, py, H, W)
    fallen(c, g, px, py, body, lamps[0].to, dark)
    side = 1 if lamps[0].to[0] > 0 else -1
    hot = edge(m, 0, -1) | edge(m, side, 0)
    rows = np.arange(m.shape[0])[:, None] / m.shape[0]
    hot &= rows < 0.96  # not on his soles
    a = (0.62 * (1 - 0.5 * rows))[..., None]
    col = np.where(hot[..., None], col * (1 - a) + np.asarray(rim) * a, col)
    far = edge(m, -side, 0) & ~hot & (rows < 0.96)
    col[far] = col[far] * 0.7 + np.asarray(cool) * 0.3
    if omen_k:  # the gold on the edges of his boots and his shins
        low = (edge(m, 1, 0) | edge(m, -1, 0)) & (rows > 0.70) & (rows < 0.975)
        b = (np.clip((rows - 0.70) / 0.2, 0, 1) * 0.75 * np.ones(m.shape))[low][:, None]
        col[low] = col[low] * (1 - b) + GOLD * b
        under = edge(m, 0, 1) & (rows > 0.40) & (rows < 0.95)  # and the underside of what he holds low
        col[under] = col[under] * 0.5 + GOLD * 0.5
    col[-9:] *= np.where(m[-9:] & ~np.roll(m, -3, 0)[-9:], 0.55, 1)[..., None]  # his soles
    paste(c, cover, col, m, px, py)
    selout(c, body, 0.3)
    if touch:
        def put(tx, ty, colour, k=1.0):
            """A pixel of detail at (tx, ty) of the picture, only on him."""
            if 0 <= tx < W and 0 <= ty < H and body[ty, tx]:
                c[ty, tx] = c[ty, tx] * (1 - k) + np.asarray(colour) * k
        touch(put, [(round(jx + px), round(jy + py)) for jx, jy in g.joints])
    return body


def omen(c, x, d, reach, drawn=(200, 520), k=1.0):
    """The ring, before he stands in it: a line of gold that draws itself round his boots, `reach` metres wide each
    way, from the angle `drawn[0]` to `drawn[1]` (degrees, 0 to the right, on towards us), whitest at the end that
    runs; inside it the ground hardly lit."""
    y, xx = grid(H, W)
    rx, ry = reach * scale(d), reach * scale(d) * EYE / d
    u, v = (xx - x) / rx, (y - floor(d)) / ry
    q, a = np.hypot(u, v), np.degrees(np.arctan2(v, u)) % 360
    along = ((a - drawn[0]) % 360) / (drawn[1] - drawn[0])
    line = lambda r, w: np.exp(-(((q - r) * np.hypot(rx * np.cos(np.radians(a)), ry * np.sin(np.radians(a)))) / w) ** 2)
    on = (along <= 1) * (0.5 + 0.5 * along ** 1.5)
    earth = y > HORIZON
    grain = 0.82 + 0.36 * np.random.default_rng(4).random((H, W))
    c[:] = mix(c, c * [1.6, 1.15, 0.62] + GOLD * 0.17, np.clip(0.75 * k * np.exp(-(q / 1.02) ** 6) * (0.45 + 0.65 * q ** 2) * grain * earth, 0, 1))
    c += GOLD * (0.22 * k * np.exp(-np.abs(q - 1) * 5.0) * earth)[..., None]
    for r, w, b in ((1.0, 1.0, 1.25), (0.84, 0.6, 0.5)):
        lit = np.clip(b * k * line(r, w) * on * earth, 0, 1)
        c[:] = mix(c, GOLD * 0.75 + WHITE * 0.35, lit)
    end = np.radians(drawn[1])
    ex, ey = x + rx * np.cos(end), floor(d) + ry * np.sin(end)
    c += WHITE * (0.9 * k * np.exp(-((xx - ex) / 3.2) ** 2 - ((y - ey) / 1.6) ** 2))[..., None]


def motes(c, x, d, reach, seed, free, n=70, high=1.5):
    """Grains of gold rising from the ring, a short thread under each, thinner as they climb; `free`: where they may show."""
    rnd = np.random.default_rng(seed)
    s = scale(d)
    for _ in range(n):
        a, up = rnd.uniform(0, 2 * np.pi), rnd.random() ** 1.7 * high
        mx = round(x + np.cos(a) * reach * s * rnd.uniform(0.86, 1.04))
        my = round(floor(d) + np.sin(a) * reach * s * EYE / d - up * s)
        k = 1 - 0.7 * up / high
        for j in range(2 + round(9 * k * rnd.random())):
            if 0 <= mx < W and 0 <= my + j < H and free[my + j, mx]:
                b = k * (0.95 if j == 0 else 0.42 * (1 - j / 8))
                c[my + j, mx] = c[my + j, mx] * (1 - b) + (GOLD * 0.85 + WHITE * 0.2 * (j == 0)) * b


def settle(c, keep, calm, n=88, hue=1.6, area=0.42, dither=0.026):
    """The lit picture brought to its palette the way the user's own pictures are (given.py: the colours that fit
    best in Oklab, small vivid parts not lost), plus the `keep` ones, exact; an ordered dither on the airs and
    the ground, a third of it on the bodies (`calm`)."""
    rgb8 = np.round(np.clip(c, 0, 1) * 255).astype(np.uint8)
    kept = np.array([[int(k[i:i + 2], 16) for i in (1, 3, 5)] for k in keep], np.uint8)
    pal = np.unique(np.vstack([fitted(rgb8, n - len(keep), area, hue), kept]), axis=0)
    lab = oklab(rgb8, hue)
    y, x = np.mgrid[0:H, 0:W]
    lab[..., 0] += B4[y & 3, x & 3] * dither * np.where(calm, 0.33, 1.0)
    own, _d = nearest(lab.reshape(-1, 3), oklab(pal, hue))
    return Picture(Image.fromarray(pal[own].reshape(rgb8.shape)))
