"""The five heroes of the opening screen, on its grid. Each is traced from the game's captures, lit at
the composition's size as before, then cut to flat tones: every pixel takes the material its colour
belongs to, then a step of that material's short ramp by its light (the user, 2026-12-23)."""
import os

import numpy as np
from PIL import Image

from conquest.realism import blur, edge, figure, hexf
from scene import REFS

from .grid import COLS, CX, ROWS, U, tidy

WARM = np.array([1.0, 0.56, 0.30])  # the dusk behind them: the key light
COOL = np.array([0.42, 0.55, 1.0])  # the sky in front: the fill
LUMA = np.array([0.3, 0.59, 0.11])
# The materials, dark to light. The steels and the darks are shared: few colours, one light.
INK = '#08070e'
STEEL = ('#12121c', '#20222f', '#333849', '#4d5570', '#737a98', '#a3a6c2')
DARK = ('#0f0e16', '#1b1a24', '#2c2b38', '#454250')
HIDE = ('#1c1614', '#352a22', '#544030', '#7c5f45', '#a88660')
PLATE = ('#141c44', '#1f3382', '#2f4db4', '#4a6cd6', '#86a0ea', '#c4d2f8')
SKIN = ('#6e3f2c', '#96603f', '#bb7f56', '#d89c6c', '#f0c090')
SHELL = ('#3a4058', '#646a86', '#928ea0', '#c2b0aa', '#e8d8cc')
GOLD = ('#3c2c1c', '#6e5230', '#a87e48')
RED = ('#6a2226', '#c04434')
GLOW = ('#e0532e', '#ff9a4a', '#ffe09a')
RIM = ('#b0683c', '#f0a868')  # the dusk on their edges, low and high
COLD = '#4d5570'
BLADE = ('#1c4f8c', '#2fa4e4', '#8ce6ff', '#f2ffff')
FANG = (STEEL[2], STEEL[5], SHELL[4])
COLOURS = tuple(dict.fromkeys((INK, *STEEL, *DARK, *HIDE, *PLATE, *SKIN, *SHELL, *GOLD, *RED, *GLOW, *RIM, *BLADE, *FANG)))

# What each hero wears: the ramp, how dear it is to a pixel of another colour (a bias against stray
# patches), and the rows it lives in (0 his crown, 1 his soles).
WEAR = dict(
    marineready=((PLATE, 0, 0.12, 1), (SKIN, 0, 0, 0.14), (DARK, 0.012, 0.1, 0.4), (DARK, 0, 0.4, 0.46), (DARK, 0.03, 0.46, 0.72), (DARK, 0, 0.72, 1), (STEEL, 0.03, 0.14, 0.42)),
    ninja=((STEEL, 0, 0, 1), (GOLD, 0, 0.3, 0.5), (SKIN, 0, 0.03, 0.1)),
    hunter=((HIDE, 0, 0, 1), (STEEL, 0, 0, 1)),
    astro=((SHELL, 0, 0, 1), (DARK, 0, 0, 1), (RED, 0.004, 0.1, 0.5)),
    xeno=((STEEL, 0, 0, 1),),
)
# How far a hero's own lights are pulled apart before the cut, and lifted.
TONE = dict(marineready=(1.1, 0.0), ninja=(1.25, 0.03), hunter=(1.25, 0.02), astro=(1.15, 0.0), xeno=(1.22, -0.005))

# How much of the seams and the ridges is brought back.
CRISP = dict(marineready=0.7, ninja=0.5, hunter=0.6, astro=0.6, xeno=0.4)


def lin(a):
    return np.clip(a, 0, 1) ** 2.2


def dull(f, m):
    """The xeno without the team's red ring on its tail."""
    out = f.copy()
    red = f[..., 0] > f[..., 1] * 1.25 + 0.05
    out[red] = (f[..., 1:2] * np.array([0.5, 0.52, 0.6]))[red]
    return out


