"""The briefings and endings lifted to 960 x 360 in the realistic intros' manner (the user,
2026-12-20: batch 2, every picture like the intros; arena_hd.py, realism.py):

- the scene is still laid out by its 480 x 180 script, which keeps the composition and the review's
  dated fixes; it is drawn twice, once whole and once with its traced figures taken out
  (brief_kit.RECORD), and the second is enlarged by Scale2x;
- a light goes over it in floating point (`grade`, each picture's own: its sun, fire or moon, haze,
  the dark away from the light);
- each figure is traced again from its capture at full size, its materials shaded continuously
  along their ramps by the capture's luma and the key light, a rim on the edge facing the light and
  a dark outline taken from what it stands against; where the 480 picture drew something in front
  of a figure (sandbags, smoke, a boulder), that stays in front;
- the banner ramps OURS and THEIRS stay exact, as demo/conquest/recolour.ts swaps them: their
  pixels, on the banners and on the soldiers, keep a step of the ramp (dithered between steps
  rather than blended), bypass the light's blending and the palette's cut, and no other colour
  may land on them."""
import numpy as np
from PIL import Image

import scene
from scene import masks, rgb

from . import brief_kit
from .brief_kit import OURS, THEIRS
from .kit import SKIN
from .realism import B4, Picture, blur, edge, figure, grid, hexf, quantise, scale2x, selout

W, H = 960, 360
FIXED = tuple(OURS) + tuple(THEIRS)  # the recoloured ramps: exact, never cut nor blended
FIXED_RGB = np.array([rgb(c) for c in FIXED])


def fixed_index(im):
    """Each pixel's place in FIXED, or -1: the banner ramps' pixels of a uint8 picture."""
    out = np.full(im.shape[:2], -1)
    for k, c in enumerate(FIXED_RGB):
        out[np.all(im == c, -1)] = k
    return out


def ramp_at(t, ramp):
    """t (0..1) along `ramp`'s colours, blended between steps."""
    cols = np.array([hexf(c) for c in ramp])
    n = len(cols)
    s = np.clip(t, 0, 0.9999) * (n - 1)
    k = np.floor(s).astype(int)
    f = (s - k)[..., None]
    return cols[k] * (1 - f) + cols[np.minimum(k + 1, n - 1)] * f


def trace(c, fixed, rec, key, light=0.22):
    """The recorded figure `rec` (brief_kit.traced) again at twice its size on c, its faction-ramp
    pixels in `fixed`: each pixel takes its kind's ramp by the capture's luma (lo to hi, as
    scene.figure), lit more on the side towards `key` (x, y on the canvas) and on top. Returns
    its mask."""
    x, y, h = rec['x'] * 2, rec['y'] * 2, rec['h'] * 2
    rgbf, luma, m = figure(rec['ref'], h, rec['flip'])
    hh, ww = m.shape
    vv, uu = grid(hh, ww)
    v, u = vv / hh, uu / ww
    us = 1 - u if rec['flip'] else u
    r8, g8, b8 = (np.clip(rgbf * 255, 0, 255)).astype(int).transpose(2, 0, 1)
    kind = np.full((hh, ww), -1)
    for j, i in zip(*np.nonzero(m)):
        for k, (test, ramp, lo, hi) in enumerate(rec['kinds']):
            if test(r8[j, i], g8[j, i], b8[j, i], us[j, i], v[j, i]):
                kind[j, i] = k
                break
    m &= kind >= 0
    # The key light: brighter towards it and on top, the capture's own shading under it.
    kx, ky = key
    dx, dy = kx - (x + ww / 2), ky - (y + hh / 2)
    n = max(1.0, np.hypot(dx, dy))
    lit = light * (((u - 0.5) * dx + (v - 0.5) * dy) / n * 2) + 0.06 * (0.5 - v)
    col = np.zeros((hh, ww, 3))
    fix = np.full((hh, ww), -1)
    bay = B4[vv.astype(int) & 3, uu.astype(int) & 3]
    for k, (test, ramp, lo, hi) in enumerate(rec['kinds']):
        at = kind == k
        if not at.any():
            continue
        t = (luma - lo) / (hi - lo) + lit
        if tuple(ramp) == tuple(OURS) or tuple(ramp) == tuple(THEIRS) or set(ramp) <= set(FIXED):
            steps = np.clip(np.floor(np.clip(t, 0, 0.9999) * len(ramp) + bay * 0.9), 0, len(ramp) - 1).astype(int)
            idx = np.array([FIXED.index(c) for c in ramp])[steps]
            fix[at] = idx[at]
            col[at] = FIXED_RGB[idx[at]] / 255
        else:
            col[at] = ramp_at(t, ramp)[at]
    face(col, m, kind, rec)
    # The rim on the edges facing the light (the 480 picture's own side and colour), the top 70 %.
    if rec['rim']:
        sx, sy = rec['side']
        rim = (edge(m, sx, sy, 2) if (sx or sy) else np.zeros_like(m)) & (v < 0.7)
        col[rim] = hexf(rec['rim'])
        fix[rim] = -1
    return x, y, m, col, fix


