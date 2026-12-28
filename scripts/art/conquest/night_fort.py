"""The fort of the infiltration's picture (night.py), after the game's own (src/shared/fort/, docs/INFILTRATION.md): pale
concrete with no raw angle, drums and rolls, a dome over the officer's building, watchtowers with a big lamp each. Dramatised:
the towers and the building stand higher over the wall than they do in the game, and only one gate shows.

Metres, as night_trace.py's; the wall's corner drum is 75 m from the eye. SHAPES: (shape, what it is made of, its name)."""
from functools import lru_cache

import numpy as np

from .night_trace import Ball, Block, Drum, Rod, Slope, cast, fbm, noise, shaded, unit

EYE = np.array([0.0, 5.5, 0.0])  # over the fort's ground: from the rocks above it
LENS, HORIZON, MIDDLE = 1100.0, 170.0, 480.0  # pixels; the row and the column the eye looks at
GROUND = Slope(75.0, 0.14)
MOON = unit([-0.66, 0.56, -0.5])  # the way to it: from the left, over the eye's shoulder, so that round reads as round
MOONLIGHT, SKYLIGHT = np.array([0.47, 0.6, 0.98]) * 0.95, np.array([0.045, 0.062, 0.135])
WARM = np.array([1.0, 0.72, 0.34])
TOP = 6.6  # the curtain wall's
CORNER, EAST, NORTH = (2.4, 75.0), (40.0, 84.0), (-4.6, 112.0)  # its corner and its two far ends
HQ = dict(x=19.4, z=104.0, w=7.6, b=5.6, top=12.4, turn=0.1, r=1.5)
WINDOW = dict(u=6.9, v=8.1, w=2.35, h=3.45)  # the lit one: its middle and its foot on the building's face, its half width, its height
GATE = 27.6  # its place along the east wall
TOWERS = {'near': (6.6, 71.5, 1.0), 'far': (35.0, 97.0, 1.0)}
LAMPS = {'near': (-2.9, 10.3, -1.6), 'far': (2.6, 10.3, -1.6)}  # each lamp from its tower's foot


def between(a, b, half, y0, y1):
    """A wall's box from `a` to `b` on the ground, its face 0 at `a`."""
    (ax, az), (bx, bz) = a, b
    return Block((ax + bx) / 2, (az + bz) / 2, np.hypot(bx - ax, bz - az) / 2, half, y0, y1, np.arctan2(bz - az, bx - ax))


def tower(x, z, name):
    lx, ly, lz = LAMPS[name]
    posts = [(x + 2.55 * np.sin(a), z + 2.55 * np.cos(a)) for a in np.radians([35, 125, 215, 305])]
    lamp = np.array([x + lx, ly, z + lz])
    aim = unit([lx, -0.55 * abs(lx), lz * 0.9])
    return [
        (Drum(x, z, 3.0, -1.5, 1.4, 2.35), 'wall', name), (Drum(x, z, 2.35, 1.4, 7.8), 'wall', name),
        (Drum(x, z, 2.5, 4.2, 4.6, roll=True), 'band', name),
        (Drum(x, z, 2.35, 7.6, 8.8, 3.1), 'wall', name), (Drum(x, z, 3.3, 8.75, 9.2, roll=True), 'roll', name),
        (Drum(x, z, 3.05, 9.1, 9.95), 'wall', name), (Drum(x, z, 3.2, 9.85, 10.15, roll=True), 'roll', name),
        *((Rod((px, 10, pz), (px, 13, pz), 0.13), 'iron', name) for px, pz in posts),
        (Drum(x, z, 3.75, 12.75, 13.15, roll=True), 'iron', name), (Ball(x, 13.1, z, 3.6, 1.55, 3.6, low=13.1), 'roof', name),
        (Ball(x, 14.7, z, 0.35, 0.3, 0.35), 'iron', name), (Rod((x, 14.8, z), (x, 16.4, z), 0.06), 'iron', name),
        # The lamp on its arm: a deep round housing that looks where it shines.
        (Rod((x + np.sign(lx) * 2.2, 10.0, z + lz), lamp, 0.13), 'iron', name),
        (Rod(lamp - aim * 0.75, lamp + aim * 0.45, 0.72), 'lamp', name), (Ball(*(lamp - aim * 0.7), 0.7, 0.7, 0.7), 'lamp', name)]


