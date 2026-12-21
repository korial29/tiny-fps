"""The Hyoko advisor, realistic, at 960 x 360 (Claude on the user's delegation, 2026-12-20: the
advisors redrawn like the intros; advisor_hd.py): the clan's weapon-master in the old chapel at
night, traced from a capture of the ninja turned three quarters: her black hair in a topknot, her
bare hand flat on the near roller of the clan's map brushed in ink on a scroll. A candle lights the
scroll and her face, the moon the paper screens behind her. The composition of the 480 x 180
portrait, coordinates doubled.

- The body is the game's ninja posed on the shots harness, the arm pinned (demo/shots-pins.ts,
  hyoko): reaching down to the scroll, the fist closed round its near roller (the user,
  2026-12-16). The capture's hand is a mitten, too big near the camera: it is taken out and her
  bare hand modelled in its place, at her size and flat on the scroll, in adv_hyoko_hand.py (the user, 2026-12-21: "sa
  main est très moche").
- Her face is bare, so it reads (the faces must be human: eyes, lids, the nose's planes, lips):
  her lacquered half-mask is lowered round her throat, no longer over nose and mouth (Claude,
  2026-12-20). The game's ninja wears a hood; her head is painted at the capture's place and turn,
  a woman's face lit by the candle low on our left, the moon's cool edge on the other side, her
  hair drawn back hard into the knot, in strands with the moon's sheen.
- Her head at her body's scale and an adult woman's face (the user, 2026-12-20: "la tete du Hyoko
  est trop petite et mal faite"): the head about 15 % larger, its jaw seated in the collar on a
  short neck with its sterno-mastoid cords; cheekbones, the hollow under them and the jaw's angle,
  the nose's bridge in planes, the philtrum over the lips; the ear half under the hair; the hair in
  clumps of strands with a sheen; the lowered mask a fold of cloth round her throat, lit on its own.
- One key light: the candle. A warm rim on the side towards it, a cool edge from the screens on
  the other, the room's light falling off away from the flame."""
import math
import random

import numpy as np

from .advisor_hd import H, W, blendm, dot, face_marks, glow, human_head, lit_trace, noise, normals, quantise_soft, \
    shade_head, strands_shade
from .adv_hyoko_hand import hand
from .dictator_hd import Head, ramp
from .hyoko_hd import ICE_KEEP, MATERIALS, ninja_kinds
from .realism import Picture, blur, grid, hexf, selout

CANDLE = (408, 222)  # the flame
FX, FY, FH = 412, 26, 334  # where the capture sits, and its height
WARM = np.array([1.0, 0.72, 0.42])
MOONC = np.array([0.42, 0.72, 0.92])
WOOD = ('#0a0606', '#1e1010', '#341c16', '#4e2c1e', '#6e4228', '#8e5a34')
PAPER = ('#0a1a2a', '#16344a', '#2a5a74', '#5a96aa', '#a8dce6')
IVORY = ('#3a2e22', '#7a6a50', '#b8a684', '#e6d8b8', '#fff4dc')
SKIN = ('#2a1418', '#6e3e34', '#b0765e', '#dca486', '#f6d2b6')
SKIN_STEPS = ('#3c1e1e', '#522a26', '#68382e', '#7e4838', '#945a44', '#aa6e52', '#c08462', '#d49a76', '#e6b28e',
              '#f4caa8')
LIPS = ('#3a1418', '#8a3a3c', '#c0605a')
LIP_TONES = ('#6a2c2c', '#94463e', '#b8645a', '#d88a7a')  # her lips, shade to the lower lip's light
IRIS = ('#140c0a', '#4a2e1e', '#8a5a36')  # dark brown eyes
HAIR = ('#030308', '#0a0a14', '#161828', '#262c44', '#46567a', '#8aa4c8')
LIGHT = dict(key=(-0.8, 0.3, 0.6), key_col=(1.0, 0.9, 0.78), amb=0.05, rim=(-1.0, -0.1, -0.15), rim_col=(1.0, 0.62, 0.3),
             cool=(1.0, -0.35, 0.05), cool_col=(0.32, 0.6, 0.85), rim_k=0.55, cool_k=0.55, oil=0.12, wrap=0.12)
