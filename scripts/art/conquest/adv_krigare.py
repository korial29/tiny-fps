"""The Krigare advisor, realistic, at 960 x 360 (Claude on the user's delegation, 2026-12-20: the
advisors redrawn like the intros; advisor_hd.py): the war band's old chief seen square on, seated
behind the stone war table of his hall (the user, 2026-12-16: frontal and symmetrical, drawn anew
after three rejected 3/4 versions). The composition of the 480 x 180 portrait, coordinates doubled.

- The body is traced at full size from the game's hunter posed by the shots harness (`npm run
  shots -- --target hunter --scene wartable`, cut out in conquest-art/hunter_wartable): arms on the
  real skeleton, square to the camera (the user, 2026-12-16, after the freehand body read
  dislocated). Its materials are the Krigare intro's (krigare_hd.py): raspberry lacquer that
  shines, a steel mask, netted hide, dark cloth.
- His face is the mask, the band's own: a steel dome with its sheen and old scratches, the eyes
  behind its slits dark and deep (the user, 2026-12-20: "supprimer les yeux rouges du hunter",
  replacing the glowing raspberry irises of the same day); his locks fall on both sides in strands ringed with bone.
- One lacquered gauntlet is raised with its claw, three straight parallel blades from its knuckles
  (krigare_hd.blades); the
  other hand rests as a fist on the hide map pinned to the table (fists, not open hands).
- Two torches, one each side, light him from both flanks: warm rims down both his edges, his
  chest deep in shadow down the middle; the stone of the hall glows round each torch."""
import math
import random

import numpy as np

from .advisor_hd import H, W, blendm, dot, glow, lit_trace, noise, quantise_soft
from .brief_kit import THEIRS
from .dictator_hd import ramp
from .krigare_hd import EYES, LACQUER_KEEP, MATERIALS, blades
from .realism import Picture, blur, edge, grid, hexf, selout

EDGE = 284  # the table's far edge
TORCHES = ((100, 80), (860, 80))
FX, FY, FH = 276, 42, 330  # where the capture sits, and its height
FIRE = np.array([1.0, 0.62, 0.28])
WALL = ('#050306', '#0b070a', '#150d0e', '#22161a', '#34221e', '#4e3226')
SLAB = ('#0a0608', '#181012', '#261a1a', '#382822', '#4e3a2e', '#6a5040')
HIDE = ('#1a0f08', '#3a2616', '#5e4024', '#8a6a3e', '#b8935c', '#dcc08a')
RASP = ('#2a040f', '#6a0a28', '#b8143c', '#ff2f6e', '#ff8aa4')
BONE = ('#2a2218', '#6a5c48', '#b8a888', '#ece2cc')
LOCK = ('#0a0808', '#1c1612', '#2e241c', '#463628', '#6a5440', '#94806a')


def torch_light(x, y):
    """How much of the two torches reaches (x, y): 0 to about 1."""
    return sum(np.exp(-np.hypot(x - tx, (y - ty) * 1.2) / 150) for tx, ty in TORCHES)