def curtain():
    (cx, cz), (ex, ez), (nx, nz) = CORNER, EAST, NORTH
    out = [(between(CORNER, EAST, 0.8, -1, TOP), 'wall', 'east'), (between(CORNER, NORTH, 0.8, -1, TOP), 'wall', 'north'),
           (Rod((cx, TOP, cz), (ex, TOP, ez), 0.98), 'roll', 'east'), (Rod((cx, TOP, cz), (nx, TOP, nz), 0.98), 'roll', 'north')]
    for x, z, r, name in ((cx, cz, 2.5, 'corner'), (36.6, 83.2, 2.3, 'drum'), (-0.9, 90.5, 2.2, 'mid')):
        out += [(Drum(x, z, r + 0.7, -1.5, 1.6, r), 'wall', name), (Drum(x, z, r, 1.6, 6.4), 'wall', name),
                (Drum(x, z, r + 0.14, 4.6, 5.0, roll=True), 'band', name),
                (Drum(x, z, r + 0.62, 6.2, 7.9, roll=True), 'roll', name), (Ball(x, 7.6, z, r + 0.2, 1.5, r + 0.2, low=7.6), 'roof', name)]
    way = unit([ex - cx, 0, ez - cz])
    side = np.array([way[2], 0, -way[0]])  # out of the wall, to us
    foot = np.array([cx, 0, cz]) + way * GATE + side * 0.8
    for s in (-1, 1):  # the gate's two round jambs, its lamp over it
        p = foot + way * s * 3.1
        out.append((Drum(p[0], p[2], 0.75, -1, 5.4, 0.62), 'wall', 'gate'))
        out.append((Ball(p[0], 5.4, p[2], 0.75, 0.55, 0.75), 'roll', 'gate'))
    a, b = foot - way * 3.1, foot + way * 3.1
    out.append((Rod((a[0], 4.9, a[2]), (b[0], 4.9, b[2]), 0.5), 'roll', 'gate'))
    lamp = foot + np.array([0, 5.9, 0])
    out.append((Ball(*(lamp + side * 1.4), 0.42, 0.3, 0.42, low=5.8), 'iron', 'gate'))
    return out, foot, side


def building():
    x, z, w, b, top, turn, r = (HQ[k] for k in ('x', 'z', 'w', 'b', 'top', 'turn', 'r'))
    ax, az = np.array([np.cos(turn), np.sin(turn)]), np.array([-np.sin(turn), np.cos(turn)])
    out = [(Block(x, z, w - r, b, 0, top, turn), 'render', 'hq'), (Block(x, z, w, b - r, 0, top, turn), 'render', 'hq')]
    ends = []
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        px, pz = np.array([x, z]) + ax * sx * (w - r) + az * sz * (b - r)
        ends.append((px, pz))
        out.append((Drum(px, pz, r, 0, top), 'render', 'hq'))
        for y in (7.0, top):
            out.append((Drum(px, pz, r + 0.32, y - 0.32, y + 0.32, roll=True), 'roll', 'hq'))
    for y in (7.0, top):
        for (px, pz), (qx, qz), n in ((ends[0], ends[1], -az), (ends[3], ends[0], -ax)):
            o = n * (r + 0.0)
            out.append((Rod((px + o[0], y, pz + o[1]), (qx + o[0], y, qz + o[1]), 0.32), 'roll', 'hq'))
    dx, dz = np.array([x, z]) + ax * 1.6
    out += [(Drum(dx, dz, 4.5, top, top + 1.7), 'render', 'dome'), (Drum(dx, dz, 4.75, top + 1.55, top + 1.95, roll=True), 'roll', 'dome'),
            (Ball(dx, top + 1.8, dz, 4.45, 3.1, 4.45, low=top + 1.8), 'roof', 'dome'),
            (Drum(dx, dz, 0.5, top + 4.7, top + 5.4, 0.35), 'iron', 'dome'), (Rod((dx, top + 5, dz), (dx, top + 8.2, dz), 0.055), 'iron', 'mast')]
    return out


_curtain, GATE_FOOT, GATE_SIDE = curtain()
SHAPES = [(GROUND, 'ground', 'ground'), *_curtain, *building(), *tower(*TOWERS['near'][:2], 'near'),
          *tower(*TOWERS['far'][:2], 'far')]
ALBEDO = {'ground': (0.36, 0.37, 0.33), 'wall': (0.56, 0.58, 0.61), 'roll': (0.62, 0.64, 0.68), 'band': (0.22, 0.24, 0.28),
          'render': (0.64, 0.62, 0.58), 'roof': (0.27, 0.34, 0.41), 'iron': (0.2, 0.22, 0.26), 'lamp': (0.24, 0.26, 0.3)}