# Her head's centre, half sizes, turn and tilt. 6 to 7 % larger again (the user, 2026-12-21: "augmenter un
# peu la taille de la tête aussi"; from 725, 79, 37.3, 54.2), the chin kept at its height over the
# collar, so it grows up and sideways; at 8 % the crown touched the picture's top edge.
HEAD = (725.4, 76.2, 39.8, 57.4, -0.42, -0.05)
# The whole head 13 % larger, its chin kept where it was over the collar (the user, 2026-12-20:
# "sa tete est un peu petite par rapport au corps"), the knot lowered to stay in the frame.
# Then lower and further back on the skull, whole in the frame over the larger head (2026-12-21).
KNOT_UP, KNOT_BACK = 1.05, 0.74
MASK_X, MASK_HALF = 732.5, 29.8  # the lowered mask stays the collar's size, not the head's (2026-12-21)
# Her face's proportions (the user, 2026-12-20: "affiner les proportions de son visage"): a fine
# oval 12 % narrower than the round v3, a tapered jaw; the eyes on the head's middle line one eye
# width apart (EYE_F) and 10 % larger, the mouth's corners under the pupils, the brow to the
# nose's foot as long as the nose's foot to the chin, the forehead a third of the face.
EYE_F, EYE_W = 0.4, 0.4
# Her lacquered half-mask: lowered round her throat so her face reads (Claude, 2026-12-20, asked of
# the user), or up over her nose and mouth as in the 480 x 180 portrait when True.
MASK_UP = False
# The finished picture's 88 colours, frozen so the hand's redraw (2026-12-21) moves no pixel of
# her face, her armour or the room: a new median cut shifted a third of the picture. Set to None
# to cut a new palette when the whole scene is redrawn.
COLOURS = (
    '#050406', '#05060b', '#06060c', '#07080e', '#090707', '#0a0606', '#0a0806', '#0a090f', '#0a4f60', '#0b1019',
    '#0c0908', '#0d0c0f', '#101621', '#101b29', '#111015', '#122130', '#132b3e', '#161828', '#163449', '#1a100e',
    '#1a222e', '#1a2635', '#1a3c53', '#1a8ca4', '#1b1514', '#1d2c3d', '#1f465e', '#201c1f', '#211711', '#213444',
    '#223f52', '#235169', '#244a60', '#262c44', '#271712', '#28556e', '#2b1e16', '#2c2b2f', '#2f1915', '#2f251e',
    '#2f556a', '#2f6079', '#303e4c', '#304c5f', '#305b72', '#366278', '#37687f', '#381e17', '#3b6f86', '#3c1e1e',
    '#3e261c', '#3e5564', '#44697b', '#44788e', '#46382e', '#46567a', '#492a1e', '#4b8398', '#4e7281', '#4fe6ff',
    '#522a26', '#568b9e', '#593c29', '#68382e', '#6a2c2c', '#734b33', '#7e4838', '#828d83', '#8a3a3c', '#8a7156',
    '#8aa4c8', '#94463e', '#945a44', '#aa6e52', '#b79773', '#b8645a', '#b8b396', '#c0605a', '#c08462', '#c8f8ff',
    '#cfcbac', '#d49a76', '#d88a7a', '#e6b28e', '#f3d3a6', '#f4caa8', '#feefc3', '#fff8f0',
)


def bamboo(c, x, y):
    """The bamboo outside, its shadow cast by the moon on the paper: long stems in one stroke each,
    leaning a little, swelling at their nodes, and sprays of slender leaves from the nodes."""
    rnd = random.Random(12)
    shade = np.zeros((H, W))
    for k in range(7):
        bx = 40 + k * 44 + rnd.uniform(-10, 10)
        lean = rnd.uniform(-0.08, 0.08)
        cx = bx + lean * (y - 30) + 3 * np.sin(y * 0.02 + k)
        stem = (np.abs(x - cx) < 1.7) & (y > 24) & (y < 226)
        shade = np.maximum(shade, stem * 0.5)
        for ny in range(40 + (k * 17) % 30, 220, 34):  # the nodes: a swelling, a spray of leaves
            node = (np.abs(y - ny) < 1) & (np.abs(x - (bx + lean * (ny - 30))) < 3)
            shade = np.maximum(shade, node * 0.55)
            if rnd.random() < 0.65:
                side = rnd.choice((-1, 1))
                for j in range(rnd.randint(2, 4)):
                    ang = math.radians(rnd.uniform(15, 55)) * side
                    ln = rnd.uniform(16, 26)
                    ax, ay = bx + lean * (ny - 30), ny
                    dx, dy = math.sin(ang), math.cos(ang) * 0.6 + 0.25
                    L = math.hypot(dx, dy)
                    dx, dy = dx / L, dy / L
                    t = (x - ax) * dx + (y - ay) * dy
                    sv = (x - ax) * -dy + (y - ay) * dx
                    leaf = (t > 0) & (t < ln) & (np.abs(sv) < 2.4 * np.sin(np.clip(t / ln, 0, 1) * math.pi) ** 0.7 + 0.3)
                    shade = np.maximum(shade, leaf * 0.42)
    paper = c[..., 2] > 0.2
    c[paper] *= (1 - shade[paper])[..., None]


def chapel(rnd):
    """The room: paper screens glowing with the moon between dark posts, the bamboo's shadow on
    them, a beam over them, the tatami floor in the candle's warm pool."""
    y, x = grid(H, W)
    c = np.zeros((H, W, 3))
    c[:] = hexf('#06060c')
    for k, x0 in enumerate(range(-40, W, 184)):
        paper = (x >= x0 + 16) & (x <= x0 + 168) & (y >= 28) & (y <= 224)
        s = 0.78 - np.abs(x - x0 - 92) / 300 - (y - 28) / 520 - (x > 720) * 0.22 + 0.04 * noise(H, W, k, 6)
        c[paper] = ramp(s, PAPER)[paper]
        lattice = paper & ((((x - x0 - 16) % 38) < 2) | (((y - 28) % 32) < 2))
        c[lattice] = c[lattice] * 0.25 + hexf(WOOD[1]) * 0.75
        post = (x >= x0) & (x < x0 + 16) & (y >= 12) & (y <= 240)
        c[post] = ramp(0.25 + (x - x0) / 40 + 0.05 * noise(H, W, 9, 3), WOOD)[post]
        c[post & (x == x0 + 15)] = hexf(WOOD[0])
    bamboo(c, x, y)
    beam = y < 20
    c[beam] = ramp(0.5 - y / 50, WOOD)[beam]
    c[y == 20] = hexf(WOOD[0])
    floor = y >= 240
    d = np.hypot((x - CANDLE[0]) / 1.7, (y - CANDLE[1] - 40) * 1.6)
    c[floor] = ramp(0.8 - d / 300 + 0.03 * noise(H, W, 5, 2), ('#0a0806', '#1a120c', '#2c2016', '#463424', '#625038'))[floor]
    weave = floor & ((y % 4) == 0)
    c[weave] *= 0.88
    for sy in (264, 300, 344):  # the mats' seams
        c[floor & (np.abs(y - sy) < 1)] *= 0.55
    c[y == 240] = hexf(WOOD[0])
    c[(y > 236) & (y < 240)] = ramp(0.4 + 0 * x, WOOD)[(y > 236) & (y < 240)]
    return c


