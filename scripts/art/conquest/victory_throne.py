"""The Terran victory's throne, laid behind the Hyōkō one's figures (the user, 2026-12-24: "je préfère celle des marines,
l'autre a un problème de perspective"): the Hyōkō picture drew it square on, over a terrace seen from the side.

The two pictures share their frame, their walls and their courses of stone, so the throne, its canopy and its
steps come over at their own place. The marines who hide some of it are taken off first, and what stands before it
in the Hyōkō picture, the fighter and his shield, the slash in the air, the blade's hilt, goes back on top."""
import os

import numpy as np
from PIL import Image

from scene import REFS

from .given import SIZE
from .victory_given import spread
from .victory_king import poly
from .victory_terran import calmed

W, H = SIZE
SOURCE = 'conquest-art/victory-terran-2026-12-24/victory.png'
LEFT, RIGHT, FLOOR = 388, 591, 262  # the wall's gold edge, the end of the throne's bay, the carpet both have
CORNER = ((585, 84), (598, 95), (598, 101), (594, 119), (594, 128), (585, 128))  # the canopy's, past RIGHT
STEPS, END, SLOPE = 551, 589, 0.15  # the last clean column of its steps, where they end, their fall a pixel
FIGHTER = ((370, 140), (388, 153), (400, 158), (400, 145), (421, 145), (421, 161), (440, 162), (444, 180), (443, 205),
           (436, 220), (427, 217), (416, 200), (407, 205), (407, 222), (399, 227), (400, 263), (382, 263), (382, 215), (370, 215))
FACE = ((403, 147), (417, 147), (418, 160), (413, 165), (403, 165), (401, 158))
POLE = ((391, 74), (396, 74), (396, 80), (376, 134), (370, 134), (370, 128))
CYAN = np.array([90, 240, 245.0])


def throne(hyoko):
    """The Terran picture's throne with no one before it, on the Hyōkō picture's floor."""
    t = calmed(np.asarray(Image.open(os.path.join(REFS, SOURCE)).convert('RGB').resize(SIZE, Image.LANCZOS)))
    out = t.copy()
    # The marine on the left: the wall, its plinth and the floor run on from between the columns.
    out[140:203, LEFT:420] = t[140:203, 437:441].mean(1, keepdims=True)
    out[174:194, 419:436] = np.tile(t[164:174, 419:436], (2, 1, 1))
    # The one on the right: the wall down to the plinth, then the rows as they go on past the bay.
    out[150:190, 556:RIGHT] = np.median(t[132:150, 558:572], (0, 1))
    rows = np.median(hyoko[186:FLOOR, 602:617], 1, keepdims=True)
    out[190:FLOOR, 556:RIGHT] = rows[4:]
    # The two columns he hides, each down to the foot of the front one on the left.
    for x0, x1, top, foot in ((541, 557, 176, 206), (573, 590, 145, 196)):
        shaft = t[top - 10:top, x0:x1]
        n = foot + 3 - top
        out[top:foot + 3, x0:x1] = np.concatenate([shaft, shaft[::-1]] * 6)[:n]
        base = t[203:214, 418:437]
        base = np.asarray(Image.fromarray(base).resize((x1 - x0 + 4, 11), Image.NEAREST))
        if x0 > 560:
            base = (base * 0.78).astype(np.uint8)  # in the canopy's shade
        out[foot:foot + 11, x0 - 2:x1 + 2] = base
    # His rifle, before the foot of the throne: the wall, then the carpet and the landing on either side of its edge.
    y, x = np.mgrid[0:H, 0:W]
    c = t.astype(int)
    gun = spread((c[..., 2] > c[..., 0] * 0.5) & (y > 197) & (y < 221) & (x > 514) & (x < 541), 1)
    landing = x > 526 + (218 - y) * 0.8
    out[gun & (y < 206)] = np.median(t[186:196, 534:540], (0, 1))
    out[gun & (y >= 206) & ~landing] = np.median(t[222:226, 508:516], (0, 1))
    out[gun & (y >= 206) & landing] = np.median(t[206:210, 436:444], (0, 1))
    # The steps, carried on to their end along their own fall.
    for x in range(520, END):
        by = max(0, round((x - STEPS) * SLOPE))
        col = np.median(t[214:258, STEPS - 3:STEPS + 1], 1) if x > 540 else t[214:258, x]
        gold = (col[:, 0] > 120) & (col[:, 1] > 60)
        ys = np.nonzero(gold)[0]
        keep = np.arange(ys.min(), ys.max() + 1)
        if x > 518 + 22:
            out[214 + keep + by, x] = col[keep]
            below = np.arange(214 + ys.max() + 1 + by, FLOOR)
            out[below, x] = hyoko[below, x] if x > 553 else t[below, x]
    return out


def enthroned(a):
    """The Hyōkō picture `a` with that throne behind its figures."""
    y, x = np.mgrid[0:H, 0:W]
    c = a.astype(float)
    r, b = c[..., 0], c[..., 2]
    bay = ((x >= LEFT) & (x < RIGHT) & (y < FLOOR)) | poly(CORNER)
    new = throne(a).astype(float)
    # The slash's light, over what is now behind it.
    slash = (x > 540) & (y > 98) & (y < 245) & (b > r * np.where(y < 212, 0.75, 1.3))
    glow = np.where(slash, np.clip((b - 60) / 150, 0, 1), 0)[..., None]
    new = np.where(glow > 0.75, c, new * (1 - glow) + CYAN * glow)
    pale = (r > 150) & (b < 235) & (x < 412)  # the old column's light, not his shield's
    front = (poly(FIGHTER) & (b > r * 0.5) & ~pale) | poly(FACE) | poly(POLE)
    front |= (x > 577) & (y > 60) & (y < 104) & (b > r * 0.5)
    out = np.where((bay & ~front)[..., None], new, c)
    return np.round(out).astype(np.uint8)
