"""The Terrans at home (the user, 2026-12-28: "Montre les terrans ... sur leur planete avant la téléportation"): the
picture just before the intro. Dusk on a military quay of Terra Nova, the ocean world of city-states and orbital
yards (demo/conquest/origins/data.ts); a dropship waits, its ramp down. Three marines of the intro, a moment
too early: one looks back at the city, one is ready to board, and round the boots of the third a thin ring of
gold draws itself on the ground."""
import numpy as np

from .home_light import EYE, H, W, clouds, fallen, fbm, floor, globe, ground, mix, motes, omen, scale, settle, sky, stand, stars, step
from .home_yard import LAMP, city, crane, orbit, sea, warship
from .realism import edge, grid, hexf, paste, place, selout
from .solid import Lamp, down, shade, unit, view

BODIES = 'conquest-art/home-2026-12-28/'  # pose/dump.mjs home, pose/ship.mjs
COBALT = np.array([0.026, 0.060, 0.38])  # the intro's uniform, as light
ROSE = np.array([1.0, 0.66, 0.66])  # the last of the sun, behind the city: rose, never the omen's gold
DUSK = np.array([1.0, 0.72, 0.62])  # the same on a man: rosier, his skin turned to wax
AIR = ((0.24, 0.29, 0.50), (0.05, 0.06, 0.12))
SHIP = (768, 20.5, 206)  # its column, how far, seen from (degrees round its nose)


def quay_edge():
    """The row of the quay's edge at each column: it runs off to the right."""
    return 206 - np.arange(W) * 0.018


def quay(c, seed):
    """The quay: slabs of worn concrete, wet from the evening, the pad's markings, its kerb and its lamps."""
    y, x = grid(H, W)
    gx, d = ground()
    on = y >= quay_edge()[None, :]
    ux, uz = gx * 0.96 + d * 0.28, d * 0.96 - gx * 0.28  # laid askew to the picture
    ux, uz = np.nan_to_num(ux), np.nan_to_num(uz)
    worn = fbm(ux * 1.7, uz * 1.7, seed, 5)
    fine = np.random.default_rng(seed).random((H, W))
    t = np.clip((y - 195) / 165.0, 0, 1)
    base = mix(np.array([0.27, 0.30, 0.44]), np.array([0.105, 0.125, 0.215]), t ** 0.7)
    slab = np.random.default_rng(seed + 1).random((64, 64))[np.floor(uz / 2.4).astype(int) & 63, np.floor(ux / 2.4).astype(int) & 63]
    tone = 0.80 + 0.30 * (worn - 0.3) + 0.16 * (slab - 0.5) + 0.10 * (fine - 0.5)
    base = base * tone[..., None]
    px = np.nan_to_num(d) / 875.0  # a pixel's width on the ground, metres
    deep = np.nan_to_num(d) / EYE
    for u, across in ((ux, np.hypot(0.96, 0.28 * deep)), (uz, np.hypot(0.28, 0.96 * deep))):
        q = np.abs((u / 2.4 + 0.5) % 1 - 0.5) * 2.4
        joint = np.exp(-(q / np.maximum(0.011, 0.6 * px * across)) ** 2) * np.clip(0.03 / (px * across + 1e-6), 0.12, 1)
        base *= (1 - 0.42 * joint)[..., None]
        lip = np.exp(-((q - 0.035) / np.maximum(0.015, 0.4 * px * across)) ** 2) * (px * across < 0.10)
        base += np.array([0.05, 0.06, 0.09]) * lip[..., None]
    # Pools of water where the slabs have sunk: they hold the sky.
    pool = step(0.60, 0.66, fbm(ux * 0.55 + 9, uz * 0.55, seed + 5, 4))
    shine = mix(np.array([0.42, 0.40, 0.60]), np.array([0.16, 0.21, 0.42]), t ** 0.6)
    base = mix(base, shine * (0.9 + 0.2 * (worn - 0.5))[..., None], pool * 0.62)
    rim = pool * (1 - pool) * 4
    base *= (1 - 0.25 * rim)[..., None]
    c[on] = base[on]
    # The pad's white lines, scuffed, leading to the ship.
    for u, half in ((ux - 5.1, 0.07), (ux - 10.6, 0.07)):
        foot = px * np.hypot(0.96, 0.28 * deep) + 1e-6
        line = np.clip((half - np.abs(u)) / foot + 0.5, 0, 1) * np.clip(half / foot * 2.4, 0.2, 1) * (uz > 3)
        k = line * on * (0.42 * step(0.30, 0.55, worn))
        c[:] = mix(c, np.array([0.70, 0.76, 0.88]), k)
    # The kerb, its lit top and its foot; bollards; a lamp every few metres.
    e = quay_edge()
    for x0 in range(W):
        r = int(np.ceil(e[x0]))
        c[r - 3, x0] = (0.46, 0.47, 0.64)
        c[r - 2:r, x0] = (0.25, 0.28, 0.42)
        c[r, x0] = c[r, x0] * 0.5
    for bx in (38, 128, 392, 560):
        r = int(np.ceil(e[bx]))
        for k, w in enumerate((4, 5, 4, 2, 2, 3, 3, 4)):
            c[r - 9 + k, bx - w:bx + w + 1] = (0.07, 0.09, 0.17)
        c[r - 9, bx - 4:bx + 4] = (0.40, 0.38, 0.54)
        c[r - 8:r - 1, bx - 3] = (0.24, 0.24, 0.38)
    for lx in range(18, W, 58):
        r = int(np.ceil(e[lx])) - 4
        c[r, lx - 1:lx + 2] = np.array([0.62, 0.86, 1.0])
        c += np.array([0.12, 0.24, 0.40]) * np.exp(-((x - lx) / 7.0) ** 2 - ((y - r - 2) / 3.0) ** 2)[..., None]