def scroll(c):
    """The clan's map: a scroll unrolled on the floor, coasts and borders brushed in ink, the
    clan's land washed in ice and a red seal; its two rollers; the ink stone and a brush."""
    y, x = grid(H, W)
    # The sheet: (68, 272), (464, 266), (492, 340), (44, 348) on the floor, seen from above and in front.
    t = (y - 268) / 78
    left, right = 68 - 24 * t, 464 + 28 * t
    sheet = (t >= 0) & (t <= 1) & (x >= left) & (x <= right)
    d = np.hypot(x - CANDLE[0], (y - CANDLE[1]) * 1.5)
    s = 0.95 - d / 520 + 0.03 * noise(H, W, 21, 5)
    c[sheet] = ramp(s, IVORY)[sheet]
    u = (x - left) / np.maximum(right - left, 1)  # across the sheet 0..1
    coast = 0.5 + 0.17 * np.sin(u * 9.4 + 0.6) + 0.08 * np.sin(u * 23 + 1.3) + 0.05 * np.sin(u * 47)
    inland = sheet & (np.abs(t - 0.5) < 0.36 * (0.6 + 0.4 * np.sin(u * math.pi)) * (0.8 + 0.25 * np.sin(u * 13)))
    rim = inland & ~(np.roll(inland, 1, 0) & np.roll(inland, -1, 0) & np.roll(inland, 1, 1) & np.roll(inland, -1, 1))
    clan = inland & (u > 0.38) & (u < 0.56)
    c[clan] = c[clan] * 0.55 + hexf('#5ac8dc') * 0.45
    c[clan & ((x + y) % 3 == 0)] *= 0.85
    c[rim] = c[rim] * 0.2 + hexf('#1a120c') * 0.8
    for bu in (0.38, 0.56, 0.72):  # the borders, dashed
        bl = inland & (np.abs(u - bu - 0.02 * np.sin(t * 9)) < 0.0026) & ((y % 4) < 2)
        c[bl] = c[bl] * 0.4 + hexf('#3a2a1a') * 0.6
    for k in range(22):  # mountains, brushed as small peaks
        mu, mt = 0.08 + (k * 0.37) % 0.84, 0.32 + (k * 0.23) % 0.38
        mx, my = 68 - 24 * mt + mu * (396 + 52 * mt), 268 + mt * 78
        peak = (np.abs(x - mx) < 4) & (y <= my) & (y >= my - 4 + np.abs(x - mx))
        edge_ = peak & ~np.roll(peak, 1, 0)
        c[edge_ & inland] = hexf('#2a1e14')
    del coast
    seal = (np.abs(x - 392) < 7) & (np.abs(y - 278) < 6)
    c[seal] = hexf('#a01c20')
    c[seal & ((x + y) % 4 == 0)] = hexf('#e8484a')
    for k in range(7):  # columns of writing along the foot
        col = sheet & (np.abs(x - (110 + k * 9)) < 1) & (y > 330) & (y < 342 - k)
        c[col] = c[col] * 0.4 + hexf('#3a2a1a') * 0.6
    for (ax, ay), (bx, by) in (((68, 262), (44, 352)), ((464, 258), (492, 346))):  # the rollers, gold caps
        L = math.hypot(bx - ax, by - ay)
        dx, dy = (bx - ax) / L, (by - ay) / L
        tt = (x - ax) * dx + (y - ay) * dy
        ss = (x - ax) * -dy + (y - ay) * dx
        rod = (tt >= 0) & (tt <= L) & (np.abs(ss) <= 5)
        c[rod] = ramp(0.6 - ss / 8, WOOD)[rod]
        for ex, ey in ((ax, ay), (bx, by)):
            cap = np.hypot(x - ex, (y - ey) * 1.4) < 6
            c[cap] = ramp(0.85 - (y - ey + 4) / 12, ('#3a2408', '#a07418', '#ffd870', '#fff4c0'))[cap]
    stone = np.hypot((x - 552) / 30, (y - 312) / 13) < 1  # the ink stone, wet, and the brush across it
    c[stone] = hexf('#1a1820')
    c[np.hypot((x - 552) / 20, (y - 312) / 8) < 1] = hexf('#06050a')
    c[np.hypot((x - 546) / 4, (y - 309) / 1.5) < 1] = hexf('#5a96aa')
    brush = (np.abs((y - 296) - (x - 518) * 0.2) < 1.6) & (x > 518) & (x < 590)
    c[brush] = hexf('#a07840')
    c[brush & (x > 572)] = hexf('#0a0808')


