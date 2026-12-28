"""A staged body (scripts/art/pose/, the game's own model) seen by the picture's camera and lit by
the picture's own lamps, in floating point (the conquest intros, the user, 2026-12-23: "améliorer les
postures et réalisme"). The captures before it carried the game's sun, burnt white on every plate;
here the scene decides where the light falls: soft cloth against hard plates, a gun that throws its
shadow on the chest, a rim only where the halo reaches.

- `view(...)`: the mesh through a camera like the shots harness's orbit (degrees round him from his
  front, positive towards his left), at `scale` pixels a metre and SS samples a pixel: each sample's
  colour, normal and place;
- `Lamp`, `shade(...)`: the lamps' light with the body's own shadow, its hollows, its shine."""
import json
import math
import os
from collections import namedtuple

import numpy as np

from scene import REFS

from .realism import blur

SS = 3
STRIDE = 10  # src/client/mesh.ts: position, normal, red, green, layer, blue

# `cast(p)`: where places p (metres, the picture's frame) fall in the crop, pixels.
View = namedtuple('View', 'colour layer normal place depth on joints box cast')
# to: the way to the lamp in the picture's frame (right, up, towards us); colour: its light;
# wrap: how far it goes round the form (0 a hard lamp, 1 a sky); shadow: whether the body stops it.
Lamp = namedtuple('Lamp', 'to colour wrap shadow', defaults=(0.0, False))


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-9)


def raster(xy, z, w, h):
    """Each sample's nearest triangle and its weights there: `xy` (n, 3, 2), `z` (n, 3), the smaller the nearer."""
    near = np.full((h, w), np.inf)
    tri = np.full((h, w), -1, int)
    bary = np.zeros((h, w, 3))
    a, b, c = xy[:, 0], xy[:, 1], xy[:, 2]
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    lo = np.maximum(np.floor(xy.min(1)).astype(int), 0)
    hi = np.minimum(np.ceil(xy.max(1)).astype(int) + 1, (w, h))
    for i in np.nonzero((np.abs(area) > 1e-9) & (hi > lo).all(1))[0]:
        (x0, y0), (x1, y1) = lo[i], hi[i]
        px, py = np.arange(x0, x1) + 0.5, (np.arange(y0, y1) + 0.5)[:, None]
        (ax, ay), (bx, by), (cx, cy) = xy[i]
        wa = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area[i]
        wb = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area[i]
        wc = 1 - wa - wb
        d = wa * z[i, 0] + wb * z[i, 1] + wc * z[i, 2]
        hit = (wa >= 0) & (wb >= 0) & (wc >= 0) & (d < near[y0:y1, x0:x1])
        near[y0:y1, x0:x1][hit] = d[hit]
        tri[y0:y1, x0:x1][hit] = i
        bary[y0:y1, x0:x1][hit] = np.stack([wa, wb, wc], -1)[hit]
    return near, tri, bary


def view(ref, scale, deg, eye=1.0, at=0.95, away=9.0, pad=6, change=None):
    """The body `ref` (dump.mjs's, under REFS) from `deg` round him. Its place is in metres in the
    picture's frame (right, up, towards us) from his feet's origin; `box`: that origin in the crop, pixels.
    `change`: a last touch to its triangles (n, 3, STRIDE) and joints before it is seen."""
    path = os.path.join(REFS, ref)
    v = np.fromfile(path + '.f32', np.float32).reshape(-1, 3, STRIDE).astype(float)
    joints = np.array(json.load(open(path + '.json')))
    if change:
        v = change(v, joints)
    a = math.radians(deg)
    cam = np.array([-math.sin(a) * away, eye, -math.cos(a) * away])
    f = unit(np.array([0, at, 0]) - cam)
    r = unit(np.cross(f, [0, 1, 0]))
    B = np.stack([r, np.cross(r, f), -f])

    def seen(p):
        q = (p - cam) @ B.T
        k = away * scale * SS / -q[..., 2]
        return q[..., 0] * k, -q[..., 1] * k, -q[..., 2]

    x, y, z = seen(v[..., :3])
    ox, oy, _ = seen(np.zeros(3))
    x0 = (math.floor(x.min() / SS) - pad) * SS
    y0 = (math.floor(y.min() / SS) - pad) * SS
    w, h = [int(math.ceil((m.max() - m0) / SS) + pad) * SS for m, m0 in ((x, x0), (y, y0))]
    depth, tri, wt = raster(np.stack([x - x0, y - y0], -1), z, w, h)
    on = tri >= 0
    t = v[np.where(on, tri, 0)]
    mix = (t * wt[..., None]).sum(-2)
    colour = mix[..., [6, 7, 9]]
    normal = unit(mix[..., 3:6]) @ B.T
    away_ = normal[..., 2] < 0
    normal[away_] *= np.where(np.abs(normal[away_][:, 2:]) > 0.35, -1, 1)  # a sheet seen from its back
    jx, jy, _ = seen(joints)

    def cast(p):
        sx, sy, _ = seen(p @ B)
        return (sx - x0) / SS, (sy - y0) / SS

    return View(colour, t[..., 0, 8], normal, mix[..., :3] @ B.T, depth, on,
                np.stack([(jx - x0) / SS, (jy - y0) / SS], -1), ((ox - x0) / SS, (oy - y0) / SS), cast)


