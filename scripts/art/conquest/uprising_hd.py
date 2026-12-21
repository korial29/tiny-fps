"""The uprising briefing (deathmatch against rebels) at 960 x 360, rendered in light like the intros
(the user, 2026-12-20: every picture like intro-krigare and intro-terran, not the 480 drawing
enlarged): night in a town we conquered. Over the square the hall we govern from has lost its
banner, the pole snapped, our colours hanging torn and burning. Below, the townsfolk crowd behind a
barricade of carts and crates, fists and torches up, their own rag on a pole over them; smoke rolls
up lit orange from below.

The light: the fires along the barricade, a burning barrel in front and the crowd's torches, warm
and low, under a cold night; the crowd's faces lit from below, the barricade's front in its own
shade with its top edges burning bright, the houses' walls lit from their feet up.

Kept from the review of 2026-12-19: the banner large enough to read over the crowd, and the far
rows dark, their faces unlit and fewer arms up, so they do not bury the banner in pale dots. The
banner is painted in steps of OURS exactly (brief_hd.finish): demo/conquest/recolour.ts swaps them
for the faction's colours."""
import math
import random

import numpy as np

from .actors import STILL, Actor
from .arena_hd import CLOTHS, HAIRS, SKINS, ramp3
from .brief_hd import finish
from .brief_kit import FIRE, OURS
from .lost_hd import noise, poly, ramp
from .field_hd import selout
from .realism import B4, Picture, edge, grid, hexf

W, H = 960, 360
FEET = 252  # the houses' feet, the square's back edge
FIRE_L = np.array([1.0, 0.56, 0.24])  # the fires' light
AMB = np.array([0.07, 0.07, 0.16])  # the night's
HAZE = np.array([0.16, 0.09, 0.14])  # smoke hanging over the square, lit from below
SKY = ('#04030a', '#0a0818', '#16112a', '#281a34', '#46242e')
SMOKE_DARK, SMOKE_LIT = np.array([0.3, 0.22, 0.28]), np.array([0.72, 0.4, 0.2])
PLASTERS = ('#7a6250', '#6e5a58', '#7c6a4c', '#6a5048', '#5e5660')
SLATE = ('#0c0a14', '#1a1624', '#2a2434', '#4a4460')
STONE = ('#2a2024', '#5a4640', '#8a7060', '#b89a80')
COBBLE = ('#140e10', '#2e2420', '#4a3a32', '#6a5444')
WOOD = ('#140a08', '#2e1a10', '#4e2e18', '#7a4a24', '#a8703a')
CLOTH = ('#120c0e', '#2a1c1c', '#3a2a24')  # the dark mass of bodies behind the barricade
RAG = ('#2a2420', '#5a4c3c', '#8c7a60', '#c0ac88')
PAINT = '#8c1a1a'  # the rebels' slash on their rag; kept off THEIRS's reds
FLAME = FIRE[1:]

# The fires: (x, y, reach, strength). Along the barricade, then the barrel in front on our left.
FIRES = [(282, 300, 86, 1.0), (452, 318, 64, 0.8), (602, 306, 92, 1.05), (842, 314, 74, 0.9), (62, 318, 96, 1.1)]
BANNER_FIRES = [(536, 214, 44, 0.45), (512, 232, 36, 0.35)]

# What moves (the user, 2026-12-21: the scenery frozen, only the figures change between a few poses).
# The picture must not turn busy: the banner and two or three of the crowd lead, the rest is discreet
# and the far rows never move. Each raised arm is one of people()'s, found by its place.
SHAKERS = {'sway': (217, 288), 'brand': (509, 286), 'pump': (760, 285),  # the three who lead
           'near': (96, 285), 'tall': (340, 287), 'under': (563, 285), 'edge': (785, 286), 'right': (891, 287),
           'back': (195, 272), 'deep': (616, 274)}
# The arm's joints in each pose, in head radii from the head's middle: the shoulder's height, the elbow, the fist
# and a torch's tip. The first is the picture's; the arm goes up from the shoulder, the forearm its length.
FISTS = ((1.6, (2.15, -0.1), (1.85, -2.75)), (1.66, (2.3, 0.35), (1.98, -2.25)), (1.72, (2.42, 0.85), (2.2, -1.7)))
TORCHES = ((1.6, (2.3, 0.3), (2.05, -1.3), (2.25, -3.9)), (1.52, (2.2, -0.05), (1.9, -1.8), (1.75, -4.4)),
           (1.68, (2.42, 0.75), (2.3, -0.8), (2.85, -3.35)))
# Small groups between them, heads that bob a pixel: those of the third and fourth rows with no arm up, from x to x.
HEADS = {'west': (0, 42), 'middle': (366, 432), 'east': (655, 712)}
WAVES = 6  # the poses of our banner's sway and of the rag's wave
ACTORS = (Actor('banner', WAVES, False, True), Actor('rag', WAVES, False), *(Actor(who, 2, False) for who in HEADS),
          *(Actor(who, 3, False, who in ('sway', 'brand', 'edge', 'right')) for who in SHAKERS))


def field(lights):
    """The fires' light over the canvas: each (x, y, reach, strength) falling off with distance."""
    y, x = grid(H, W)
    f = np.zeros((H, W))
    for lx, ly, R, k in lights:
        f += k / (1 + ((x - lx) ** 2 + ((y - ly) * 1.2) ** 2) / R ** 2)
    return f


def toward(lights, x0, y0):
    """The unit direction (x, y) from (x0, y0) to its light, the lights weighted by their reach."""
    vx = vy = 0.0
    for lx, ly, R, k in lights:
        d = math.hypot(lx - x0, ly - y0) + 1
        w = k / (1 + (d / R) ** 2)
        vx += w * (lx - x0) / d
        vy += w * (ly - y0) / d
    n = math.hypot(vx, vy) or 1
    return vx / n, vy / n