def hall():
    """Dark stone walls in courses, a lintel, two torches on brackets with their light on the
    stone, two hide banners between them and the chief, dim so they keep behind him."""
    y, x = grid(H, W)
    lit = torch_light(x, y)
    n = noise(H, W, 2, 5) * 0.5 + noise(H, W, 3, 2) * 0.25
    c = ramp(0.12 + 0.7 * lit + 0.06 * n, WALL)
    row = (y - 20) // 26
    off = np.where(row % 2 == 0, 0, 34)
    joint_h = ((y - 20) % 26) < 2
    joint_v = ((x + off) % 68) < 2
    c[joint_h | joint_v] *= 0.45
    lip = ((y - 20) % 26 == 2)  # each course's lower lip, lit near a torch
    c[lip] += (np.array([0.4, 0.22, 0.12]) * np.clip(lit - 0.25, 0, 1)[..., None])[lip]
    lintel = y < 16
    c[lintel] = ramp(0.35 - y / 40 + 0.05 * n, SLAB)[lintel]
    c[y == 16] = hexf('#050305')
    for k, (tx, ty) in enumerate(TORCHES):
        s = 1 if k == 0 else -1
        bracket = (np.abs(x - tx) < 3) & (y > ty + 18) & (y < ty + 66)
        c[bracket] = ramp(0.3 + s * (x - tx) / 12, ('#0a0606', '#2a1a14', '#5a3a2a'))[bracket]
        c[(np.abs(x - tx) < 12) & (np.abs(y - ty - 66) < 2)] = hexf('#1a100c')
        cage = (np.abs(x - tx) < 12 - (y - ty) * 0.18) & (y >= ty) & (y < ty + 20)
        c[cage] = hexf('#1a1010')
        c[cage & (((x - tx + 12) % 8) < 2)] = hexf('#5a3a2e')
        # The flame: tongues licking up, white-gold at its root, its tip leaning to the middle.
        fy = (ty + 2 - y) / 46
        lean = s * fy ** 2 * 7
        width = 13 * np.clip(1 - fy, 0, 1) ** 0.55 * np.clip(fy * 4 + 0.6, 0, 1) * (0.8 + 0.2 * np.sin(fy * 11 + 1))
        width = width * (1 - 0.35 * (np.sin(fy * 17) > 0.6) * (fy > 0.45))  # its tongues
        flame = (fy > -0.12) & (fy < 1) & (np.abs(x - tx - lean) < width)
        heat = np.clip(1.15 - fy * 0.95 - np.abs(x - tx - lean) / 16, 0, 1)
        fc = ramp(heat, ('#5a1a08', '#b8400c', '#f08a1c', '#ffd060', '#fff4c0'))
        c[flame] = fc[flame]
        glow(c, tx, ty - 10, 34, FIRE, 0.4)
    for bx in (212, 746):  # the banners: a hide on a bone rod, cut in two tails, the band's claw marks
        rod = (np.abs(y - 30) < 3) & (np.abs(x - bx) < 60)
        c[rod] = ramp(0.7 - (y - 27) / 8, BONE)[rod]
        for ex in (bx - 60, bx + 60):
            c[np.hypot(x - ex, y - 30) < 5] = hexf(BONE[3])
        u = (x - bx) / 48
        hide = (np.abs(u) < 1) & (y > 33) & (y < 200 - 24 * (1 - np.abs(u)))
        folds = 0.07 * np.sin(u * 7 + 1)
        hs = 0.3 - np.abs(u) * 0.12 - (y - 33) / 600 + folds + 0.04 * n + 0.15 * torch_light(x, y)
        c[hide] = ramp(hs, HIDE[:5])[hide]
        spots = hide & (noise(H, W, 7, 3) > 0.55)
        c[spots] *= 0.7
        for k in range(3):
            x0 = bx - 18 + k * 14
            mark = hide & (np.abs(x - (x0 + 6 - (y - 56) * 0.14)) < 2.6 - (y - 56) / 40) & (y > 56) & (y < 112)
            c[mark] = c[mark] * 0.3 + hexf(RASP[1]) * 0.7
        ring = hide & (np.abs(np.hypot(x - bx, y - 140) - 15) < 3.5)
        c[ring] = c[ring] * 0.3 + hexf(RASP[1]) * 0.7
        selout(c, hide, 0.3)
    return c


