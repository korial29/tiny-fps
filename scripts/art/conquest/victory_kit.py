"""What the conquest's three victory scenes share (Claude on the user's delegation, 2026-12-20: the
Dictator beaten in his palace, a scene a faction), realistic at 960 x 360 like the intros (the
user, 2026-12-19):

- the backdrop is the palace map's throne on its tower (shared/palace/, merged #972), captured on
  the shots harness (`--target palace`, cameras victorycheer, victorythroneq and victorythrone in
  scripts/shots/cameras/palace.mjs) and kept in ~/dev/tiny-fps-refs/victory-art/; its game textures
  smoothed, then graded to the scene's mood;
- the figures are traced at full size from the game's models posed on the harness (pins kneel,
  banner, seated and lowered in demo/shots-pins.ts), cut out of the harness's sky
  (victory-art/tools/cutsky.py);
- one key light a scene: the volcano's dusk behind the throne, so the figures are rimmed warm on
  their tops and on the side towards the light, a cool bounce on the other, darker in front, and
  throw soft shadows towards us."""
import math
import os

import numpy as np
from PIL import Image, ImageFilter

from scene import REFS

from .arena_hd import ramp3, spectator
from .dictator_hd import ramp
from .realism import blur, edge, figure, grid, hexf, paste, place, selout

W, H = 960, 360
WARM_RIM = np.array([1.0, 0.72, 0.42])
COOL = np.array([0.30, 0.26, 0.46])


def backdrop(name, smooth=1):
    """The palace capture `name` (victory-art/<name>.png) as a float canvas, its game textures
    (the floor's tiles, the carpet's weave) smoothed by a median filter `smooth` times."""
    im = Image.open(os.path.join(REFS, 'victory-art', name + '.png')).convert('RGB')
    for _ in range(smooth):
        im = im.filter(ImageFilter.MedianFilter(3))
    return np.asarray(im).astype(float) / 255


def grade(c, sat=1.0, tint=(1, 1, 1), lift=0.0, gamma=1.0, vignette=0.35, centre=(480, 160)):
    """The scene's mood over the backdrop: its saturation, a tint, a gamma and a lift of the
    darks, and a vignette round `centre`."""
    luma = (c @ np.array([0.3, 0.59, 0.11]))[..., None]
    c = luma + (c - luma) * sat
    c = np.clip(c, 0, 1) ** gamma * np.array(tint) + lift
    y, x = grid(H, W)
    v = 1 - vignette * (((x - centre[0]) / (W * 0.62)) ** 2 + ((y - centre[1]) / (H * 0.9)) ** 2)
    return np.clip(c * np.clip(v, 0, 1)[..., None], 0, 1)


def own_kinds(rgbf, luma, us, v):
    """Every pixel the capture's own colour: the Dictator's coat and armour, the ninja's suit."""
    return np.full(luma.shape, 'own', dtype=object)