def seen(p):
    """Where a place falls in the picture: x, y, and pixels a metre there."""
    x, y, z = np.asarray(p, float) - EYE
    return MIDDLE + LENS * x / z, HORIZON - LENS * y / z, LENS / z


def lamp_of(name):
    """A tower's lamp, its place."""
    x, z, _ = TOWERS[name]
    dx, y, dz = LAMPS[name]
    return np.array([x + dx, y, z + dz])


def joints(u, v, wide, high, w=0.075):
    """The joints of the slabs, `wide` by `high` metres: (the dark line, the lit lip under and beside it)."""
    a, b = np.mod(u, wide), np.mod(v, high)
    dark = (a < w) | (b < w)
    lip = ~dark & ((a < 2 * w) | (b > high - w))
    return dark, lip


def surface(kind, name, p, n, u, v):
    """The colour of the samples of one shape and the normals its grain gives them."""
    c = np.broadcast_to(np.array(ALBEDO[kind]), p.shape).copy()
    n = n.copy()
    if kind in ('wall', 'render'):
        wide, high = (3.0, 1.65) if kind == 'wall' else (2.4, 1.75)
        dark, lip = joints(u + 0.4, v + (1.0 if name in ('east', 'north') else 0.3), wide, high)
        streak = fbm(u * 1.7, v * 0.16, 11, 3) * 0.5 + fbm(u * 0.5, v * 0.5, 12, 3) * 0.35
        slab = noise(np.floor((u + 0.4) / wide) + 0.5, np.floor(v / high) + 0.5, 13)
        pock = noise(u * 9, v * 9, 14) > 0.8
        c *= (1 + 0.2 * streak + 0.09 * slab)[..., None]
        c[pock] *= 0.72
        c[dark] *= 0.5
        c[lip] *= 1.2
        damp = np.clip(1 - (p[..., 1] + 0.3 + 0.5 * fbm(u * 0.8, u * 0, 15, 3)) / 1.3, 0, 1)  # the damp at its foot
        c *= (1 - 0.45 * damp)[..., None]
    elif kind == 'roof':
        rib = np.mod(u * (4.4 / 3.6 if name == 'dome' else 1.0), 1.15) < 0.12
        c[rib] *= 1.7
        c *= (1 + 0.2 * noise(u * 1.4, v * 2, 16))[..., None]
    elif kind == 'roll':
        c[np.mod(u, 3.0) < 0.09] *= 0.6
        c *= (1 + 0.14 * fbm(u * 1.5, v * 3, 17, 2))[..., None]
    elif kind == 'ground':
        x, z = p[..., 0], p[..., 2]
        e = 0.12

        def h(q, r):
            return fbm(q * 0.4 + 0.2 * r, r * 0.35, 31, 3) + 0.42 * noise(q * 2.3 + 0.4 * noise(q, r, 38), r * 1.7, 37) + 0.3 * noise(q * 5.1, r * 2.6, 39)
        k = h(x, z)
        n = unit(n + np.stack([-(h(x + e, z) - k) / e, 0 * k, -(h(x, z + e) - k) / e], -1) * 0.2)
        grass = np.clip(fbm(x * 0.3 + 4, z * 0.2, 33, 3) * 2 + 0.4, 0, 1)[..., None]
        c = c * (1 - 0.3 * grass) * (1 + 0.32 * k[..., None]) * np.array([0.92, 1.02, 0.86])
        # The track down from the gate, its two ruts.
        t = GATE_FOOT[2] - z
        mid = GATE_FOOT[0] - 0.05 * t - 0.018 * t * t
        off = np.abs(x - mid) + 0.35 * fbm(x, z * 0.6, 35, 2)
        c[(off < 3.1) & (t > 0)] *= 1.25
        c[(np.abs(off - 1.4) < 0.42) & (t > 0)] *= 0.62
    return np.clip(c, 0, 1), n


# The searchlight on the slope: where its pool lies (x, z) and its half sizes there; `sweep` moves it along x.
POOL = dict(x=-3.9, z=63.6, a=4.3, b=3.6)


def pool(p, sweep=0.0, kind=None):
    """How much of the near lamp's light falls on each place `p`, 0 to 1: full inside its sharp edge."""
    lamp = lamp_of('near')
    at = np.array([POOL['x'] + sweep, float(GROUND.height(POOL['z'])), POOL['z']])
    way = unit(at - lamp)
    q = p - lamp
    along = q @ way
    r = np.linalg.norm(q - along[..., None] * way, axis=-1) / np.maximum(along, 1e-3)
    wide = 0.235
    core = np.clip(1 - r / wide, 0, 1)
    return np.where((r < wide) & (along > 0), 0.62 + 0.38 * np.sqrt(core), 0) + 0.12 * np.clip(1 - (r / wide - 1) / 0.35, 0, 1) * (r >= wide)