DEEP_IN, LENS, VIEW = 4.2, 4.6, (0.42, 1.18)  # the bay's depth, and from where its mouth is looked into, metres


def bay(g, deg):
    """The ship's open bay seen through its mouth, 2.5 m wide and 2 m high: a floor that carries the ramp on, two
    walls of benches, a back wall with its hatch. The ship is looked at from its flank and from the ground, which
    shows one wall and no floor ("a flat side wall", the review of 2026-12-28): the inside has a point of view of
    its own, VIEW, before the mouth's middle. Its light, and the samples it fills."""
    p = g.place @ facing(deg)  # in the ship's own frame: z its rear
    dark = g.on & (g.colour.max(-1) < 0.10) & (np.abs(p[..., 2] - 4.6) < 0.35) & (np.abs(p[..., 0]) < 1.4) & (p[..., 1] > 0.98)
    top_ = p[..., 1][dark].max() - 1.0
    x, y = np.clip(p[..., 0], -1.249, 1.249), np.clip((p[..., 1] - 1.0) / top_ * 2.0, 0.001, 1.999)
    dx, dy = x - VIEW[0], y - VIEW[1]
    dx, dy = np.where(np.abs(dx) < 1e-6, 1e-6, dx), np.where(np.abs(dy) < 1e-6, 1e-6, dy)
    side = (np.where(dx > 0, 1.25, -1.25) - VIEW[0]) / dx  # how many times farther than the mouth each face lies
    level = (np.where(dy > 0, 2.0, 0.0) - VIEW[1]) / dy
    end = 1 + DEEP_IN / LENS
    t = np.minimum(np.minimum(side, level), end)
    hx, hy, hz = VIEW[0] + dx * t, VIEW[1] + dy * t, (t - 1) * LENS
    back = t >= end
    wall = ~back & (side <= level)
    low, top = ~back & ~wall & (dy < 0), ~back & ~wall & (dy > 0)
    far = np.exp(-hz * 0.07)
    lay = lambda m, colour, k=1.0: np.where(m[..., None], np.asarray(colour) * np.asarray(k)[..., None] if np.ndim(k) else np.asarray(colour) * k, lit)
    lit = np.zeros(g.on.shape + (3,))
    # The walls: lamps along the top, their light running down, ribs, the benches and the dark under them.
    lit = lay(wall, (0.33, 0.44, 0.64), (0.34 + 0.66 * np.exp(-((hy - 1.7) / 0.5) ** 2)) * far)
    rib = wall & (hz % 1.05 < 0.12)
    seat = wall & ~rib & (hy > 0.45) & (hy < 1.12) & (np.abs((hz % 1.05 - 0.12) % 0.465 - 0.232) < 0.19)
    lit = lay(seat, (0.10, 0.19, 0.50), (0.75 + 0.5 * (hy > 1.04)) * far)
    lit = lay(rib, (0.50, 0.60, 0.80), far * (0.5 + 0.35 * hy))
    lit = lay(wall & (hy > 0.38) & (hy < 0.47), (0.42, 0.52, 0.78), far)  # the bench's edge
    lit = lay(wall & (hy < 0.38), (0.13, 0.17, 0.28), far)
    lit = lay(wall & ~rib & (hy > 1.62) & (hy < 1.74), LAMP, 1.35)
    # The floor: the ramp's own plates carried in, their treads, the lamps' sheen down its middle.
    lit = lay(low, (0.40, 0.46, 0.62), (0.62 + 0.45 * np.exp(-(hx / 0.55) ** 2)) * far)
    lit = lay(low & (hz % 0.5 < 0.09), (0.17, 0.20, 0.31), far)
    lit = lay(low & (np.abs(np.abs(hx) - 0.82) < 0.035), LAMP, 0.75 * far)
    lit = lay(top, (0.20, 0.25, 0.38), far)
    lit = lay(top & (np.abs(hx) < 0.2) & (hz % 1.05 > 0.2), LAMP, 1.35)
    # The back wall: its frame, the hatch to the cockpit, the screen over it.
    lit = lay(back, (0.27, 0.36, 0.55), 0.62 + 0.2 * hy)
    hatch = back & (np.abs(hx) < 0.48) & (hy < 1.52)
    lit = lay(hatch, (0.52, 0.62, 0.82), 0.85)
    lit = lay(hatch & (np.abs(hx) < 0.40) & (hy < 1.44), (0.12, 0.17, 0.32), 1.0)
    lit = lay(hatch & (np.abs(hx) < 0.22) & (np.abs(hy - 1.12) < 0.13), (0.45, 0.80, 1.0), 1.1)
    return lit * 0.88, dark  # under the gold, which stays the brightest thing