def soften(c, small, reach=2, step=0.05):
    """The 480 picture's dither, doubled by the enlargement into checks of 2 x 2, smoothed back into
    the gradient it stood for: where a pixel of the 480 picture `small` is unlike its four
    neighbours and those are alike two by two (a check of two colours), and where neighbouring
    colours are within `step` (a ramp's next step on a dark ground would not be). Shapes and edges
    are kept; the palette's cut dithers the gradient again, a pixel fine."""
    a = small.astype(int)
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    L, R, U, D, E = p[1:-1, :-2], p[1:-1, 2:], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, 1:-1]
    same = lambda q, r: (np.abs(q - r).sum(-1) < 24)
    check = same(L, R) & same(U, D) & same(L, U) & ~same(E, L) & (np.abs(E - L).sum(-1) < 150)
    check = np.repeat(np.repeat(check, 2, 0), 2, 1)
    check |= np.roll(check, 1, 0) | np.roll(check, -1, 0) | np.roll(check, 1, 1) | np.roll(check, -1, 1)
    soft = np.stack([blur(c[..., k], reach) for k in range(3)], -1)
    near = (np.abs(c - soft).max(-1) < step) | check
    c[near] = soft[near]


def face(col, m, kind, rec):
    """A face on a marine's bare head (his kinds' first ramp is skin, scene.figure's convention):
    the brow's shade, an eye on the side he faces, the ear's shade behind, when the head is big
    enough to hold them (8 rows or more)."""
    if tuple(rec['kinds'][0][1]) != tuple(SKIN):
        return
    hh = m.shape[0]
    skin = (kind == 0) & m
    skin[int(hh * 0.18):] = False
    rows = np.nonzero(skin.any(1))[0]
    if len(rows) < 8:
        return
    top, bottom = rows.min(), rows.max()
    ey = top + round((bottom - top) * 0.42)
    xs = np.nonzero(skin[ey])[0]
    if len(xs) < 5:
        return
    facing = -1 if rec['flip'] else 1
    front, back = (xs.max(), xs.min()) if facing > 0 else (xs.min(), xs.max())
    ex = front - 2 * facing
    for dx, dy, cc in ((0, 0, SKIN[0]), (-facing, 0, SKIN[1]), (0, -1, SKIN[1]), (-facing, -1, SKIN[1]), (facing, -1, SKIN[2]),
                       (0, 3, SKIN[1]), (facing, 4, SKIN[1])):  # the eye under its brow, the nostril and the mouth
        px, py = ex + dx, ey + dy
        if 0 <= py < hh and 0 <= px < m.shape[1] and skin[py, px]:
            col[py, px] = hexf(cc)
    bx = back + facing * max(2, (abs(front - back)) // 3)
    for dy in (0, 1, 2):
        if 0 <= ey + dy < hh and skin[ey + dy, bx]:
            col[ey + dy, bx] = hexf(SKIN[1])  # the ear


def lift(paint, grade, key, keep=(), light=0.22, spare=None):
    """`paint` (a 480 x 180 picture's function) at 960 x 360: see the module's docstring. `grade(c)`
    lights the enlarged background (a float canvas, its FIXED pixels put back after); the figures
    are lit from `key`; `keep` colours stay exact through the palette's cut. `spare` (x0, y0, x1, y1
    of the 480 picture) is a face too small for the light and the cut, the endings' Dictator: it
    stays as drawn, enlarged, its colours kept."""
    whole = np.asarray(paint().im.convert('RGB'))
    brief_kit.RECORD = []
    glows = []
    plain = scene.Scene.glow
    # The glows too are taken out of the 480 drawing (their dots would double into a coarse
    # pattern) and laid again as smooth light at full size.
    scene.Scene.glow = lambda self, cx, cy, r, c, share=0.8, only=None, flat=1.0: glows.append((cx, cy, r, c, share, only, flat))
    try:
        bare = paint()
    finally:
        recs, brief_kit.RECORD = brief_kit.RECORD, None
        scene.Scene.glow = plain
    b = np.asarray(bare.im.convert('RGB'))
    with masks(W, H):
        c = scale2x(bare.im)
        drawn = c.copy()
        big = np.clip(c * 255 + 0.5, 0, 255).astype(np.uint8)
        fixed = fixed_index(big)
        soften(c, b)
        y, x = grid(H, W)
        for cx, cy, r, colour, share, only, flat in glows:
            d = np.hypot(x - cx * 2, (y - cy * 2) / flat) / (r * 2)
            a = np.clip((1 - d) * share, 0, 1) ** 1.4 * 0.6  # the dots covered about (1 - d) * share of it
            if only is not None:
                o = np.zeros((180, 480), bool)
                for i, j in only:
                    if 0 <= i < 480 and 0 <= j < 180:
                        o[j, i] = True
                a = a * np.repeat(np.repeat(o, 2, 0), 2, 1)
            c[:] = c * (1 - a[..., None]) + hexf(colour) * a[..., None]
        was = c.copy()
        grade(c)
        c[fixed >= 0] = was[fixed >= 0]
        if spare:
            x0, y0, x1, y1 = spare
            yy, xx = grid(H, W)
            inside = np.minimum.reduce([xx - x0 * 2, x1 * 2 - 1 - xx, yy - y0 * 2, y1 * 2 - 1 - yy])
            a = np.clip(inside / 8, 0, 1)[..., None]  # feathered over 8 pixels, no seam round it
            c[:] = c * (1 - a) + drawn * a
            keep = tuple(keep) + tuple('#%02x%02x%02x' % tuple(q) for q in np.unique(b[y0:y1, x0:x1].reshape(-1, 3), axis=0)
                                       if tuple(q) not in {tuple(f) for f in FIXED_RGB})
        same = np.all(whole == b, -1)
        for rec in recs:
            x, y, m, col, fix = trace(c, fixed, rec, key, light)
            hh, ww = m.shape
            # What the 480 picture drew in front of the figure stays there.
            front = np.zeros((180, 480), bool)
            for i, j in rec['took']:
                front[j, i] = same[j, i]
            front = np.repeat(np.repeat(front, 2, 0), 2, 1)
            x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + ww), min(H, y + hh)
            sub = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
            at = np.zeros((H, W), bool)
            at[y0:y1, x0:x1] = m[sub]
            hid = at & front
            at &= ~hid
            shown = c[front].copy()  # what stands in front keeps its colours through the outline
            ring = selout(c, at, 0.3) & ~front
            c[front] = shown
            fixed[ring] = -1
            region = (slice(y0, y1), slice(x0, x1))
            keep_c = c[region].copy()
            keep_f = fixed[region].copy()
            here = at[region]
            keep_c[here] = col[sub][here]
            keep_f[here] = fix[sub][here]
            c[region], fixed[region] = keep_c, keep_f
        return Picture(finish(c, fixed, keep))


