"""What the three advisors' portraits share at 960 x 360, realistic like the intros, the briefings
and the endings (the user, 2026-12-20: "refaire les portraits de conseillers"; Claude on the user's
delegation: drawn anew at twice the 480 x 180 size, never the old drawing enlarged, as brief_hd.py
was):

- each advisor is traced at full size from a capture of the game's model posed on the shots
  harness (~/dev/tiny-fps-refs/conquest-art: marine_advisor, ninja_advisor_lift, hunter_wartable,
  the same poses as the 480 x 180 portraits), each material on its own ramp;
- one key light a scene (the hologram, the candle, the torches), a warm rim on the lit side, a
  cool edge on the other, the light falling off with distance from its source;
- the faces are human and readable at a glance: eyes with a lit lid, an iris, a pupil and a
  catchlight, the nose's planes, lips, skin with its own light; hair in strands with a sheen;
- the room behind is drawn in full colour at this size, then the whole picture cut back to the
  palette (realism.quantise)."""
import math

import numpy as np

from .dictator_hd import ramp
from .realism import blur, edge, figure, grid, hexf, paste, place

W, H = 960, 360


def noise(h, w, seed, scale):
    """Smooth value noise in -1..1, its features about `scale` pixels."""
    rnd = np.random.default_rng(seed)
    gh, gw = h // scale + 3, w // scale + 3
    g = rnd.uniform(-1, 1, (gh, gw))
    y, x = grid(h, w)
    fy, fx = y / scale, x / scale
    iy, ix = fy.astype(int), fx.astype(int)
    ty, tx = fy - iy, fx - ix
    ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
    a, b, c, d = g[iy, ix], g[iy, ix + 1], g[iy + 1, ix], g[iy + 1, ix + 1]
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty


def glow(c, cx, cy, r, colour, k=1.0, m=None):
    """Light added round (cx, cy): `colour` at `k`, falling off over about r pixels."""
    y, x = grid(H, W)
    g = np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r))[..., None] * np.array(colour) * k
    if m is None:
        c += g
    else:
        c[m] += g[m]


def lit_trace(c, cover, ref, x, y, h, classify, materials, key, rim_col, cool_col, flip=False, rim=0.55, cool=0.4,
              front=0.85, falloff=600.0, detail=0.0, clip=None, top_col=None, smooth=0.0):
    """A figure traced from its capture at h pixels high, its top left at (x, y): `classify(rgbf,
    luma, u, v)` names each pixel's material, each material (`materials`: name -> (dark, middle,
    light), gain, shine) shades the capture's luma; 'own' keeps the capture's colour. The key light
    at `key` (x, y on the canvas) brightens what is near it (over `falloff` pixels) and rims the
    side towards it in `rim_col`; the other side takes a `cool_col` edge. `detail` raises the
    luma's local contrast (folds). `clip(X, Y)` (canvas grids) keeps a part. Returns its mask."""
    rgbf, luma, m = figure(ref, h, flip)
    if smooth:  # the capture's speckle (its lit shine, its texture) calmed
        luma = luma * (1 - smooth) + blur(luma, 1) * smooth
    if detail:
        luma = np.clip(luma + detail * (luma - blur(luma, 2)), 0, 1)
    hh, ww = m.shape
    v, u = grid(hh, ww)
    if clip is not None:
        m &= clip(u + x, v + y)
    v, u = v / hh, u / ww
    kind = classify(rgbf, luma, 1 - u if flip else u, v)
    col = np.zeros((hh, ww, 3))
    own = kind == 'own'
    col[own] = rgbf[own]
    for name, (cols, gain, shine) in materials.items():
        k = kind == name
        part = ramp(luma * gain, cols)
        spec = np.clip((luma - shine) * 3.2, 0, 1)[..., None]
        part = part + (1 - part) * spec
        col[k] = part[k]
    yy, xx = grid(hh, ww)
    d = np.hypot(xx + x - key[0], yy + y - key[1])
    col *= (front + (1 - front) * np.exp(-d / falloff))[..., None]
    side = int(np.sign(key[0] - (x + ww / 2)) or 1)
    rimm = edge(m, side, 0, 2) | edge(m, side, -1, 1) | edge(m, 0, -1, 1)
    near = np.exp(-d / (falloff * 0.8))[..., None]
    col[rimm] = col[rimm] * (1 - rim * near[rimm]) + np.array(rim_col) * rim * near[rimm]
    if top_col is not None:  # a second rim along the tops: a light behind and above (a dawn)
        tops = edge(m, 0, -1, 2) & ~edge(m, side, 0, 2)
        col[tops] = col[tops] * (1 - rim) + np.array(top_col) * rim
    cl = edge(m, -side, 0, 1) & ~rimm
    col[cl] = col[cl] * (1 - cool) + np.array(cool_col) * cool
    paste(c, cover, col, m, x, y)
    return place(m, x, y, H, W)


def blendm(c, m, col, k):
    """`col` (hex or rgb) over the pixels of m, at k (a number or an array over m)."""
    col = hexf(col) if isinstance(col, str) else np.array(col)
    k = np.asarray(k, dtype=float)
    if k.ndim:
        k = k[..., None]
    c[m] = c[m] * (1 - k) + col * k


