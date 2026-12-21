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
        squint=0.0, fs=1.0, drop=0.0, iris_r=None):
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
    ix, iy = ex + look * hw * 0.5, ey - hgt * 0.05 + drop
    ri = hgt * 0.62 if iris_r is None else iris_r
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


def quantise_soft(canvas, soft, n=88, dither=0.7, soft_dither=0.25, keep=(), palette=None):
    """realism.quantise with less dither where `soft` is (the faces): a skin's gradient stays in
    its own colours instead of picking up the room's in a checker. `palette`: a finished
    picture's colours, used as they are, so a retouch of one piece leaves every other pixel."""
    from PIL import Image
    from .realism import B4
    from scene import rgb
    if palette is None:
        rgb8 = np.clip(canvas * 255 + 0.5, 0, 255).astype(np.uint8)
        q = Image.fromarray(rgb8).quantize(colors=n - len(keep), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pal = np.array(q.getpalette()[:3 * (n - len(keep))], dtype=float).reshape(-1, 3)
        pal = np.unique(np.vstack([pal] + [np.array(rgb(c), dtype=float)[None] for c in keep]), axis=0)
    else:
        pal = np.unique(np.array([rgb(c) for c in palette], dtype=float), axis=0)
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


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.linalg.norm(v)


def bump(X, Y, x0, y0, sx, sy, a):
    return a * np.exp(-(((X - x0) / sx) ** 2 + ((Y - y0) / sy) ** 2))


def features(F, Y, soft=1.0):
    """A face's relief as heights over its own coordinates (F across, -1..1, turning with the face;
    Y down, the eyes' line at 0, the chin near 1): brow, sockets, cheekbones, the nose's bridge,
    tip and wings, the lips and the chin. `soft` (under 1) smooths a young face's bones."""
    h = bump(F, Y, 0, -0.2, 0.5, 0.08, 0.07 * soft)  # the brow ridge
    for s in (-1, 1):
        h = h + bump(F, Y, s * 0.36, 0.02, 0.2, 0.1, -0.13 * soft)  # the eye sockets
        h = h + bump(F, Y, s * 0.36, 0.03, 0.11, 0.05, 0.06)  # the eyeball under the lids
        h = h + bump(F, Y, s * 0.55, 0.24, 0.17, 0.11, 0.09)  # the cheekbones
        h = h + bump(F, Y, s * 0.13, 0.38, 0.07, 0.05, 0.07)  # the nose's wings
        h = h + bump(F, Y, s * 0.27, 0.5, 0.05, 0.14, -0.03 * soft)  # the folds from nose to mouth
    h = h + bump(F, Y, 0, 0.14, 0.09, 0.22, 0.15)  # the nose's bridge and ridge
    h = h + bump(F, Y, 0, 0.33, 0.1, 0.07, 0.1)  # its tip
    h = h + bump(F, Y, 0, 0.53, 0.2, 0.04, 0.05)  # the upper lip
    h = h + bump(F, Y, 0, 0.635, 0.17, 0.045, 0.07)  # the lower lip
    h = h + bump(F, Y, 0, 0.7, 0.13, 0.03, -0.03)  # the hollow under it
    h = h + bump(F, Y, 0, 0.86, 0.2, 0.09, 0.07)  # the chin
    return h


def shade_head(n, light):
    """A surface's light (normals n): the key's wrapped diffuse, its shine, the rim from behind on
    the key's side and the cool edge on the other. Returns (diffuse 0..1, shine, rim, cool)."""
    key = unit(light['key'])
    wrap = light.get('wrap', 0.25)
    diff = np.clip((n @ key + wrap) / (1 + wrap), 0, 1)
    half = unit(key + np.array([0, 0, 1.0]))
    shine = np.clip(n @ half, 0, 1) ** light.get('gloss', 24)
    rim = np.clip(n @ unit(light['rim']), 0, 1) ** 3
    cool = np.clip(n @ unit(light['cool']), 0, 1) ** 3
    return diff, shine, rim, cool


def normals(h, scale):
    gy, gx = np.gradient(h * scale)
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def human_head(c, hd, light, skin, lips, jaw=0.74, soft=1.0, shape_extra=None, relief=None, own_shape=None):
    """A bare head painted at hd (dictator_hd.Head): its skull and face as one height field, lit
    by `light` (key, its colour, ambient, rim and cool directions and colours) along the `skin`
    ramp (dark to light), the lips tinted along `lips`; the jaw `jaw` wide; `relief(F, Y)` adds a
    face's own heights to `features`; `own_shape` replaces the head's outline. Returns its mask and the head's normals (for the hair)."""
    from .dictator_hd import dome
    X, Y, F = hd.X, hd.Y, hd.F
    chin = np.clip(Y - 0.3, 0, 9)
    shape = (np.hypot(X, (Y + 0.15) / 1.12) < 1) | ((np.abs(X) < jaw - chin * 0.42 - chin ** 3 * 0.9) & (Y > -0.2) & (Y < 1.0))
    if shape_extra is not None:
        shape |= shape_extra
    if own_shape is not None:
        shape = own_shape
    face = features(F, Y, soft) + (0 if relief is None else relief(F, Y))
    h = dome(X, np.minimum(Y, 0.2)) * 1.0 + face * np.clip(hd.front * 1.4, 0, 1)
    h = h + np.where(Y > 0.2, -((Y - 0.2) ** 2) * 0.25 - np.abs(X) ** 2 * 0.35 * (Y - 0.2), 0)  # the jaw rounding under
    n = normals(h, hd.rx * 0.9)
    diff, shine, rim, cool = shade_head(n, light)
    ao = np.clip(1 + (h - blur(h, 3)) * 2.0, 0.6, 1.1)
    s = (light['amb'] + (1 - light['amb']) * diff ** 1.3) * ao
    col = ramp(s, skin) * np.array(light['key_col'])
    col += np.array([0.12, 0.02, 0.0]) * (diff * (1 - diff) * 4 * 0.22)[..., None]  # the warm where light turns to shade
    col += np.array(light['key_col']) * (shine * light.get('oil', 0.18))[..., None]
    # The rim and the cool edge only along the head's outline, not on the slopes of its features
    # (a cheekbone's flank read as a lit stripe down her cheek, the review of 2026-12-20).
    outline = np.clip((np.abs(X) - 0.72) / 0.25, 0, 1)
    col += np.array(light['rim_col']) * (rim * outline * light.get('rim_k', 0.7))[..., None]
    col += np.array(light['cool_col']) * (cool * outline * light.get('cool_k', 0.4))[..., None]
    # The lips: the upper in shade (it faces down), the lower lit, the line between them dark
    # (none when `lips` is None: the caller paints its own mouth).
    if lips is None:
        c[shape] = col[shape]
        return shape, n, s
    on = shape & (hd.front > 0.2)
    lipm = on & (np.abs(F) < 0.2 - 2.2 * np.clip(Y - 0.58, -0.08, 0.08) ** 2 * 0) & (Y > 0.5) & (Y < 0.68)
    lipm &= np.abs(F) < 0.21 * np.sqrt(np.clip(1 - ((Y - 0.59) / 0.1) ** 2, 0, 1)) + 0.02
    lc = ramp(s * 0.95, lips) * np.array(light['key_col'])
    lc += np.array(light['key_col']) * (shine * 0.35)[..., None]
    k = np.clip(1 - np.abs(F) / 0.22, 0, 1) ** 0.4
    col[lipm] = col[lipm] * (1 - 0.75 * k[lipm, None]) + lc[lipm] * 0.75 * k[lipm, None]
    line = on & (np.abs(Y - (0.585 + 0.18 * F ** 2)) < 0.5 / hd.ry) & (np.abs(F) < 0.21)
    col[line] = col[line] * 0.35
    c[shape] = col[shape]
    return shape, n, s


def face_marks(c, hd, light, skin, iris, brow, lash='#100808', white='#ddd4cc', look=(0.0, 0.0), eye_w=0.3,
               eye_h=0.075, squint=0.0, brow_k=0.85, brow_arch=0.04, brow_thick=1.0, key_side=-1, frown=0.0, even=0.0, eye_f=0.36):
    """The eyes, brows and nostrils over a painted head: each eye `eye_w` of the face wide,
    `eye_h` of its height open, the lids, the iris (`look`: across in half widths, then down in pixels)
    its catchlight on the key's side; the brows in `brow`; the nostrils' shade. `even` (0..1) takes
    back that much of the far eye's foreshortening, so both eyes read the same size; `eye_f` is
    where the eyes' middles sit across the face."""
    for s in (-1, 1):
        (ex, ey), fs = hd.at(s * eye_f, 0.02)
        if fs < 0.25:
            continue
        fs = fs + (1 - fs) * even
        w = eye_w * hd.rx
        eye(c, ex, ey, w, eye_h * hd.ry * 2, iris, look=look[0], key=key_side, lid=0.5, lash=lash, lidcol=skin[3],
            white=white, fs=fs, squint=squint, drop=look[1], iris_r=w * 0.23)
        # The brow: hair strokes along an arch, thick at the inner end, thinning out.
        n = int(w * fs * 1.4) + 3
        for i in range(n + 1):
            t = i / n  # 0 at the inner end, 1 at the outer
            Fb = s * (0.12 + 0.48 * t)
            (bx, by), fb = hd.at(Fb, -0.19 - brow_arch * math.sin(t * math.pi) * 2 + 0.03 * t + frown * (1 - t) ** 2)
            thick = brow_thick * (2.2 - 1.4 * t)
            for j in range(int(math.ceil(thick))):
                kk = brow_k * min(1.0, thick - j)
                dot(c, bx, by - j, brow, kk)
    for s in (-1, 1):  # the nostrils
        (nx, ny), fs = hd.at(s * 0.08, 0.41)
        if fs > 0.3:
            dot(c, nx, ny, skin[0], 0.85)
            dot(c, nx + s, ny, skin[0], 0.45)