def lit(alb, f):
    """An albedo under the night and the fires (f, the field where it stands)."""
    f = np.asarray(f)
    return alb * (AMB + FIRE_L * (f / (1 + 0.4 * f))[..., None])


def speckle(rnd, p):
    return np.random.default_rng(rnd.randrange(1 << 30)).random((H, W)) < p


def sky(c, f, rnd):
    y, x = grid(H, W)
    t = np.clip(y / FEET, 0, 1) ** 1.4
    c[:] = ramp(t, SKY)
    c += FIRE_L * (0.22 * np.exp(-((y - 250) / 80) ** 2) * (0.6 + 0.4 * np.clip(f, 0, 1)))[..., None]
    for _ in range(70):
        sx, sy = rnd.randrange(W), rnd.randrange(110)
        c[sy, sx] = c[sy, sx] * 0.3 + np.array([0.75, 0.72, 0.86]) * rnd.uniform(0.25, 0.7)


def smoke(c, rnd, columns, front=False):
    """Columns of smoke rising and drifting right, lit orange from below, cold and thin above."""
    y, x = grid(H, W)
    n = noise(H, W, 14, rnd, 4)
    for xc, base, width, drift in columns:
        rise = np.clip((base - y) / base, 0, 1)
        cx = xc + drift * (base - y) + 18 * n
        wide = width * (0.5 + 1.4 * rise)
        d = 1.5 * np.exp(-((x - cx) / wide) ** 2) * (y < base) * np.clip(0.8 + 0.6 * n, 0, 1) * (1 - rise ** 1.6)
        a = np.clip(d * (0.8 if front else 0.7), 0, 0.8)[..., None]
        glow = np.clip(1 - rise * 1.2, 0, 1)[..., None] ** 1.5
        col = (SMOKE_DARK * (1 - glow) + SMOKE_LIT * glow) * (0.7 + 0.4 * n)[..., None]  # billows
        c[:] = c * (1 - a) + col * a