def trace(c, cover, ref, x, y, h, flip=False, classify=own_kinds, materials=None, light=(480, 60), rim=0.7,
          front=0.75, sat=1.0, contrast=1.0, marks=(), fringe=None, far=0.0, haze=(0.3, 0.12, 0.1), tint=(1, 1, 1),
          grow=0, breath=None, tilt=None):
    """A figure traced from its capture (victory-art/<ref> or another folder of the refs) at h
    pixels high, its top left at (x, y). `classify` names each pixel's material: 'own' keeps the
    capture's colour (its saturation `sat`, its `contrast`), any other is shaded along its ramp in
    `materials` (name -> (dark, middle, light), gain, shine), as arena_hd.trace does. The light
    behind (`light`) rims its top and the side towards it in gold, a cool bounce on the other
    side; its front, away from the light, is `front` as bright. `marks` as arena_hd.trace's (eyes).
    `far` sinks it into the `haze`; `tint` puts it in the scene's light.
    For the figures that move (actors.py): `grow` is figure()'s room round a pose, the box still at
    (x, y); `breath`, a row of the figure, lets the breath out: all above it a pixel lower. Several rows as a tuple of
    them, a pixel each, and the first column that moves: ((row, ...), column). `tilt`: a held thing moved, a function of the figure's colours, luma and mask. Returns its mask on the canvas."""
    rgbf, luma, m = figure(ref, h, flip, grow)
    if fringe:
        stray = fringe(rgbf, luma)
        for _ in range(2):
            m &= ~(stray & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)))
    if breath:
        rows, left = breath if isinstance(breath, tuple) else ((breath,), 0)
        left += grow if left else 0
        rgbf, luma, m = rgbf.copy(), luma.copy(), m.copy()
        for row in rows:
            for a in (rgbf, luma, m):
                a[1:row + grow + 1, left:] = a[:row + grow, left:].copy()
            m[0, left:] = False
    if tilt:
        rgbf, luma, m = tilt(rgbf.copy(), luma.copy(), m.copy())
    hh, ww = m.shape
    v, u = grid(hh, ww)
    x, y, hh, ww = x - grow, y - grow, hh - 2 * grow, ww - 2 * grow  # the figure's box, its room left out
    v, u = (v - grow) / hh, (u - grow) / ww
    us = 1 - u if flip else u
    kind = classify(rgbf, luma, us, v)
    col = np.zeros((*m.shape, 3))
    own = kind == 'own'
    if own.any():
        l3 = luma[..., None]
        o = l3 + (rgbf - l3) * sat
        o = np.clip(0.5 + (o - 0.5) * contrast, 0, 1)
        col[own] = o[own]
    for name, (cols, gain, shine) in (materials or {}).items():
        k = kind == name
        part = ramp3(luma * gain, cols)
        spec = np.clip((luma - shine) * 3.2, 0, 1)[..., None]
        part = part + (1 - part) * spec
        col[k] = part[k]
    col *= np.array(tint)
    side = np.sign(light[0] - (x + grow + ww / 2)) or 1
    # Away from the light: darker in front and low down, lighter up and towards it.
    col *= (front + (1 - front) * (1 - v) * 0.9 + 0.12 * (u - 0.5) * side)[..., None]
    rimm = edge(m, 0, -1, 2) | edge(m, int(side), 0, 2) | edge(m, int(side), -1, 1)
    col[rimm] = col[rimm] * (1 - rim) + WARM_RIM * rim
    cool = edge(m, -int(side), 0, 1) & ~rimm
    col[cool] = col[cool] * 0.6 + COOL * 0.4
    for mu, mv, dots in marks:
        mx, my = grow + round((1 - mu if flip else mu) * ww), grow + round(mv * hh) + bool(breath)
        for dx, dy, colour in dots:
            px, py = mx + (-dx if flip else dx), my + dy
            if 0 <= py < m.shape[0] and 0 <= px < m.shape[1] and m[py, px]:
                col[py, px] = hexf(colour)
    col = col * (1 - far) + np.array(haze) * far
    paste(c, cover, col, m, x, y)
    return place(m, x, y, H, W)


def cast(c, body, foot, strength=0.55, length=0.22, lean=0.0, soft=3):
    """The soft shadow of a figure (mask `body`, its feet at row `foot`) lit from behind: thrown
    towards us below its feet, leaning by `lean` a row; the dark where its soles meet the floor."""
    ys, xs = np.nonzero(body)
    hgt = foot - ys
    keep = hgt >= 0
    xs, ys, hgt = xs[keep], ys[keep], hgt[keep]
    cx = xs.mean()
    sx = np.round(cx + (xs - cx) * 1.15 + hgt * lean * length).astype(int)
    sy = np.round(foot + hgt * length).astype(int)
    ok = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H)
    s = np.zeros((H, W))
    np.maximum.at(s, (sy[ok], sx[ok]), 1.0)
    s = np.clip(blur(s, soft) * 2.0, 0, 1)
    feet = body & (np.arange(H)[:, None] >= foot - 5)
    contact = np.zeros((H, W))
    fy, fx = np.nonzero(feet)
    contact[np.clip(fy + 3, 0, H - 1), fx] = 1
    s = np.maximum(s, np.clip(blur(contact, 2) * 3, 0, 1))
    s[body] = 0
    s[:foot - 6] = 0
    c *= (1 - strength * s)[..., None]