def candle(c):
    """The candle on its holder by the scroll: wax lit on the flame's side, the flame and its
    glow over the room."""
    y, x = grid(H, W)
    fx, fy = CANDLE
    wax = (np.abs(x - fx) <= 6) & (y >= fy + 6) & (y <= fy + 32)
    c[wax] = ramp(0.95 - (x - fx + 6) / 16, IVORY)[wax]
    holder = np.hypot((x - fx) / 15, (y - fy - 32) / 5) < 1
    c[holder] = ramp(0.9 - (y - fy - 27) / 12, ('#3a2408', '#a07418', '#ffd870', '#fff4c0'))[holder]
    c[(x == fx) & (y >= fy + 2) & (y <= fy + 6)] = hexf('#100808')
    flame = np.hypot((x - fx) / 4.2, (y - fy + 4) / 9) < 1
    c[flame] = np.array([1.0, 0.72, 0.3])
    c[np.hypot((x - fx) / 2.4, (y - fy + 2) / 5.5) < 1] = np.array([1.0, 0.95, 0.75])
    c[np.hypot((x - fx) / 1.2, (y - fy) / 2.2) < 1] = np.array([0.55, 0.75, 1.0])
    glow(c, fx, fy - 3, 18, WARM, 0.5)
    glow(c, fx, fy, 150, WARM * 0.5, 0.35)


def master(c, cover):
    """The ninja's capture as the master: the slate suit, the ice lacquer of her plates and the
    lowered mask, the ice collar; her hooded head left out, her own head painted after."""
    def clip(X, Y):  # the hood off above its collar, whose top dips at the throat
        collar = np.maximum(FY + 100, FY + 120 - 0.008 * (X - FX - 318) ** 2)
        return ~((Y < collar) & (X > FX + 262)) | ((X > FX + 345) & (Y > FY + 92))
    return lit_trace(c, cover, 'conquest-art/ninja_advisor_lift', FX, FY, FH, ninja_kinds(0.0), MATERIALS, CANDLE, WARM,
                     MOONC, rim=0.55, cool=0.45, front=0.7, falloff=320, detail=1.2, smooth=0.4, clip=clip)


CHIN = 0.89  # the chin's foot, the nose's foot to it as long as the brow to the nose's foot (2026-12-20)
MOUTH = 0.565  # the line between her lips, a third of the way from the nose's foot to the chin


def adult(F, Y):
    """Her face's own relief over the shared one, smooth (the review of 2026-12-20: the far
    cheek's shade read as dirt): the cheekbone's crest, the jaw's angle, the temples, her lips
    moved up to MOUTH and narrowed, the philtrum's two ridges."""
    from .advisor_hd import bump
    h = -bump(F, Y, 0, 0.53, 0.2, 0.04, 0.05) - bump(F, Y, 0, 0.635, 0.17, 0.045, 0.07)  # the shared lips off
    h = h + bump(F, Y, 0, MOUTH - 0.04, 0.26, 0.035, 0.04) + bump(F, Y, 0, MOUTH + 0.045, 0.22, 0.04, 0.06)
    h = h - bump(F, Y, 0, MOUTH + 0.12, 0.1, 0.03, 0.02)  # the hollow under the lower lip
    h = h - bump(F, Y, 0, 0.86, 0.2, 0.09, 0.07) + bump(F, Y, 0, CHIN - 0.1, 0.13, 0.07, 0.06)  # the chin, lifted
    for s in (-1, 1):
        h = h + bump(F, Y, s * 0.58, 0.2, 0.18, 0.12, 0.04)  # the cheekbone, broad and soft
        h = h + bump(F, Y, s * 0.5, 0.42, 0.16, 0.12, 0.035)  # the cheek's fullness under the cheekbone
        h = h + bump(F, Y, s * 0.8, -0.12, 0.1, 0.16, -0.03)  # the temple
        h = h + bump(F, Y, s * 0.035, 0.47, 0.018, 0.03, 0.012)  # the philtrum's ridges
        h = h + bump(F, Y, s * 0.36, 0.12, 0.16, 0.06, 0.05)  # the cheek's top filling the socket under the eye
    return h


def smooth_skin(c, m, r=2):
    """Her skin's colour smoothed inside the face, so its turns are gentle and without blotches."""
    w = blur(m.astype(float), r)
    for k in range(3):
        sm = blur(c[..., k] * m, r) / np.maximum(w, 1e-3)
        c[..., k] = np.where(m, sm, c[..., k])


def core_shadow(c, hd, m):
    """The near cheek's shade as one smooth core shadow following the cheekbone's turn, away from
    the candle, cooled by the screens behind her."""
    F, Y = hd.F, hd.Y
    t = np.clip((F - 0.22 - 0.25 * np.clip(Y - 0.2, -0.3, 0.6)) / 0.35, 0, 1)
    t = t * t * (3 - 2 * t) * np.clip(1.2 - Y, 0, 1) * (Y > -0.45)
    k = (0.28 * t)[..., None]
    shade = c * 0.62 + np.array([0.04, 0.07, 0.12])
    c[m] = (c * (1 - k) + shade * k)[m]


