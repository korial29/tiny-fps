"""What the advisors' portraits share: a head sculpted in relief, its eyes and brows painted, and
the hands laid on their map. Each advisor is a half figure at 480 x 180 (advisors/*.py)."""
import numpy as np

from scene import poly

from .kit import INK

# Skin, from the crease to the lit forehead: seven steps, warm, for faces lit by a cold light too.
SKIN7 = ['#241216', '#4a2824', '#74422f', '#a06446', '#c68866', '#e4ae8a', '#f6d2b0']


def head(r, cx, cy, w, h, mat, turn=0.0, jaw=1.0, nose=1.0, gaunt=0.0, relief=1.3, flat=0.0):
    """A head sculpted in relief round (cx, cy), w x h: cranium, jaw, brow, sockets, cheekbones,
    nose, lips and chin. `turn` moves the features towards a side (-1 left .. 1 right) for a face
    turned a little; `jaw` widens the jaw (1 square, 0.7 narrow); `gaunt` hollows the cheeks.
    Returns its mask."""
    hw, hh = w / 2, h / 2
    f = cx + turn * hw * 0.25  # the face's middle line
    jw = hw * jaw
    m = r.arr(poly((cx - hw, cy - hh * 0.2), (cx - hw * 0.98, cy + hh * 0.35), (f - jw * 0.82, cy + hh * 0.72),
                   (f - jw * 0.36, cy + hh), (f + jw * 0.36, cy + hh), (f + jw * 0.82, cy + hh * 0.72),
                   (cx + hw * 0.98, cy + hh * 0.35), (cx + hw, cy - hh * 0.2), (cx, cy - hh)))
    d = ((r.X - cx) / (hw + 1)) ** 2 + ((r.Y - cy + hh * 0.08) / (hh * 1.06)) ** 2
    m |= d < 1 - 0.25 * (r.Y > cy + hh * 0.3)
    if flat:  # a flat crown (a crew cut)
        m &= r.Y > cy - hh * (1 - flat)
    r.lay(m, hw * 0.8 * np.sqrt(np.clip(1 - d, 0.04, 1)), mat)
    u, v = hw / 15, hh / 19  # the bumps were tuned on a 30 x 38 head
    k = (u + v) / 2 * relief
    for side in (-1, 1):
        r.bump(f + side * 6.6 * u, cy - 1 * v, 4.2 * u, 2.6 * v, -3.2 * k, m)  # the eye sockets
        r.bump(f + side * 9.5 * u, cy + 4.5 * v, 3.2 * u, 3 * v, 1.6 * k, m)  # the cheekbones
        if gaunt:
            r.bump(f + side * 8 * u, cy + 10 * v, 3 * u, 4 * v, -gaunt * k, m)
        r.bump(f + side * 4.6 * u, cy + 10 * v, 2.2 * u, 3.5 * v, -0.8 * k, m, angle=side * 0.5)  # the folds by the nose
    r.bump(f, cy - 5.2 * v, 11 * u, 2 * v, 1.9 * k, m)  # the brow
    r.bump(f, cy + 3.5 * v, 2.1 * u, 6.2 * v, (4.4 * nose) * k, m)  # the nose's bridge
    r.bump(f + turn, cy + 8.6 * v, 2.8 * u, 1.8 * v, (1.6 * nose) * k, m)  # its tip
    r.bump(f, cy + 12.8 * v, 4.8 * u, 1.2 * v, 1.2 * k, m)  # the upper lip
    r.bump(f, cy + 14.6 * v, 4.2 * u, 0.9 * v, -1.0 * k, m)  # under the lower lip
    r.bump(f, cy + 17.2 * v, 5.4 * u, 2.2 * v, 1.6 * k, m)  # the chin
    return m