def blue(f, m):
    """The marine's red plates in the blue team's colour; skin, suit and the rifle's glow kept."""
    out = f.copy()
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    v = np.arange(f.shape[0])[:, None] / f.shape[0]
    plate = (r > g * 1.25) & (b > g * 0.72) & (v > 0.125)
    head = (v < 0.135) & ~plate
    out[head] = np.clip(f[head] * np.array([1.25, 1.16, 1.03]), 0, 1)
    out[plate] = np.stack([g * 0.55, g * 0.62 + r * 0.16, r * 1.1], -1)[plate]
    return out


def flat(c, m, r=2):
    """Kuwahara's filter: each pixel takes the mean of the calmest of the four squares it is a corner
    of. Shades flatten into patches and their borders stay sharp."""
    k = 2 * r + 1
    h, w = m.shape
    P = lambda a: np.pad(a, r + 1)
    w8 = P(m.astype(float))

    def box(a):
        s = np.pad(np.cumsum(np.cumsum(a, 0), 1), ((1, 0), (1, 0)))
        return s[r + 1:, r + 1:] - s[:-r - 1, r + 1:] - s[r + 1:, :-r - 1] + s[:-r - 1, :-r - 1]  # [y, y + r]
    lum = P(c @ LUMA) * w8
    n, s1, s2 = box(w8), box(lum), box(lum * P(c @ LUMA))
    cols = [box(P(c[..., i]) * w8) for i in range(3)]
    best, out = np.full((h, w), np.inf), c.copy()
    for dy in (-r, 0):
        for dx in (-r, 0):
            sl = np.s_[r + 1 + dy:r + 1 + dy + h, r + 1 + dx:r + 1 + dx + w]
            q = np.maximum(n[sl], 1e-6)
            var = np.where(n[sl] > k, s2[sl] / q - (s1[sl] / q) ** 2, 9e9)
            mean = np.stack([a[sl] / q for a in cols], -1)
            t = var < best
            best[t], out[t] = var[t], mean[t]
    return out


