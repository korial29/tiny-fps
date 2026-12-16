"""A small relief renderer for the story pictures' figures: shapes are sculpted as heights over the
canvas (domes, limbs, bevelled plates, bumps and dents), each in a material (a colour ramp, how
glossy, how rough), then lit by a key light and a coloured second light and drawn as pixel art:
the light picks a step of the ramp through an ordered dither, polished metal takes a hard
highlight, a shape in front shades what lies behind its edge, and the figure is inked round.

Heights are in pixels towards the viewer. A shape is a layer: its slopes are read within it only,
so the edge between two shapes is a crease, never a slope."""
import math

import numpy as np

from scene import BAYER, rgb

from .kit import INK


class Material:
    def __init__(self, ramp, gloss=0.0, shine=24, amb=0.18, rough=0.0, grain=None, glow=None, deep=None):
        """`ramp` dark to light; `gloss` how strong the hard highlight is (metal 0.8, lacquer 0.5,
        leather 0.2, cloth 0); `rough` how much a fine noise moves the light; `grain(x, y)` adds a
        pattern of its own (weave, scales); `glow` is the ramp the second light paints with on this
        material (None: it only lightens); `deep` the colour of its creases (its darkest by default)."""
        self.ramp, self.gloss, self.shine, self.amb, self.rough = ramp, gloss, shine, amb, rough
        self.grain, self.glow, self.deep = grain, glow, deep or ramp[0]


def norm(v):
    n = math.sqrt(sum(c * c for c in v))
    return tuple(c / n for c in v)


def noise(x, y):
    """A fixed pseudo-random value in -1..1 per pixel (no hashing of Python objects: stable)."""
    n = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 32768 - 1


