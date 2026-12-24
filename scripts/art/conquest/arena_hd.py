"""The arena of the realistic intros at 960 x 360 (the user, 2026-12-19: all the pictures redone
like the Krigare pilot): arena.py's layout at 480 x 180 (rail, balcony, banners, sand, the
throne's seat) enlarged by Scale2x, its stands left empty there and filled here at full size with
their crowd, every spectator modelled (a lit head, hair, shoulders, some cheering with a fist up);
then the scene's light: the Dictator's halo and his beams, their pools on the sand, haze up the
stands. Shared by the Krigare intro (krigare_hd), the lost conquest, the uprising and the victories;
the Terran and Hyoko intros are given pictures (given.py)."""
import math

import numpy as np

from scene import Scene, masks, rgb

from .arena import EMPTY, RAIL, SANDY, arena
from .realism import (beam_field, blur, edge, figure, grid, hexf, paste, place, scale2x)

W, H = 960, 360
HALO = (480, 40)  # the key light: the Dictator's halo, where his beams leave
GOLD_LIGHT = np.array([1.0, 0.80, 0.46])
HAZE = np.array([0.13, 0.09, 0.20])
BOUNCE = np.array([0.42, 0.30, 0.62])

STONE = ('#06050c', '#110d1c', '#1e1830', '#2e2648')
CLOTHS = ('#4a1e40', '#5a2030', '#2a2c4c', '#5a4628', '#22384a', '#4a3a30', '#3c2c58', '#6a3a28', '#2c4430', '#6a5a6a')
SKINS = (('#2e1814', '#8a5a44', '#e0b08c'), ('#1e100c', '#6a3e28', '#b07a50'), ('#3a2420', '#b88a70', '#f6d4bc'),
         ('#241410', '#7c4c30', '#c89068'))
HAIRS = ('#16100e', '#3a2618', '#9a9488', '#7a5226', '#0e0a10', None)  # None: bald


def ramp3(s, cols):
    """s (0..1) along three colours, dark to light."""
    a, b, c = (hexf(x) for x in cols)
    s = np.clip(s, 0, 1)[..., None]
    return np.where(s < 0.5, a + (b - a) * (s * 2), b + (c - b) * (s * 2 - 1))


