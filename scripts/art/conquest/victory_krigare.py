"""The Krigare victory (Claude on the user's delegation, 2026-12-20): the war band takes the throne
as a trophy. One idea: the chief sits on the Dictator's throne, his claw raised, the Dictator's coat
spread on the throne's back behind him like a pelt.

- the backdrop is the throne close, under its canopy between the gilded columns (harness camera
  victorythrone), graded dark and red, the columns' gold left burning;
- the chief is traced from the hunter's model seated, his right fist raised (pin seated): straight
  claw blades from his gauntlet (the user: straight, not hooked; krigare_hd.blades);
- the coat, red lacquered cloth with its gold edging, is spread on the backrest, its sleeves hung
  over the armrests: a trophy;
- two of the band stand guard at the front corners, near and big, their masks' eye slits dark
  (the intro's captures, conquest-art/hunter_front and hunter_side)."""
import random

import numpy as np

from .dictator_hd import ramp
from .krigare_hd import EYE, EYES, LACQUER_KEEP, MATERIALS, blades, hunter_kinds
from .realism import Picture, grid, hexf, quantise
from .victory_kit import H, W, backdrop, cast, grade, outline, specks, trace

LIGHT = (480, 0)  # the dusk over the canopy, behind the throne
COAT = ('#14040a', '#3e0a14', '#7a1622', '#b4323a')  # the Dictator's red coat (dictator/data.ts's)
GILT = ('#3a2810', '#8a6424', '#d4a64a', '#ffe8a8')
LIT = dict(front=0.62, tint=(1.0, 0.86, 0.84), rim=0.6)
SHADE = dict(front=0.5, tint=(0.78, 0.62, 0.64), rim=0.5)


def coat(c, cover):
    """The Dictator's coat thrown over the throne's backrest: its shoulders over the top, its
    standing collar flared over them with his gold sun at the throat, the body hanging in folds
    down the backrest behind the chief, one sleeve hung over the armrest on the right, a gold cuff
    at its end; gold edging on every hem."""
    y, x = grid(H, W)
    cx = 480
    u = (x - cx) / 62
    top = 50 + 16 * u ** 2  # the shoulders' line, falling to the sides
    flare = 1.0 + 0.12 * np.clip((y - 60) / 150, 0, 1)
    body = (np.abs(u) < flare) & (y > top) & (y < 214 + 4 * np.sin(x * 0.25))
    k = np.clip((y - 70) / 150, 0, 1)
    sx = cx + 58 + 34 * np.sin(k * 1.6)  # the sleeve: off the shoulder, over the armrest, down its outside
    sleeve = (np.abs(x - sx) < 12 - 3 * k) & (y > 70) & (y < 238)
    cuff = (np.abs(x - sx) < 11) & (y >= 238) & (y < 247)
    every = (body | sleeve | cuff) & ~cover
    folds = np.sin((x - cx) * 0.36 + np.sin(y * 0.05) * 1.5) * 0.5 + np.sin((x - cx) * 0.12) * 0.25
    folds = np.where(sleeve, np.sin((x - sx) * 0.5 + y * 0.08) * 0.5, folds)
    shade = 0.45 + 0.35 * folds - 0.28 * k + 0.18 * np.clip(1 - (y - top) / 30, 0, 1)
    c[every] = ramp(shade[every], COAT)
    hem = every & ~(np.roll(every, 3, 0) & np.roll(every, -3, 0) & np.roll(every, 3, 1) & np.roll(every, -3, 1))
    c[hem] = ramp(0.45 + 0.4 * folds[hem], GILT)
    cf = cuff & ~cover
    c[cf] = ramp(0.5 + 0.4 * np.sin(x[cf] * 0.7), GILT)
    # The collar: a flared fan standing over the shoulders, dark inside, gold rimmed.
    r = np.hypot((x - cx) / 1.25, y - 58)
    a = np.arctan2(y - 58, x - cx)
    fan = (r < 40) & (r > 6) & (a < -0.35) & (a > -np.pi + 0.35) & ~cover
    c[fan] = ramp(0.18 + 0.25 * (r[fan] / 40) + 0.1 * np.sin(a[fan] * 10), COAT)
    c[fan & (r > 35.5)] = hexf(GILT[2])
    every |= fan
    outline(c, every, 0.3)
    return every


def victory_krigare():
    rnd = random.Random(53)
    bg = backdrop('bg_throne', 2)
    c = grade(bg, sat=1.0, tint=(1.0, 0.82, 0.80), gamma=1.25, vignette=0.6, centre=(480, 120))
    cover = np.zeros((H, W), bool)
    coat(c, cover)
    # The chief on the throne, his right fist raised.
    ch = 252
    chief = trace(c, cover, 'victory-art/hunter_seat', 480 - round(295 * ch / 509) // 2 + 4, 300 - ch, ch, False,
                  hunter_kinds((0.37, 0.08, 0.72, 0.3)), MATERIALS, light=LIGHT, marks=((0.48, 0.225, EYE), (0.62, 0.225, EYE)), **LIT)
    outline(c, chief, 0.25)
    ys, xs = np.nonzero(chief)
    top = ys.min()
    fist = (xs[ys <= top + 8].mean() + 2, top + 8)
    along = (-0.3, -0.954)
    blades(c, (fist[0] + along[0] * 2, fist[1] + along[1] * 2), along, length=56, gap=6)
    cast(c, chief, 300, strength=0.45, length=0.12)
    # The band at the front corners, near, cut by the frame.
    # In the shade of the canopy's edge, darker than the chief so he stays the one lit; the right
    # one turned in to the throne.
    left = trace(c, cover, 'conquest-art/hunter_front', 18, 112, 330, False, hunter_kinds((0.22, 0.0, 0.62, 0.2)), MATERIALS,
                 light=LIGHT, marks=((0.37, 0.142, EYE), (0.52, 0.142, EYE)), **SHADE)
    right = trace(c, cover, 'conquest-art/hunter_side', 800, 104, 330, False, hunter_kinds((0.4, 0.0, 0.85, 0.2)), MATERIALS,
                  light=LIGHT, marks=((0.74, 0.1, EYE),), **SHADE)
    outline(c, left | right, 0.25)
    # Embers drifting up from the volcano past the columns.
    specks(c, cover, rnd, 90, (1.0, 0.55, 0.25), (0, 0, W, H), fall=(0.2, 1.0), length=3, glow=0.3)
    return Picture(quantise(np.clip(c, 0, 1), keep=EYES + LACQUER_KEEP + ('#fff8e0',)))
