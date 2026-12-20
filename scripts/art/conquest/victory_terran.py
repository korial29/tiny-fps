"""The Terran victory (Claude on the user's delegation, 2026-12-20): the Dictator beaten in his
palace. One idea: the throne stands empty high on its tower, its king kneels at the foot of it,
and the Terran banner goes up.

- the backdrop is the palace's throne on its tower between its two gilded pylons, the stands on
  both sides (harness camera victorycheer), graded warm: the volcano's dusk behind;
- the Dictator kneels in the middle under his empty throne, bowed, traced from his model (pin
  kneel); his sun banner lies torn on the floor before him;
- left, a marine keeps his rifle on him (the title page's aiming marine, mode-art/aim_q); right,
  the bearer raises the cobalt banner on its pole (pin banner), a third cheers with his fist up;
- the crowd in the stands is on its feet, fists up.
The banner is the Terran ramp (brief_kit.OURS, exact through the palette's cut)."""
import random

import numpy as np

from .brief_kit import OURS
from .dictator_hd import KEEP as SKIN_KEEP
from .realism import Picture, grid, hexf, quantise
from .terran_hd import EYE_WHITE, MATERIALS, marine_kinds
from .victory_kit import H, W, backdrop, cast, crowd, flag, grade, outline, pole, specks, trace

LIGHT = (480, 40)  # the dusk behind the throne, the gold of the throne under it
# The Dictator's sun on his torn banner, kept exact: too few pixels for the palette's cut.
SUN = ('#ffd27a', '#c8902c')
# The marines in the dusk behind them: their fronts in shade, the cobalt warmed.
LIT = dict(front=0.6, tint=(0.95, 0.85, 0.85), rim=0.6)


def stands(bg):
    """The stands on either side (the capture's grey tiers and their crowd, not its red sky)."""
    y, x = grid(H, W)
    r, g, b = bg[..., 0], bg[..., 1], bg[..., 2]
    skyish = (r - b > 0.13) & (g < r * 0.8)
    side = ((x < 172) & (y > 150 + x * 0.0) & (y < 262)) | ((x > 790) & (y > 160) & (y < 272))
    return side & ~skyish


def torn_banner(c, cover):
    """The Dictator's sun banner, torn down and fallen on the floor before him: a long strip of red
    cloth lying across, crumpled in folds across its length, gold hems along both edges, his sun
    at its wide end, its other end ragged where it tore."""
    y, x = grid(H, W)
    (ax, ay), (bx, by) = (286, 352), (424, 336)  # its torn end, its wide end
    dx, dy = bx - ax, by - ay
    L = np.hypot(dx, dy)
    t = ((x - ax) * dx + (y - ay) * dy) / L / L
    n = ((x - ax) * -dy + (y - ay) * dx) / L
    half = 7 + 9 * np.clip(t, 0, 1) + 2.5 * np.sin(t * 19)
    body = (t >= 0) & (t <= 1) & (np.abs(n + 2 * np.sin(t * 11)) <= half)
    body &= ~((t < 0.12) & (np.sin(n * 1.9 + x * 0.2) > 2 * t / 0.12 - 1))  # the torn end, ragged
    body &= ~cover
    fold = np.sin(t * 34) * 0.6 + np.sin(t * 13 + 1) * 0.4
    shade = np.clip(0.42 + 0.3 * fold - 0.02 * n, 0, 1)
    red = np.stack([0.12 + 0.5 * shade, 0.02 + 0.05 * shade, 0.03 + 0.05 * shade], -1)
    c[body] = red[body]
    hem = body & (np.abs(np.abs(n + 2 * np.sin(t * 11)) - half + 1.2) < 1.0)
    c[hem] = hexf('#c8902c') * (0.6 + 0.5 * shade[hem])[..., None]
    sx, sy = ax + dx * 0.82, ay + dy * 0.82
    sun = body & (np.hypot((x - sx) / 1.3, y - sy) < 4.5)
    rays = body & ~sun & (np.hypot((x - sx) / 1.3, y - sy) < 8) & (np.cos(np.arctan2(y - sy, (x - sx) / 1.3) * 10) > 0.4)
    c[rays] = hexf(SUN[1])
    c[sun] = hexf(SUN[0])
    outline(c, body, 0.35)


def victory_terran():
    rnd = random.Random(31)
    bg = backdrop('bg_wide')
    c = grade(bg, sat=1.05, tint=(1.04, 0.98, 0.92), gamma=1.1, vignette=0.45, centre=(480, 140))
    crowd(c, stands(bg), rnd, 260, lambda yy: 2.4 + (yy - 150) / 50, fists=0.45)
    cover = np.zeros((H, W), bool)
    dh = 184
    kw = round(269 * dh / 673)  # the capture's cut is 269 x 673
    king = trace(c, cover, 'victory-art/dict_kneel', 480 - kw // 2, 352 - dh, dh, light=LIGHT, rim=0.55, front=0.8, sat=1.1,
                 contrast=1.15)
    outline(c, king, 0.3)
    torn_banner(c, cover)
    # The one at the back, right, his fist out at the kneeling king.
    point = trace(c, cover, 'victory-art/marine_idleq', 760, 116, 236, False, marine_kinds(0.13), MATERIALS, light=LIGHT, far=0.1,
                  **LIT)
    outline(c, point, 0.3)
    # The bearer: right, his raised fist round the pole, the banner flying out over the stands.
    bh = 296
    bw = round(280 * bh / 756)
    bx, by = 606, 360 - bh - 4
    bearer = trace(c, cover, 'victory-art/marine_banner', bx, by, bh, False, marine_kinds(0.24), MATERIALS, light=LIGHT, **LIT)
    ys, xs = np.nonzero(bearer)
    top = ys.min()
    fx = xs[ys <= top + 8].mean()
    pm = pole(c, (fx, 2), (fx - 6, top + 250), 4)
    fm = flag(c, (fx + 2, 6), 168, 84, OURS, wave=0.6, folds=1.6, light=0.7)
    # The dusk through the cloth from behind: the blue warmed and dimmed, its top edge rimmed.
    c[fm] = c[fm] * np.array([0.92, 0.8, 0.78])
    rim = fm & ~np.roll(fm, 2, 0)
    c[rim] = c[rim] * 0.4 + np.array([1.0, 0.72, 0.42]) * 0.6
    # The fist over the pole: the capture's fist drawn again on top.
    trace(c, cover, 'victory-art/marine_banner', bx, by, bh, False, marine_kinds(0.24), MATERIALS, light=LIGHT, **LIT)
    outline(c, bearer | pm | fm, 0.3)
    # Left, one cheering, his fist up, turned in to the throne.
    cheer = trace(c, cover, 'victory-art/marine_bannerq', 150, 74, 280, True, marine_kinds(0.26), MATERIALS, light=LIGHT, **LIT)
    outline(c, cheer, 0.25)
    for body in (king, cheer, bearer, point):
        cast(c, body, np.nonzero(body)[0].max(), lean=0.0)
    specks(c, cover, rnd, 70, (1.0, 0.72, 0.38), (0, 0, W, 300), fall=(0.3, 1.0), length=2, glow=0.3)
    return Picture(quantise(np.clip(c, 0, 1), keep=tuple(OURS) + SUN + (EYE_WHITE,) + SKIN_KEEP[:4]))