def crowd(c, free, rnd, n, radius, fists=0.5):
    """Spectators drawn into the stands (`free`), back to front, `radius` (a function of the row)
    their heads' size, more than the arena's with a fist up: the crowd on its feet."""
    ys, xs = np.nonzero(free)
    if not len(ys):
        return
    picks = sorted((ys[k], xs[k]) for k in (rnd.randrange(len(ys)) for _ in range(n)))
    for y0, x0 in picks:
        r = radius(y0)
        state = rnd.getstate()
        spectator(c, free, x0, y0, r, rnd)
        if rnd.random() < fists and r > 2:  # a fist thrown up over the head
            side = rnd.choice((-1, 1))
            ax, top = x0 + side * r * 1.3, y0 - r * 3.2
            for k in range(int(r * 3)):
                px, py = int(round(ax - side * k * 0.15)), int(round(top + k))
                if 0 <= px < W and 0 <= py < H and free[py, px]:
                    c[py, px] = c[py, px] * 0.2 + np.array([0.55, 0.36, 0.30]) * 0.8
            fx, fy = int(round(ax)), int(round(top))
            for dy in range(-1, 2):
                for dx in range(-1, 2):
                    if 0 <= fx + dx < W and 0 <= fy + dy < H and abs(dx) + abs(dy) < 2:
                        c[fy + dy, fx + dx] = np.array([0.92, 0.70, 0.52]) if dy < 1 else np.array([0.6, 0.4, 0.32])
        del state


def flag(c, top, w, h, ramp_cols, wave=0.0, side=1, folds=3.0, light=1.0, blown=0.0):
    """A cloth flying from a pole at `top` (x, y), `w` out towards `side` and `h` down, in `folds`
    waves that grow towards its free end: each fold's flank towards the light lit along its `ramp_cols`
    (dark to light; `light` scales it), the troughs dark, the lower edge in shade, the free end cut in a swallowtail.
    `blown`: how much of a wave has run down it since the picture, 0 to 1, its hoist held (actors.py).
    Returns its mask."""
    y, x = grid(H, W)
    tx, ty = top
    t = (x - tx) * side / w  # 0 at the pole, 1 at the free end
    ph = t * folds * 2 * math.pi + wave
    amp = 3 + 9 * t
    held, ph = np.sin(ph), ph - 2 * math.pi * blown
    s = (y - ty - amp * (held + (np.sin(ph) - held) * np.clip(t / 0.25, 0, 1)) - 10 * t) / (h * (1 - 0.18 * t))
    m = (t >= 0) & (t <= 1) & (s >= 0) & (s <= 1)
    m &= ~((t > 0.86) & (np.abs(s - 0.5) < (t - 0.86) * 2.2))  # the swallowtail
    slope = np.cos(ph)  # the fold's flank: towards the light where positive
    shade = (0.5 + 0.42 * slope * (0.4 + 0.6 * np.clip(t * 3, 0, 1)) - 0.22 * s + 0.08 * (1 - t)) * light
    shade = shade + 0.05 * np.sin(x * 0.9 + y * 0.4) * np.sin(y * 0.7)  # the weave's grain
    c[m] = ramp(shade[m], ramp_cols)
    return m


def pole(c, a, b, width=3, cols=('#2a1c10', '#7a5a2a', '#d8b060')):
    """A pole from a to b, lit along one flank."""
    y, x = grid(H, W)
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy)
    t = ((x - ax) * dx + (y - ay) * dy) / L
    s = ((x - ax) * -dy + (y - ay) * dx) / L
    m = (t >= 0) & (t <= L) & (np.abs(s) <= width / 2)
    c[m] = ramp3(0.75 - s[m] / width, cols)
    return m


def specks(c, cover, rnd, n, colour, area=(0, 0, W, H), fall=(0, 1), length=3, glow=0.0):
    """Specks drifting over the scene but not over the figures (`cover`): embers rising, ash
    falling; each a short streak along `fall` of `length` pixels, the brightest at its head, a
    `glow` round it."""
    x0, y0, x1, y1 = area
    col = np.array(colour)
    for _ in range(n):
        px, py = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        k = rnd.uniform(0.5, 1.0)
        for j in range(length):
            qx, qy = int(round(px - fall[0] * j)), int(round(py - fall[1] * j))
            if 0 <= qx < W and 0 <= qy < H and not cover[qy, qx]:
                a = k * (1 - j / length)
                c[qy, qx] = c[qy, qx] * (1 - a) + col * a
        if glow:
            gx, gy = int(round(px)), int(round(py))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                qx, qy = gx + dx, gy + dy
                if 0 <= qx < W and 0 <= qy < H and not cover[qy, qx]:
                    c[qy, qx] = c[qy, qx] * (1 - glow * k) + col * glow * k


def outline(c, m, dark=0.3):
    return selout(c, m, dark)
