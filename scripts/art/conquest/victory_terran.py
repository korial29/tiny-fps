"""The Terran victory (Claude on the user's delegation, 2026-12-20): the Dictator beaten in his
palace. One idea: the throne stands empty high on its tower, its king kneels at the foot of it,
and the Terran banner goes up.

- the backdrop is the palace's throne on its tower between its two gilded pylons, the stands on
  both sides (harness camera victorycheer), graded warm: the volcano's dusk behind;
- the Dictator kneels in the middle under his empty throne, bowed, traced from his model (pin
  kneel); his sun banner lies torn on the floor before him;
- left, a marine cheers with his fist up; right, the bearer raises the cobalt banner on its pole,
  another keeps his rifle on the king;
- the crowd in the stands is on its feet, fists up.
The banner is the Terran ramp (brief_kit.OURS, exact through the palette's cut).

In motion (the user, 2026-12-21; actors.py): the left marine pumps his fist, the banner waves, the king breathes
heavily, his head and shoulders sinking; the bearer and the rifleman only breathe, the
hand on the pole and the rifle still. The still picture had its arms wrong and was redrawn then: the raised arms leave
the body at a lifted shoulder (pins fist0 to fist3 and bearer), and the marine at the back, first
painted with an empty fist, aims the rifle (victory-art/tools/terran.py)."""
import random

import numpy as np

from .actors import STILL, Actor, cut_first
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
ROOM = 40  # figure()'s room round an arm or a rifle that leaves its box
# What each pose lets sink (victory_kit.trace's `breath`): under the ribs, then at the neck; the
# bearer's from his collar rightwards, so his arm and the hand on the pole stay; the rifleman's head and collar alone.
PUMP = (None, None, 150, 150)
KING = (None, 86, ((60, 86), 0))
BEARER = (None, ((143,), 42))
GUARD = (None, 34)
POLE = 614 + 14 / 15  # the banner's pole at its top: the middle of the first cut's fist
WAVES = 6  # the banner's poses, one wave down its cloth
ACTORS = (Actor('banner', WAVES, False), Actor('king', len(KING), False), Actor('guard', len(GUARD), False),
          Actor('bearer', len(BEARER), False), Actor('fist', len(PUMP), False))

# The rear marine's rifle in his capture (shares of its box, clockwise): blue-black steel, lighter than
# the pylon behind it, where the capture's red sheen would make it a plate.
RIFLE = ((-0.25, 0.335), (0.07, 0.2), (0.26, 0.155), (0.37, 0.165), (0.375, 0.24), (0.27, 0.275), (0.04, 0.305), (-0.24, 0.35))
GUN = {**MATERIALS, 'gun': (('#0c0e18', '#3c4358', '#a4aec4'), 2.3, 0.75)}

# Bare skin on two heads (2026-12-21), where the capture's cool shade read as the undersuit, a hole in the skull, and
# the red of the lips as cobalt plate: boxes (u0, u1, v0, v1) in shares of the capture, clear of the pupils.
SKULL, MOUTH = ('suit', 'steel', 'plate'), ('suit', 'plate')
FIST_HEAD = (((0.36, 0.65, -0.1, 0.196), SKULL), ((0.36, 0.46, 0.23, 0.26), MOUTH))
BEARER_HEAD = (((0.39, 0.71, -0.1, 0.149), SKULL), ((0.42, 0.68, 0.185, 0.216), MOUTH))


def bare(head, boxes):
    """marine_kinds(head) with the wrong kinds in `boxes` turned to skin."""
    def classify(rgbf, luma, us, v):
        kind = marine_kinds(head)(rgbf, luma, us, v)
        for (u0, u1, v0, v1), wrong in boxes:
            kind[(us > u0) & (us < u1) & (v > v0) & (v < v1) & np.isin(kind.astype(str), wrong)] = 'skin'
        return kind
    return classify


def rifleman(rgbf, luma, us, v):
    """marine_kinds with the rifle in one piece, but for its orange line."""
    kind = marine_kinds(0.13, 0.05)(rgbf, luma, us, v)
    held = np.ones(luma.shape, bool)
    for (ax, ay), (bx, by) in zip(RIFLE, RIFLE[1:] + RIFLE[:1]):
        held &= (bx - ax) * (v - ay) - (by - ay) * (us - ax) >= 0
    kind[held & (kind != 'glow')] = 'gun'
    return kind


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


