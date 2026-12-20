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
  behind its slits alive (the HUD Hunter's glowing eyes, 2026-12-20): a raspberry iris, a dark
  pupil and a catchlight; his locks fall on both sides in strands ringed with bone.
- One lacquered gauntlet is raised with its claw, three straight parallel blades from its knuckles
  (krigare_hd.blades); the
  other hand rests as a fist on the hide map pinned to the table (fists, not open hands).
- Two torches, one each side, light him from both flanks: warm rims down both his edges, his
  chest deep in shadow down the middle; the stone of the hall glows round each torch."""
import math
import random

import numpy as np

from .advisor_hd import H, W, blendm, dot, glow, lit_trace, noise, quantise_soft
from .dictator_hd import ramp
from .krigare_hd import EYES, MATERIALS, blades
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
    c[body] *= (1 - 0.45 * mid[body])[..., None]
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


def pauldrons(c, body, locks):
    """His layered raspberry pauldrons, one a shoulder, square on: three lames each, the top one
    over the others, lit by the torch on its side, a steel trim along each lame's edge; his locks
    fall in front of them, his raised arm passes in front of its own (the user, 2026-12-16)."""
    y, x = grid(H, W)
    arm = body & (x < 404) & (y > 150)  # the raised arm, drawn again over its pauldron
    keep = c[arm].copy()
    every = np.zeros((H, W), bool)
    for s in (-1, 1):
        cx, cy = 481 + s * 92, 196
        for k in (2, 1, 0):
            ex, ey = cx + s * k * 7, cy + k * 12
            rx, ry = 42 - k * 3, 24
            nx, ny = (x - ex) / rx, (y - ey) / ry
            d = nx ** 2 + ny ** 2
            lame = (d < 1) & (ny < 0.55 + 0.25 * s * nx) & (s * (x - 481) > 56)
            nz = np.sqrt(np.clip(1 - d, 0, 1))
            n = np.stack([nx, ny, nz], -1)
            L = np.array([s * 0.7, -0.6, 0.45])
            L /= np.linalg.norm(L)
            diff = np.clip(n @ L, 0, 1)
            spec = np.clip(n @ (L + np.array([0, 0, 1.0])) / np.linalg.norm(L + np.array([0, 0, 1.0])), 0, 1) ** 18
            shade = 0.18 + 0.7 * diff - 0.15 * k
            col = ramp(shade, ('#1a020a', '#6a0a28', '#b8143c', '#ff2f6e', '#ff8aa4'))
            col += FIRE * (0.6 * spec)[..., None]
            lame &= ~locks
            c[lame] = col[lame]
            trim = lame & (np.abs(ny - 0.55 - 0.25 * s * nx) < 1.6 / ry)
            c[trim] = ramp(0.35 + 0.5 * diff, ('#16161e', '#7c7e8c', '#e4e6f0'))[trim]
            selout(c, lame, 0.3)
            every |= lame
    c[arm] = keep
    shade = every & ~arm & (np.roll(arm, -2, 1) | np.roll(arm, -3, 1))  # the arm's shadow on the plate beside it
    c[shade] *= 0.45
    return every


def eyes(c):
    """His eyes behind the mask's slits, alive: each a dark socket, the raspberry iris glowing
    from within, a dark pupil, a catchlight from the torch on its side."""
    for s, (ex, ey) in ((-1, (FX + 190, FY + 74)), (1, (FX + 219, FY + 74))):
        y, x = grid(H, W)
        sock = np.hypot((x - ex) / 9, (y - ey) / 3.6) < 1
        c[sock] = c[sock] * 0.25
        iris = np.hypot((x - ex) / 3.6, (y - ey) / 2.6) < 1
        c[iris] = ramp(0.75 - (y - ey + 2) / 6, ('#5a0a24', '#c41e50', '#ff4a64', '#ffb0c0'))[iris]
        c[(np.abs(x - ex) < 0.8) & (np.abs(y - ey) < 1.8)] = hexf('#1a0008')
        dot(c, ex + s * 2, ey - 1, '#fff4f0')
        glow(c, ex, ey, 6, np.array([1.0, 0.25, 0.4]), 0.25)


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
    body |= pauldrons(c, body, lk)
    body = held_fist(c, body, back)
    eyes(c)
    scratches(c)
    selout(c, body, 0.3)
    # The raised fist: the top of his raised arm; the blades, then the gauntlet over their roots.
    ys, xs = np.nonzero(body[:, :FX + 120])
    top = ys.min()
    fist = (xs[ys <= top + 12].mean(), top + 14)
    along = (0.0, -1.0)
    blades(c, (fist[0], fist[1] + 2), along, length=100, gap=9)
    for k in (-1, 0, 1):  # the blades' housing on the knuckles: a steel block each
        bx = fist[0] + k * 9
        dot(c, bx - 1, fist[1] + 3, '#e4e6f0')
        dot(c, bx, fist[1] + 3, '#7c7e8c')
        dot(c, bx + 1, fist[1] + 3, '#16161e')
    return Picture(quantise_soft(np.clip(c, 0, 1), body & (np.abs(np.arange(W) - 480) < 60)[None, :] & (np.arange(H) < FY + 130)[:, None],
                                 keep=EYES + RASP[1:] + BONE[2:] + ('#b8400c', '#f08a1c', '#ffd060', '#fff4f0', '#2a2a34', '#4a4c58', '#6c6e7c', '#9a9caa', '#c8cad6')))