def facing(deg):
    """Right, up and towards us of a view from `deg`, in the body's own frame (solid.view's)."""
    a = np.radians(deg)
    return np.array([[-np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, -np.cos(a)]])


def panels(p, n):
    """The ship's skin at the places `p` of its own frame, metres: the seams of its plates, their rivets, each
    plate its own shade, and the streaks the rain and the salt drew down them."""
    flat = np.abs(n[..., 0]) > np.abs(n[..., 2])
    u = np.where(flat, p[..., 2], p[..., 0])
    v = np.where(np.abs(n[..., 1]) > 0.8, p[..., 0], p[..., 1])
    row = np.floor(v / 0.62).astype(int)
    u = u + row * 0.47
    qu, qv = np.abs((u / 1.15 + 0.5) % 1 - 0.5) * 1.15, np.abs((v / 0.62 + 0.5) % 1 - 0.5) * 0.62
    row = np.floor(v / 0.62 + 0.5).astype(int)
    shade_ = np.random.default_rng(3).random((32, 32))[row & 31, np.floor(u / 1.15 + 0.5).astype(int) & 31]
    seam = 1 - 0.52 * np.exp(-(np.minimum(qu, qv) / 0.016) ** 2)
    rivet = (np.abs(qv - 0.07) < 0.013) & ((u % 0.19) < 0.028)
    streak = step(0.58, 0.72, fbm(u * 4.5, v * 0.55, 31, 3))
    return seam * np.where(rivet, 1.35, 1), (0.84 + 0.30 * shade_) * (1 - 0.30 * streak)


