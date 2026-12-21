"""The kit of the battlefield briefings rendered in light at 960 x 360 (assault, frontier, defence,
raid; the user, 2026-12-20: every picture like the intros, not the 480 drawing enlarged): the
soldiers traced again at full size from the game's captures with their materials lit by the scene's
key light, a warm rim on its side and a cool bounce on the other; flags whose cloth waves in the
light; tracers, muzzle flashes, fire, smoke and bursts as light; the sky, the sun and the far
ridges. The banner ramps OURS and THEIRS stay exact steps (brief_hd.finish): demo/conquest/
recolour.ts swaps them for the factions' colours."""
import math

import numpy as np
from PIL import Image, ImageDraw

from .arena_hd import ramp3
from .brief_hd import FIXED, FIXED_RGB
from .brief_kit import FIRE
from .lost_hd import noise, ramp
from .realism import B4, blur, edge, figure, grid, hexf
from .realism import selout as wrapped
from .terran_hd import marine_kinds

W, H = 960, 360


def selout(c, m, dark=0.3):
    """realism.selout without its wrap: a shape touching one edge of the canvas outlined the
    opposite edge too (np.roll), a dark line along the top of the picture. The canvas's border rows
    and columns keep their colours."""
    rows, cols = c[[0, -1]].copy(), c[:, [0, -1]].copy()
    ring = wrapped(c, m, dark)
    c[[0, -1]] = rows
    c[:, [0, -1]] = cols
    ring[[0, -1]] = False
    ring[:, [0, -1]] = False
    return ring


# The marine's materials (terran_hd.py's, the approved intro): the plates are each picture's own.
SUIT = (('#04050a', '#171a26', '#3a4054'), 2.4, 2.0)
SKINS = (('#3a2028', '#a87660', '#f4d4b8'), 1.25, 0.95)
STEELS = (('#16161e', '#7c7e8c', '#e8eaf2'), 0.7, 0.92)
GLOW = (('#c8903c', '#ffd27a', '#fff2c8'), 1.0, 2.0)
EYES = (('#140a0c', '#2a1418', '#3a2020'), '#f4f0ea')  # dark, deep, brow; the glint


def bayer(y, x):
    return B4[np.asarray(y).astype(int) & 3, np.asarray(x).astype(int) & 3]


def steps(t, ramp_, y, x):
    """t (0..1) as exact steps of a FIXED ramp, dithered: their indices in FIXED."""
    k = np.clip(np.floor(np.clip(t, 0, 0.9999) * len(ramp_) + bayer(y, x) * 0.9), 0, len(ramp_) - 1).astype(int)
    return np.array([FIXED.index(c) for c in ramp_])[k]


BELT = 0.455  # troop()'s belt on a marine's capture, down his height
BOOTS = 0.7  # and his boots' tops