def planes(c, hd, m):
    """The lit cheekbone's plane catching the candle, the plane under it turning away; the jaw's
    edge shaded along its underside so the face stands off the neck."""
    F, Y = hd.F, hd.Y
    t = np.exp(-(((F + 0.5) / 0.16) ** 2 + ((Y - 0.2) / 0.08) ** 2))
    c[m] = (c * (1 - 0.22 * t[..., None]) + hexf('#f4caa8') * 0.22 * t[..., None])[m]
    u = np.exp(-(((F + 0.55) / 0.14) ** 2 + ((Y - 0.47) / 0.1) ** 2))
    c[m] = (c * (1 - 0.04 * u[..., None]))[m]
    below = m & ~np.roll(m, -2, 0) & (Y > 0.55)
    c[below] = c[below] * 0.8 + np.array([0.02, 0.03, 0.05])


def nose_and_mouth(c, hd, m):
    """The nose: a clean highlight down its bridge, the shade under its tip, the wings; her calm
    closed mouth: the upper lip soft in shade, the lower lit, small dark corners."""
    y, x = grid(H, W)
    F, Y = hd.F, hd.Y
    br = m & (np.abs(F + 0.025 + 0.02 * Y) < 0.022) & (Y > -0.02) & (Y < 0.3)
    blendm(c, br, '#f4caa8', 0.55)
    tip = m & (np.abs(F + 0.03) < 0.04) & (np.abs(Y - 0.33) < 0.025)
    blendm(c, tip, '#fff0e0', 0.4)
    under = m & (np.abs(F - 0.01) < 0.09 - 2 * (Y - 0.42) ** 2) & (np.abs(Y - 0.425) < 0.025)
    blendm(c, under, SKIN[0], 0.45)
    for s, k in ((-1, 0.3), (1, 0.45)):  # the wings, the far one in shade
        w = m & (np.hypot((F - s * 0.1) / 0.035, (Y - 0.385) / 0.04) < 1) & (np.hypot((F - s * 0.1) / 0.02, (Y - 0.37) / 0.025) > 1)
        blendm(c, w, SKIN[1], k)
    hw = EYE_F * 0.75  # the corners under the pupils (the iris looks a little towards the nose's side)
    u = F / hw
    inside = m & (np.abs(u) < 1)
    line_y = MOUTH - 0.006 * u ** 2
    upper = inside & (Y < line_y) & (Y > line_y - 0.07 * np.sqrt(np.clip(1 - u ** 2, 0, 1)) - 0.005) \
        & ~((np.abs(u) < 0.18) & (Y < line_y - 0.045))  # the bow's dip
    lower = inside & (Y >= line_y) & (Y < line_y + 0.09 * np.sqrt(np.clip(1 - u ** 2, 0, 1)))
    lit = np.clip(0.75 - 0.5 * u, 0, 1)  # the candle on our left
    c[upper] = ramp(0.15 + 0.35 * lit, LIP_TONES)[upper]
    c[lower] = ramp(0.45 + 0.55 * lit, LIP_TONES)[lower]
    hi = lower & (np.abs(Y - line_y - 0.04) < 0.014) & (u > -0.7) & (u < 0.1)
    c[hi] = hexf(LIP_TONES[3])
    line = inside & (np.abs(Y - line_y) < 0.6 / hd.ry) & (np.abs(u) < 0.95)
    c[line] = c[line] * (0.4 + 0.15 * (1 - np.abs(u)))[line, None]
    for s in (-1, 1):  # the corners
        (cx, cy), fs = hd.at(s * hw, MOUTH + 0.01)
        if fs > 0.25:
            dot(c, cx, cy, LIPS[0], 0.7)
            dot(c, cx + s, cy, SKIN[1], 0.3)
    shade = m & ~lower & (np.abs(F / (hw * 0.8)) < 1) & (Y > line_y + 0.09) & (Y < line_y + 0.14)
    blendm(c, shade, SKIN[1], 0.25)  # the soft shade under the lower lip
    gl = np.exp(-(((F + 0.06) / 0.08) ** 2 + ((Y - CHIN + 0.1) / 0.04) ** 2))
    c[m] = (c * (1 - 0.3 * gl[..., None]) + hexf('#f4caa8') * 0.3 * gl[..., None])[m]  # the chin's light


def jaw_outline(hd):
    """Her head's outline with a fine jaw: the skull's oval above the cheekbones, then a soft V
    narrowing to a small round chin under the face's middle, no square corners (the user,
    2026-12-20: "affiner le bas du visage"). Returns each pixel's coverage, 0..1, the edge
    anti-aliased."""
    X, Y = hd.X, hd.Y
    skull = (1 - np.hypot(X, (Y + 0.15) / 1.12)) * hd.rx
    y0 = 0.2
    t = np.clip((Y - y0) / (CHIN - y0), 0, 1)
    xc = math.sin(hd.yaw) * 0.85
    edge = lambda w0, p: w0 * np.clip(1 - t ** p, 0, 1) ** (1 / p)
    left = (X - xc + edge(xc + 0.96, 1.6)) * hd.rx
    right = (xc + edge(0.96 - xc, 1.45) - X) * hd.rx
    d = np.where(Y < y0, skull, np.minimum(left, right) - 9 * (Y > CHIN + 0.05))
    return np.clip(d + 0.5, 0, 1)


