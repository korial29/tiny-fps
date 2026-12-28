"""What is painted flat round the infiltration's fort (night.py): the sky and its moon, the hills and the pines, rocks,
grass and the wire on the wall. Every shade is lit from the left as the fort is (night_fort.MOON)."""
import numpy as np
from PIL import Image, ImageDraw

from .night_trace import fbm, noise, unit
from .realism import blur

MOON_AT, MOON_R = (330, 60), 21
AIR = np.array([0.085, 0.125, 0.25])  # what far things fade to


def mask(h, w, points):
    im = Image.new('L', (w, h), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in points], fill=1)
    return np.asarray(im) > 0


def sky(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    t = np.clip(y / 215, 0, 1)[..., None] ** 1.35
    c = np.array([0.012, 0.016, 0.045]) * (1 - t) + np.array([0.075, 0.115, 0.245]) * t
    r = np.hypot(x - MOON_AT[0], y - MOON_AT[1])
    rng = np.random.default_rng(7)
    for _ in range(230):  # the stars, fewer and fainter by the moon and near the ground
        sx, sy = int(rng.integers(w)), int(180 * rng.random() ** 1.3)
        if r[sy, sx] > 60:
            k = rng.random()
            c[sy, sx] += np.array([0.75, 0.85, 1.0]) * (0.22 if k < 0.6 else 0.45 if k < 0.93 else 0.85) * (1 - sy / 230)
    c += (0.34 * np.exp(-np.maximum(r - MOON_R, 0) / 26) + 0.12 * np.exp(-r / 110))[..., None] * np.array([0.42, 0.56, 1.0])
    # The moon, its seas and its shaded limb.
    m = r <= MOON_R
    u, v = (x - MOON_AT[0]) / MOON_R, (y - MOON_AT[1]) / MOON_R
    seas = np.clip(fbm(u * 1.5 + 3, v * 1.5, 41, 4) * 2.2 + 0.1, 0, 1)
    face = 0.93 - 0.26 * seas - 0.18 * np.clip(u * 0.7 + v * 0.7, 0, 1) - 0.1 * (noise(u * 6, v * 6, 42) > 0.55)
    c[m] = (face[..., None] * np.array([0.93, 0.97, 1.05]))[m]
    # Long thin clouds, lit on the side of the moon.
    for cy, cx, long, thick, seed in ((74, 372, 150, 7, 1), (52, 250, 95, 4, 2), (112, 150, 190, 8, 3), (30, 700, 210, 6, 4), (128, 430, 120, 5, 5),
                                      (22, 80, 120, 4, 6)):
        wave = cy + 5 * noise(x / 60, 0 * x + seed, 43)
        body = 1 - ((x - cx) / long) ** 2 - ((y - wave) / (thick * (1 + 0.6 * noise(x / 22, 0 * x + seed, 44)))) ** 2
        k = np.clip(body * 1.3, 0, 0.82)[..., None]
        near = np.exp(-r / 75)[..., None]
        edge = np.clip(1.3 - np.abs(body - 0.1) * 2.6, 0, 1)[..., None]
        c = c * (1 - k) + (np.array([0.055, 0.08, 0.17]) + near * (0.25 + 0.55 * edge) * np.array([0.5, 0.62, 0.95])) * k
    return c


def ridge(c, base, amp, scale, seed, colour, sharp=0.0):
    """A line of hills in one dark tone, lighter to its left slopes and its foot in mist."""
    h, w, _ = c.shape
    y, x = np.mgrid[0:h, 0:w].astype(float)
    n = fbm(x / scale, 0 * x + 0.5, seed, 5)
    n = (1 - sharp) * n + sharp * (1 - 2 * np.abs(n))
    top = np.round(base - amp * (n * 0.5 + 0.5))
    m = y >= top
    face = np.clip(0.5 + 1.6 * (np.roll(top, -3, 1) - np.roll(top, 3, 1)) / -10 + 0.5 * fbm(x / 14 + y / 9, y / 16 - x / 30, seed + 3, 3), 0, 1.4)
    mist = np.clip((y - base) / 42, 0, 0.55)[..., None]
    c[m] = ((np.array(colour) * (0.65 + 0.6 * face[..., None])) * (1 - mist) + AIR * mist)[m]


def pine(c, x, y, tall, tone, seed, lit=0.5):
    """One pine, its foot at (x, y): boughs in ragged tiers, the moon on their left ends."""
    rng = np.random.default_rng(seed)
    h, w, _ = c.shape
    tiers = max(4, int(tall / 6.5))
    m, bright = np.zeros((h, w), bool), np.zeros((h, w), bool)
    for k in range(tiers):
        a = k / tiers
        top, low = y - tall + a * tall * 0.9, y - tall + (a + 1.75 / tiers) * tall * 0.9
        wide = tall * (0.05 + 0.2 * (a + 0.12)) * rng.uniform(0.85, 1.15)
        left, right = x - wide, x + wide * rng.uniform(0.8, 1.1)
        teeth = [(left + (right - left) * t, low + rng.uniform(-1.4, 1.6) * (1 if j % 2 else -0.3)) for j, t in enumerate(np.linspace(0, 1, max(4, int(wide / 1.6))))]
        tier = mask(h, w, [(x, top), *teeth[::-1]])
        m |= tier
        under = tier & ~np.roll(tier, 1, 1)  # its left side
        bright |= under | np.roll(under, 1, 1) & tier & (rng.random((h, w)) < 0.45)
    m |= mask(h, w, [(x - tall * 0.02, y - tall * 0.15), (x + tall * 0.02, y - tall * 0.15), (x + tall * 0.025, y + 1), (x - tall * 0.025, y + 1)])
    tone = np.array(tone)
    c[m] = tone
    grain = m & (np.random.default_rng(seed + 1).random((h, w)) < 0.22)
    c[grain] = tone * 1.45
    c[bright & m] = tone * (1 + 2.2 * lit) + np.array([0.01, 0.02, 0.05]) * lit
    return m


def rock(h, w, cx, cy, a, b, seed, faces, light, sky_, albedo=(0.4, 0.42, 0.46), under=None):
    """A boulder about (cx, cy), `a` by `b` pixels to its sides: the solid cut out by `faces` planes that graze an egg, so its
    broken faces turn round one mass. `light`: (way, colour); `under(x, y, n)`: more light on it. Its colours and its mask."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = (x - cx) / a, (cy - y) / b
    u, v = u + 0.05 * noise(x / 7, y / 7, seed), v + 0.05 * noise(x / 7 + 9, y / 7, seed + 1)
    z, own, normals = np.full((h, w), np.inf), np.zeros((h, w), int), []
    for k in range(faces):  # evenly round the half we see, each off its place a little
        up = 1 - (k + 0.5) / faces
        t = k * 2.39996 + rng.uniform(-0.5, 0.5)
        up = np.clip(up + rng.uniform(-0.12, 0.12), 0.04, 1)
        s = np.sqrt(1 - up * up)
        n = np.array([s * np.cos(t), s * np.sin(t), up])
        d = (rng.uniform(0.84, 1.04) - n[0] * u - n[1] * v) / n[2]
        near = d < z
        z, own = np.where(near, d, z), np.where(near, k, own)
        normals.append(unit(n / [a, b, (a + b) / 2]))
    m = (z > 0) & (np.abs(u) < 1.3) & (np.abs(v) < 1.3)
    n = np.array(normals)[own]
    k = min(1.0, (a + b) / 60)
    n = unit(n + k * np.stack([0.34 * fbm(x / 6, y / 4, seed + 5, 3), 0.42 * fbm(x / 9 + 5, y / 3, seed + 6, 3), 0 * x], -1))
    way, colour = unit(light[0]), np.asarray(light[1])
    lit = np.clip(n @ way, 0, 1)[..., None] * colour + (0.6 + 0.4 * n[..., 1:2]) * np.asarray(sky_)
    if under is not None:
        lit = lit + under(x, y, n)
    grain = 1 + 0.2 * fbm(x / 8, y / 4, seed + 7, 4)
    grain = np.where(noise(x / 1.9, y / 1.6, seed + 8) > 0.62, grain * 0.72, grain)
    c = np.array(albedo) * grain[..., None] * lit
    if k > 0.5:  # a few cracks run down the big ones
        run = np.abs(fbm(x / 30 + 3, y / 46, seed + 9, 3)) < 0.012
        c[run] *= 0.45
        c[np.roll(run, 1, 1) & ~run] *= 1.25
    # The worn edges between two faces catch the light of the brighter one.
    for dy, dx in ((0, 1), (1, 0)):
        o = np.roll(own, (dy, dx), (0, 1)) != own
        c[o] = np.maximum(c, np.roll(c, (dy, dx), (0, 1)))[o] * 1.22
    foot = np.clip((-v - 0.35) / 0.8, 0, 0.6)[..., None]
    return c * (1 - foot), m


def tuft(c, x, y, tall, seed, dark, lit, lean=0.0):
    """Blades of grass from (x, y), the moon on some."""
    rng = np.random.default_rng(seed)
    h, w, _ = c.shape
    for k in range(int(4 + tall * 0.7)):
        way = rng.uniform(-0.75, 0.75) + lean
        long = tall * rng.uniform(0.5, 1.0) * (1 - 0.3 * abs(way))
        x0 = x + rng.uniform(-0.35, 0.35) * tall
        tone = np.array(lit if rng.random() < 0.35 else dark) * rng.uniform(0.8, 1.15)
        for j in range(int(long)):
            t = j / long
            px, py = int(round(x0 + way * long * t ** 1.7)), int(round(y - j))
            if 0 <= px < w and 0 <= py < h:
                c[py, px] = tone * (0.6 + 0.6 * t)