def troop(c, fixed, ref, x, y, h, flip, plates, key, rim, bounce=(0.32, 0.36, 0.6), dark=0.0, far=0.0, haze=(0.5, 0.4, 0.4),
          face=True, rim_k=0.75, silhouette=False, crown=0.0, grow=0, kick=0, lean=0, gun=None, creases=(), sway=None):
    """A marine traced from its capture (mode-art/`ref`) at h pixels high, its top left at (x, y):
    plates along `plates` (OURS or THEIRS as exact steps, else a blend), the black suit, steel, skin,
    the rifle's glow; lit from `key` (a point on the canvas): brighter on that side and on top, a rim
    of `rim` on the edges facing it, a cool bounce on the others. `dark` sinks him against the light
    (a silhouette, his plates' darkest steps still showing the faction), `far` into the haze. His
    face drawn when his head is big enough: the eye under its brow, the glint, nostril and mouth.
    `silhouette`: seen against the light, front or back unreadable, as defence.py's `shadowed`: no
    face, all but his plates near black.
    `grow`: the capture is a pose with room round it (realism.figure), its box still at (x, y).
    The sun's shine on a pose's thighs is his plates' and on his boots the suit's (no steel below the
    belt), not a bare patch that would blink as he runs.
    `kick`: his recoil, everything over his belt that many pixels back from where he aims. `lean`: only what is over
    that share of his height goes all the way, the rest down to his belt half of it.
    (The assault's two men on the wall fire without it, as approved.)
    `gun`: the rifle's outline in shares of the capture, where its red sheen (its glow's) is steel and,
    outside it, the arms' white shine is plate; a dark line keeps the arm off it. `creases`: the lines, in the same shares, where one part of
    the arms passes over another, that the shine burns out of the capture.
    `sway`: his upper body moved, for a capture cut close (realism.swayed).
    Returns his mask on the canvas."""
    posed = grow > 0
    grow = 6 if sway else grow
    rgbf, luma, m = figure(ref if '/' in ref else 'mode-art/' + ref, h, flip, grow, sway)  # a bare name: a mode picture's capture
    if kick:
        if lean and not posed:  # room for him to move in, round a capture cut close
            grow = kick
            rgbf, luma, m = (np.pad(a, [(grow, grow)] * 2 + [(0, 0)] * (a.ndim - 2)) for a in (rgbf, luma, m))
        belt = grow + round(h * BELT)
        chest = grow + round(h * lean) if lean else belt
        for part in (rgbf, luma, m):
            for rows, by in ((slice(0, chest), kick), (slice(chest, belt), kick // 2)):
                part[rows] = np.roll(part[rows], by if flip else -by, 1)
    (gh, gw), hh, ww = m.shape, m.shape[0] - 2 * grow, m.shape[1] - 2 * grow
    v, u = grid(gh, gw)
    v, u = v - grow, u - grow
    yy, xx = v + y, u + x
    v, u = v / hh, u / ww
    us = 1 - u if flip else u
    kind = marine_kinds(0.13, crown)(rgbf, luma, us, v)  # `crown`: a bald crown seen from behind is all skin
    if posed:
        shine = (kind == 'steel') & (v > BELT)
        kind[shine] = np.where(v[shine] < BOOTS, 'plate', 'suit')
    if gun:
        held = Image.new('1', (gw, gh))
        ImageDraw.Draw(held).polygon([(gx * ww + grow - kick, gy * hh + grow) for gx, gy in gun], fill=1)
        folds = Image.new('1', (gw, gh))
        for line in creases:
            ImageDraw.Draw(folds).line([(gx * ww + grow - kick, gy * hh + grow) for gx, gy in line], fill=1)
        held, folds = np.array(held), np.array(folds)
        kind[held & (kind == 'plate')] = 'steel'
        kind[~held & (kind == 'steel')] = 'plate'
        kind[~held & (kind == 'skin') & (v > 0.15)] = 'plate'
        folds = (folds | np.roll(held, 1, 0)) & ~held & (kind == 'plate')
        kind[folds] = 'suit'
        luma = np.where(folds, 0, luma)
    kx, ky = key
    dx, dy = kx - (x + ww / 2), ky - (y + hh / 2)
    n = max(1.0, math.hypot(dx, dy))
    lit = 0.8 + 0.5 * ((u - 0.5) * dx + (v - 0.5) * dy) / n + 0.15 * (0.5 - v)
    lit *= 1 - dark * 0.75
    col = np.zeros((gh, gw, 3))
    fix = np.full((gh, gw), -1)
    for name, (cols, gain, shine) in (('suit', SUIT), ('skin', SKINS), ('steel', STEELS), ('glow', GLOW)):
        k = kind == name
        part = ramp3(luma * gain * (lit if name != 'glow' else 1), cols)
        if silhouette:
            part = ramp3(luma * 0.6, ('#040306', '#0e0a12', '#221820'))
        part = part + (1 - part) * np.clip((luma - shine) * 3.2, 0, 1)[..., None]
        col[k] = part[k]
    k = kind == 'plate'
    t = np.clip(luma * 1.15 * lit, 0, 1)
    if plates[0] in FIXED:
        if dark:
            t = t * (1 - dark) * 0.7
        idx = steps(t, plates, yy, xx)
        fix[k] = idx[k]
        col[k] = FIXED_RGB[idx[k]] / 255
    else:
        col[k] = ramp(t, plates)[k]
    if face and hh >= (70 if face is True else face) and not silhouette:  # `face`: True, or the least height for one
        heads(col, fix, m, kind, flip, hh, grow)
    side = 1 if dx >= 0 else -1
    up = -1 if dy < 0 else 0
    rimm = (edge(m, side, 0, 1) | edge(m, side, up, 1) if abs(dx) > abs(dy) * 0.3 else edge(m, 0, -1 if dy < 0 else 1, 2)) & m
    a = rim_k * (1 - 0.4 * dark)
    col[rimm] = col[rimm] * (1 - a) + np.array(hexf(rim) if isinstance(rim, str) else rim) * a
    fix[rimm] = -1
    cool = edge(m, -side, 0, 1) & m & ~rimm
    col[cool] = col[cool] * 0.65 + np.array(bounce) * 0.3
    fix[cool] = -1
    if far:
        free = fix < 0
        col[free] = col[free] * (1 - far) + np.array(haze) * far
    x, y = x - grow, y - grow
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + gw), min(H, y + gh)
    sub = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
    mm = m[sub]
    c[y0:y1, x0:x1][mm] = col[sub][mm]
    fixed[y0:y1, x0:x1][mm] = fix[sub][mm]
    out = np.zeros((H, W), bool)
    out[y0:y1, x0:x1] = mm
    ring = selout(c, out, 0.25)
    fixed[ring] = -1
    return out


def heads(col, fix, m, kind, flip, hh, grow=0):
    """The face on a marine's bare head, in profile: found on the capture's skin (the head's front
    edge at the eye's row), drawn to the head's size: brow, eye and glint, nostril, mouth, ear."""
    skin = (kind == 'skin') & m
    skin[grow + int(hh * 0.16):] = False
    rows = np.nonzero(skin.any(1))[0]
    if len(rows) < 8:
        return
    top, bottom = rows.min(), rows.max()
    s = (bottom - top) / 30  # 1 at the terran intro's head (about 30 rows)
    ey = top + round((bottom - top) * 0.42)
    xs = np.nonzero(skin[ey])[0]
    if len(xs) < 5:
        return
    f = -1 if flip else 1
    front, back = (xs.max(), xs.min()) if f > 0 else (xs.min(), xs.max())
    ex = front - f * max(2, round(3 * s))
    dark, deep, brow = EYES[0]
    dots = [(0, 0, dark), (f, 0, deep), (0, -1, deep), (-f, -1, deep)]
    dots += [(f, -1, EYES[1] if s >= 0.7 else deep)]  # the glint, on a head big enough for it
    dots += [(i * f, -max(2, round(2 * s)), brow) for i in range(-1, 3)]
    dots += [(f * max(2, round(2.5 * s)), round(4 * s), deep)]  # the nostril
    dots += [(i * f, round(8 * s), deep if i == 1 else brow) for i in range(0, 3)]  # the mouth
    bx = back + f * max(2, abs(front - back) // 3)
    dots += [(bx - ex, d, deep) for d in range(0, max(2, round(3 * s)))]  # the ear
    for ddx, ddy, cc in dots:
        px, py = ex + ddx, ey + ddy
        if 0 <= py < m.shape[0] and 0 <= px < m.shape[1] and skin[py, px]:
            col[py, px] = hexf(cc)
            fix[py, px] = -1


def flag(c, fixed, x, foot, h, w, cloth, side=1, phase=0.0, wave=1.0, key=None, pole=('#2a2a34', '#8a8c98', '#e0e2ea'),
         emblem=True, torn=0.0, finial='#efd68c', blown=0.0, clear=0):
    """A flag on its pole planted at (x, foot), h tall: its cloth (w long, two thirds as high)
    flying to `side`, in waves whose faces turn to the light and away from it; an emblem in its
    lightest step. Exact steps when `cloth` is a FIXED ramp. `blown`: how much of a wave has run down
    the cloth since the picture, 0 to 1 (its poses, actors.py), its hoist held where it was.
    `clear`: the lightest step is the emblem's alone and the cloth stays at its middle one this many
    pixels round it, so it reads when a lit fold passes behind it (the user, 2026-12-21; the assault's two flags). Returns its mask."""
    y, X = grid(H, W)
    top = foot - h
    poles = (np.abs(X - x) < 1.6) & (y >= top - 2) & (y < foot)
    c[poles] = ramp3(np.clip(0.5 + 0.5 * np.sign(X - x)[poles] * (-side), 0, 1), pole)
    fixed[poles] = -1
    fin = np.hypot(X - x, y - top + 3) < 2.2
    c[fin] = hexf(finial)
    fixed[fin] = -1
    hc = w * 0.62
    u = (X - x) * side / w
    fold = lambda ph: np.sin(u * 5.2 + ph) * wave * 4 * (0.25 + u)
    held, phase = fold(phase), phase - 2 * math.pi * blown
    wv = held + (fold(phase) - held) * np.clip((u - 0.04) / 0.3, 0, 1)
    v = (y - top - wv) / hc
    m = (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
    if torn:
        m &= ~((u > 1 - torn) & (np.sin(v * 21 + phase) > 0.2 - (u - 1 + torn) * 3))
    face_ = np.cos(u * 5.2 + phase)
    t = 0.55 + 0.32 * face_ - 0.12 * v
    if key:
        t += 0.12 * np.sign(key[0] - x) * side
    if emblem:  # a chevron
        cv = np.abs(v * hc - (hc * 0.3 + np.abs((u - 0.55) * w) * 0.55))
        if clear:
            off = np.hypot(cv, np.maximum(np.abs(u - 0.55) - 0.3, 0) * w)
            t = np.minimum(t, 0.48 + 0.19 * np.clip((off - clear) / (2 * clear), 0, 1))
        t = np.where((cv < 1.6) & (np.abs(u - 0.55) < 0.3), 0.99, t)
    if cloth[0] in FIXED:
        idx = steps(t, cloth, y, X)
        fixed[m] = idx[m]
        c[m] = FIXED_RGB[idx[m]] / 255
    else:
        c[m] = ramp(t, cloth)[m]
    ring = selout(c, m | poles, 0.3)
    fixed[ring] = -1
    return m | poles


def sky(c, cols, horizon, rnd=None, stars=0):
    y, x = grid(H, W)
    c[:] = ramp(np.clip(y / horizon, 0, 1), cols)
    for _ in range(stars):
        sx, sy = rnd.randrange(W), rnd.randrange(int(horizon * 0.6))
        c[sy, sx] = c[sy, sx] * 0.3 + np.array([0.8, 0.78, 0.9]) * rnd.uniform(0.3, 0.8)


def sun(c, x0, y0, r, core, halo, reach):
    """A low sun: its white core, a warm halo, the light spread wide in the haze."""
    y, x = grid(H, W)
    d = np.hypot(x - x0, (y - y0) * 1.15)
    c += np.array(halo) * (0.55 * np.exp(-(d / reach) ** 2) + 0.25 * np.exp(-(d / (reach * 3)) ** 2))[..., None]
    disc = d < r
    c[disc] = np.array(core)


def clouds(c, rnd, bands, lit, dark, sun_x):
    """Long thin clouds, their undersides lit by the low sun, brighter near it."""
    y, x = grid(H, W)
    n = noise(H, W, 10, rnd, 3)
    for cx, cy, w, th in bands:
        d = np.exp(-((y - cy - 3 * n) / th) ** 2) * np.clip(1 - np.abs(x - cx) / (w / 2) + 0.3 * n, 0, 1)
        under = np.clip((y - cy) / th + 0.5, 0, 1)
        near = np.exp(-((x - sun_x) / 300) ** 2)
        col = np.array(dark) * (1 - under[..., None]) + np.array(lit) * (under * (0.5 + 0.5 * near))[..., None]
        a = np.clip(d * 0.9, 0, 0.9)[..., None]
        c[:] = c * (1 - a) + col * a


def ridge(c, base, amp, cells, rnd, cols, light, haze=None, sharp=False):
    """A far range: its crest a noise profile `amp` high above `base`, shaded along cols by
    light(x, y) and the slope's grain, its top edge catching the sky."""
    y, x = grid(H, W)
    prof = noise(1, W, cells, rnd, 4)[0]
    if sharp:
        prof = np.abs(prof) * 1.6 - 0.4
    top = base - amp * (0.5 + 0.5 * prof)
    m = y >= top[None, :]
    g = noise(H, W, cells * 3, rnd, 3)
    t = light(x, y) + 0.12 * g - (y - top[None, :]) / 300
    c[m] = ramp(np.clip(t, 0, 1), cols)[m]
    crest = m & ~np.roll(m, 1, 0)
    c[crest] = c[crest] * 0.6 + hexf(cols[-1]) * 0.4
    if haze is not None:
        c[m] = c[m] * (1 - haze[1]) + np.array(haze[0]) * haze[1]
    return top


def terrain(c, m, cols, base, light_x, rnd, grain=1.0, cells=60):
    """Rough ground: a height field whose faces turn to a low light on the side `light_x` (-1 left,
    1 right) or away, over a `base` tone (an H x W array of 0..1)."""
    hgt = noise(H, W, cells, rnd, 4)
    slope = (np.roll(hgt, 1, 1) - hgt) * (-light_x)
    t = base + grain * 5 * slope + 0.05 * hgt
    c[m] = ramp(np.clip(t, 0, 1), cols)[m]


def tracer(c, fixed, a, b, col, hot, at, glows, width=1.0):
    """A tracer's streak from a to b, only between the fractions `at` of the way: a hot core, its
    colour round it, glowing. Exact steps when its colours are FIXED."""
    y, x = grid(H, W)
    (ax, ay), (bx, by) = a, b
    ax, ay, bx, by = ax + (bx - ax) * at[0], ay + (by - ay) * at[0], ax + (bx - ax) * at[1], ay + (by - ay) * at[1]
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    d = np.hypot(x - ax - t * vx, y - ay - t * vy)
    outer = d < 1.2 * width
    core = (d < 0.6 * width) & (t > 0.3)
    for mm, cc in ((outer, col), (core, hot)):
        if cc in FIXED:
            fixed[mm] = FIXED.index(cc)
            c[mm] = FIXED_RGB[FIXED.index(cc)] / 255
        else:
            c[mm] = hexf(cc)
            fixed[mm] = -1
    glows.append(((ax + bx) / 2, (ay + by) / 2, math.hypot(vx, vy) * 0.3, 0.12, hexf(hot if hot not in FIXED else col)))


def muzzle(c, fixed, x0, y0, side, glows, s=1.0):
    """A muzzle flash: a white core, a star of yellow flame forward."""
    y, x = grid(H, W)
    dx, dy = (x - x0) * side, y - y0
    star = (np.abs(dy) < 1.2 * s) & (dx > -2 * s) & (dx < 10 * s) | (np.abs(dx - 2 * s) < 1.2 * s) & (np.abs(dy) < 5 * s)
    star |= np.hypot(dx - 2 * s, dy) < 3.2 * s
    c[star] = hexf(FIRE[4])
    core = np.hypot(dx - 1.5 * s, dy) < 1.8 * s
    c[core] = hexf(FIRE[5])
    fixed[star] = -1
    glows.append((x0 + side * 3 * s, y0, 14 * s, 0.7, hexf(FIRE[3])))


def flame(c, fixed, x0, foot, h, w, rnd, glows, k=1.0):
    """A fire standing on (x0, foot): tongues flickering up from a hot root, sparks over it."""
    R = int(max(h, w) * 1.3) + 4
    xa, xb, ya, yb = max(0, int(x0 - R)), min(W, int(x0 + R)), max(0, int(foot - h * 1.2 - 4)), min(H, int(foot + 2))
    if xa >= xb or ya >= yb:
        return
    y, x = np.mgrid[ya:yb, xa:xb].astype(float)
    n = noise(yb - ya, xb - xa, max(2, (xb - xa) // 6), rnd, 2)
    m = np.zeros(x.shape, bool)
    heat = np.zeros(x.shape)
    for t in range(3):
        xc = x0 + rnd.uniform(-w * 0.25, w * 0.25)
        hh = h * rnd.uniform(0.55, 0.9) if t else h
        v = (foot - y) / hh
        half = w / 2 * np.sin(np.pi * np.clip((1 - v) * 0.9 + 0.1, 0, 1)) * (1 - 0.55 * np.clip(v, 0, 1))
        dx = np.sin(v * 7 + xc) * w * 0.2 * v + n * w * 0.2 * v
        inside = (v >= 0) & (v < 1) & (np.abs(x - xc - dx) < half * (1 + 0.3 * n))
        m |= inside
        heat = np.maximum(heat, np.where(inside, 1.05 - v * 0.85 - np.abs(x - xc - dx) / (w + 1) * 0.8, 0))
    patch = c[ya:yb, xa:xb]
    patch[m] = ramp(np.clip(heat[m], 0, 1), FIRE[1:])
    fixed[ya:yb, xa:xb][m] = -1
    glows.append((x0, foot - h * 0.4, h * 1.6, 0.45 * k, hexf(FIRE[3])))


def smoke(c, rnd, columns, dark, lit, glow_from=0.0, alpha=0.75):
    """Columns of smoke (x, base, width, drift): rising, widening, drifting, billowing; lit from
    below up to `glow_from` of their height, else `dark` and `lit` by their own light from above."""
    y, x = grid(H, W)
    n = noise(H, W, 14, rnd, 4)
    for xc, base, width, drift, height in columns:
        rise = np.clip((base - y) / height, 0, 1)
        cx = xc + drift * (base - y) + 18 * n
        wide = width * (0.5 + 1.4 * rise)
        d = 1.5 * np.exp(-((x - cx) / wide) ** 2) * (y < base) * np.clip(0.8 + 0.6 * n, 0, 1) * (1 - rise ** 1.6)
        a = np.clip(d * alpha, 0, 0.85)[..., None]
        shade = np.clip(0.5 + 0.6 * (np.roll(n, 3, 0) - n) * 3, 0, 1)[..., None]  # billows lit from above
        col = (np.array(dark) * (1 - shade) + np.array(lit) * shade) * (0.8 + 0.3 * n)[..., None]
        if glow_from:
            g = np.clip(1 - rise / glow_from, 0, 1)[..., None] ** 1.5
            col = col * (1 - g) + hexf(FIRE[2]) * 0.8 * g
        c[:] = c * (1 - a) + col * a


def blast(c, fixed, x0, y0, r, rnd, glows, rough=0.35):
    """A shell bursting: a fireball, its hot core, debris thrown out, dirt spraying up."""
    y, x = grid(H, W)
    n = noise(H, W, 40, rnd, 2)
    d = np.hypot(x - x0, (y - y0) * 1.2) / r
    ball = d < 1 + rough * n
    t = np.clip(1.1 - d * 0.8 + 0.2 * n, 0, 1)
    c[ball] = ramp(t, FIRE)[ball]
    fixed[ball] = -1
    for _ in range(30):  # debris
        a = rnd.uniform(math.pi * 1.05, math.pi * 1.95)
        L = r * rnd.uniform(1.2, 2.6)
        for s in np.linspace(0.7, 1, 4):
            px, py = int(x0 + math.cos(a) * L * s), int(y0 + math.sin(a) * L * s)
            if 0 <= px < W and 0 <= py < H:
                c[py, px] = hexf('#2a1a14')
                fixed[py, px] = -1
    glows.append((x0, y0, r * 3, 0.8, hexf(FIRE[3])))


def drone(c, fixed, cx, cy, glows):
    """The Dictator's camera drone, its gold eye on the fight."""
    y, x = grid(H, W)
    body = np.hypot((x - cx) / 9, (y - cy) / 6) < 1
    arms = (np.abs(y - cy + 4) < 1.2) & (np.abs(x - cx) < 19)
    rot = (np.abs(y - cy + 8) < 1) & ((np.abs(x - cx - 18) < 7) | (np.abs(x - cx + 18) < 7))
    c[arms | rot] = hexf('#2a2836')
    c[body] = ramp(np.clip(0.75 - (y - cy + 6) / 12, 0, 1), ('#0a0812', '#1e1c2a', '#3a3a4c', '#8a8ca0'))[body]
    selout(c, body | arms, 0.3)
    c[cy + 2, cx - 1:cx + 2] = hexf('#ffd27a')
    c[cy + 1:cy + 4, cx] = hexf('#ffd27a')
    c[cy + 2, cx] = hexf('#fff8e0')
    fixed[body | arms | rot] = -1
    glows.append((cx, cy + 2, 10, 0.3, hexf('#ffd27a')))


def bloom(c, fixed, glows):
    """The light round each source (x, y, reach, strength, colour), added over all but the banner
    ramps' exact steps."""
    y, x = grid(H, W)
    add = np.zeros((H, W, 3))
    for gx, gy, R, k, col in glows:
        add += np.array(col) * (k * 0.35 * np.exp(-((x - gx) ** 2 + (y - gy) ** 2) / max(1, R) ** 2))[..., None]
    c += np.where((fixed >= 0)[..., None], 0, add)


def tip(m, side=1, rows=(0.1, 0.45)):
    """The muzzle of a figure's rifle: its farthest pixel towards `side` within `rows` of its height."""
    ys, xs = np.nonzero(m)
    y0, y1 = ys.min(), ys.max()
    sel = (ys >= y0 + (y1 - y0) * rows[0]) & (ys <= y0 + (y1 - y0) * rows[1])
    k = np.argmax(xs[sel] * side)
    return int(xs[sel][k]), int(ys[sel][k])


def cast(c, m, foot, light, ground_top, strength=0.55, length=0.5):
    """A figure's shadow on the ground, thrown away from a low light at `light`."""
    from .realism import shadow
    shadow(c, m, foot, light, ground_top, strength=strength, length=length)


__all__ = ['troop', 'flag', 'sky', 'sun', 'clouds', 'ridge', 'terrain', 'tracer', 'muzzle', 'flame', 'smoke', 'blast', 'drone',
           'bloom', 'cast', 'blur', 'tip']