def tied_hair(c, hd, head, n, knot, ear_m):
    """Her hair drawn back hard from her brow to the knot: strands running to it gathered in
    clumps, each clump lit along its crown, the head's light kept under them, the moon's sheen in
    a band across them; a lock over the top of her ear."""
    y, x = grid(H, W)
    X, Y, F = hd.X, hd.Y, hd.F
    line = -0.6 + 0.26 * F ** 2 + 0.015 * np.sin(F * 23)
    # The side: hair from the temple back, its edge in front of the ear, over the ear's top; the
    # nape behind it.
    side = (hd.front < 0.46 + 0.03 * np.sin(Y * 40)) & (Y < 0.12 - 0.5 * np.clip(0.46 - hd.front, 0, 1))
    hair = head & ((Y < line) | side | ((hd.front < 0.1) & (Y < 0.45)))
    ys = np.nonzero(ear_m.any(1))[0]
    if len(ys):
        hair &= ~(ear_m & (y > ys.min() + 0.3 * (ys.max() - ys.min())))
    kx, ky = knot
    a = np.arctan2(y - ky, x - kx)
    r = np.hypot(x - kx, y - ky)
    P = (a + math.pi) / (2 * math.pi)
    f, jit = strands_shade(P, r / 20, 110, 5)
    g, gj = strands_shade(P, r / 40, 26, 11)  # the clumps
    diff, shine, rim, cool = shade_head(n, LIGHT)
    clump = np.sin(g * math.pi)
    s = 0.06 + 0.42 * diff * (0.35 + 0.35 * clump + 0.3 * np.sin(f * math.pi)) + 0.1 * jit - 0.14 * (g < 0.12)
    col = ramp(s, HAIR)
    band = np.exp(-((r - hd.ry * 0.95) / 8) ** 2) + 0.5 * np.exp(-((r - hd.ry * 1.45) / 6) ** 2)
    sheen = band * clump ** 2 * (0.4 + 0.6 * np.sin(f * math.pi)) * np.clip(-n[..., 1] + n[..., 0] * 0.4 + 0.35, 0, 1)
    col += MOONC * (0.6 * sheen)[..., None]
    col += WARM * (0.5 * rim * (0.5 + 0.5 * clump))[..., None]
    c[hair] = col[hair]
    edge = hair & ~np.roll(hair, 1, 0) & (Y > -0.9)
    blendm(c, edge & (F < 0.7), SKIN[2], 0.45)  # the hairline thinning into the skin
    front_edge = hair & ~np.roll(hair, 1, 1) & (Y > -0.5) & (Y < 0.1)  # in front of the ear
    blendm(c, front_edge, SKIN[2], 0.4)
    # The hairline soft: the skin just under it shaded towards the hair, a few loose strands.
    skin = head & ~hair
    for k, a_ in ((1, 0.55), (2, 0.3), (3, 0.12)):
        near = skin & (np.roll(hair, k, 0) | np.roll(hair, -k, 1))
        blendm(c, near, HAIR[2], a_)
    rnd = random.Random(7)
    for _ in range(9):
        f0 = rnd.uniform(-0.75, 0.85)
        (sx, sy), fs = hd.at(f0, -0.62 + 0.28 * f0 ** 2 - 0.02)
        if fs < 0.2:
            continue
        ln = rnd.uniform(4, 9)
        dx = rnd.uniform(-0.5, 0.5) + (0.6 if f0 > 0.6 else 0)
        for t in range(int(ln)):
            px_, py_ = sx + dx * t + 0.6 * math.sin(t * 0.7 + f0 * 5), sy + t * 0.9
            dot(c, px_, py_, HAIR[1], 0.75 * (1 - t / ln))
    return hair


def knot_and_tail(c, knot, hd):
    """The knot high on the back of her crown, wound round on itself, the cord tying it in the
    clan's ice, the tail falling from it down her back."""
    y, x = grid(H, W)
    kx, ky = knot
    rk = hd.rx * 0.36
    bun = np.hypot((x - kx) / rk, (y - ky) / (rk * 0.85)) < 1
    a = np.arctan2(y - ky, x - kx)
    rr = np.hypot((x - kx) / rk, (y - ky) / (rk * 0.85))
    wind = np.sin(a * 3 + rr * 9) * 0.5 + 0.5
    s = 0.12 + 0.4 * (1 - rr) * wind + 0.25 * np.clip(-(y - ky) / rk, 0, 1) * wind
    col = ramp(s, HAIR) + MOONC * (0.3 * np.clip(((x - kx) / rk) * 1.2, 0, 1) * wind)[..., None]
    # The tail: from the knot back and down behind her head.
    k_ = hd.rx / 33  # the tail drawn at the head's scale
    pts = [(kx + 2 * k_, ky + 2 * k_), (kx + 16 * k_, ky + 14 * k_), (kx + 22 * k_, ky + 40 * k_), (kx + 18 * k_, ky + 76 * k_)]
    tail = np.zeros((H, W), bool)
    tf = np.zeros((H, W))
    for k in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[k], pts[k + 1]
        L = math.hypot(bx - ax, by - ay)
        dx, dy = (bx - ax) / L, (by - ay) / L
        t = (x - ax) * dx + (y - ay) * dy
        sv = (x - ax) * -dy + (y - ay) * dx
        g = (k + np.clip(t / L, 0, 1)) / (len(pts) - 1)
        wdt = 7 * k_ * (1 - 0.65 * g)
        seg = (t >= -1) & (t <= L + 1) & (np.abs(sv) < wdt)
        tf = np.where(seg & ~tail, sv / wdt, tf)
        tail |= seg
    ts = 0.1 + 0.35 * (0.5 + 0.5 * np.sin(tf * 7 + y * 0.12)) + 0.2 * np.clip(tf, 0, 1)
    tcol = ramp(ts, HAIR) + MOONC * (0.4 * np.clip(tf, 0, 1) ** 2)[..., None]
    c[tail] = tcol[tail]
    c[bun] = col[bun]
    cord = bun & (np.abs((x - kx) * 0.9 + (y - ky) * 0.5 + rk * 0.55) < 1.4)
    c[cord] = hexf('#4fe6ff')
    c[cord & ((x + y) % 3 == 0)] = hexf('#c8f8ff')
    return bun | tail