class Relief:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.Y, self.X = np.mgrid[0:h, 0:w].astype(float)
        self.z = np.zeros((h, w))
        self.layer = np.full((h, w), -1)
        self.mat = [None]
        self.mats = np.zeros((h, w), int)
        self.n = 0
        self.figure = np.zeros((h, w), bool)

    # Shapes: each returns its mask (a bool array) after laying it as a new layer in front.

    def lay(self, m, height, mat):
        """Lay a shape: mask m, heights `height` (an array or a number), in material `mat`."""
        if mat not in self.mat:
            self.mat.append(mat)
        self.n += 1
        h = height if np.isscalar(height) else height[m]
        self.z[m] = h
        self.layer[m] = self.n
        self.mats[m] = self.mat.index(mat)
        self.figure |= m
        return m

    def dome(self, cx, cy, rx, ry, hgt, mat, clip=None):
        d = ((self.X - cx) / rx) ** 2 + ((self.Y - cy) / ry) ** 2
        m = d < 1
        if clip is not None:
            m &= clip
        return self.lay(m, hgt * np.sqrt(np.clip(1 - d, 0, 1)), mat)

    def limb(self, pts, radii, mat, flat=1.0, clip=None):
        """A limb (or a tube) along the points, its radius going through `radii` (one per point)."""
        best = np.full((self.h, self.w), np.inf)
        rad = np.zeros((self.h, self.w))
        for (ax, ay), (bx, by), ra, rb in zip(pts, pts[1:], radii, radii[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((self.X - ax) * dx + (self.Y - ay) * dy) / max(1e-9, dx * dx + dy * dy), 0, 1)
            d = np.hypot(self.X - ax - t * dx, self.Y - ay - t * dy)
            r = ra + (rb - ra) * t
            better = d / r < best / np.maximum(rad, 1e-9)
            best = np.where(better, d, best)
            rad = np.where(better, r, rad)
        m = best < rad
        if clip is not None:
            m &= clip
        return self.lay(m, flat * np.sqrt(np.clip(rad ** 2 - best ** 2, 0, None)), mat)

    def slab(self, m, mat, hgt=4.0, bevel=2, bulge=0.0, axis=None):
        """A plate over mask m (a bool array or a set): flat, bevelled `bevel` px in from its edge,
        curved round a vertical axis at x = axis by `bulge` px."""
        m = self.arr(m)
        dist = np.zeros((self.h, self.w))
        inner = m.copy()
        for k in range(1, bevel + 1):
            inner = inner & np.roll(inner, 1, 0) & np.roll(inner, -1, 0) & np.roll(inner, 1, 1) & np.roll(inner, -1, 1)
            dist[inner] = k
        h = hgt * (0.45 + 0.55 * dist / max(1, bevel))
        if bulge:
            xs = self.X[m]
            cx = axis if axis is not None else (xs.min() + xs.max()) / 2
            half = max(1.0, (xs.max() - xs.min()) / 2 + 1)
            h = h + bulge * np.sqrt(np.clip(1 - ((self.X - cx) / half) ** 2, 0, 1))
        return self.lay(m, h, mat)

    def bump(self, cx, cy, rx, ry, hgt, within=None, angle=0.0):
        """Push the surface out (hgt > 0) or in (hgt < 0) with a soft bump, inside mask `within`."""
        c, s = math.cos(angle), math.sin(angle)
        u = ((self.X - cx) * c + (self.Y - cy) * s) / rx
        v = (-(self.X - cx) * s + (self.Y - cy) * c) / ry
        g = hgt * np.exp(-(u * u + v * v) * 2)
        where = within if within is not None else self.layer >= 0
        self.z[where] += g[where]

    def arr(self, m):
        if isinstance(m, np.ndarray):
            return m
        a = np.zeros((self.h, self.w), bool)
        for x, y in m:
            if 0 <= x < self.w and 0 <= y < self.h:
                a[y, x] = True
        return a

    # Light.

    def draw(self, p, key=(-0.55, -0.65, 0.55), second=None, ink=True, occlude=0.22, only=None, expo=1.0, crease=False):
        """Light every shape and paint it on scene p. `second` = (direction, strength(x, y)): a
        coloured light, painted with each material's `glow` ramp where it beats the key light.
        Returns the figure's pixels as a set."""
        L = norm(key)
        Hh = norm((L[0], L[1], L[2] + 1))
        z, lay = self.z, self.layer

        def slope(axis):
            fw, bw = np.roll(z, -1, axis), np.roll(z, 1, axis)
            lf, lb = np.roll(lay, -1, axis) == lay, np.roll(lay, 1, axis) == lay
            return np.where(lf & lb, (fw - bw) / 2, np.where(lf, fw - z, np.where(lb, z - bw, 0)))

        gx, gy = slope(1), slope(0)
        nz = 1 / np.sqrt(gx * gx + gy * gy + 1)
        nx, ny = -gx * nz, -gy * nz
        diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
        spec = np.clip(nx * Hh[0] + ny * Hh[1] + nz * Hh[2], 0, 1)
        if second:
            (sx, sy, sz), strength = norm(second[0]), second[1]
            sec = np.clip(nx * sx + ny * sy + nz * sz, 0, 1)
        # Shade under the edge of whatever lies in front, falling off over 3 px.
        front = np.zeros(z.shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (2, 0), (-2, 0), (0, 2), (0, -2), (0, 3), (3, 0), (-3, 0)):
            other = np.roll(np.roll(lay, dy, 0), dx, 1)
            oz = np.roll(np.roll(z, dy, 0), dx, 1)
            near = (other > lay) & (oz > z - 1) & (lay >= 0)
            front = np.maximum(front, near * (1 - (abs(dx) + abs(dy) - 1) / 3.5))
        H, W = z.shape
        out = set()
        for y in range(H):
            for x in range(W):
                k = lay[y, x]
                if k < 0 or (only is not None and not only[y, x]):
                    continue
                mat = self.mat[self.mats[y, x]]
                v = mat.amb + (1 - mat.amb) * diff[y, x] * expo - occlude * front[y, x]
                if mat.rough:
                    v += mat.rough * noise(x, y)
                if mat.grain:
                    v += mat.grain(x, y)
                ramp = mat.ramp
                s = spec[y, x] ** mat.shine * mat.gloss
                v += s * 0.8
                if second and mat.glow:
                    g = sec[y, x] * strength(x, y)
                    if g > max(0.3, diff[y, x] * expo):
                        ramp, v = mat.glow, g
                n = len(ramp)
                i = int(np.clip(v, 0, 0.9999) * n + (BAYER[y & 3][x & 3] / 16 - 0.47) * 0.45)
                c = ramp[max(0, min(n - 1, i))]
                if s > 0.55 and mat.gloss >= 0.5:
                    c = '#ffffff' if s > 0.75 else ramp[-1]
                p.a[x, y] = rgb(c)
                out.add((x, y))
        # Creases: where a shape lies over another, its edge takes its material's deep colour.
        for y in range(H):
            for x in range(W):
                k = lay[y, x]
                if k < 0 or (only is not None and not only[y, x]):
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < W and 0 <= yy < H and 0 <= lay[yy, xx] < k and (crease or z[yy, xx] < z[y, x] + 2):
                        p.a[x, y] = rgb(self.mat[self.mats[y, x]].deep)
                        break
        if ink:
            fig = self.figure if only is None else self.figure & only
            for y in range(H):
                for x in range(W):
                    if fig[y, x]:
                        continue
                    if any(0 <= x + dx < W and 0 <= y + dy < H and fig[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        p.a[x, y] = rgb(INK)
        return out