def table(c):
    """The stone slab, the hide map pinned on it with the conquest's lands in raspberry lines,
    trophies at its ends."""
    y, x = grid(H, W)
    n = noise(H, W, 31, 4) * 0.5 + noise(H, W, 32, 1) * 0.2
    top = (y >= EDGE) & (y < 328)
    c[top] = ramp(0.4 - np.abs(x - 480) / 1400 + (y - EDGE) / 160 + 0.08 * n + 0.15 * torch_light(x, y - 160), SLAB)[top]
    c[y == EDGE] = hexf(SLAB[5])
    c[y == EDGE - 1] = hexf('#050305')
    front = y >= 330
    c[front] = ramp(0.22 - (y - 330) / 90 + 0.06 * n, SLAB)[front]
    c[(y == 328) | (y == 329)] = hexf(SLAB[4])
    for k in range(10):  # chisel marks on its face
        cx = 28 + k * 100
        cm = front & (np.abs((x - cx) - (y - 336) * 0.8) < 1) & (y < 348)
        c[cm] = hexf(SLAB[0])
    # The map: a hide pinned on the top, seen in front.
    t = (y - 288) / 36
    left, right = 312 - 32 * t, 648 + 32 * t
    sheet = (t >= 0) & (t <= 1) & (x >= left) & (x <= right)
    hs = 0.5 - np.abs(x - 480) / 700 + t * 0.15 + 0.06 * n
    c[sheet] = ramp(hs, HIDE[1:])[sheet]
    selout(c, sheet, 0.35)
    for px_, py_ in ((314, 289), (646, 289), (282, 323), (678, 323)):  # bone pegs at its corners
        c[np.hypot(x - px_, y - py_) < 2.5] = hexf(BONE[3])
    u = (x - left) / np.maximum(right - left, 1)
    land = sheet & (np.abs(t - 0.5) < 0.34 * (0.7 + 0.3 * np.sin(u * math.pi)) * (0.85 + 0.2 * np.sin(u * 11 + 1)))
    held = land & (u > 0.5) & (u < 0.7)
    c[held & ((x + y) % 3 == 0)] = hexf(RASP[2])
    coast = land & ~(np.roll(land, 1, 0) & np.roll(land, -1, 0) & np.roll(land, 1, 1) & np.roll(land, -1, 1))
    c[coast] = hexf(RASP[3])
    for bu in (0.3, 0.5, 0.7, 0.86):
        bl = land & (np.abs(u - bu - 0.02 * np.sin(t * 7)) < 0.0024)
        c[bl] = hexf(RASP[2])
    for sx, sy, beast in ((180, 262, False), (214, 266, False), (742, 252, True)):
        skull(c, sx, sy, beast)


def skull(c, sx, sy, beast):
    """A trophy on the slab: a man's skull or a horned beast's, bone lit from the nearer torch,
    deep sockets; its shadow on the stone."""
    y, x = grid(H, W)
    r = 12 if not beast else 13
    cran = np.hypot((x - sx) / r, (y - sy) / (r * 0.9)) < 1
    jaw = (np.abs(x - sx) < r * 0.62 - (y - sy - r * 0.6) * 0.3) & (y >= sy + r * 0.5) & (y < sy + r * 1.35)
    m = cran | jaw
    if beast:
        for s in (-1, 1):
            t = np.clip((s * (x - sx) - r * 0.6) / 22, 0, 1)
            horn = (s * (x - sx) > r * 0.5) & (np.abs(y - (sy - 4 - 20 * t ** 1.5 + 6 * t)) < 4.2 * (1 - t) + 0.8) & (t < 1)
            m |= horn
    side = np.sign(sx - 480)
    s = 0.75 - side * (x - sx) / (3 * r) - (y - sy) / (4 * r)
    sh = np.zeros((H, W))
    sh[m] = 1
    sh = np.roll(np.roll(blur(sh, 3), 6, 0), int(-side * 8), 1)
    c *= (1 - 0.55 * np.clip(sh, 0, 1) * (y > sy))[..., None]
    c[m] = ramp(s, BONE)[m]
    for e in (-1, 1):
        sock = np.hypot((x - sx - e * r * 0.38) / (r * 0.27), (y - sy - r * 0.15) / (r * 0.3)) < 1
        c[sock] = hexf('#0a0606')
    nose = (np.abs(x - sx) < 2.5 - (sy + r * 0.62 - y) * 0.4) & (y > sy + r * 0.35) & (y < sy + r * 0.65)
    c[nose] = hexf('#0a0606')
    teeth = jaw & (np.abs(y - sy - r * 1.05) < 1.2) & ((x % 3) == 0)
    c[teeth] = hexf('#1a1410')
    selout(c, m, 0.3)


# The intro's materials (krigare_hd.py); his locks their own, dark and greying.
OWN = dict(MATERIALS, locks=(('#0a0808', '#3a2e24', '#94806a'), 1.9, 2.0), mask=(('#121218', '#6c6e7c', '#e8eaf4'), 1.25, 0.78))


# The capture's white plates, outlined on it (its pixels at 330 high): the raised forearm's bracer,
# the other forearm's over the table. The plate behind his left shoulder (BACK) is left in shade,
# behind the painted pauldron.
PLATES = (((26, 108), (64, 110), (54, 206), (0, 208), (2, 170)),
          ((20, 50), (76, 50), (74, 112), (22, 112)),  # the raised fist: his lacquered gauntlet
          ((276, 246), (336, 250), (338, 286), (282, 284)))