def spectator(c, free, x0, y0, r, rnd, fists=0.18, mood=None):
    """One of the crowd, its head of radius r centred at (x0, y0): shoulders in a garment of the
    crowd's colours, a head lit from above in front, hair or a bald crown, a face at the nearer rows,
    some cheering with a fist up. Painted only where `free` (the stands) is. `mood` (the conquest
    lost): {'bowed': share of heads hung, their faces hidden; 'rim': (colour, strength) of a lit edge
    on the side facing the halo}."""
    R = int(r * 6) + 2
    xa, xb, ya, yb = max(0, int(x0) - R), min(W, int(x0) + R), max(0, int(y0) - R), min(H, int(y0) + R)
    if xa >= xb or ya >= yb:
        return
    y, x = np.mgrid[ya:yb, xa:xb].astype(float)
    dx, dy = (x - x0) / r, (y - y0) / r
    ok = free[ya:yb, xa:xb]
    patch = c[ya:yb, xa:xb]
    cloth = hexf(rnd.choice(CLOTHS))
    skin = rnd.choice(SKINS)
    hair = rnd.choice(HAIRS)
    # Shoulders: a half cylinder lit on top, darker down into the row in front.
    sx, sy = dx / 2.0, (dy - 2.3) / 1.35
    sh = (np.hypot(sx, sy) < 1) & (dy > 1.0)
    lam = np.clip(0.55 + 0.45 * np.cos(np.clip(sx, -1, 1) * math.pi / 2) - 0.35 * np.clip(dy - 1.4, 0, 3), 0.1, 1.2)
    body = cloth[None, None] * lam[..., None]
    arm = np.zeros_like(sh)
    if r > 2.3 and rnd.random() < fists:  # a fist up, cheering
        side = rnd.choice((-1, 1))
        ax = side * (1.45 + 0.3 * rnd.random())
        arm = (np.abs(dx - ax - (dy - 2.0) * 0.12 * side) < 0.42) & (dy > -2.6) & (dy < 2.2)
        fist = np.hypot((dx - ax + 0.3 * side) / 0.55, (dy + 2.9) / 0.5) < 1
        body[arm] = cloth * 0.9
        arm |= fist
        body[fist] = ramp3(np.full(fist.sum(), 0.7), skin)
    m = (sh | arm) & ok
    patch[m] = body[m]
    bowed = bool(mood) and r > 2.0 and rnd.random() < mood.get('bowed', 0)
    if bowed:  # the head hung: lower between the shoulders, the crown to us
        dy = dy - 0.45
    # Head: a sphere lit from above, in front.
    q = np.hypot(dx / 0.82, dy)
    head = q < 1
    nz = np.sqrt(np.clip(1 - q ** 2, 0, 1))
    lam = np.clip(0.15 + 0.6 * nz - 0.35 * dy * nz + 0.2 * (-dy), 0, 1)
    face = ramp3(lam, skin)
    if hair:
        cap = head & (dy < -0.15 + 0.35 * np.abs(dx)) if rnd.random() < 0.7 else head & (dy < 0.2)
        face[cap] = hexf(hair) * (0.6 + 0.7 * lam[cap])[..., None]
    if bowed:  # the crown or the hair to us, the face down in its own shade
        if hair:
            face[head & (dy < 0.55)] = hexf(hair) * (0.6 + 0.7 * lam[head & (dy < 0.55)])[..., None]
        face[head & (dy > 0.2)] *= 0.45
    elif r > 3.2 and not (hair and rnd.random() < 0.25):  # a face at the nearest rows: the brow's shade over the eyes
        e = (np.abs(dx) < 0.55) & (np.abs(dy - 0.05) < 0.13) & (np.abs(dx) > 0.12)
        face[e] = face[e] * 0.6 + hexf(skin[0]) * 0.4
        if rnd.random() < 0.4:  # a mouth open in a shout
            mo = (np.abs(dx) < 0.18) & (np.abs(dy - 0.6) < 0.16)
            face[mo] = hexf('#1a0808')
    m = head & ok
    patch[m] = face[m]
    every = (sh | arm | head) & ok
    ring = edge(every, 1, 0) | edge(every, -1, 0) | edge(every, 0, 1)
    patch[ring & every] *= 0.55
    if mood and mood.get('rim'):  # the halo's light on the edge turned to it
        col, k = mood['rim']
        sd = 1 if HALO[0] > x0 else -1
        lit = (edge(every, sd, 0) | edge(every, 0, -1)) & every & ok
        lit &= (y < y0 + 1.2 * r) | arm  # on the head, the shoulders' top and the raised arm
        patch[lit] = patch[lit] * (1 - k) + col * k
        if 'mask' in mood:
            mood['mask'][ya:yb, xa:xb] |= lit


def stands(c, free, rnd, fists=lambda r: 0.18, mood=None, grow=1.1):
    """The tiers rising from the rail, far rows small at the top: the stone of each tier, its lit
    ledge, then its crowd, back to front. `fists(r)`: the share with a fist up at a head's radius r."""
    y, x = grid(H, W)
    stone = ramp3(0.35 - y / 600 + 0.05 * np.sin(x * 0.7) * np.sin(y * 1.3), STONE[1:])
    c[free] = stone[free]
    rows, yy, r = [], 34.0, 1.5
    while yy < RAIL * 2 - 8:
        rows.append((yy, r))
        yy += 4.3 * r
        r *= grow
    for yy, r in rows:
        ledge = int(yy + 3.2 * r)
        band = free & (y >= ledge) & (y <= ledge + max(1, round(r * 0.6)))
        c[band] = hexf(STONE[2])
        c[free & (y == ledge)] = hexf(STONE[3])
        step = 4.6 * r
        x0 = rnd.uniform(0, step)
        while x0 < W + step:
            if rnd.random() > 0.08:
                spectator(c, free, x0 + rnd.uniform(-0.6, 0.6) * r, yy + rnd.uniform(-0.8, 0.4), r * rnd.uniform(0.92, 1.08), rnd, fists(r), mood)
            x0 += step * rnd.uniform(0.85, 1.15)