def halve(c, m, X, Y):
    """A picture at the composition's size (its top left at (X, Y)) on the grid's canvas: a pixel's
    colour is the mean of what it covers of the figure alone, so nothing bleeds in at the edges."""
    px, py = X % U, Y % U
    h, w = m.shape
    H2, W2 = -(-(h + py) // U) * U, -(-(w + px) // U) * U
    a = np.zeros((H2, W2, 4))
    a[py:py + h, px:px + w, :3] = c * m[..., None]
    a[py:py + h, px:px + w, 3] = m
    a = a.reshape(H2 // U, U, W2 // U, U, 4).sum((1, 3))
    col = np.zeros((ROWS, COLS, 3))
    cov = np.zeros((ROWS, COLS))
    y0, x0 = (Y - py) // U, (X - px) // U
    y1, x1 = min(ROWS, y0 + a.shape[0]), min(COLS, x0 + a.shape[1])
    a = a[:y1 - y0, :x1 - x0]
    col[y0:y1, x0:x1] = a[..., :3] / np.maximum(a[..., 3:], 1)
    cov[y0:y1, x0:x1] = a[..., 3]
    return col, cov >= 2


def cloth(c, m, wear, y0, y1):
    """The figure in its materials' flat steps."""
    v = (np.arange(ROWS)[:, None] - y0) / (y1 - y0) * np.ones(COLS)
    lum = c @ LUMA
    tint = c / np.maximum(lum, 0.06)[..., None]
    cost = []
    for ramp, dear, lo, hi in wear:
        cs = np.array([hexf(h) for h in ramp])
        ls = cs @ LUMA
        near = np.stack([np.interp(lum, ls, cs[:, k]) for k in range(3)], -1)
        t2 = near / np.maximum(near @ LUMA, 0.06)[..., None]
        far = ((tint - t2) ** 2).sum(-1) * np.clip(lum, 0.05, 0.5) ** 2 + np.maximum(0, lum - ls[-1] - 0.1) ** 2 + np.maximum(0, ls[0] - lum - 0.04) ** 2
        far = np.where(m, far, 0)
        far = far * 0.6 + 0.4 * blur(far, 1)
        cost.append(np.where((v >= lo) & (v <= hi), far + dear, 9))
    which = tidy(np.argmin(cost, 0), m)
    out = np.full((ROWS, COLS), -1)
    base = 0
    pal = []
    for i, (ramp, *_) in enumerate(wear):
        ls = np.array([hexf(h) @ LUMA for h in ramp])
        step = np.abs(lum[..., None] - ls).argmin(-1)
        out = np.where(which == i, base + step, out)
        base += len(ramp)
        pal += ramp
    return tidy(np.where(m, out, 0), m), np.array([hexf(h) for h in pal])


def hero(name, x, foot, scale, lights, lift=1.0, dye=None, glow=None):
    """A hero from his four relit captures: `lights` weighs each sun (left, back, right, front) with
    its colour. (x, foot): his middle and his soles; `scale` a capture's pixel, all in units. Returns
    his colours on the grid and his mask."""
    cut = 'title-art/cut/' + name + '_'
    h = round(Image.open(os.path.join(REFS, cut + 'back.png')).height * scale)
    total = 0
    for sun, col in lights.items():
        f, _, m = figure(cut + sun, h)
        if dye:
            f = dye(f, m)
        total = total + lin(f) * np.array(col)
    base, _, _ = figure(cut + 'back', h)
    col = total * lift
    col = (col / (1 + 0.35 * col)) ** (1 / 2.2)  # the shoulder of a film's curve: shines do not clip
    if glow is not None:
        g = glow(base) & m
        col[g] = np.maximum(col[g], base[g])
    X, Y = round(x - m.shape[1] / 2), foot - h
    col, m = halve(flat(col, m, 1), m, X, Y)
    # What a pixel twice as large would lose, the seams and the ridges, brought back by contrast with its surroundings.
    w8 = np.maximum(blur(m.astype(float), 2), 1e-3)
    around = blur((col @ LUMA) * m, 2) / w8
    lum = col @ LUMA
    col = np.clip(col * np.clip((lum + CRISP[name] * (lum - around)) / np.maximum(lum, 0.02), 0.3, 2.2)[..., None], 0, 1)
    pull, up = TONE[name]
    lum = (col @ LUMA)[..., None]
    mid = np.median(lum[m])
    col = np.clip(col * np.clip((mid + (lum - mid) * pull + up) / np.maximum(lum, 0.02), 0, 2.5), 0, 1)
    ix, pal = cloth(col, m, WEAR[name], Y / U, foot / U)
    out = pal[np.maximum(ix, 0)]
    # The rim: the dusk behind on every edge towards it, brighter at the top; a cool edge on the other.
    v = (np.arange(ROWS)[:, None] * U - Y) / h * np.ones(COLS)
    side = 1 if x < CX - 20 else -1 if x > CX + 20 else 0
    hot = edge(m, 0, -1) | (edge(m, side, 0) if side else edge(m, 1, 0) | edge(m, -1, 0))
    if side:
        cold = edge(m, -side, 0) & ~hot & (out @ LUMA < hexf(COLD) @ LUMA)
        out[cold] = hexf(COLD)
    out[hot & (v < 0.6)] = hexf(RIM[1])
    out[hot & (v >= 0.6)] = hexf(RIM[0])
    return out, m


def reach(out, m, x0, x1, y0, y1, by):
    """A leg between the columns x0..x1 drawn out below y0, so its sole goes from y1 to y1 + by."""
    a, b = out.copy(), m.copy()
    m[y0:, x0:x1] = False
    for y in range(y0, y1 + by + 1):
        k = round(y0 + (y - y0) * (y1 - y0) / (y1 + by - y0))
        out[y, x0:x1], m[y, x0:x1] = a[k, x0:x1], b[k, x0:x1]


def put(im, out, m):
    """The hero over the picture, one dark line round him."""
    im[ring(m)] = hexf(INK)
    im[m] = out[m]


def ring(m):
    p = np.pad(m, 1)
    return (p[2:, 1:-1] | p[:-2, 1:-1] | p[1:-1, 2:] | p[1:-1, :-2]) & ~m