def ship(c, cover):
    """The dropship (demo/rts/dropship/) on the pad, its paint the Terrans' cobalt, its bay lit."""
    at, d, deg = SHIP
    g = view(BODIES + 'ship', scale(d), deg, EYE, EYE, d)
    col = np.clip(g.colour, 0, 1.2)
    paint = col[..., 0] > col[..., 1] * 1.6 + 0.05
    p = g.place
    worn = fbm(p[..., 0] * 1.3 + 3, p[..., 1] * 2.2 + p[..., 2] * 0.9, 12, 4)
    lines, rust = panels(p @ facing(deg), g.normal @ facing(deg))
    albedo = col ** 1.5 * np.array([0.42, 0.52, 0.76]) * (0.72 + 0.5 * worn)[..., None]
    albedo[paint] = COBALT * (1.25 * (0.7 + 0.5 * worn[paint]))[:, None]
    albedo = albedo * (lines * rust)[..., None]
    lamps = [Lamp((-0.85, 0.42, -0.10), ROSE * 1.9, 0.05, True), Lamp((0.2, 1, 0.35), np.array([0.40, 0.50, 0.85]) * 0.75, 0.4)]
    lit = shade(g, albedo, (np.full(g.on.shape, 0.16), np.full(g.on.shape, 18.0)), lamps, ((0.30, 0.37, 0.66), (0.05, 0.06, 0.13)))
    inside, dark = bay(g, deg)
    lit[dark] = inside[dark] ** 1.6 * 1.5
    lin, full = down(lit, g.on)
    out = np.clip(lin / (1 + 0.18 * lin), 0, 1) ** (1 / 2.2)
    out = mix(out, np.array([0.36, 0.37, 0.56]), np.full(out.shape[:2], 0.10))  # a little air before it
    m = full > 0.5
    x, y = round(at - g.box[0]), round(floor(d) - g.box[1])
    body = place(m, x, y, H, W)
    fallen(c, g, x, y, body, (-0.35, 1, -0.1), 0.62)
    hot = edge(m, 0, -1) | edge(m, -1, 0)
    out[hot] = out[hot] * 0.55 + np.array([0.80, 0.62, 0.74]) * 0.45
    paste(c, cover, out, m, x, y)
    left = c[:, 0].copy()
    selout(c, body, 0.3)
    c[:, 0] = left  # selout() wraps round the picture, and the ship runs off its right side
    # The bay's cold light on the ramp's foot and out over the wet slabs.
    lip = np.array([[0, 0.0, 7.6]]) @ facing(deg).T
    lx, ly = g.cast(lip)
    yy, xx = grid(H, W)
    u, v = (xx - lx[0] - x), (yy - ly[0] - y)
    spill = np.exp(-((u + v * 1.2) / 62.0) ** 2) * np.exp(-(np.clip(v, 0, None) / 34.0) ** 2) * np.exp(-(np.clip(-v, 0, None) / 5.0) ** 2)
    c += np.array([0.15, 0.24, 0.36]) * (spill * ~body)[..., None]
    return body


def dye(g):
    """The marine's materials, as the first Terran intro had them: cobalt matte cloth, dark leather, pale steel."""
    r, gr, b = (g.colour[..., i] for i in range(3))
    layer = g.layer
    team = (r > 6 * gr + 0.02) & (r > 6 * b + 0.02)
    skin = ~team & (r > gr * 1.25) & (r > 0.2) & (layer > -1.5)
    steel = ~team & ~skin & (layer < -1.2) & (layer > -1.9)
    hard = (layer < -1.05) & (layer > -1.2)
    grey = ~team & ~skin & ~steel & (np.abs(r - b) < 0.035) & (r > 0.14)
    glow = np.where(layer < -1.9, np.clip(g.colour.max(-1) / 2.6, 0, 1) * 0.7, 0.0)
    albedo = np.clip(g.colour, 0, 1) * 1.0
    albedo[team] = COBALT * (0.10 + 0.90 * np.clip(r[team], 0, 1))[:, None]
    leather = ~team & ~skin & ~steel & ~grey
    albedo[leather] = albedo[leather] * [0.32, 0.31, 0.37]
    albedo[skin] = albedo[skin] * [0.74, 0.50, 0.40]
    albedo[steel] = np.clip(albedo[steel] * 0.85 + 0.035, 0, 0.6) * [0.46, 0.66, 1.05]
    albedo[grey] = albedo[grey] * [0.55, 0.66, 0.95]
    # The one with hair: near black, cropped short, its grain apart from the skin's (the review of 2026-12-28: two bald
    # heads were the same man).
    hair = np.where(skin, np.clip((0.44 - b / np.maximum(r, 1e-3)) / 0.16, 0, 1), 0.0)
    p = g.place
    nap = 0.75 + 0.5 * fbm(p[..., 0] * 60 + 40, p[..., 1] * 160 + p[..., 2] * 60, 3, 2)
    albedo = mix(albedo, np.array([0.020, 0.016, 0.020]) * nap[..., None], hair)
    strength = np.select([steel | grey, hard, skin, leather], [0.28, 0.25, 0.05, 0.07], 0.0)
    power = np.select([steel | grey, hard, skin, leather], [26.0, 34.0, 10.0, 14.0], 8.0)
    return albedo, strength, power, np.where(team & ~hard, 0.75, 0.0), glow


