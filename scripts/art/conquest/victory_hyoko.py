"""The Hyōkō victory (Claude on the user's delegation, 2026-12-20): silence rather than triumph.
The master stands calm beside the empty throne, his blade lowered; the Dictator's broken collar lies
on the carpet before the steps; ash and a few embers fall through the still air.

- the backdrop is the throne under its canopy on the tower, from its east side, the stands beyond
  (harness camera victorythroneq), graded cold and grey: the fire gone out of the scene;
- the master is traced from the ninja's model, the blade in his right hand lowered to the floor
  (pin lowered, `--set blade:1,wield:1`): his katana's ice cyan, the Hyōkō's colour, is the one
  colour left in the picture;
- the crowd in the stands is still, nobody cheering.

In motion (the user, 2026-12-21; actors.py): only the master, who breathes very slowly, a pixel, and
once in a while tilts his lowered blade out a pixel or two; ash falls (cinema/motion.ts)."""
import random

import numpy as np

from .actors import STILL, Actor
from .dictator_hd import ramp
from .realism import Picture, grid, hexf, quantise
from .victory_kit import H, W, backdrop, cast, grade, outline, specks, trace

LIGHT = (560, 40)  # the dusk behind the throne, its canopy's gold
ICE = ('#0a4f60', '#1a8ca4', '#4fe6ff', '#9cf0ff', '#eafcff')  # the Hyōkō's ramp (recolour.ts RAMPS)
OXBLOOD = ('#120406', '#3a0c12', '#6a1a22', '#9a3a3a')
GILT = ('#3a2810', '#8a6424', '#d4a64a', '#ffe8a8')

CHEST = 105  # the master's row, under the ribs, over which a breath moves him
TILT = 3  # the blade's poses: how many pixels its tip has swung out
ACTORS = (Actor('master', 2, False), Actor('blade', TILT, False))


def collar(c, cover):
    """The Dictator's tall collar, broken in two on the carpet before the throne's steps: each half
    a flared fan of oxblood lacquer lying on its back, its inside in shade, a gold rim round its
    edge, the crack between them jagged; a shard apart."""
    y, x = grid(H, W)
    every = np.zeros((H, W), bool)
    for (cx, cy, a0, a1, r0, r1, tilt) in ((486, 304, 3.25, 4.75, 10, 46, 0.42), (574, 300, 4.65, 6.1, 10, 40, 0.45)):
        dx, dy = x - cx, (y - cy) / tilt
        r = np.hypot(dx, dy)
        a = np.arctan2(dy, dx) % (2 * np.pi)
        crack = 0.08 * np.sin(r * 1.3)
        fan = (r > r0) & (r < r1) & (a > a0 + crack) & (a < a1 + crack) & ~cover
        shade = 0.12 + 0.45 * (r - r0) / (r1 - r0) - 0.08 * np.cos(a) + 0.1 * np.sin(a * 9)  # its pleats
        c[fan] = ramp(shade[fan], OXBLOOD)
        under = ~cover & ~fan & (np.hypot(dx, (y - cy - 3) / tilt) < r1 + 1) & (a > a0) & (a < a1)
        c[under] *= 0.45  # its shadow on the floor
        rim = fan & ((r > r1 - 4.5) | (r < r0 + 2.5))
        c[rim] = ramp(0.45 + 0.4 * (dx[rim] > 0) + 0.15 * np.sin(r[rim] * 2), GILT)
        every |= fan
    shard = (np.abs(x - 530) + np.abs(y - 312) * 2.2 < 7) & ~cover
    c[shard] = ramp(np.full(shard.sum(), 0.5), OXBLOOD)
    c[shard & (x > 530)] = hexf(GILT[2])
    every |= shard
    outline(c, every, 0.3)
    return every


def glow(c, body):
    """The katana's ice light: its cyan pixels (the capture's glowing blade) lit along the
    Hyōkō's ramp, a faint halo round them on the floor and the legs."""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    blade = body & (b > r + 0.18) & (g > r + 0.1)
    y, x = grid(H, W)
    s = np.clip((c @ np.array([0.3, 0.59, 0.11])) * 1.6, 0, 1)
    c[blade] = ramp(0.45 + 0.55 * s[blade], ICE)
    from .realism import blur
    halo = np.clip(blur(blade.astype(float), 4) * 3, 0, 1)
    halo[blade] = 0
    c += (halo * 0.35)[..., None] * hexf(ICE[2])


def swung(tip):
    """trace()'s `tilt`: his blade, all below the guard, swung out so its tip goes `tip` pixels to the
    left, the leg behind it closing up; his hand and its hilt stay."""
    def tilt(rgbf, luma, m):
        ice = m & (rgbf[..., 2] > rgbf[..., 0] + 0.18) & (rgbf[..., 1] > rgbf[..., 0] + 0.1)
        ice[:, ice.shape[1] // 2:] = False  # not the light on his belt
        rows = np.nonzero(ice.any(1))[0]
        top, low = rows.min(), rows.max()
        for y in rows:
            by, end = round(tip * (y - top) / (low - top)), np.nonzero(ice[y])[0].max() + 1
            for a in (rgbf, luma, m):
                a[y, :end - by] = a[y, by:end].copy()
                a[y, end - by:end] = a[y, min(end, m.shape[1] - 1)].copy()
        return rgbf, luma, m
    return tilt


def victory_hyoko(act=STILL):
    """The picture; `act`: another moment of it (actors.py)."""
    rnd = random.Random(47)
    bg = backdrop('bg_q', 2)
    c = grade(bg, sat=0.55, tint=(0.92, 0.95, 1.04), gamma=1.15, vignette=0.5, centre=(560, 150))
    cover = np.zeros((H, W), bool)
    collar(c, cover)
    # The master, beside the throne, turned to it, his blade lowered to the floor.
    mh = 296
    def stand(c, cover, breath=None, tilt=None):
        return trace(c, cover, 'victory-art/ninja_lowq', 622, 338 - mh, mh, light=LIGHT, rim=0.45, front=0.85, sat=0.9,
                     contrast=1.1, tint=(0.95, 0.98, 1.05), breath=breath, tilt=tilt)

    shade = stand(c.copy(), cover.copy())  # the picture's pose casts the shadow: it stays
    master = stand(c, cover, CHEST if act.pose('master') else None, swung(act.pose('blade')) if act.pose('blade') else None)
    outline(c, master, 0.3)
    glow(c, master)
    cast(c, shade, 338, strength=0.5, lean=-0.6)
    # The ash falling, grey; a few embers still in the air.
    specks(c, cover, rnd, 260, (0.62, 0.62, 0.66), (0, -10, W, H), fall=(-0.2, -1.0), length=2)
    specks(c, cover, rnd, 28, (1.0, 0.62, 0.32), (0, 0, W, 320), fall=(0.2, 1.0), length=2, glow=0.25)
    return Picture(quantise(np.clip(c, 0, 1), keep=ICE[2:], look=act.look))