def neck(c, hd):
    """Her short neck from under the jaw into the collar: a cylinder lit from the candle low on
    our left, the jaw's shadow across its top, the sterno-mastoid cord running from behind her ear
    to the notch of the throat, lit on its front and shaded behind."""
    y, x = grid(H, W)
    cx = hd.hx + 0.1 * hd.rx
    top, bot = hd.hy + 0.45 * hd.ry, hd.hy + 1.5 * hd.ry
    half = hd.rx * (0.5 + 0.12 * (y - top) / (bot - top))
    m = (y >= top) & (y <= bot) & (np.abs(x - cx - (y - top) * 0.05) < half)
    u = (x - cx) / half
    t = np.clip((y - top) / (bot - top), 0, 1)
    s = 0.2 + 0.5 * np.clip(-u * 0.7 + 0.45, 0, 1) - 0.32 * np.clip(1 - (y - hd.hy - 0.9 * hd.ry) / 9, 0, 1)
    # The cord: from behind the ear (u 0.75 high) down to the notch (u -0.1 low).
    cu = 0.7 - 0.8 * t
    d = (u - cu) * half / 3.2
    s = s + 0.14 * np.exp(-(d + 0.6) ** 2) - 0.16 * np.exp(-(d - 1.1) ** 2)
    s = s - 0.1 * np.exp(-((u + 0.1) / 0.12) ** 2 - ((t - 0.95) / 0.12) ** 2)  # the notch
    col = ramp(s, SKIN) * np.array(LIGHT['key_col'])
    edge = np.clip((u - 0.72) / 0.28, 0, 1)
    col = col * (1 - 0.25 * edge)[..., None] + MOONC * (0.16 * edge)[..., None]
    c[m] = col[m]
    return m


def lowered_mask(c, hd):
    """Her half-mask pulled down round her throat as cloth: the slate fabric gathered in folds
    that sag towards the front, lit warm on the candle's side, the screens' cool on the other, its
    rolled upper edge catching the light, the clan's ice in a thin hem."""
    y, x = grid(H, W)
    cx, half = MASK_X, MASK_HALF
    u = (x - cx) / half
    base = FY + 124 - 6 * u ** 2  # it sits on the collar, lower in front
    tall = 15 - 3 * u ** 2
    m = (np.abs(u) < 1) & (y <= base) & (y >= base - tall)
    v = np.clip((base - y) / tall, 0, 1)  # 0 at its foot, 1 at its rolled edge
    round_ = np.sqrt(np.clip(1 - u ** 2, 0, 1))
    fold = (np.sin(v * 2.5 * math.pi + u * 2.6 + 0.7 * np.sin(u * 5)) * 0.5 + 0.5) ** 1.5
    lit = np.clip(-u * 0.75 + 0.35, 0, 1) * (0.6 + 0.4 * round_)
    s = 0.16 + 0.8 * lit * (0.3 + 0.7 * fold) + 0.08 * fold + 0.12 * np.clip(v - 0.8, 0, 1) * 5 * (1 - u) / 2
    cloth = ('#06080e', '#141c2a', '#2a384c', '#4c6078', '#8296ae')
    col = ramp(s, cloth) + WARM * (0.12 * lit * fold)[..., None]
    col += MOONC * (0.22 * np.clip(u - 0.5, 0, 1) * 2 * fold)[..., None]
    c[m] = col[m]
    top = m & ~np.roll(m, 1, 0)
    c[top] = c[top] * 0.4 + ramp(0.45 + 0.5 * lit, cloth)[top] * 0.6
    under = m & ~np.roll(m, -1, 0)  # its shadow on the collar
    c[under] *= 0.6
    for k, (vk, wk) in enumerate(((0.35, 0.9), (0.62, 0.7))):  # the creases between the folds
        cr = m & (np.abs(v - vk - 0.08 * np.sin(u * 4 + k)) < 0.5 / tall) & (np.abs(u - 0.1 * k) < wk)
        c[cr] *= 0.55
        lip = np.roll(cr, -1, 0) & m & ~cr & (u < 0.3)
        c[lip] = c[lip] * 0.6 + ramp(0.55 + 0.35 * lit, cloth)[lip] * 0.4
    hem = m & (np.abs(y - (base - 2)) < 0.6)
    c[hem] = hexf(ICE_KEEP[0])
    c[hem & (u < -0.2)] = hexf(ICE_KEEP[1])
    return m