def victory_terran(act=STILL):
    """The picture; `act`: another moment of it (actors.py). Its palette is cut from the scene as first painted,
    so the redrawn arms and rifle move no other pixel."""
    return cut_first(scene, act, lambda first: scene(first, redrawn=False))


def scene(act, redrawn=True):
    """The picture at the moment `act`; `redrawn`: the marines' arms and rifle of 2026-12-21."""
    rnd = random.Random(31)
    bg = backdrop('bg_wide')
    c = grade(bg, sat=1.05, tint=(1.04, 0.98, 0.92), gamma=1.1, vignette=0.45, centre=(480, 140))
    crowd(c, stands(bg), rnd, 260, lambda yy: 2.4 + (yy - 150) / 50, fists=0.45)
    cover = np.zeros((H, W), bool)
    masks = {}

    def draw(who, first, ref, x, y, h, flip=False, breath=None, **how):
        """The figure `who`, its capture `first` in the picture as first painted; its shadow is always the still
        pose's."""
        name, room = ('victory-art/' + ref, ROOM) if redrawn and ref else ('victory-art/' + first, 0)
        go = lambda c, cover, name, breath: trace(c, cover, name, x, y, h, flip, light=LIGHT, grow=room, breath=breath, **how)
        if act.pose(who):
            masks[who] = go(c.copy(), cover.copy(), name.replace('%d', '0'), None)
        body = go(c, cover, name.replace('%d', str(act.pose(who))), breath)
        masks.setdefault(who, body)
        return body

    dh = 184
    kw = round(269 * dh / 673)  # the capture's cut is 269 x 673
    king = draw('king', 'dict_kneel', None, 480 - kw // 2, 352 - dh, dh, rim=0.55, front=0.8, sat=1.1, contrast=1.15,
                breath=KING[act.pose('king')])
    outline(c, king, 0.3)
    torn_banner(c, cover)
    # The one at the back, right, his rifle on the kneeling king.
    guard = draw('guard', 'marine_idleq', 'guard', 760, 116, 236, classify=rifleman if redrawn else marine_kinds(0.13),
                 materials=GUN, far=0.1, breath=GUARD[act.pose('guard')], **LIT)
    outline(c, guard, 0.3)
    # The bearer: right, his raised fist round the pole, the banner flying out over the stands.
    bh = 296
    bx, by = 606, 360 - bh - 4

    def draw_bearer(c, cover, breath):
        return trace(c, cover, 'victory-art/' + ('bearer' if redrawn else 'marine_banner'), bx, by, bh, False,
                     bare(0.24, BEARER_HEAD if redrawn else ()), MATERIALS, light=LIGHT, grow=ROOM * redrawn, breath=breath, **LIT)

    masks['bearer'] = draw_bearer(c.copy(), cover.copy(), None)
    body = draw_bearer(c, cover, BEARER[act.pose('bearer')])
    fx = POLE
    pm = pole(c, (fx, 2), (fx - 6, by + 250), 4)
    fm = flag(c, (fx + 2, 6), 168, 84, OURS, wave=0.6, folds=1.6, light=0.7, blown=act.pose('banner') / WAVES)
    # The dusk through the cloth from behind: the blue warmed and dimmed, its top edge rimmed.
    c[fm] = c[fm] * np.array([0.92, 0.8, 0.78])
    rim = fm & ~np.roll(fm, 2, 0)
    c[rim] = c[rim] * 0.4 + np.array([1.0, 0.72, 0.42]) * 0.6
    # The fist over the pole: the bearer drawn again on top.
    draw_bearer(c, cover, BEARER[act.pose('bearer')])
    outline(c, body | pm | fm, 0.3)
    # Left, one cheering, his fist up, turned in to the throne.
    cheer = draw('fist', 'marine_bannerq', 'fist%d', 150, 74, 280, True,
                 classify=bare(0.26, FIST_HEAD if redrawn else ()), materials=MATERIALS, breath=PUMP[act.pose('fist')], **LIT)
    outline(c, cheer, 0.25)
    for who in ('king', 'fist', 'bearer', 'guard'):
        cast(c, masks[who], np.nonzero(masks[who])[0].max(), lean=0.0)
    specks(c, cover, rnd, 70, (1.0, 0.72, 0.38), (0, 0, W, 300), fall=(0.3, 1.0), length=2, glow=0.3)
    return Picture(quantise(np.clip(c, 0, 1), keep=tuple(OURS) + SUN + (EYE_WHITE,) + SKIN_KEEP[:4], look=act.look))