def shadowed(g, to, size=0.006, bias=0.02):
    """How much of the light from `to` the body itself stops at each sample (0 to 1), from what of it shows."""
    to = unit(to)
    s = unit(np.cross(to, [0.02, 1, 0.01]))
    u = np.cross(s, to)
    p = g.place[g.on]
    a, b, d = p @ s, p @ u, p @ to
    ia, ib = np.round((a - a.min()) / size).astype(int) + 2, np.round((b - b.min()) / size).astype(int) + 2
    top = np.full((ib.max() + 3, ia.max() + 3), -np.inf)
    np.maximum.at(top, (ib, ia), d)
    sh = np.zeros(len(p))
    n = 0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            sh += top[ib + dy, ia + dx] > d + bias
            n += 1
    out = np.zeros(g.on.shape)
    out[g.on] = sh / n
    return out


def hollows(g, reach=0.05):
    """How open each sample is (1) or sunk between nearer parts (towards 0)."""
    z = np.where(g.on, g.depth, np.nan)
    fill = np.nanmax(z)
    o = np.zeros(g.on.shape)
    for r in (2, 5, 10):
        w = blur(g.on.astype(float), r * SS // 2 + 1)
        m = blur(np.where(g.on, g.depth, 0.0), r * SS // 2 + 1) / w.clip(1e-3)
        o += np.clip((np.where(g.on, g.depth, fill) - m) / reach, 0, 1)
    return np.clip(1 - 0.4 * o, 0.25, 1)


def shade(g, albedo, gloss, lamps, sky, normal=None):
    """The body's light: `albedo` (samples x 3), `gloss` (strength, exponent maps), each Lamp, and
    `sky` (above, below) all round."""
    n = g.normal if normal is None else normal
    open_ = hollows(g)[..., None]
    up = (0.5 + 0.5 * n[..., 1])[..., None]
    light = (np.asarray(sky[1]) * (1 - up) + np.asarray(sky[0]) * up) * open_
    shine = np.zeros_like(light)
    for lamp in lamps:
        to = unit(lamp.to)
        c = n @ to
        lam = np.clip((c + lamp.wrap) / (1 + lamp.wrap), 0, 1)
        if lamp.shadow:
            lam = lam * (1 - shadowed(g, to))
        light = light + lam[..., None] * np.asarray(lamp.colour) * (0.5 + 0.5 * open_)
        half = unit(to + np.array([0, 0, 1.0]))
        sp = gloss[0] * np.clip(n @ half, 0, 1) ** gloss[1] * (lam > 0) * np.clip(lam * 3, 0, 1)
        shine = shine + sp[..., None] * np.asarray(lamp.colour)
    return albedo * light + shine


def down(a, on):
    """Samples brought to pixels: their mean over the body's own, and how much of each pixel it covers."""
    h, w = on.shape[0] // SS, on.shape[1] // SS
    k = on[:h * SS, :w * SS].reshape(h, SS, w, SS).astype(float)
    cover = k.mean((1, 3))
    a = a[:h * SS, :w * SS].reshape(h, SS, w, SS, -1) * k[..., None]
    return a.sum((1, 3)) / (k.sum((1, 3))[..., None]).clip(1e-9), cover


def crumple(g, strength=0.5):
    """The normals of cloth creased across the limbs: fine folds in three sizes, laid in the body's own space."""
    p = g.place
    f = (np.sin(p[..., 1] * 95 + 2.2 * np.sin(p[..., 0] * 27) + 1.7 * np.sin(p[..., 2] * 31))
         + 0.7 * np.sin(p[..., 1] * 43 + p[..., 0] * 38 + 2 * np.sin(p[..., 2] * 17))
         + 0.5 * np.sin(p[..., 0] * 80 - p[..., 1] * 60 + 3 * np.sin(p[..., 1] * 21)))
    swell = 0.5 + 0.5 * np.sin(p[..., 1] * 13 + p[..., 0] * 9 + 1.3)
    f = f * swell
    n = g.normal.copy()
    n[..., 0] -= strength * 0.25 * f
    n[..., 1] += strength * 0.85 * f
    return unit(n)
