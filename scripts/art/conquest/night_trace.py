"""A small ray caster for the infiltration's picture (night.py): the fort's round shapes in true perspective, lit by one
moon with its own cast shadows, in floating point. Drawn flat, a dome, a flared drum and a roll of concrete never took
the same light twice; here they do, and moving a lamp moves its light on everything.

Metres: x to the right, y up over the fort's ground, z away from the eye. A ray's own length is its z, its way having a
z of 1. A shape: hit(o, d) -> (t, normal, u, v), t infinite off it; u and v are metres along its face, for its joints."""
import numpy as np

FAR = np.inf


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v, axis=-1, keepdims=True).clip(1e-9)


def noise(x, y, seed=0):
    """Smooth value noise in -1..1 over arrays, a cell a unit."""
    i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)

    def h(a, b):
        n = (a * 374761393 + b * 668265263 + seed * 2246822519) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 32768 - 1
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a, b, c, d = h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm(x, y, seed=0, octaves=4):
    return sum(noise(x * 2 ** k, y * 2 ** k, seed + k) / 2 ** k for k in range(octaves)) / 1.875


def nearer(a, b):
    """Of two hits the nearer, sample by sample."""
    k = b[0] < a[0]
    return tuple(np.where(k[..., None] if p.ndim > k.ndim else k, q, p) for p, q in zip(a, b))


def quadratic(a, b, c):
    """The two roots of a t^2 + 2 b t + c, infinite where there are none."""
    q = b * b - a * c
    s = np.sqrt(np.maximum(q, 0))
    a = np.where(np.abs(a) < 1e-9, 1e-9, a)
    return np.where(q > 0, (-b - s) / a, FAR), np.where(q > 0, (-b + s) / a, FAR)


class Drum:
    """An upright round body on (x, z), its radius r0 at y0 and r1 at y1, its top closed. `roll`: a round moulding, its face turning from below to above."""
    def __init__(self, x, z, r0, y0, y1, r1=None, roll=False):
        self.x, self.z, self.r0, self.r1, self.y0, self.y1, self.roll = x, z, r0, r0 if r1 is None else r1, y0, y1, roll

    def hit(self, o, d):
        k = (self.r1 - self.r0) / (self.y1 - self.y0)
        ox, oz, oy = o[..., 0] - self.x, o[..., 2] - self.z, self.r0 + k * (o[..., 1] - self.y0)
        dx, dz, dy = d[..., 0], d[..., 2], k * d[..., 1]
        roots = quadratic(dx * dx + dz * dz - dy * dy, ox * dx + oz * dz - oy * dy, ox * ox + oz * oz - oy * oy)
        out = None
        for t in roots:
            y = o[..., 1] + t * d[..., 1]
            t = np.where((t > 1e-3) & (y >= self.y0) & (y <= self.y1), t, FAR)
            s = np.where(np.isfinite(t), t, 0)
            px, pz = ox + s * dx, oz + s * dz
            y = o[..., 1] + s * d[..., 1]
            up = (y - self.y0) / (self.y1 - self.y0) * 2 - 1 if self.roll else np.full(t.shape, -k)
            r = np.hypot(px, pz).clip(1e-9)
            side = np.sqrt(np.maximum(1 - up * up, 0.05)) if self.roll else 1
            n = unit(np.stack([px / r * side, up, pz / r * side], -1))
            one = t, n, np.arctan2(px, -pz) * self.r0, y - self.y0
            out = one if out is None else nearer(out, one)
        for y, way in ((self.y1, 1.0), (self.y0, -1.0)):
            r = self.r1 if way > 0 else self.r0
            dy = np.where(np.abs(d[..., 1]) < 1e-9, 1e-9, d[..., 1])
            t = (y - o[..., 1]) / dy
            s = np.where(np.isfinite(t), t, 0)
            px, pz = ox + s * dx, oz + s * dz
            t = np.where((t > 1e-3) & (px * px + pz * pz <= r * r), t, FAR)
            n = np.broadcast_to(np.array([0, way, 0.0]), d.shape)
            out = nearer(out, (t, n, px, pz))
        return out


class Ball:
    """An ellipsoid about (x, y, z), its radii (a, b, c); `low`: nothing of it under that height, a dome."""
    def __init__(self, x, y, z, a, b, c, low=-FAR):
        self.at, self.r, self.low = np.array([x, y, z], float), np.array([a, b, c], float), low

    def hit(self, o, d):
        p, q = (o - self.at) / self.r, d / self.r
        out = None
        for t in quadratic((q * q).sum(-1), (p * q).sum(-1), (p * p).sum(-1) - 1):
            t = np.where((t > 1e-3) & (o[..., 1] + np.where(np.isfinite(t), t, 0) * d[..., 1] >= self.low), t, FAR)
            s = np.where(np.isfinite(t), t, 0)[..., None]
            m = (p + s * q)
            one = t, unit(m / self.r), np.arctan2(m[..., 0], -m[..., 2]) * self.r[0], m[..., 1] * self.r[1]
            out = one if out is None else nearer(out, one)
        return out