def window(c, f, x0, y0, w, h, on, glows):
    """A window: lit warm from inside with its mullions, or dark with the square's fires in it."""
    if on:
        yy, xx = np.mgrid[y0:y0 + h, x0:x0 + w]
        t = 0.55 + 0.45 * (yy - y0) / h - 0.15 * np.abs(xx - x0 - w / 2) / w
        c[y0:y0 + h, x0:x0 + w] = ramp(t, (FIRE[1], FIRE[2], FIRE[3], FIRE[4]))
        c[y0 + h // 2, x0:x0 + w] = hexf('#3a1c10')
        c[y0:y0 + h, x0 + w // 2] = hexf('#3a1c10')
        glows.append((x0 + w / 2, y0 + h / 2, w * 1.6, 0.12))
    else:
        c[y0:y0 + h, x0:x0 + w] = hexf('#0a0a16')
        c[y0 + h - 3:y0 + h, x0:x0 + w] += FIRE_L * 0.25 * f[y0 + h - 1, x0 + w // 2]
        c[y0:y0 + h, x0 + w // 2] = hexf('#06060c')
    c[y0 - 1, x0:x0 + w] *= 0.5  # the lintel's shade
    c[y0 + h, x0 - 1:x0 + w + 1] = lit(hexf('#a08a70'), f[y0 + h, x0])  # the sill
    c[y0 + h + 1, x0 - 1:x0 + w + 1] *= 0.55


def house(c, f, x0, x1, top, gable, rnd, glows):
    """A town house: a plastered wall lit by the fires from its feet up, windows lit or dark, a
    slate roof whose ridge catches the sky, sometimes a chimney."""
    y, x = grid(H, W)
    wall = (x >= x0) & (x < x1) & (y >= top) & (y < FEET)
    alb = hexf(rnd.choice(PLASTERS)) * (0.85 + 0.15 * noise(H, W, 40, rnd, 2))[..., None]
    up = np.clip((y - top) / (FEET - top), 0, 1)
    c[wall] = lit(alb, f * (0.12 + 0.6 * up ** 1.5))[wall]
    c[wall & (y < top + 4)] *= 0.55  # the eaves' shade
    c[wall & (y > FEET - 8)] *= 0.8  # the plinth
    for wy in range(top + 12, FEET - 30, 30):
        for wx in range(x0 + 8, x1 - 12, 22):
            if 0 <= wx and wx + 9 < W:
                window(c, f, wx, wy, 8, 14, rnd.random() < 0.3, glows)
    if gable:
        roof = poly([(x0 - 4, top), (x0 + (x1 - x0) // 2, top - gable), (x1 + 4, top)])
    else:
        roof = poly([(x0 - 4, top), (x0 + 8, top - 20), (x1 - 8, top - 20), (x1 + 4, top)])
    courses = ((y % 5) == 0) * 0.25
    c[roof] = ramp(np.clip(0.35 + (y - top + 20) / 60 - courses, 0, 1), SLATE)[roof]
    c[edge(roof, 0, -1) & roof] = hexf(SLATE[3]) * 0.9
    every = wall | roof
    if rnd.random() < 0.6:
        cx = x0 + int((x1 - x0) * rnd.uniform(0.2, 0.7))
        ch = (x >= cx) & (x < cx + 10) & (y >= top - (gable or 20) - 8) & (y < top - 6) & ~roof
        c[ch] = hexf(SLATE[2])
        c[edge(ch, 1, 0) & ch] = hexf(SLATE[3])
        c[edge(ch, 0, -1) & ch] = hexf(SLATE[3])
        every |= ch
    selout(c, every, 0.35)


def hall(c, f, rnd, glows):
    """The hall we govern from: a stone front, columns lit from below, a balcony, the pediment."""
    y, x = grid(H, W)
    x0, x1, top = 392, 580, 80
    front = (x >= x0) & (x < x1) & (y >= top) & (y < FEET)
    alb = hexf(STONE[2]) * (0.9 + 0.1 * noise(H, W, 50, rnd, 2))[..., None]
    up = np.clip((y - top) / (FEET - top), 0, 1)
    c[front] = lit(alb, f * (0.15 + 0.6 * up ** 1.5))[front]
    ped = poly([(x0 - 8, top), (486, top - 44), (x1 + 8, top)])
    c[ped] = lit(hexf(STONE[2]), f * 0.15)[ped]
    tym = poly([(x0 + 18, top - 6), (486, top - 34), (x1 - 18, top - 6)])
    c[tym] *= 0.6
    c[edge(ped, 0, -1) & ped] = hexf(STONE[3]) * 0.5  # the sky on its cornice
    corn = (x >= x0 - 8) & (x < x1 + 8) & (y >= top) & (y < top + 4)
    c[corn] = lit(hexf(STONE[3]), f * 0.2)[corn]
    for wx in (414, 446, 516, 548):
        window(c, f, wx, 94, 12, 22, wx in (446, 548), glows)
    c[front & (y >= 140)] *= 0.55  # the portico's shade
    cols = np.zeros((H, W), bool)
    for cx in range(404, 580, 28):
        col = (x >= cx) & (x < cx + 12) & (y >= 140) & (y < FEET)
        u = (x - cx - 6) / 6
        shade = np.clip(0.35 + 0.65 * np.cos(np.clip(u, -1, 1) * 1.4) + 0.2 * u, 0, 1.2)
        c[col] = lit(hexf(STONE[2]) * shade[..., None], f * (0.2 + 0.7 * up ** 1.5))[col]
        cap = (x >= cx - 3) & (x < cx + 15) & (y >= 135) & (y < 141)
        c[cap] = lit(hexf(STONE[3]), f * 0.3)[cap]
        c[cap & (y == 140)] *= 0.5
        cols |= col | cap
    door = (x >= 468) & (x < 504) & (y >= 194) & (y < FEET) & ~cols
    c[door] = hexf('#0a0608')
    bal = (x >= 438) & (x < 536) & (y >= 122) & (y < 128)
    c[bal] = lit(hexf(STONE[3]), f * 0.3)[bal]
    c[bal & (y == 127)] *= 0.5
    for bx in range(440, 536, 7):
        b = (x >= bx) & (x < bx + 3) & (y >= 128) & (y < 135)
        c[b] = lit(hexf(STONE[2]), f * 0.3)[b]
    selout(c, cols, 0.45)
    selout(c, front | ped, 0.35)


def sway(v, blown):
    """How far our banner has swung aside at the height `v` (0 its fixing, 1 its foot), `blown` of a sway
    after the picture: nothing at the fixing, the foot trailing behind."""
    a, lag = 2 * math.pi * blown, 1.3 * v
    return 5 * v ** 1.3 * (np.sin(a - lag) + np.sin(lag))


def pole_and_banner(c, f, fixed, rnd, blown=0.0):
    """The snapped pole above the balcony, its top hanging by the halyard, and our banner hanging
    from the stump, torn in two below, shredded, burning at its foot. Its pixels are steps of OURS,
    dithered, never blended: `fixed` takes their indices."""
    y, x = grid(H, W)
    stump = (x >= 486) & (x < 490) & (y >= 86) & (y < 124)
    c[stump] = ramp(np.clip(0.3 + (x - 486) * 0.15, 0, 1), WOOD[1:])[stump]
    c[(x >= 485) & (x < 491) & (y >= 84) & (y < 87)] = hexf(WOOD[3])  # the snapped end
    top, bx, bw, bh = 92, 490, 60, 132
    v = (y - top) / bh
    wob = np.sin(v * 3 + 1) * 5 * v + sway(np.clip(v, 0, 1), blown)
    u = (x - bx - wob) / bw
    cloth = (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
    split = (v > 0.55) & (np.abs(u - 0.5) < (v - 0.55) * 0.9)
    shred = (v > 0.55) & (np.sin(u * 34 + v * 22) > 0.6 + (1 - v) * 0.8)
    hole = (u > 0.86 - 0.08 * np.sin(v * 31)) & (v > 0.3) & (v < 0.5)  # a ragged bite out of its edge
    burnt = (v > 0.86) & (u > 0.55)  # its foot eaten by the fire
    cloth &= ~(split | shred | hole | burnt)
    # Folds hanging from the stump, lit from below by the crowd's fires and its own flames.
    a = 2 * math.pi * blown
    fold = np.sin(u * 9.5 + 0.6 + v * 1.5 + 0.9 * np.clip(v * 3, 0, 1) * (np.sin(a - v) + np.sin(v)))
    t = 0.36 - u * 0.12 + 0.2 * fold - 0.08 * v + 0.35 * np.clip(f - 0.4, 0, 1)
    k = np.clip(np.floor(t * 4 + 0.5 + B4[y.astype(int) & 3, x.astype(int) & 3]), 0, 4).astype(int)
    cv = np.abs(v * bh - (36 + np.abs((u - 0.5) * bw) * 0.7))  # its chevron
    band = np.abs(u - 0.5) < 0.42
    k = np.where(cloth & band & (cv < 1.5), 4, k)
    k = np.where(cloth & band & (cv >= 1.5) & (cv < 3), 3, k)
    fixed[cloth] = k[cloth]
    c[cloth] = np.array([hexf(o) for o in OURS])[k[cloth]]
    # The scorched hem: the cloth's lower edges black with embers in them.
    hem = cloth & ~np.roll(cloth, -1, 0) & (v > 0.3)
    hem |= np.roll(hem, -1, 0) & cloth
    fixed[hem] = -1
    c[hem] = hexf('#1a0c0a')
    ember = hem & speckle(rnd, 0.3)
    c[ember] = hexf(FIRE[2])
    ring = selout(c, cloth, 0.25)
    fixed[ring] = -1
    # The broken top of the pole hanging over its right side by the halyard.
    for k_ in range(3):  # hanging down on the left, over the wall
        seg = np.abs((x - 485) * 0.82 + (y - 90) * 0.58 + k_ - 1) < 0.7
        seg &= (x >= 452) & (x < 485) & (y >= 90) & (y < 138)
        c[seg] = hexf(WOOD[(1, 3, 2)[k_]])
        fixed[seg] = -1
    halyard = (np.abs(x - 486 + (y - 86) * 0.05) < 0.5) & (y >= 86) & (y < 92)
    c[halyard] = hexf('#8a7a60')
    fixed[halyard] = -1
    return cloth


def flame(c, fixed, x0, foot, h, w, rnd, glows, k=1.0):
    """A fire standing on (x0, foot): tongues flickering up from a hot root, sparks over it."""
    R = int(max(h, w) * 1.3) + 4
    xa, xb, ya, yb = max(0, int(x0 - R)), min(W, int(x0 + R)), max(0, int(foot - h * 1.2 - 4)), min(H, int(foot + 2))
    y, x = np.mgrid[ya:yb, xa:xb].astype(float)
    n = noise(yb - ya, xb - xa, max(2, (xb - xa) // 6), rnd, 2)
    m = np.zeros(x.shape, bool)
    heat = np.zeros(x.shape)
    for t in range(3):
        xc = x0 + rnd.uniform(-w * 0.25, w * 0.25)
        hh = h * rnd.uniform(0.55, 0.9) if t else h
        v = (foot - y) / hh
        half = w / 2 * np.sin(np.pi * np.clip((1 - v) * 0.9 + 0.1, 0, 1)) * (1 - 0.55 * np.clip(v, 0, 1))
        dx = np.sin(v * 7 + xc) * w * 0.2 * v + n * w * 0.2 * v
        inside = (v >= 0) & (v < 1) & (np.abs(x - xc - dx) < half * (1 + 0.3 * n))
        m |= inside
        heat = np.maximum(heat, np.where(inside, 1.05 - v * 0.85 - np.abs(x - xc - dx) / (w + 1) * 0.8, 0))
    patch = c[ya:yb, xa:xb]
    patch[m] = ramp(np.clip(heat[m], 0, 1), FLAME)
    fixed[ya:yb, xa:xb][m] = -1
    for _ in range(int(h / 3)):  # sparks
        sx, sy = int(x0 + rnd.gauss(0, w * 0.5)), int(foot - h - rnd.uniform(0, h * 1.2))
        if 0 <= sx < W and 0 <= sy < H:
            c[sy, sx] = hexf(FIRE[rnd.choice((3, 4))])
            fixed[sy, sx] = -1
    glows.append((x0, foot - h * 0.4, h * 1.6, 0.5 * k))


def cobbles(c, f):
    """The square: rows of cobbles shrinking into the distance, each lit on its top by the fires,
    the fires shining in the wet between them."""
    y, x = grid(H, W)
    sq = y >= FEET
    alb = np.zeros((H, W, 3))
    shade = np.zeros((H, W))
    ya, hh, i = float(FEET), 3.0, 0
    while ya < H:
        band = (y >= ya) & (y < ya + hh)
        sw = hh * 2.2
        off = (i % 2) * sw / 2
        u = ((x + off) % sw) / sw - 0.5
        v = (y - ya) / hh - 0.5
        q = np.maximum(np.abs(u) * 2, np.abs(v) * 2)
        dome = np.clip(1 - q ** 3, 0, 1)
        shade[band] = (0.3 + 0.7 * dome - 0.35 * v * dome)[band]
        tone = 0.8 + 0.4 * np.sin(np.floor((x + off) / sw) * 12.9898 + i * 78.233) ** 2
        alb[band] = (hexf(COBBLE[2]) * tone[..., None])[band]
        ya += hh
        hh *= 1.09
        i += 1
    c[sq] = lit(alb * shade[..., None], f * 1.1)[sq]
    for fx, fy, R, k in FIRES:  # the fires in the wet stones
        streak = sq & (y > fy) & (np.abs(x - fx) < 10 + (y - fy) * 0.05)
        c[streak] += FIRE_L * (0.18 * k * np.exp(-(y - fy) / 40) * shade)[streak][..., None]


def people(rnd, rows, banner_gap):
    """The crowd laid out first, so the torches' light is known before it is painted. The far rows
    raise fewer arms and none under the banner (the review of 2026-12-19)."""
    out = []
    for k, (yrow, r, far) in enumerate(rows):
        x = rnd.uniform(0, 2.6 * r)
        while x < W + r:
            if rnd.random() > 0.08:
                gap = banner_gap[0] <= x <= banner_gap[1] and far
                roll = rnd.random()
                if far:
                    kind = None if gap else 'fist' if roll < 0.12 else 'torch' if roll < 0.17 else None
                else:
                    kind = 'fist' if roll < 0.36 else 'torch' if roll < 0.46 else None
                out.append(dict(x=x, y=yrow + rnd.uniform(-1, 1) * r * 0.25, r=r * rnd.uniform(0.92, 1.08), far=far, row=k,
                                kind=kind, side=rnd.choice((-1, 1)), cloth=rnd.choice(CLOTHS), skin=rnd.choice(SKINS),
                                hair=rnd.choice(HAIRS), shout=rnd.random() < 0.45, hood=rnd.random() < 0.18,
                                beard=rnd.random() < 0.2))
            x += 2.6 * r * rnd.uniform(0.85, 1.2)
    return out


def torch_tip(p, pose=0):
    tx, ty = TORCHES[pose][3]
    return p['x'] + p['side'] * tx * p['r'], p['y'] + ty * p['r']


def moved_flame(c, fixed, at, was, h, w, rnd, glows, k, reach):
    """A flame carried from `was`, where the picture has it, to `at`: it takes the same random draws there,
    so nothing after it changes, and its light only follows within `reach` pixels."""
    if at == was:
        flame(c, fixed, *was, h, w, rnd, glows, k)
        return
    drawn, light = rnd.getstate(), []
    flame(c.copy(), fixed.copy(), *was, h, w, rnd, light, k)
    after = rnd.getstate()
    rnd.setstate(drawn)
    flame(c, fixed, *at, h, w, rnd, light, k)
    rnd.setstate(after)
    glows.append((*light[0], (*light[1][:2], reach)))


def segment(x, y, a, b, th):
    vx, vy = b[0] - a[0], b[1] - a[1]
    t = np.clip(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1)
    return np.hypot(x - a[0] - t * vx, y - a[1] - t * vy) < th


def rebel(c, fixed, p, lights, f, rnd, glows, pose=0, bob=0):
    """One of the crowd: a head and shoulders lit from below by the fires (their light's direction
    at that place), a face at the near rows (brows knit, eyes with the fire in them, the nose's
    underside lit, a mouth shouting or shut), a raised fist or a torch. The far rows stay dark.
    `pose`: how his raised arm is, `bob` how many pixels lower he stands (in the light of his place)."""
    x0, y0, r = p['x'], p['y'] + bob, p['r']
    R = int(r * 3) + 3
    xa, xb, ya, yb = max(0, int(x0) - R), min(W, int(x0) + R), max(0, int(y0 - r * 4.4)), min(H, int(y0 + r * 6))
    if xa >= xb or ya >= yb:
        return
    y, x = np.mgrid[ya:yb, xa:xb].astype(float)
    dx, dy = (x - x0) / r, (y - y0) / r
    patch = c[ya:yb, xa:xb]
    warm = float(f[min(H - 1, int(p['y'] + r)), min(W - 1, max(0, int(x0)))]) * (0.4 if p['far'] else 1.0)
    lx, ly = toward(lights, x0, p['y'])
    L = np.array([lx, ly, 0.7])
    L /= np.linalg.norm(L)
    cloth = hexf(p['cloth']) * 0.8
    side = p['side']

    def light(alb, nx, ny, nz, gain=1.3):
        d = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
        return alb * (AMB * 1.4 + FIRE_L * (warm * gain * d)[..., None])

    # Shoulders and chest: a wide half cylinder, its front lit from below, its top in shade.
    sx = dx / 2.0
    sh = (np.hypot(sx, (dy - 2.4) / 1.45) < 1) & (dy > 0.9)
    sh |= (np.abs(dx) < 2.0 - 0.1 * np.clip(dy - 3.0, 0, 9)) & (dy > 2.4)
    nx = np.clip(sx, -1, 1)
    body = light(cloth * (0.9 + 0.1 * np.sin(dx * 5 + x0))[..., None], nx * 0.8, np.full_like(dx, 0.3), np.sqrt(np.clip(1 - nx ** 2, 0, 1)))
    collar = (np.abs(dx) < 0.5 - (dy - 1.0) * 0.3) & (dy > 1.0) & (dy < 1.8)
    body[collar] *= 0.55
    arm = np.zeros_like(sh)
    if p['kind']:
        up, *joints = (FISTS if p['kind'] == 'fist' else TORCHES)[pose]
        sho = (x0 + side * 1.6 * r, y0 + up * r)
        elb, fist = ((x0 + side * jx * r, y0 + jy * r) for jx, jy in joints[:2])
        arm = segment(x, y, sho, elb, 0.5 * r) | segment(x, y, elb, (fist[0], fist[1] + 0.2 * r), 0.4 * r)
        n_ = int(arm.sum())
        body[arm] = light(cloth * 0.95, np.full(n_, side * 0.5), np.full(n_, 0.4), np.full(n_, 0.75))
        if p['kind'] == 'torch':  # the stick held up
            tip = torch_tip(p, pose)
            stick = segment(x, y, (fist[0], fist[1] + 0.3 * r), tip, max(0.8, 0.2 * r))
            body[stick] = hexf(WOOD[2]) * (0.6 + 0.8 * warm)
            arm |= stick
        # The fist: knuckles on top, fingers curled, the thumb across, lit on its underside.
        fu, fv = (dx - (fist[0] - x0) / r) / 0.48, (dy - (fist[1] - y0) / r) / 0.42
        hand = np.abs(fu) ** 2.4 + np.abs(fv) ** 2.4 < 1
        sk = ramp3(np.clip(0.2 + 0.35 * fv + 0.5 * warm, 0, 0.85), p['skin'])
        if r > 5:
            sk[(np.abs(np.sin((fu + 1) * 4.7)) < 0.28) & (fv < 0.2)] *= 0.68  # between the fingers
            sk[(np.abs(fv - 0.3) < 0.2) & (fu * side < 0.5)] *= 0.78  # the thumb across them
            sk[fv < -0.6] *= 0.8  # the knuckles' top, away from the fire
        body[hand] = sk[hand]
        arm |= hand
    m = sh | arm
    patch[m] = body[m]
    # The head: a sphere lit from below.
    q = np.hypot(dx / 0.8, dy)
    head = q < 1
    hnx, hny, hnz = dx / 0.8, dy, np.sqrt(np.clip(1 - q ** 2, 0, 1))
    shade = np.clip(hnx * L[0] + hny * L[1] + hnz * L[2], 0, 1)
    lam = np.clip(0.06 + warm * 0.9 * shade, 0, 0.92)
    face = ramp3(lam, p['skin']) * (0.75 + 0.25 * FIRE_L)
    hair = p['hair']
    open_face = (np.abs(dx) < 0.62) & (dy > -0.45)
    if p['hood']:
        hood = (np.hypot(dx / 1.05, (dy + 0.1) / 1.15) < 1) & ~(open_face & head)
        face = np.where(hood[..., None], light(cloth * 0.9, hnx, hny, hnz + 0.2), face)
        head = head | hood
    elif hair:
        cap = head & (dy < -0.35 + 0.3 * np.abs(dx))
        face[cap] = hexf(hair) * (0.5 + 0.9 * lam[cap])[..., None]
    if p['beard'] and r > 4:
        bd = head & (dy > 0.35) & (np.abs(dx) < 0.75)
        face[bd] = face[bd] * 0.35 + hexf(hair or '#2a1c14') * (0.35 + 0.6 * lam[bd])[..., None] * 0.65
    if r > 4.5 and not p['far']:
        dk = hexf(p['skin'][0]) * 0.5
        for s in (-1, 1):
            ex = s * 0.33
            sock = np.hypot((dx - ex) / 0.24, (dy + 0.08) / 0.15) < 1  # the socket under the brow
            face[sock] = face[sock] * 0.6 + dk * 0.4
            inner = np.clip((0.26 - (dx - ex) * s) / 0.52, 0, 1)  # brows knit: their inner ends low
            brow = (np.abs(dx - ex) < 0.26) & (np.abs(dy + 0.33 - 0.16 * inner) < 0.07 + 0.5 / r)
            face[brow] = hexf(hair or p['skin'][0]) * 0.6 + face[brow] * 0.2
            eye = (np.abs(dx - ex) < 0.13 + 0.4 / r) & (np.abs(dy + 0.06) < 0.25 / r + 0.02)
            face[eye] = hexf('#140a0a')
            if r > 6.5:  # the fire caught in it
                cy_, cx_ = int(round(y0 - 0.04 * r)), int(round(x0 + (ex + 0.06 * L[0]) * r))
                if ya <= cy_ < yb and xa <= cx_ < xb and head[cy_ - ya, cx_ - xa]:
                    face[cy_ - ya, cx_ - xa] = hexf('#ffd27a')
        # The nose: its underside and tip lit, a shade up its side away from the light.
        tip = (np.abs(dx - 0.04 * L[0]) < 0.13) & (np.abs(dy - 0.3) < 0.08 + 0.3 / r)
        face[tip] = face[tip] * 0.5 + ramp3(np.full(int(tip.sum()), 1.0), p['skin']) * 0.6
        ridge = (np.abs(dx + 0.15 * (1 if L[0] >= 0 else -1)) < 0.06 + 0.3 / r) & (dy > -0.02) & (dy < 0.28)
        face[ridge] *= 0.6
        nos = (np.abs(np.abs(dx) - 0.11) < 0.05 + 0.3 / r) & (np.abs(dy - 0.4) < 0.25 / r + 0.02)
        face[nos] *= 0.45
        if p['shout']:  # a mouth open in a shout, the teeth on top
            mo = np.hypot(dx / 0.24, (dy - 0.64) / 0.16) < 1
            face[mo] = hexf('#1c0606')
            if r > 6.5:
                teeth = mo & (dy < 0.57)
                face[teeth] = hexf('#c8b49c') * min(1, 0.4 + warm)
        else:
            mo = (np.abs(dx) < 0.25) & (np.abs(dy - 0.6) < 0.3 / r + 0.02)
            face[mo] *= 0.35
            lip = (np.abs(dx) < 0.18) & (np.abs(dy - 0.6 - 1.2 / r) < 0.3 / r + 0.02)
            face[lip] = face[lip] * 1.15 + 0.03
    patch[head] = face[head]
    every = sh | arm | head
    ring = edge(every, 1, 0) | edge(every, -1, 0) | edge(every, 0, -1)
    patch[ring & every] *= 0.5
    # The fire's rim on the edges turned to it.
    sdx = 1 if lx > 0.25 else -1 if lx < -0.25 else 0
    rim = edge(every, sdx, 1) & every
    if sdx:
        rim |= edge(every, sdx, 0) & every
    a = 0.5 * min(1.0, warm)
    patch[rim] = patch[rim] * (1 - a) + FIRE_L * 0.8 * a
    if p['kind'] == 'torch':
        at, was = ((tx, ty + 0.4 * r) for tx, ty in (torch_tip(p, pose), torch_tip(p)))
        moved_flame(c, fixed, at, was, r * 2.4, r * 1.4, rnd, glows, 0.5, 2.2 * r)


def barricade(c, f, rnd):
    """Carts, crates, a door torn off, beams and an overturned cart's wheel across the street: their
    fronts in their own shade with the fires behind them, their top edges burning bright."""
    y, x = grid(H, W)
    parts = [poly([(0, 360), (6, 320), (60, 314), (132, 320), (140, 360)]),  # sacks and planks
             poly([(120, 360), (148, 308), (300, 296), (320, 352)]),  # the cart on its side
             poly([(340, 308), (392, 308), (392, 356), (340, 356)]), poly([(372, 282), (414, 282), (414, 312), (372, 312)]),
             poly([(412, 322), (472, 322), (472, 360), (412, 360)]),
             poly([(480, 360), (500, 312), (600, 304), (624, 356)]),  # a door torn off
             poly([(636, 318), (692, 318), (692, 360), (636, 360)]), poly([(660, 290), (702, 290), (702, 320), (660, 320)]),
             poly([(712, 360), (744, 310), (864, 320), (880, 360)]),
             poly([(884, 304), (944, 304), (944, 358), (884, 358)]), poly([(930, 326), (962, 322), (962, 360), (930, 360)])]
    beams = [((160, 290), (336, 330)), ((428, 298), (532, 282)), ((600, 294), (760, 318)), ((40, 336), (180, 316)), ((860, 300), (950, 290))]
    every = np.zeros((H, W), bool)
    grain = noise(H, W, 60, rnd, 2)
    for k, part in enumerate(parts):
        ys, xs = np.nonzero(part)
        y0_, y1_, xs0, xs1 = ys.min(), ys.max(), xs.min(), xs.max()
        plank = (((y - y0_) % 9) < 1) if k not in (1, 5, 8) else (((x + y * 0.3) % 11) < 1)
        v = (y - y0_) / max(1, y1_ - y0_)
        alb = ramp(np.clip(0.55 - v * 0.35 + 0.08 * grain - plank * 0.25, 0, 1), WOOD)
        c[part] = lit(alb, f * 0.26)[part]
        if k in (2, 4, 6, 9):  # a crate's braces
            uu = (x - xs0) / max(1, xs1 - xs0)
            br = part & ((np.abs(uu - v) < 0.05) | (np.abs(uu - (1 - v)) < 0.05))
            c[br] = lit(hexf(WOOD[3]), f * 0.4)[br]
        top = edge(part, 0, -1, 2) & part
        c[top] = c[top] * 0.3 + (hexf(FIRE[3]) * np.clip(f * 0.9, 0.15, 1)[..., None])[top]
        side = edge(part, -1, 0) & part
        c[side] = c[side] * 0.6 + (hexf(FIRE[2]) * np.clip(f * 0.6, 0, 0.8)[..., None])[side]
        every |= part
    for a, b in beams:
        bm = segment(x, y, a, b, 5.0)
        vx, vy = b[0] - a[0], b[1] - a[1]
        across = ((x - a[0]) * -vy + (y - a[1]) * vx) / math.hypot(vx, vy) / 5  # -1..1 across the beam
        c[bm] = lit(ramp(np.clip(0.75 - 0.35 * across + 0.08 * grain, 0, 1), WOOD), f * 0.4)[bm]
        c[edge(bm, 0, 1) & bm] *= 0.5
        topb = edge(bm, 0, -1) & bm
        c[topb] = c[topb] * 0.4 + (hexf(FIRE[3]) * np.clip(f, 0.1, 1)[..., None])[topb] * 0.7
        every |= bm
    q = np.hypot(x - 192, y - 326)  # the cart's wheel
    wheel = ((q < 24) & (q > 18)) | ((q <= 18) & (np.abs(np.sin(np.arctan2(y - 326, x - 192) * 4)) < 0.16)) | (q < 4)
    c[wheel] = lit(ramp(np.clip(0.6 - (y - 302) / 60, 0, 1), WOOD), f * 0.45)[wheel]
    c[edge(wheel, 0, -1) & wheel] = hexf(FIRE[3]) * 0.8
    every |= wheel
    selout(c, every, 0.2)
    return every


def barrel(c, f, fixed, rnd, glows):
    """A burning barrel in front on our left: an iron drum, its hoops, flames out of its top."""
    y, x = grid(H, W)
    b = (x >= 44) & (x < 80) & (y >= 316) & (y < 358)
    u = (x - 62) / 18
    shade = np.clip(0.3 + 0.7 * np.cos(np.clip(u, -1, 1) * 1.3) + 0.25 * u, 0, 1)
    c[b] = (hexf('#4a3e48') * shade[..., None] * (AMB * 2 + FIRE_L * 0.45))[b]
    for hy in (324, 348):
        hoop = b & (np.abs(y - hy) < 1.5)
        c[hoop] = (hexf('#8a7a78') * shade[..., None] * 0.7)[hoop]
    c[b & (y < 319)] = hexf(FIRE[3])
    selout(c, b, 0.2)
    flame(c, fixed, 62, 318, 64, 34, rnd, glows, 1.2)


def rag(c, f, rnd, blown=0.0):
    """The rebels' own rag waving over them on a pole: sackcloth, torn at its end, a slash of red
    paint across it, lit from below."""
    y, x = grid(H, W)
    pole = (np.abs(x - 638 - (y - 260) * 0.03) < 1.6) & (y >= 140) & (y < 272)
    c[pole] = lit(hexf(WOOD[3]), f * 0.8)[pole]
    c[pole & (x > 638)] *= 0.6
    top, wd, hg = 146, 66, 46
    u = (636 - x) / wd
    ph = 0.3 - 2 * math.pi * blown
    wave = np.sin(u * 5.5 + ph) * 6 * u
    v = (y - top - wave) / hg
    m = (u >= 0) & (u < 1) & (v >= 0) & (v < 1 - 0.35 * u)
    m &= ~((u > 0.72) & (np.sin(v * 22) > 0.3 - (u - 0.72) * 2.5))  # its torn end
    slope = np.cos(u * 5.5 + ph)
    t = 0.35 + 0.3 * slope * (1 - u * 0.3) + 0.15 * np.clip(f - 0.3, 0, 1) + 0.06 * noise(H, W, 50, rnd, 2)
    c[m] = ramp(np.clip(t, 0, 1), RAG)[m]
    sy = y - 168 - (wave - np.sin(u * 5.5 + 0.3) * 6 * u)  # the paint goes with the cloth
    slash = m & (np.abs((x - 602) * 0.62 + sy * 0.78) < 3.2) & (np.abs((x - 602) * 0.78 - sy * 0.62) < 22)
    c[slash] = hexf(PAINT) * (0.7 + 0.5 * slope[slash])[..., None]
    selout(c, m | pole, 0.3)


def drone(c, glows):
    """The Dictator's camera drone over the roofs, its gold eye on the square."""
    y, x = grid(H, W)
    cx, cy = 806, 46
    body = np.hypot((x - cx) / 9, (y - cy) / 6) < 1
    arms = (np.abs(y - cy + 4) < 1.2) & (np.abs(x - cx) < 19)
    rot = (np.abs(y - cy + 8) < 1) & ((np.abs(x - cx - 18) < 7) | (np.abs(x - cx + 18) < 7))
    c[arms | rot] = hexf('#2a2836')
    c[body] = ramp(np.clip(0.75 - (y - cy + 6) / 12, 0, 1), ('#0a0812', '#1e1c2a', '#3a3a4c', '#8a8ca0'))[body]
    selout(c, body | arms, 0.3)
    c[cy + 2, cx - 1:cx + 2] = hexf('#ffd27a')
    c[cy + 1:cy + 4, cx] = hexf('#ffd27a')
    c[cy + 2, cx] = hexf('#fff8e0')
    glows.append((cx, cy + 2, 10, 0.25))


def bloom(c, fixed, glows):
    """The light round each fire and lit window, added over all but the banner's exact steps."""
    y, x = grid(H, W)
    g = np.zeros((H, W))
    for gx, gy, R, k, *moved in glows:
        g += k * np.exp(-((x - gx) ** 2 + (y - gy) ** 2) / R ** 2)
        for mx, my, reach in moved:  # carried there: only its near light, not a shimmer over all the crowd
            d = np.hypot(x - mx, y - my + reach * 0.3)
            by = np.exp(-((x - mx) ** 2 + (y - my) ** 2) / R ** 2) - np.exp(-((x - gx) ** 2 + (y - gy) ** 2) / R ** 2)
            g += np.where(d < reach, k * by, 0)
    c += np.where((fixed >= 0)[..., None], 0, FIRE_L * (0.35 * g)[..., None])


def briefing_uprising(act=STILL):
    """The picture; `act`: another moment of it (actors.py)."""
    rnd = random.Random(31)
    fixed = np.full((H, W), -1)
    rows = [(238, 3.0, True), (247, 3.9, True), (259, 5.2, False), (272, 7.0, False), (287, 9.4, False)]
    crowd = people(rnd, rows, (470, 570))
    poses = {(round(p['x']), round(p['y'])): p for p in crowd if p['kind'] and not p['far']}
    poses = {id(poses[at]): act.pose(who) for who, at in SHAKERS.items()}
    bobs = {id(p): act.pose(who) for who, (x0, x1) in HEADS.items() for p in crowd
            if p['row'] in (2, 3) and not p['kind'] and x0 <= p['x'] <= x1}
    lights = FIRES + BANNER_FIRES + [(*torch_tip(p), 24 + 3 * p['r'], 0.2) for p in crowd if p['kind'] == 'torch']
    f = field(lights)
    glows = []
    c = np.zeros((H, W, 3))
    sky(c, f, rnd)
    for x0, x1, top, g in ((-12, 80, 140, 44), (80, 184, 104, 0), (180, 300, 124, 52), (296, 392, 112, 0), (580, 672, 116, 0),
                           (668, 784, 96, 56), (780, 880, 128, 0), (876, 980, 88, 48)):
        house(c, f, x0, x1, top, g, rnd, glows)
    hall(c, f, rnd, glows)
    swung = act.pose('banner') / WAVES
    pole_and_banner(c, f, fixed, rnd, swung)
    smoke(c, rnd, [(240, 240, 36, 0.22), (700, 240, 40, 0.28), (880, 240, 30, 0.2)])  # over the roofs
    for bx, by, R, k in BANNER_FIRES:
        by += 4
        at = bx + round(float(sway(min(1, (by - 92) / 132), swung))), by  # it burns on the cloth, and goes with it
        moved_flame(c, fixed, at, (bx, by), 30 if k > 0.4 else 22, 16 if k > 0.4 else 12, rnd, glows, 0.6, 22)
    cobbles(c, f)
    y, x = grid(H, W)
    mass = (y >= 262) & (y < H)  # the dark mass of bodies behind the barricade
    c[mass] = lit(ramp(np.clip(0.4 + 0.2 * noise(H, W, 80, rnd, 2), 0, 1), CLOTH), f * 0.5)[mass]
    for k in range(len(rows)):
        for p in crowd:
            if p['row'] == k:
                rebel(c, fixed, p, lights, f, rnd, glows, poses.get(id(p), 0), bobs.get(id(p), 0))
        if k == 2:
            rag(c, f, rnd, act.pose('rag') / WAVES)
    far = (y < 252) & (y > 220)  # the far rows sink into the smoke (the review of 2026-12-19)
    c[far] = c[far] * 0.8 + HAZE * 0.2
    barricade(c, f, rnd)
    for fx, fy, R, k in FIRES[:4]:
        flame(c, fixed, fx, fy, int(52 * k), int(28 * k), rnd, glows, k)
    barrel(c, f, fixed, rnd, glows)
    smoke(c, rnd, [(110, 300, 26, 0.35)], front=True)
    drone(c, glows)
    bloom(c, fixed, glows)
    vig = 1 - 0.3 * ((x - W / 2) / (W / 2)) ** 2 - 0.25 * np.clip((60 - y) / 60, 0, 1)
    c *= np.where((fixed >= 0)[..., None], 1, vig[..., None])
    return Picture(finish(np.clip(c, 0, 1), fixed, keep=(FIRE[4], FIRE[5]), look=act.look))
