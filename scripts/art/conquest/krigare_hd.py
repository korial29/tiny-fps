"""The Krigare's materials: MATERIALS, hunter_kinds, blades and the EYE marks, how a hunter's capture is traced,
for the advisor and the victory. The intro this file drew (2026-12-19, 2026-12-23) gave way on 2026-12-24
to the user's own picture (given.py)."""
import numpy as np

from .arena_hd import ramp3
from .realism import grid, selout

W, H = 960, 360

# The hunters' eyes: too few pixels to survive a median cut, so kept in the palette as they are.
# Dark slits in the steel masks, no longer red and glowing (the user, 2026-12-20: "supprimer les
# yeux rouges du hunter"): the slit's depth, the shadow round it, the steel lip's lit lower edge.
EYES = ('#050306', '#16121a', '#4a4c58')
EYE = [(0, 0, EYES[0]), (1, 0, EYES[0]), (-1, 0, EYES[1]), (2, 0, EYES[1]), (0, -1, EYES[1]), (1, -1, EYES[1]),
       (0, 1, EYES[2]), (1, 1, EYES[2])]
# The red the eyes kept in the palette, kept on for the lacquer that snapped to it (its highlights
# and shades), so the armour's colour does not move with the eyes.
LACQUER_KEEP = ('#ff4a64', '#c41e50', '#5a0a24')

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts (luma over it goes towards white).
MATERIALS = {
    'lacquer': (('#2a040f', '#b8143c', '#ff8aa4'), 1.35, 0.80),
    'steel': (('#16161e', '#7c7e8c', '#e4e6f0'), 0.95, 0.86),
    'hide': (('#1a0f08', '#8a6a3e', '#dcc08a'), 1.55, 2.0),
    'cloth': (('#07050a', '#241820', '#4a3038'), 2.6, 2.0),
}


def hunter_kinds(head):
    """How a hunter's capture splits into materials: the mask steel inside `head` ((u0, v0, u1, v1)
    of the capture), netted hide where olive, the wrist's glow the claw's steel, the darkest cloth,
    the rest lacquer."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        sat = rgbf.max(-1) - rgbf.min(-1)
        u0, v0, u1, v1 = head
        in_head = (us >= u0) & (us <= u1) & (v >= v0) & (v <= v1)
        kind = np.full(luma.shape, 'lacquer', dtype=object)
        kind[((r + g) / 2 > b * 1.1) & (r >= g * 0.85)] = 'hide'
        kind[(b > r + 0.12) & (b > 0.45)] = 'steel'
        kind[in_head & (sat < 0.15) & (luma > 0.1)] = 'steel'
        kind[luma < 0.13] = 'cloth'
        # Stray specks of lacquer in the hide's net: a lacquer pixel with fewer than three lacquer
        # neighbours of eight takes the hide.
        lac = kind == 'lacquer'
        near = sum(np.roll(np.roll(lac, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - lac
        hid = sum(np.roll(np.roll(kind == 'hide', dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        kind[lac & (near < 3) & (hid >= 4)] = 'hide'
        return kind
    return classify


def blades(c, fist, along, n=3, length=86, gap=7, width=2.6):
    """The chief's wrist blades: n straight steel blades from his fist along `along`, each bevelled:
    a dark back edge, the flat, a bright edge in the light, a glint near the tip."""
    fx, fy = fist
    dx, dy = along
    nx, ny = -dy, dx
    y, x = grid(H, W)
    every = np.zeros((H, W), bool)
    for k in range(n):
        off = (k - (n - 1) / 2) * gap
        rx, ry = fx + nx * off, fy + ny * off
        t = (x - rx) * dx + (y - ry) * dy
        s = (x - rx) * nx + (y - ry) * ny
        half = width * np.clip(1 - (t - length * 0.82) / (length * 0.18), 0, 1)
        on = (t > -6) & (t < length) & (np.abs(s) <= half)
        across = np.clip((s / np.maximum(half, 0.5) + 1) / 2, 0, 1)
        steel = ramp3(1 - across * 0.9 + 0.05 * (t / length), MATERIALS['steel'][0])
        steel[on & (across < 0.3)] = steel[on & (across < 0.3)] * 0.5 + 0.55  # the edge in the light
        glint = on & (np.hypot(t - length * 0.7, s + half * 0.4) < 2.2)
        c[on] = steel[on]
        c[glint] = np.array([1.0, 0.97, 0.88])
        every |= on
    selout(c, every, 0.25)
    return every