def finish(c, fixed, keep=(), look=None):
    """The palette: the FIXED colours in use exact where they stand, the rest cut to what is left
    of 88 colours, none of which may be a FIXED colour (it would be recoloured). `look`: realism.quantise's."""
    used = sorted(set(fixed[fixed >= 0].ravel().tolist()))
    free = fixed < 0
    n = 88 - len(used)
    rest = c.copy()
    rest[~free] = rest[free].mean(0) if free.any() else 0
    im = np.asarray(quantise(np.clip(rest, 0, 1), n=n, keep=keep, look=look)).copy()
    # A cut colour equal to a FIXED one is nudged off it by one step of blue.
    for k in range(len(FIXED)):
        hit = free & np.all(im == FIXED_RGB[k], -1)
        im[hit, 2] = np.where(im[hit, 2] < 255, im[hit, 2] + 1, 254)
    im[~free] = FIXED_RGB[fixed[~free]]
    return Image.fromarray(im.astype(np.uint8))


def glow(key, colour, reach, strength=0.35, vignette=0.32, haze=None, warm=0.0):
    """A grade: a soft glow of `colour` round the key light (`reach` pixels), the frame darkening
    away from the light and to its edges (`vignette`), `haze` (y, colour, amount) sinking what is
    above row y into the distance, `warm` tinting the lit half."""
    kx, ky = key

    def grade(c):
        y, x = grid(H, W)
        r = np.hypot(x - kx, (y - ky) * 1.3)
        g = np.exp(-(r / reach) ** 2)
        if haze:
            hy, hc, amount = haze
            a = (np.clip((hy - y) / hy, 0, 1) * amount)[..., None]
            c[:] = c * (1 - a) + hexf(hc) * a
        vig = 1 - vignette * (((x - W / 2) / (W / 2)) ** 2 + ((y - H * 0.45) / H) ** 2)
        lit = vig * (0.86 + 0.3 * np.exp(-(r / (reach * 2.2)) ** 2))
        c[:] = c * lit[..., None] + hexf(colour) * (strength * g)[..., None]
        if warm:
            c[:] = c * (1 + warm * (np.exp(-(r / (reach * 3)) ** 2))[..., None] * (np.array([0.08, 0.02, -0.06])))
        np.clip(c, 0, 1, out=c)
    return grade