def lamps(key=3.0, front=1.05):
    """Dusk on a man: the rose of the west low on his left side, the sky's own blue before him, the bay's cold white
    from the right."""
    return [Lamp((-0.85, 0.5, -0.25), DUSK * key, 0.0, True),
            Lamp((-0.35, 0.6, 0.85), np.array([0.80, 0.86, 1.0]) * front, 0.0, True),
            Lamp((0.95, 0.25, 0.1), np.array([0.45, 0.66, 1.0]) * 0.75, 0.1)]


MEN = {'leaving': (258, 7.1, 200), 'omen': (456, 6.8, 48), 'ready': (858, 6.9, 34)}  # column, metres, degrees
REACH = 0.78  # the ring's, metres
BLUES = ('#070a22', '#0b1035', '#10184a', '#152161', '#1a2a7a', '#1f3593', '#2843ac', '#3553c4', '#4a68d6')
SKINS = ('#3a2020', '#5c3830', '#8a5c4c')
COLDS = ('#eaf6ff', '#b4d8f4', '#6fa6dc')
GOLDS = ('#5e4a34', '#8c6c40', '#c49a58', '#f0c878', '#fff0c4')


DEEP, FOLD, SHADE, WARM, PALE, WHITE_ = (hexf(k) for k in ('#2a1618', '#5c3830', '#8a5c4c', '#c08c78', '#eaaa92', '#e4e2ea'))


def laid(*rows):
    """`touch` (home_light.stand): runs of pixels laid by hand, each (row, first column, last, colour, how much)."""
    def touch(put, _joints):
        for y, x0, x1, colour, k in rows:
            for x in range(x0, x1 + 1):
                put(x, y, colour, k)
    return touch