class Block:
    """A box: its middle's foot (x, y0, z), its half sizes along its own width `w` and depth `b`, its top `y1`, turned
    `turn` radians about the vertical: its width runs from (1, 0, 0) towards (0, 0, 1)."""
    def __init__(self, x, z, w, b, y0, y1, turn=0.0):
        c, s = np.cos(turn), np.sin(turn)
        self.axes = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
        self.at, self.half = np.array([x, (y0 + y1) / 2, z], float), np.array([w, (y1 - y0) / 2, b], float)

    def hit(self, o, d):
        p, q = (o - self.at) @ self.axes.T, d @ self.axes.T
        q = np.where(np.abs(q) < 1e-9, 1e-9, q)
        a, b = (-self.half - p) / q, (self.half - p) / q
        lo, hi = np.minimum(a, b), np.maximum(a, b)
        k = lo.argmax(-1)
        t0, t1 = lo.max(-1), hi.min(-1)
        t = np.where((t0 <= t1) & (t0 > 1e-3), t0, FAR)
        s = np.where(np.isfinite(t), t, 0)[..., None]
        m = p + s * q
        way = -np.sign(np.take_along_axis(q, k[..., None], -1))
        n = self.axes[k] * way
        u = np.where(k == 0, m[..., 2], m[..., 0]) + self.half[0]
        v = np.where(k == 1, m[..., 2], m[..., 1]) + self.half[1]
        return t, n, u, v


class Rod:
    """A round bar from `a` to `b`, `r` in radius: posts, arms, the roll along a wall's top."""
    def __init__(self, a, b, r):
        self.a, self.r = np.array(a, float), r
        w = np.array(b, float) - self.a
        self.long = np.linalg.norm(w)
        self.way = w / self.long

    def hit(self, o, d):
        p = o - self.a
        pa, da = p @ self.way, d @ self.way
        m, q = p - pa[..., None] * self.way, d - da[..., None] * self.way
        t, _ = quadratic((q * q).sum(-1), (m * q).sum(-1), (m * m).sum(-1) - self.r ** 2)
        along = pa + np.where(np.isfinite(t), t, 0) * da
        t = np.where((t > 1e-3) & (along >= 0) & (along <= self.long), t, FAR)
        n = unit(m + np.where(np.isfinite(t), t, 0)[..., None] * q)
        return t, n, along, n[..., 1] * self.r


class Slope:
    """The ground: level under the fort from `z0` on, falling towards the eye by `fall` a metre before it."""
    def __init__(self, z0, fall):
        self.z0, self.fall = z0, fall

    def height(self, z):
        return np.minimum(z - self.z0, 0) * self.fall

    def hit(self, o, d):
        out = None
        for f, near in ((self.fall, True), (0.0, False)):
            low = d[..., 1] - f * d[..., 2]
            t = (f * (o[..., 2] - self.z0) - o[..., 1]) / np.where(np.abs(low) < 1e-9, -1e-9, low)
            z = o[..., 2] + t * d[..., 2]
            t = np.where((t > 1e-3) & ((z < self.z0) == near), t, FAR)
            s = np.where(np.isfinite(t), t, 0)
            n = np.broadcast_to(unit([0, 1, -f]), d.shape)
            one = t, n, o[..., 0] + s * d[..., 0], o[..., 2] + s * d[..., 2]
            out = one if out is None else nearer(out, one)
        return out


def cast(shapes, o, d):
    """The nearest of `shapes` along each ray: its place in the list (-1: none), t, normal, u, v."""
    best = np.full(d.shape[:-1], FAR), np.zeros(d.shape), np.zeros(d.shape[:-1]), np.zeros(d.shape[:-1])
    who = np.full(d.shape[:-1], -1)
    for k, s in enumerate(shapes):
        h = s.hit(o, d)
        who = np.where(h[0] < best[0], k, who)
        best = nearer(best, h)
    return (who, *best)


def shaded(shapes, p, to):
    """Whether anything of `shapes` stands between each point `p` and the light the way `to`."""
    dark = np.zeros(p.shape[:-1], bool)
    d = np.broadcast_to(np.asarray(to, float), p.shape)
    for s in shapes:
        on = ~dark
        t = s.hit(p[on], d[on])[0]
        dark[on] = np.isfinite(t)
    return dark