@lru_cache(maxsize=1)
def cast_once(h, w, ss):
    """What no lamp changes, kept for every moment of the animation: what each sample shows, its light from the moon and the sky,
    then what the gate's lamp and the near searchlight would each add at full strength."""
    y, x = (np.mgrid[0:h * ss, 0:w * ss] + 0.5) / ss
    d = np.stack([(x - MIDDLE) / LENS, (HORIZON - y) / LENS, np.ones(x.shape)], -1)
    shapes = [s for s, _k, _n in SHAPES]
    who, t, n, u, v = cast(shapes, np.broadcast_to(EYE, d.shape), d)
    on = who >= 0
    p = EYE + np.where(on, t, 0)[..., None] * d
    out, gate, slope = np.zeros(d.shape), np.zeros(d.shape), np.zeros(d.shape)
    solid = [s for s, k, _n in SHAPES if k != 'ground']
    for k, (_s, kind, name) in enumerate(SHAPES):
        m = who == k
        if not m.any():
            continue
        q = p[m]
        c, norm = surface(kind, name, q, n[m], u[m], v[m])
        lit = np.clip(norm @ MOON, 0, 1) * ~shaded(solid, q + n[m] * 0.05, MOON)
        sky = 0.55 + 0.45 * norm[:, 1]
        light = lit[:, None] * MOONLIGHT + sky[:, None] * SKYLIGHT
        # The warm lamp over the gate.
        bulb = GATE_FOOT + GATE_SIDE * 1.4 + np.array([0, 5.6, 0])
        to = bulb - q
        far = np.linalg.norm(to, axis=-1)
        fall = np.clip((norm * to).sum(-1) / far, 0, 1) / (1 + (far / 2.6) ** 2) * (q[:, 1] < bulb[1] + 0.1)
        gated, beam = (fall * 1.9)[:, None] * WARM, 0
        if name in ('ground', 'corner', 'east'):
            lamp = lamp_of('near')
            to = unit(lamp - q)
            beam = np.clip(0.35 + 0.65 * (norm * to).sum(-1) * 1.6, 0, 1.25)[:, None] * np.array([2.0, 1.52, 1.12])
        if kind == 'roof' or kind == 'lamp':  # sheet metal's shine
            half = unit(MOON - d[m] / np.linalg.norm(d[m], axis=-1, keepdims=True))
            light += (np.clip((norm * half).sum(-1), 0, 1) ** 28 * (lit > 0) * 1.6)[:, None] * MOONLIGHT
        haze = np.clip((q[:, 2] - 62) / 260, 0, 0.3)[:, None]
        out[m] = c * light * (1 - haze) + np.array([0.075, 0.105, 0.21]) * haze
        gate[m], slope[m] = c * gated * (1 - haze), c * beam * (1 - haze)
    return who, t, u, v, on, p, out, gate, slope


def render(h, w, ss=2, sweep=0.0, flicker=1.0):
    """The fort and its ground on an h x w picture: its colours, which shape shows in each pixel (-1: the sky) and how far it is.
    `sweep` None: the near searchlight out."""
    who, t, u, v, on, p, out, gate, slope = cast_once(h, w, ss)
    out = out + gate * flicker
    if sweep is not None:
        m = (slope > 0).any(-1)
        out[m] += slope[m] * pool(p[m], sweep)[:, None]
    front = who == next(k for k, s in enumerate(SHAPES) if s[2] == 'hq')
    # To pixels: the mean of the samples, the shape most of them show.
    a = out.reshape(h, ss, w, ss, 3).mean((1, 3))
    first = who.reshape(h, ss, w, ss).transpose(0, 2, 1, 3).reshape(h, w, -1)
    cover = (first >= 0).mean(-1)
    who1 = np.where(cover >= 0.5, first.max(-1), -1)
    a = np.where(cover[..., None] > 0, a / cover[..., None].clip(1e-6), 0)
    z = np.where(on, t, 0).reshape(h, ss, w, ss).max((1, 3))

    def pixels(m):
        return m.reshape(h, ss, w, ss)[:, 0, :, 0]
    return a, who1, z, (pixels(front), pixels(u), pixels(v))