# Their faces, laid by hand in the picture's pixels: at this size the model's features are one pixel.
FACES = {
    # In profile, his eyes on the city: the brow, the eye and its white, the nostril, a shut mouth, the jaw, the ear.
    'leaving': laid((94, 254, 258, DEEP, 0.8), (95, 255, 258, SHADE, 0.6), (96, 255, 257, SHADE, 0.7), (97, 254, 254, DEEP, 1), (97, 255, 255, WHITE_, 0.9),
                    (97, 256, 257, DEEP, 0.9), (98, 255, 257, SHADE, 0.7), (99, 256, 257, WARM, 0.8), (102, 252, 253, FOLD, 0.95), (101, 255, 255, SHADE, 0.8),
                    (102, 256, 256, SHADE, 0.6), (105, 252, 256, DEEP, 0.8), (106, 253, 255, PALE, 0.7), (107, 253, 255, SHADE, 0.6),
                    (103, 259, 261, SHADE, 0.45), (104, 260, 262, SHADE, 0.45), (108, 258, 261, FOLD, 0.6), (107, 262, 264, FOLD, 0.6), (106, 265, 266, FOLD, 0.6),
                    (95, 265, 268, WARM, 1), (96, 264, 264, FOLD, 0.8), (96, 265, 265, PALE, 0.9), (96, 266, 268, SHADE, 0.9), (96, 269, 269, WARM, 1),
                    (97, 264, 264, FOLD, 0.7), (97, 265, 265, WARM, 1), (97, 266, 268, DEEP, 0.75), (97, 269, 269, WARM, 1), (98, 265, 265, SHADE, 0.9),
                    (98, 266, 267, DEEP, 0.8), (98, 268, 269, WARM, 0.9), (99, 265, 265, FOLD, 0.8), (99, 266, 267, SHADE, 1), (99, 268, 268, WARM, 0.9),
                    (100, 265, 267, WARM, 0.9), (100, 268, 268, FOLD, 0.7), (101, 265, 266, WARM, 0.9), (101, 267, 267, FOLD, 0.7), (102, 265, 266, FOLD, 0.8)),
    # Bowed to the ring: the brows down, the lids lowered on it, the nose's shade, a shut mouth, the ear.
    'omen': laid((106, 424, 427, FOLD, 0.6), (107, 422, 426, FOLD, 0.95), (107, 417, 419, FOLD, 0.85), (108, 422, 427, WARM, 0.9), (108, 417, 419, WARM, 0.8),
                 (109, 423, 426, WARM, 0.7), (109, 417, 418, SHADE, 0.6), (110, 423, 426, DEEP, 0.9), (110, 427, 427, FOLD, 0.7), (110, 418, 419, DEEP, 0.85),
                 (111, 423, 425, SHADE, 0.7), (109, 420, 421, PALE, 0.9), (110, 420, 421, PALE, 1), (111, 420, 421, PALE, 1), (112, 419, 421, PALE, 1),
                 (113, 420, 421, PALE, 0.9), (111, 422, 422, SHADE, 0.8), (112, 422, 422, FOLD, 0.7), (113, 422, 423, FOLD, 0.8), (114, 421, 422, DEEP, 0.75),
                 (114, 423, 423, SHADE, 0.8), (115, 422, 424, WARM, 0.6), (116, 422, 426, DEEP, 0.8), (117, 423, 426, WARM, 0.85), (118, 424, 426, SHADE, 0.6),
                 (113, 427, 427, FOLD, 0.45), (114, 428, 428, FOLD, 0.45),
                 (99, 434, 437, WARM, 1), (100, 433, 433, FOLD, 0.7), (100, 434, 434, WARM, 1), (100, 435, 436, FOLD, 0.8), (100, 437, 437, WARM, 1),
                 (101, 433, 433, FOLD, 0.6), (101, 434, 434, WARM, 1), (101, 435, 436, DEEP, 0.75), (101, 437, 437, WARM, 1), (102, 434, 434, WARM, 1),
                 (102, 435, 436, DEEP, 0.7), (102, 437, 437, WARM, 0.9), (103, 434, 434, SHADE, 1), (103, 435, 437, WARM, 0.9), (104, 434, 436, WARM, 0.9),
                 (105, 434, 435, WARM, 0.8), (106, 434, 435, FOLD, 0.7)),
    # Under the visor: both eyes on the other man, the nose, a hard mouth.
    'ready': laid((96, 850, 864, DEEP, 0.6), (97, 851, 855, FOLD, 0.8), (97, 859, 863, FOLD, 0.8), (98, 851, 851, WHITE_, 0.85), (98, 852, 853, DEEP, 1), (98, 854, 854, WHITE_, 0.9),
                  (98, 859, 859, WHITE_, 0.8), (98, 860, 861, DEEP, 1), (98, 862, 862, WHITE_, 0.7), (99, 851, 854, SHADE, 0.7), (99, 859, 862, SHADE, 0.7),
                  (99, 856, 856, PALE, 0.9), (100, 856, 856, PALE, 0.9), (100, 858, 858, SHADE, 0.7), (101, 855, 858, DEEP, 0.7), (101, 856, 856, SHADE, 0.6),
                  (104, 853, 860, DEEP, 0.85), (105, 854, 859, WARM, 0.7), (106, 855, 858, SHADE, 0.6)),
}


def home_terran():
    c = sky(((0.0, hexf('#0b1540')), (0.35, hexf('#1c2c6a')), (0.62, hexf('#45487f')), (0.84, hexf('#8a6590')), (1.0, hexf('#c98a94'))),
            (60, 260, (0.16, 0.05, 0.02)))
    stars(c, 5)
    globe(c, (66, 40), 21, (0.92, 0.92, 1.0), (-0.6, -0.25, 0.75), 3, air=(0.16, 0.18, 0.30))
    orbit(c, (372, 45), 74)
    clouds(c, 21, (58, 158), (0.86, 0.56, 0.64), (0.29, 0.28, 0.48), 0.52)
    city(c, 8, 372)
    crane(c, 386, 60, 0.55)
    warship(c, 366, 104, 4, 0.62)
    sea(c, 6, quay_edge())
    quay(c, 14)
    cover = np.zeros((H, W), bool)
    ship(c, cover)
    for name, (x, d, deg) in MEN.items():
        if name == 'omen':
            omen(c, x, d, REACH)
        stand(c, cover, BODIES + name, x, d, deg, dye, lamps(), AIR, (0.98, 0.74, 0.70), (0.45, 0.66, 1.0),
              dark=0.28 if name == 'omen' else 0.5, omen_k=2.4 if name == 'omen' else 0.0, touch=FACES[name])
    x, d, _deg = MEN['omen']
    motes(c, x, d, REACH, 9, ~cover)
    return settle(c, BLUES + SKINS + GOLDS + COLDS, cover)
