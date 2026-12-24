"""The Hyoko advisor, realistic, at 960 x 360 (Claude on the user's delegation, 2026-12-20: the
advisors redrawn like the intros; advisor_hd.py): the clan's weapon-master in the old chapel at
night: her black hair in a topknot, her
bare hand flat on the near roller of the clan's map brushed in ink on a scroll. A candle lights the
scroll and her face, the moon the paper screens behind her. The composition of the 480 x 180
portrait, coordinates doubled.

- Her body is modelled, no longer traced (the user, 2026-12-23): adv_hyoko_arm.py, her arms;
  adv_hyoko_torso.py, her cuirass and collar; adv_hyoko_pads.py, the plates. She reaches down to the
  scroll as on the first portrait (the user, 2026-12-16), her bare hand flat on it (adv_hyoko_hand.py;
  the user, 2026-12-21: "sa main est très moche").
- Her head is one solid turned to the candle, her face, hair, ear, neck and lowered mask laid on it
  (the user, 2026-12-23: "revoir l'image du mentor des Ninja, son visage"): adv_hyoko_skull.py,
  adv_hyoko_face.py, adv_hyoko_hair.py, adv_hyoko_neck.py. It keeps the size set on 2026-12-20/21
  ("la tete du Hyoko est trop petite", "augmenter un peu la taille de la tête"), the chin at its
  height over the collar and the knot whole in the frame. Her half-mask is lowered round her throat
  so her face reads (Claude, 2026-12-20, asked of the user).
- One key light: the candle. A warm rim on the side towards it, a cool edge from the screens on
  the other, the room's light falling off away from the flame."""
import math
import random

import numpy as np

from .adv_hyoko_arm import arms
from .advisor_hd import H, W, glow, noise, quantise_soft
from .adv_hyoko_hand import hand
from .adv_hyoko_face import COOL_SKIN, LIP, SKIN as FACE_SKIN, WHITE
from .adv_hyoko_hair import GREY, HAIR
from .adv_hyoko_neck import whole
from .dictator_hd import ramp
from .realism import Picture, grid, hexf, selout

# The clan's ice takes few pixels, and a palette cut by counts would swallow it into the slate: kept as it is.
ICE_KEEP = ('#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff')

CANDLE = (408, 222)  # the flame
WARM = np.array([1.0, 0.72, 0.42])
MOONC = np.array([0.42, 0.72, 0.92])
WOOD = ('#0a0606', '#1e1010', '#341c16', '#4e2c1e', '#6e4228', '#8e5a34')
PAPER = ('#0a1a2a', '#16344a', '#2a5a74', '#5a96aa', '#a8dce6')
IVORY = ('#3a2e22', '#7a6a50', '#b8a684', '#e6d8b8', '#fff4dc')
SKIN = ('#2a1418', '#6e3e34', '#b0765e', '#dca486', '#f6d2b6')
# The finished picture's 88 colours, frozen so a retouch of one piece leaves every other pixel. Chosen
# again on 2026-12-23 over her new head, arms, cuirass and collar, from the former colours and a new median cut. Set to
# None to cut a new palette when the whole scene is redrawn.
COLOURS = (
    '#06060c', '#0a0806', '#0a4f60', '#0b1019', '#100d0e', '#101621', '#122130', '#131318', '#132b3e', '#141c29',
    '#163449', '#1a100e', '#1a222e', '#1a2635', '#1a3c53', '#1a8ca4', '#1b1514', '#1d2c3d', '#1e2632', '#201c1f',
    '#213444', '#214155', '#235169', '#244a60', '#262c44', '#271712', '#29566f', '#2b1e16', '#2c2c30', '#2e231b',
    '#2f1915', '#2f556a', '#2f6079', '#304c5f', '#305b72', '#313f4b', '#37687f', '#381e17', '#38261c', '#3b6f86',
    '#40271c', '#415764', '#44788e', '#456a7a', '#46382e', '#4a2c1f', '#4c8195', '#4e3438', '#4fe6ff', '#518c9f',
    '#522a26', '#52717d', '#593c29', '#5c3f2b', '#68382e', '#6a4442', '#6a7080', '#734b33', '#74493e', '#794e38',
    '#7a6660', '#7e4838', '#828d83', '#8a7156', '#8aa4c8', '#94403e', '#945a44', '#a4acb8', '#aa6e52', '#aab6a0',
    '#b39674', '#b8645a', '#b8a898', '#b8b396', '#c08462', '#c8f8ff', '#cfcbac', '#d49a76', '#d88078', '#d88a7a',
    '#dbc49c', '#e6b28e', '#f2d3a9', '#f3d3a6', '#f4caa8', '#fadcc0', '#feefc3', '#fff8f0',
)
KEPT = ('#fff8f0',) + FACE_SKIN[1:] + LIP[1:] + ICE_KEEP + HAIR[2:] + COOL_SKIN + WHITE[1:] + GREY[2:4]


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


def advisor_hyoko():
    c = chapel(random.Random(3))
    scroll(c)
    back = c.copy()
    body, grip = hand(c, np.zeros((H, W), bool), back, SKIN, WARM, MOONC)
    body, behind, wings = arms(c, body, grip, back)
    suit = c.copy()
    c[body] = back[body]
    # Her head, neck, hair and lowered mask (adv_hyoko_neck.py and the files it names), her body
    # between the neck and the cloth.
    top, hair = whole(c, suit, body, behind, wings)
    selout(c, top, 0.3)
    # The same dark line round her body as round her head, the scroll hand left as it is (the user,
    # 2026-12-23: "harmoniser la tete / buste / épaules / bras").
    lined = c.copy()
    selout(lined, top | body, 0.3)
    c[1:, 516:] = lined[1:, 516:]
    candle(c)
    face = top & ~hair | grip
    return Picture(quantise_soft(np.clip(c, 0, 1), face, soft_dither=0.35, palette=COLOURS, keep=KEPT))