def dot(c, x, y, col, k=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= y < H and 0 <= x < W:
        cc = hexf(col) if isinstance(col, str) else np.array(col)
        c[y, x] = c[y, x] * (1 - k) + cc * k


def eye(c, ex, ey, w, hgt, iris, look=0.0, key=-1, lid=0.5, lash='#140a0a', lidcol=None, white='#d8cfc6',
        squint=0.0, fs=1.0):
    """One eye, its middle at (ex, ey), w pixels from corner to corner (times `fs`, its turn away
    from us), the opening hgt pixels high at most: an almond, its upper lid a dark line of lashes
    heavier at the outer corner, the lid's lit fold above it (`lidcol`), the white shaded under
    the lid, the iris (`iris`: dark ring, middle, light) cut by the lid (`lid`: how much of it the
    lid covers), its pupil, a catchlight on the side of the key light (`key`: -1 our left, 1 our
    right), the lower lid a lit rim. `look` moves the iris, in the eye's half widths. `squint`
    lowers the upper lid and raises the lower one."""
    hw = w * fs / 2
    y, x = grid(H, W)
    u = (x - ex) / hw
    up = ey - hgt * (0.62 - squint * 0.3) * np.clip(1 - u ** 2, 0, 1) ** 0.7 + 0.18 * hgt * u * key * 0
    down = ey + hgt * (0.42 - squint * 0.15) * np.clip(1 - u ** 2, 0, 1) ** 0.9
    box = (np.abs(x - ex) < hw + 3) & (np.abs(y - ey) < hgt + 5)
    opening = box & (np.abs(u) < 1) & (y >= up) & (y <= down)
    # The white: shaded under the lid, darker towards the corners.
    sh = np.clip((y - up) / max(1.0, hgt * 0.5), 0, 1) * (1 - 0.45 * np.abs(u))
    wc = hexf(white)
    c[opening] = (wc * (0.45 + 0.5 * sh)[..., None])[opening]
    # The iris and the pupil.
    ix, iy = ex + look * hw * 0.5, ey - hgt * 0.05
    ri = hgt * 0.62
    d = np.hypot(x - ix, y - iy)
    ir = opening & (d < ri)
    t = d / ri
    below = np.clip((y - iy) / ri, -1, 1)
    icol = ramp(0.55 + 0.35 * below - 0.6 * np.clip(t - 0.75, 0, 1) * 4 * 0.25, iris)
    icol = np.where((t > 0.82)[..., None], hexf(iris[0]), icol)
    c[ir] = icol[ir]
    lidshade = ir & (y < up + max(1.0, hgt * 0.35 * lid + 0.6))
    c[lidshade] *= 0.55
    pupil = opening & (d < ri * 0.42)
    c[pupil] = hexf('#0a0608')
    # The lashes along the upper lid, heavier at the outer corner; the lid's lit fold above.
    lash_m = box & (np.abs(u) < 1.08) & (y >= up - 1.2) & (y < up + 0.4)
    out = np.clip(u * key * -1, 0, 1)  # 1 at the outer corner, away from the nose (the key's side mirrored)
    c[lash_m] = c[lash_m] * 0.15 + hexf(lash) * 0.85
    fold = box & (np.abs(u) < 0.95) & (y >= up - 1.2 - hgt * 0.55) & (y < up - 1.2)
    if lidcol is not None:
        blendm(c, fold, lidcol, 0.35)
    crease = box & (np.abs(u) < 0.85) & (np.abs(y - (up - 1.0 - hgt * 0.6)) < 0.6)
    c[crease] *= 0.72
    low = box & (np.abs(u) < 0.9) & (y > down) & (y <= down + 1.1)
    if lidcol is not None:
        blendm(c, low, lidcol, 0.25)
    # The catchlight: a pixel or two of the key light, high on the iris towards it.
    cx_, cy_ = ix + key * ri * 0.38, iy - ri * 0.3
    dot(c, cx_, cy_, '#fff8f0', 1.0)
    if ri > 2.4:
        dot(c, cx_ + key, cy_, '#fff8f0', 0.5)
    del out
    return opening


def strands_shade(P, Q, n, seed):
    """Across n strands (P 0..1 across, Q along them): each strand's place across (0..1) and a
    shade of its own (0..1)."""
    ph = P * n + 0.3 * np.sin(Q * 3.1 + P * 7)
    idx = np.floor(ph)
    f = ph - idx
    jit = (np.sin(idx * 12.9898 + seed * 78.233) * 43758.5453) % 1
    return f, jit


def quantise_soft(canvas, soft, n=88, dither=0.7, soft_dither=0.25, keep=()):
    """realism.quantise with less dither where `soft` is (the faces): a skin's gradient stays in
    its own colours instead of picking up the room's in a checker."""
    from PIL import Image
    from .realism import B4
    from scene import rgb
    rgb8 = np.clip(canvas * 255 + 0.5, 0, 255).astype(np.uint8)
    q = Image.fromarray(rgb8).quantize(colors=n - len(keep), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * (n - len(keep))], dtype=float).reshape(-1, 3)
    pal = np.unique(np.vstack([pal] + [np.array(rgb(c), dtype=float)[None] for c in keep]), axis=0)
    h, w, _ = canvas.shape
    y, x = grid(h, w)
    amount = np.where(soft, soft_dither, dither)[..., None]
    src = canvas * 255 + B4[y.astype(int) & 3, x.astype(int) & 3][..., None] * amount * 22
    best = np.zeros((h, w), int)
    bd = np.full((h, w), np.inf)
    for k, col in enumerate(pal):
        d = ((src - col) ** 2 * np.array([0.3, 0.59, 0.11]) * 3).sum(-1)
        better = d < bd
        best[better], bd[better] = k, d[better]
    return Image.fromarray(pal[best].astype(np.uint8))