def background(rnd, feet, banners, sitter, extra=None, fists=lambda r: 0.18, mood=None, grow=1.1):
    """The arena at full size: arena.py's at 480 x 180 with empty stands (`feet`, `banners`,
    `sitter` as there; `extra(p)` draws the picture's own props at that size), Scale2x, the crowd
    drawn into the stands here."""
    p = Scene(480, 180)
    with masks(480, 180):  # the 480 x 180 drawing clips its masks at its own edges
        arena(p, rnd, feet, banners=banners, sitter=sitter, beams_drawn=False, stands=False)
        if extra:
            extra(p)
    big = scale2x(p.im)
    free = np.all(np.abs(big * 255 - np.array(rgb(EMPTY))) < 0.5, axis=-1)
    stands(big, free, rnd, fists, mood, grow)
    return big


def light(c, beams, pools, throne_box=(46, 100)):
    """The scene's light: haze up the stands, the beams' shafts (`beams`: each foot and its width
    there), the halo, the pools on the sand (`pools`: x, y, reach), the dark away from them. The
    throne stands in front of the beams' source and above the haze: its plum and gold kept."""
    y, x = grid(H, W)
    throne = (np.abs(x - HALO[0]) < throne_box[0]) & (y < throne_box[1])
    haze = (np.clip((RAIL * 2 - y) / 170, 0, 1) * ~throne)[..., None]
    c[:] = c * (1 - 0.55 * haze) + HAZE * 0.55 * haze
    lit = np.full((H, W), 0.62)
    add = np.zeros((H, W, 3))
    for foot, w1 in beams:
        d, t = beam_field(H, W, HALO, foot, 14, w1)
        on = (t > 0) & (t < 1.12)
        fade = np.clip((1.12 - t) / 0.2, 0, 1) * on
        lit += 0.2 * np.exp(-(d / 1.5) ** 2) * fade
        shaft = np.exp(-(d ** 2) * 3.0) * fade
        core = np.exp(-(d / 0.22) ** 2) * fade
        glow = np.exp(-(d / 1.8) ** 2) * fade  # the haze lit round the shaft
        add += GOLD_LIGHT * (0.62 * shaft + 0.06 * glow)[..., None] + np.array([1.0, 0.95, 0.85]) * (0.6 * core)[..., None]
    r = np.hypot(x - HALO[0], (y - HALO[1]) * 1.2)
    add += GOLD_LIGHT * (0.3 * np.exp(-(r / 28) ** 2))[..., None]
    lit += 0.18 * np.exp(-(r / 120) ** 2)
    for px, py, rr in pools:
        q = np.hypot((x - px) / rr, (y - py) / (rr * 0.28))
        sand = y >= SANDY * 2
        add += GOLD_LIGHT * ((0.55 * np.exp(-q ** 2 * 2.2)) * sand)[..., None]
        add += np.array([1.0, 0.92, 0.7]) * ((0.75 * np.exp(-((q - 1) / 0.07) ** 2)) * sand)[..., None]  # the teleporter's ring
        lit += 0.6 * np.exp(-q ** 2 * 0.6) * sand
    vig = 1 - 0.38 * (((x - W / 2) / (W / 2)) ** 2 + ((y - H * 0.45) / H) ** 2)
    lit[throne] = 1.0
    add[throne] *= 0.12
    c[:] = c * (lit * vig)[..., None] + add


