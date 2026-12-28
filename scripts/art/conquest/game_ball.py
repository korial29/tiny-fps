"""The Dictator's planet as he plays with it (game_scene.py; the user, 2026-12-28: "introduire le jeu du
dictateur"): a ball of light over his hands, its land one patchwork of three territories in the factions'
colours (src/client/conquest/data.ts FACTION_COLOURS), the borders between them drawn in gold."""
import numpy as np

from .realism import grid, hexf

# Terran, Hyoko, Krigare: main, light, dark, exact in the picture's palette.
LANDS = (('#3a5cff', '#d4ddff', '#0c1a66'), ('#4fe6ff', '#eafcff', '#0a4f60'), ('#ff2f6e', '#ffd0de', '#6a0a28'))
KEEP = tuple(c for land in LANDS for c in land[:2])
# The middle of each territory on the face turned to us: right, up, towards us.
HEARTS = ((-0.72, 0.18, 0.62), (0.5, 0.66, 0.56), (0.42, -0.62, 0.62))
GOLD = np.array([1.0, 0.86, 0.5])


def value(p, seed):
    """Smooth noise in -1..1 at the places p (... x 3)."""
    i = np.floor(p).astype(int)
    f = p - i
    f = f * f * (3 - 2 * f)
    out = 0
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1])
        q = i + d
        n = (q[..., 0] * 374761393 + q[..., 1] * 668265263 + q[..., 2] * 2147483647 + seed * 1274126177) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        out = out + ((n ^ (n >> 16)) & 0xffff) / 32767.5 * np.prod(np.where(d, f, 1 - f), -1)
    return out - 1


def fbm(p, seed, octaves=4):
    return sum(value(p * 2.0 ** k + 11.3 * k, seed + k) * 0.5 ** k for k in range(octaves)) / 1.6


def ball(cx, cy, r, H, W):
    """The planet on the H x W canvas: its light (H, W, 3), how much it covers, and its glow around it."""
    y, x = grid(H, W)
    # Two samples a side in each pixel: the coasts and the borders stay thin.
    col, cover = np.zeros((H, W, 3)), np.zeros((H, W))
    for oy in (-0.25, 0.25):
        for ox in (-0.25, 0.25):
            X, Y = (x + ox - cx) / r, -(y + oy - cy) / r
            d2 = X * X + Y * Y
            on = d2 < 1
            n = np.stack([X, Y, np.sqrt(np.clip(1 - d2, 0, 1))], -1)
            c = surface(n) * on[..., None]
            col += c / 4
            cover += on / 4
    d = np.hypot(x - cx, y - cy)
    halo = np.clip(1 - (d - r) / (r * 1.1), 0, 1) ** 3 * (d > r - 1)
    return col, cover, halo


def surface(n):
    """The light the ball gives at each direction n of it."""
    w = n * 2.1
    warp = np.stack([fbm(w * 1.3, 5 + k, 3) for k in range(3)], -1) * 0.42
    near = np.stack([((n + warp - np.array(h) / np.linalg.norm(h)) ** 2).sum(-1) for h in HEARTS], -1)
    own = near.argmin(-1)
    two = np.sort(near, -1)
    gap = two[..., 1] - two[..., 0]
    high = fbm(w * 1.5 + 3.1, 21)
    sea = high < -0.27
    # Its relief, lit from the upper left as the scene is.
    e = 0.03
    dx = fbm((n + [e, 0, 0]) * 3.15 + 3.1, 21) - fbm((n - [e, 0, 0]) * 3.15 + 3.1, 21)
    dy = fbm((n + [0, e, 0]) * 3.15 + 3.1, 21) - fbm((n - [0, e, 0]) * 3.15 + 3.1, 21)
    slope = (dx - dy) * 1.7
    light = 0.6 + 0.62 * np.clip(n @ (np.array([-0.5, 0.62, 0.6])), -0.3, 1) + np.clip(slope, -0.28, 0.35)
    main, pale, dark = (np.array([hexf(land[k]) for land in LANDS])[own] for k in range(3))
    s = np.clip(light, 0, 1.5)[..., None]
    c = np.where(s < 0.85, dark + (main - dark) * (s / 0.85).clip(0, 1), main + (pale - main) * ((s - 0.85) / 0.65))
    deep = dark * 0.55 + main * 0.12
    c = np.where(sea[..., None], deep * (0.7 + 0.5 * s), c)
    shore = np.abs(high + 0.27) < 0.022
    c = np.where((shore & ~sea)[..., None], main * 0.45 + pale * 0.55, c)
    c = np.where((gap < 0.075)[..., None], GOLD * 1.05, c)
    c = np.where(((gap >= 0.075) & (gap < 0.15))[..., None], c * 0.55, c)
    rim = (1 - n[..., 2])[..., None]
    return c * (1 - 0.25 * rim) + np.array([0.75, 0.9, 1.0]) * rim ** 3.2 * 0.95