BACK = ((268, 92), (300, 98), (304, 172), (274, 168))


def plates_of(shape, polys=PLATES):
    from PIL import Image, ImageDraw
    im = Image.new('L', (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(im)
    for poly_ in polys:
        d.polygon(poly_, fill=255)
    return np.asarray(im) > 0


def chief_kinds(rgbf, luma, u, v):
    """How the wartable capture splits into materials: the helmet in its box steel (mask), its
    locks either side of it, the white plates raspberry lacquer, the olive net hide, the darkest
    cloth; the blue-grey shoulder steel."""
    r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
    cx = (u - 0.6) * 341 / 330  # across from the head's middle, in heights
    kind = np.full(luma.shape, 'hide', dtype=object)
    kind[(b > r + 0.03) & (luma > 0.2)] = 'steel'  # the grey plates at his shoulders and belt
    kind[plates_of(luma.shape)] = 'lacquer'
    kind[plates_of(luma.shape, (BACK,))] = 'cloth'
    kind[luma < 0.1] = 'cloth'
    head = (np.abs(cx) < 0.15) & (v < 0.4)
    kind[head & (luma > 0.08)] = 'mask'
    lock = (np.abs(cx) > 0.12) & (np.abs(cx) < 0.25) & (v > 0.18) & (v < 0.72) & (r > b * 1.1) & (luma < 0.42)
    kind[lock] = 'locks'
    return kind


def chief(c, cover):
    """The hunter's capture as the chief, square on: lacquer, the steel mask, the netted hide, the
    dark cloth; the table hides his belly but for the forearm laid on it. Both torches rim him."""
    body = lit_trace(c, cover, 'conquest-art/hunter_wartable', FX, FY, FH, chief_kinds, OWN, (480, 100), FIRE, FIRE,
                     rim=0.0, cool=0.0, front=0.92, falloff=400, smooth=0.3,
                     clip=lambda X, Y: (Y < EDGE) | ((X > FX + 168) & (Y < 318)))
    y, x = grid(H, W)
    # Down the middle, away from both torches: deep shadow; his flanks lit.
    mid = np.exp(-((x - 480) / 70) ** 2) * np.clip((y - 150) / 80, 0, 1)
    c[body] *= (1 - 0.22 * mid[body])[..., None]
    for s in (-1, 1):
        for reach, k in ((1, 0.65), (2, 0.35), (3, 0.15)):
            rim = edge(body, s, 0, reach) & ~edge(body, s, 0, reach - 1) if reach > 1 else edge(body, s, 0, 1)
            near = np.clip(torch_light(x, y) * 1.4, 0, 1)
            blendm(c, rim, FIRE, (k * near)[rim])
    from .realism import figure, place
    rgbf, luma, m = figure('conquest-art/hunter_wartable', FH)
    v, u = grid(*m.shape)
    kind = chief_kinds(rgbf, luma, u / m.shape[1], v / m.shape[0])
    return body, place(m & (kind == 'locks'), FX, FY, H, W)


# The rival's ramp (brief_kit.THEIRS, the Krigare's raspberry), a deep shade under it: the armour's
# lacquer, matte, its plates' bevels and scratches drawn, no blown-out gloss (the user's review of the
# first pass, 2026-12-20: the pads read as boxing gloves).
PLATE = ('#2a040f',) + tuple(THEIRS)


def plate(c, m, light, base, rnd, seams=(), across=None, scratches=6):
    """A lacquered armour plate over mask m: a matte face (`base` 0..1 along PLATE, `across` a
    gentle curve across it), its bevel lit on the edges facing `light` (dx, dy), dark on the others,
    `seams` (masks) where one plate laps the next: a dark line, a lit lip under it; a few scratches."""
    if not m.any():
        return
    y, x = grid(H, W)
    s = np.full((H, W), float(base)) if np.isscalar(base) else base
    if across is not None:
        s = s + across
    col = ramp(np.clip(s, 0.05, 0.62), PLATE)
    c[m] = col[m]
    lx, ly = light
    for reach, k in ((1, 0.75), (2, 0.4)):
        lit = edge(m, int(np.sign(lx)), 0, reach) | edge(m, 0, int(np.sign(ly)), reach)
        dark = edge(m, -int(np.sign(lx)), 0, reach) | edge(m, 0, -int(np.sign(ly)), reach)
        blendm(c, m & lit & ~dark, PLATE[4], k * 0.8)
        blendm(c, m & dark & ~lit, PLATE[0], k * 0.8)
    for sm in seams:
        line = m & sm
        c[line] = hexf(PLATE[0])
        lip = m & np.roll(sm, 1, 0) & ~sm
        blendm(c, lip, PLATE[4], 0.6)
    ys, xs = np.nonzero(m)
    for _ in range(scratches):
        k = rnd.randrange(len(ys))
        ax, ay = xs[k], ys[k]
        ang = rnd.uniform(-0.6, 0.6) + (math.pi / 4 if rnd.random() < 0.5 else -math.pi / 4)
        for j in range(rnd.randint(4, 9)):
            qx, qy = int(round(ax + math.cos(ang) * j)), int(round(ay + math.sin(ang) * j))
            if 0 <= qy < H and 0 <= qx < W and m[qy, qx]:
                c[qy, qx] = c[qy, qx] * 0.4 + hexf(PLATE[3]) * 0.6
                if qy + 1 < H and m[qy + 1, qx]:
                    c[qy + 1, qx] *= 0.6


def pauldrons(c, body, locks):
    """His layered raspberry pauldrons, one a shoulder, square on: three lames each, the top one
    over the others, lit by the torch on its side, a steel trim along each lame's edge; his locks
    fall in front of them, his raised arm passes in front of its own (the user, 2026-12-16)."""
    y, x = grid(H, W)
    arm = body & (x < 404) & (y > 150)  # the raised arm, drawn again over its pauldron
    keep = c[arm].copy()
    every = np.zeros((H, W), bool)
    rnd = random.Random(41)
    for s in (-1, 1):
        cx, cy = 481 + s * 92, 196
        for k in (2, 1, 0):  # the lowest lame first, each laid under the one above
            ex, ey = cx + s * k * 7, cy + k * 12
            rx, ry = 42 - k * 3, 24
            nx, ny = (x - ex) / rx, (y - ey) / ry
            d = nx ** 2 + ny ** 2
            lame = (d < 1) & (ny < 0.55 + 0.25 * s * nx) & (s * (x - 481) > 56) & ~locks
            # A plate, not a ball: flat across its face, rolling over only near its rim; lit from
            # the torch on its side and from above.
            roll = np.clip((np.sqrt(np.clip(d, 0, 1)) - 0.6) / 0.4, 0, 1)
            face = 0.34 + 0.1 * s * nx * (1 - roll) - 0.14 * ny - 0.07 * k - 0.18 * roll * (ny > -0.2)
            plate(c, lame, (s, -1), face, rnd, scratches=5)
            trim = lame & (np.abs(ny - 0.55 - 0.25 * s * nx) < 1.6 / ry)
            c[trim] = ramp(0.45 - 0.2 * ny[trim] + 0 * x[trim], ('#16161e', '#7c7e8c', '#c8cad6'))
            for r_ in (0.3, 0.75):  # rivets along the lame
                (qx, qy) = (ex + s * r_ * rx * 0.8, ey + (0.55 + 0.25 * r_ * 0.8) * ry - 4)
                if 0 <= int(qy) < H and lame[int(qy), int(qx)]:
                    dot(c, qx, qy, '#c8cad6')
                    dot(c, qx + 1, qy + 1, '#16161e')
            selout(c, lame, 0.3)
            every |= lame
    c[arm] = keep
    shade = every & ~arm & (np.roll(arm, -2, 1) | np.roll(arm, -3, 1))  # the arm's shadow on the plate beside it
    c[shade] *= 0.45
    return every


def on_canvas(poly_):
    """A polygon of the capture (its pixels at FH high) as a mask on the canvas."""
    from .realism import figure, place
    _, _, m = figure('conquest-art/hunter_wartable', FH)
    return place(plates_of(m.shape, (poly_,)), FX, FY, H, W)


def arms(c, body):
    """His forearms' armour drawn as plates over the capture's smooth bracers: the raised one in
    three lapped segments down to the elbow, the gauntlet on the raised fist (a plated back of the
    hand, a row of steel knuckle caps the blades leave from, the curled fingers over them); the
    other bracer over the table in two. Returns the raised fist's knuckles' row (its top)."""
    rnd = random.Random(43)
    y, x = grid(H, W)
    fore = body & on_canvas(PLATES[0])
    fist = body & on_canvas(PLATES[1]) & ~fore
    ys, xs = np.nonzero(fore)
    y0, y1 = ys.min(), ys.max()
    seams = [fore & (np.abs(y - (y0 + (y1 - y0) * f) - (x - 320) * 0.25) < 0.8) for f in (0.33, 0.66)]
    left = np.array([np.nonzero(fore[r])[0].min() if fore[r].any() else W for r in range(H)])[:, None]
    right = np.array([np.nonzero(fore[r])[0].max() if fore[r].any() else 0 for r in range(H)])[:, None]
    u = np.clip((x - left) / np.maximum(right - left, 1), 0, 1)
    plate(c, fore, (-1, -1), 0.36 - 0.1 * (y - y0) / max(1, y1 - y0), rnd, seams, across=0.12 * np.sin(u * math.pi) - 0.1 * u)
    # The gauntlet: the back of the hand a plate, a steel cap on each knuckle along its top, the
    # fingers curled over them in dark lacquer, a cuff seam at the wrist.
    fy = np.nonzero(fist.any(1))[0]
    top, bot = fy.min(), fy.max()
    fx = np.nonzero(fist.any(0))[0]
    l_, r_ = fx.min(), fx.max()
    back = fist & (y > top + 15)
    plate(c, back, (-1, -1), 0.4 - 0.12 * (y - top) / max(1, bot - top), rnd, [fist & (np.abs(y - bot + 8) < 0.8)], scratches=3)
    fingers = fist & (y <= top + 15)
    fu = (x - l_) / max(1, r_ - l_) * 4
    f = fu - np.floor(fu)
    fs = 0.2 + 0.2 * np.sin(np.clip(f, 0, 1) * math.pi) - 0.08 * ((y - top) > 7)
    c[fingers] = ramp(fs, PLATE)[fingers]
    c[fingers & (f < 0.12)] = hexf(PLATE[0])
    for k in range(4):  # the knuckle caps
        kx = l_ + (k + 0.5) * (r_ - l_) / 4
        cap = fist & (np.hypot((x - kx) / 5.5, (y - top - 15) / 3.4) < 1)
        c[cap] = ramp(0.7 - (y - top - 12) / 8 - (x - kx) / 14, ('#16161e', '#7c7e8c', '#e4e6f0'))[cap]
    selout(c, fist | fore, 0.3)
    # The bracer over the table, in two plates.
    low = body & on_canvas(PLATES[2])
    if low.any():
        lx = np.nonzero(low.any(0))[0]
        plate(c, low, (-1, -1), 0.34, rnd, [low & (np.abs(x - (lx.min() + lx.max()) / 2) < 0.8)], scratches=3)
    return (l_ + r_) / 2, top + 13


def chest(c):
    """His chest under the locks: a steel plate over the breastbone, its edges bevelled, the net
    round it; the necklace of teeth hung over it, a raspberry stone at its middle."""
    rnd = random.Random(47)
    y, x = grid(H, W)
    t = (y - 210) / 60
    half = 26 - 10 * t
    breast = (t >= 0) & (t <= 1) & (np.abs(x - 482) < half)
    sh = ramp(0.42 - 0.25 * t + 0.08 * (482 - x) / 26 + 0 * y, ('#0a0a10', '#3a3c48', '#7c7e8c', '#c8cad6'))
    c[breast] = sh[breast]
    blendm(c, breast & ~np.roll(breast, 1, 0), '#c8cad6', 0.7)
    blendm(c, breast & ~np.roll(breast, -1, 1), '#c8cad6', 0.4)
    blendm(c, breast & ~np.roll(breast, 1, 1), '#0a0a10', 0.6)
    ridge = breast & (np.abs(x - 482) < 1)
    blendm(c, ridge, '#0a0a10', 0.5)
    for _ in range(4):
        ax, ay, ln = rnd.uniform(464, 500), rnd.uniform(220, 258), rnd.randint(4, 8)
        for j in range(ln):
            qx, qy = int(ax + j), int(ay + j * 0.6)
            if breast[qy, qx]:
                c[qy, qx] = c[qy, qx] * 0.5 + 0.35
    selout(c, breast, 0.3)
    # The necklace: a cord dipping under the mask, a fang every few pixels, the stone at its middle.
    cord = lambda xx: 190 + 14 * (1 - ((xx - 482) / 40) ** 2)
    for xx in range(443, 522):
        dot(c, xx, cord(xx), '#1a1008')
    for k, xx in enumerate(range(447, 520, 6)):
        if abs(xx - 482) < 5:
            continue
        cy = cord(xx)
        ln = 14 - abs(xx - 482) / 7
        lean = (xx - 482) / 60
        for j in range(int(ln)):
            w = 1.6 * (1 - j / ln)
            for dx in np.arange(-w, w + 0.01, 1):
                col = BONE[3] if dx < 0 else BONE[2]
                if j > ln * 0.7:
                    col = BONE[2]
                dot(c, xx + dx + lean * j, cy + 1 + j, col)
        dot(c, xx + 1, cy + 1, BONE[1])
    sx, sy = 482, cord(482) + 6
    stone = np.hypot(x - sx, y - sy) < 5
    c[stone] = hexf('#c8902c')
    c[np.hypot(x - sx, y - sy) < 3.6] = ramp(0.7 - (y - sy + 3) / 8 + 0 * x, ('#2a040f', '#a8143e', '#ff7fa2'))[np.hypot(x - sx, y - sy) < 3.6]
    dot(c, sx - 1, sy - 2, '#ffd0de')


def eyes(c):
    """The eye slits in his steel mask, dark and deep, no longer red and glowing (the user,
    2026-12-20: "supprimer les yeux rouges du hunter"): the socket's shade round each, the slit's
    depth black, the steel lip under it catching a faint edge of light, at most a dim speck of the
    torch on its side."""
    y, x = grid(H, W)
    for s, (ex, ey) in ((-1, (FX + 190, FY + 74)), (1, (FX + 219, FY + 74))):
        sock = np.hypot((x - ex) / 9, (y - ey) / 3.6) < 1
        c[sock] = c[sock] * 0.3
        slit = np.hypot((x - ex) / 6.5, (y - ey) / 1.6) < 1
        c[slit] = hexf('#050306')
        rim = (np.hypot((x - ex) / 7.5, (y - ey - 1.6) / 1.6) < 1) & ~slit & (y > ey)
        c[rim] = c[rim] * 0.4 + hexf('#6c6e7c') * 0.6
        dot(c, ex + s * 3, ey, '#2a2a34', 0.8)  # the torch's dim speck deep in the slit


def locks(c, body):
    """His locks over the capture's: each a strand of hair rolled tight, lit along its crown by the
    torch on its side, its roots dark, rings of bone round them; going grey, an old chief."""
    y, x = grid(H, W)
    lum = c @ np.array([0.3, 0.59, 0.11])
    dread = body & (np.abs(x - 480) > 46) & (np.abs(x - 480) < 112) & (y > FY + 60) & (y < FY + 210)
    r_, g_, b_ = c[..., 0], c[..., 1], c[..., 2]
    dread &= (r_ > b_ * 1.25) & (lum < 0.5) & ~((r_ > 0.5) & (g_ < 0.2))
    across = np.sin((x - 480) * 0.55) * 0.5 + 0.5
    s = 0.12 + 0.5 * across * np.clip(lum * 2.2, 0, 1) + 0.08 * np.sin(y * 0.9)
    col = ramp(s, LOCK)
    c[dread] = col[dread]
    for k, yy in enumerate((FY + 96, FY + 132, FY + 168)):
        ring = dread & (np.abs(y - yy - (np.abs(x - 480) - 70) * 0.12) < 2)
        c[ring] = ramp(0.8 - (k % 2) * 0.2 + 0 * x, BONE)[ring]


def scratches(c):
    """An old chief's mask: long scratches across the dome and a notch at the brow, on one side."""
    for (ax, ay), (bx, by) in (((FX + 214, FY + 20), (FX + 232, FY + 38)), ((FX + 206, FY + 32), (FX + 216, FY + 46)),
                               ((FX + 176, FY + 40), (FX + 184, FY + 54))):
        n = 40
        for k in range(n + 1):
            t = k / n
            sx, sy = ax + (bx - ax) * t, ay + (by - ay) * t
            dot(c, sx, sy, '#16161e', 0.7)
            dot(c, sx, sy + 1, '#e4e6f0', 0.5)


def held_fist(c, body, back):
    """His left hand on the map, the capture's open claw closed into a fist: the four curled
    fingers stacked on the hide, their knuckles lit by the torch on that side, the thumb over the
    index; under the netted bracer."""
    y, x = grid(H, W)
    hand = body & (x > FX + 168) & (x < FX + 282) & (y > FY + 226) & (y < 334)
    hand &= ~(((c[..., 0] > c[..., 1] * 1.8) & (x > FX + 250)) | (x > FX + 276))  # the bracer's raspberry lacquer stays
    c[hand] = back[hand]
    body &= ~hand
    fx0, fy0, fw, fh = FX + 226, FY + 246, 52, 40  # the fist's box: knuckles to us, on the map
    u = (x - fx0) / fw
    v = (y - fy0) / fh
    finger = np.floor(u * 4)
    fu = u * 4 - finger
    crown = 0.1 * (1 - np.sin(np.clip(fu, 0, 1) * math.pi) ** 0.5)  # each knuckle's round top
    fist = (u >= 0) & (u <= 1) & (v >= crown) & (v <= 1) & ~(((u < 0.06) | (u > 0.94)) & (v > 0.85))
    s = 0.22 + 0.35 * np.sin(np.clip(fu, 0, 1) * math.pi) ** 0.6 + 0.25 * np.exp(-((v - 0.3) / 0.16) ** 2) - 0.25 * v
    s = s + 0.12 + 0.15 * (u < 0.3)  # the torch on our left
    s = np.where((fu < 0.1) & (v > 0.28), 0.04, s)
    s = np.where(np.abs(v - 0.62) < 0.03, s - 0.15, s)  # the fingers' middle joints
    col = ramp(s, HIDE)
    thumb = fist & (np.abs(v - 0.8) < 0.13) & (u < 0.62)
    col[thumb] = ramp(s[thumb] + 0.15, HIDE)
    c[fist] = col[fist]
    # Claw-tipped: a dark nail at each finger's curl.
    for k in range(4):
        nx_ = fx0 + (k + 0.5) * fw / 4
        dot(c, nx_, fy0 + fh * 0.7, '#1a120c')
        dot(c, nx_, fy0 + fh * 0.7 + 1, '#ece2cc', 0.6)
    sh = np.zeros((H, W))
    sh[fist] = 1
    sh = np.roll(blur(sh, 3), 5, 0)
    c *= (1 - 0.5 * np.clip(sh, 0, 1) * ~fist)[..., None]
    selout(c, fist, 0.3)
    return body | fist


def advisor_krigare():
    c = hall()
    table(c)
    back = c.copy()
    cover = np.zeros((H, W), bool)
    body, lk = chief(c, cover)
    hair = c[lk].copy()
    chest(c)
    c[lk] = hair  # his locks hang in front of the plate and the teeth
    body |= pauldrons(c, body, lk)
    knuckles = arms(c, body)
    body = held_fist(c, body, back)
    eyes(c)
    scratches(c)
    selout(c, body, 0.3)
    # The claw: three blades out of the knuckle caps, the gauntlet under them left to be seen.
    blades(c, (knuckles[0], knuckles[1] - 8), (0.0, -1.0), length=100, gap=9)
    return Picture(quantise_soft(np.clip(c, 0, 1), body & (np.abs(np.arange(W) - 480) < 60)[None, :] & (np.arange(H) < FY + 130)[:, None],
                                 keep=EYES + LACQUER_KEEP + RASP[1:] + PLATE + BONE[2:] + ('#b8400c', '#f08a1c', '#ffd060', '#fff4f0', '#2a2a34', '#4a4c58', '#6c6e7c', '#9a9caa', '#c8cad6')))