def trace(c, cover, ref, x, y, h, flip, classify, materials, far=0.0, marks=(), rim_reach=2, fringe=None, cut=None, detail=0.0, bounce=None, seams=()):
    """A figure traced from its capture at h pixels high, its top left at (x, y): `classify(rgbf,
    luma, u, v)` names each pixel's material (u, v the capture's own place, before any flip), each
    material (`materials`: name -> (dark, middle, light colours), gain, shine) shades the capture's
    luma; the halo lights the side facing it, a gold rim on that edge, a cool bounce on the other.
    `detail` raises the capture's local contrast (a dark suit's folds), `bounce` replaces the cool
    bounce's colour, `seams` ((a, b), ...) draws a shadow line on material a where it meets b. `marks`: (u, v, [(dx, dy, colour)]) laid at the capture's (u, v) (eyes). `far` sinks it into
    the haze. `cut` leaves out a box of the capture drawn again over it. `fringe(rgbf, luma)` names the colours of a capture's backdrop left on its edge (the
    title page's sky round the marines): pared off the edge, twice. Returns its mask on the canvas."""
    rgbf, luma, m = figure(ref, h, flip)
    if detail:  # the folds of a dark suit drawn out: the luma's local contrast raised
        luma = np.clip(luma + detail * (luma - blur(luma, 2)), 0, 1)
    if fringe:
        stray = fringe(rgbf, luma)
        for _ in range(2):
            m &= ~(stray & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)))
    hh, ww = m.shape
    v, u = grid(hh, ww)
    v, u = v / hh, u / ww
    us = 1 - u if flip else u
    if cut:  # a part of the capture drawn again over it: (u0, v0, u1, v1) of the capture
        m &= ~((us >= cut[0]) & (us <= cut[2]) & (v >= cut[1]) & (v <= cut[3]))
    kind = classify(rgbf, luma, us, v)
    col = np.zeros((hh, ww, 3))
    for name, (cols, gain, shine) in materials.items():
        k = kind == name
        part = ramp3(luma * gain, cols)
        spec = np.clip((luma - shine) * 3.2, 0, 1)[..., None]
        part = part + (1 - part) * spec
        col[k] = part[k]
    for a, b in seams:  # a shadow line where material a lies against b: a's pixels touching b darkened
        near = np.zeros_like(m)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0)):
            near |= np.roll(np.roll(kind == b, dy, 0), dx, 1)
        col[(kind == a) & near & m] *= 0.3
    side = np.sign(HALO[0] - (x + ww / 2)) or 1
    col *= (0.78 + 0.32 * (1 - v) + 0.2 * (u - 0.5) * side)[..., None]
    rim = edge(m, int(side), -1, rim_reach) | edge(m, int(side), 0, rim_reach) | edge(m, 0, -1, 1)
    col[rim] = col[rim] * 0.35 + GOLD_LIGHT * 0.75
    cool = edge(m, -int(side), 0, 1) & ~rim
    cool_light = BOUNCE if bounce is None else bounce
    col[cool] = col[cool] * 0.6 + cool_light * 0.35
    for mu, mv, dots in marks:
        mx, my = round((1 - mu if flip else mu) * ww), round(mv * hh)
        for dx, dy, colour in dots:
            px, py = mx + (-dx if flip else dx), my + dy
            if 0 <= py < hh and 0 <= px < ww and m[py, px]:
                col[py, px] = hexf(colour)
    col = col * (1 - far) + HAZE * 2 * far
    paste(c, cover, col, m, x, y)
    return place(m, x, y, H, W)


def with_masks(paint):
    """`paint` run with masks over the full canvas (scene.masks)."""
    def run():
        with masks(W, H):
            return paint()
    run.__doc__ = paint.__doc__
    return run


def motes(c, cover, beams, rnd, n=90):
    """Dust drifting in the shafts, but not over the figures (`cover`)."""
    for foot, w1 in beams:
        for _ in range(n):
            tt, dd = rnd.uniform(0.1, 1.0), rnd.uniform(-0.9, 0.9)
            my = round(HALO[1] + (foot[1] - HALO[1]) * tt)
            mx = round(HALO[0] + (foot[0] - HALO[0]) * tt + dd * (14 + (w1 - 14) * tt) / 2)
            if 0 <= mx < W and 0 <= my < H and not cover[my, mx]:
                c[my, mx] = c[my, mx] * 0.3 + np.array([1.0, 0.95, 0.8]) * 0.7