def raised_mask(c, hd, head, n):
    """Her lacquered half-mask up over her nose and mouth: ice-blue lacquer moulded on the face
    under the eyes, lit by the candle like the skin under it would be, its rim catching the light,
    the slits over her mouth."""
    from .advisor_hd import shade_head
    X, Y, F = hd.X, hd.Y, hd.F
    m = head & (Y > 0.2 + 0.08 * np.abs(F)) & (Y < 1.02) & (hd.front > 0.12)
    diff, shine, _, _ = shade_head(n, LIGHT)
    c[m] = ramp(0.12 + 0.6 * diff + 0.3 * shine, ('#0a1424', '#2c4c66', '#6a9cbc', '#c8eef8'))[m]
    top = m & ~np.roll(m, 1, 0)
    c[top] = hexf('#c8f8ff') * 0.6 + c[top] * 0.4
    for k in range(3):
        sl = m & (np.abs(Y - 0.6 - k * 0.09) < 0.6 / hd.ry) & (np.abs(F + 0.02) < 0.22 - k * 0.04)
        c[sl] = hexf('#05060c')
    selout(c, m, 0.35)
    return m


def ear(c, hd):
    """Her near ear, drawn before the hair that covers its top: the helix lit by the candle along
    its front, the hollow in shade, the lobe."""
    y, x = grid(H, W)
    (ax, ay), fs = hd.at(0.97, 0.14)
    ex, ey = ax + 0.04 * hd.rx, ay
    e = np.hypot((x - ex) / (hd.rx * 0.15), (y - ey) / (hd.ry * 0.24))
    m = e < 1
    inner = np.hypot((x - ex - 0.5) / (hd.rx * 0.075), (y - ey + 1) / (hd.ry * 0.13)) < 1
    s = 0.42 - (x - ex) / 18 + 0.12 * (e > 0.75)
    c[m] = (ramp(s, SKIN) * np.array(LIGHT['key_col']))[m]
    c[inner] = ramp(0.2, SKIN)
    c[m & (x > ex + 0.1 * hd.rx) & (e > 0.7)] = c[m & (x > ex + 0.1 * hd.rx) & (e > 0.7)] * 0.7 + MOONC * 0.12
    return m


def advisor_hyoko():
    c = chapel(random.Random(3))
    scroll(c)
    back = c.copy()
    y, x = grid(H, W)
    hd = Head(x, y, *HEAD)
    knot = (hd.hx + KNOT_BACK * hd.rx, hd.hy - KNOT_UP * hd.ry)
    tail = knot_and_tail(c, knot, hd)
    nk = neck(c, hd)  # behind the suit's collar
    cover = np.zeros((H, W), bool)
    body = master(c, cover)
    body, grip = hand(c, body, back, SKIN, WARM, MOONC)
    cover_ = jaw_outline(hd)
    under_ = c.copy()
    head, n, _ = human_head(c, hd, LIGHT, SKIN, None, soft=0.5, relief=adult, own_shape=cover_ > 0.02)
    # The candle low on our left warms the underside of her jaw and the near cheek's lower plane.
    under = head & (hd.Y > 0.45) & (hd.front > 0.15)
    k = np.clip(n[..., 1] * 1.6 - n[..., 0] * 0.6, 0, 1) * np.clip((hd.Y - 0.45) * 3, 0, 1)
    c[under] += (WARM * 0.22 * k[..., None])[under]
    skin = head & (hd.front > 0.05)
    smooth_skin(c, skin)
    core_shadow(c, hd, skin)
    planes(c, hd, skin)
    nose_and_mouth(c, hd, skin)
    rim_px = head & (cover_ < 1)  # the outline anti-aliased over what lies behind
    a_ = cover_[..., None]
    c[rim_px] = (c * a_ + under_ * (1 - a_))[rim_px]
    ea = ear(c, hd)  # under the hair, which covers its top
    hair = tied_hair(c, hd, head, n, knot, ea)
    face_marks(c, hd, LIGHT, SKIN, IRIS, HAIR[1], lash='#06040a', look=(-0.66, 1.0), eye_w=EYE_W, eye_h=0.058, squint=0.3,
               brow_arch=0.045, brow_thick=1.4, brow_k=0.75, frown=0.0, even=0.5, eye_f=EYE_F)
    collar = raised_mask(c, hd, head, n) if MASK_UP else lowered_mask(c, hd)
    jaw_line = nk & np.roll(head, 1, 0) & ~head
    for k in range(1, 4):
        c[np.roll(jaw_line, k - 1, 0) & nk & ~head] *= 0.5 + 0.13 * k
    fig = body | tail | nk | head | hair | ea | collar
    selout(c, fig & ~body, 0.3)
    candle(c)
    face = (head | nk) & ~hair | grip
    return Picture(quantise_soft(np.clip(c, 0, 1), face, soft_dither=0.45, palette=COLOURS, keep=('#fff8f0',) + SKIN_STEPS + LIPS[1:] + LIP_TONES + ICE_KEEP + HAIR[2:]))