def eyes(p, f, y, gap, iris, w=5, white='#c8bcb0', lid=INK, look=0, open_=1):
    """Two eyes on the face's middle line f, `gap` px apart at row y, each `w` px wide: the upper lid
    a dark line that droops at its outer end, the white each side of the iris, the iris (two rows
    when `open_` is 2) looking `look` px aside, its pupil and a catch-light, the lower lid lit."""
    for side in (-1, 1):
        ex = round(f + side * gap / 2)
        x0 = ex - w // 2
        p.pxs([(x0 + i, y - 1) for i in range(w)], lid)
        p.px(ex + side * (w // 2 + 1), y, lid)  # the outer corner
        for j in range(open_):
            p.pxs([(x0 + i, y + j) for i in range(w)], white)
            p.pxs([(ex - 1 + look, y + j), (ex + look, y + j), (ex + 1 + look, y + j)], iris)
        p.px(ex + look, y, INK)
        p.px(ex - 1 + look, y, '#ffffff')


def brows(p, f, y, gap, c, frown=1):
    """Brows over the eyes, their inner ends drawn down by `frown` px."""
    for side in (-1, 1):
        ex = round(f + side * gap / 2)
        for k in range(-3, 4):
            yy = y - (1 if abs(k) < 2 else 0) + (frown if k * side < -1 else 0)
            p.px(ex + k, yy, c)


def hair(p, region, ramp, rough=0.25, seed=0, gain=1.35):
    """Hair over what is drawn: each pixel keeps how lit it is, read off its colour, and takes the
    hair's ramp at that light, broken by strands."""
    from .relief import noise
    for x, y in region:
        r, g, b = p.a[x, y]
        lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
        v = lum * gain + rough * noise(x + seed, y * 3)
        p.px(x, y, ramp[max(0, min(len(ramp) - 1, int(v * len(ramp))))])


def step(p, pts, ramp, by=-1):
    """Move each pixel `by` steps along `ramp` (darker when negative), if its colour is on it."""
    from scene import rgb
    at = {rgb(c): i for i, c in enumerate(ramp)}
    for x, y in pts:
        if 0 <= x < p.w and 0 <= y < p.h and p.a[x, y] in at:
            p.a[x, y] = rgb(ramp[max(0, min(len(ramp) - 1, at[p.a[x, y]] + by))])


def model(p, f, cy, w, h, ramp, light=-1):
    """The painter's accents on a sculpted face, its light coming from side `light`: the shade under
    the brow, the nose's shadow side and the shadow under it, the folds from the nose, the lower
    lip's light and the shade under it, the jaw's shadow on the neck."""
    u, v = w / 30, h / 38
    s = -light  # the shadow side
    gap = 13.2 * u
    for side in (-1, 1):  # under the brows, deeper on the shadow side
        ex = f + side * gap / 2
        step(p, [(round(ex + i), round(cy - 2.6 * v)) for i in range(-3, 4)], ramp, -1 - (side == s))
    nose = [(round(f + s * (1 + k / 9)), round(cy + k * v)) for k in range(0, 9)]
    step(p, nose + [(x + s, y) for x, y in nose[3:]], ramp, -1)
    step(p, [(round(f + i), round(cy + 10.4 * v)) for i in range(-2, 3)], ramp, -2)  # under the nose
    for side in (-1, 1):
        fold = [(round(f + side * (4.5 + k * 0.45) * u), round(cy + (8.5 + k) * v)) for k in range(5)]
        step(p, fold, ramp, -1 - (side == s))
    step(p, [(round(f + i), round(cy + 14 * v)) for i in range(-3, 4)], ramp, 1)  # the lower lip
    step(p, [(round(f + i), round(cy + 15.4 * v)) for i in range(-2, 3)], ramp, -1)
    step(p, [(round(f + i * u), round(cy + 19.8 * v + 1 + abs(i) // 4)) for i in range(-9, 10)], ramp, -2)  # under the jaw


def reduce(p, n=64):
    """Keep the picture to n colours: the rarest are merged into the nearest kept one."""
    seen = sorted(p.im.getcolors(p.w * p.h), reverse=True)
    kept = [c for _, c in seen[:n]]
    near = {c: min(kept, key=lambda k: sum((a - b) ** 2 for a, b in zip(c, k))) for _, c in seen[n:]}
    if near:
        for y in range(p.h):
            for x in range(p.w):
                c = p.a[x, y]
                if c in near:
                    p.a[x, y] = near[c]
    return p
