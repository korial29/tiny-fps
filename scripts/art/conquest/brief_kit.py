"""What the five briefing scenes share (the user, 2026-12-16: one picture a kind of match, the same for
the three factions): the two banner ramps the game recolours, the soldiers traced from the game's
marine, the xenos, flags, fire, smoke, skies and ridges, and the Dictator's drone that films every
fight for his crowd.

OURS is painted in the Terran's colours and THEIRS in the Krigare's; the game swaps each for the
player's faction and the rival's (demo/conquest/recolour.ts, whose RAMPS hold the same colours).
Neither ramp is used for anything else in these pictures, so a swap only touches banners, uniforms
and their light."""
import math

from scene import BAYER, SIDES, box, ell, stroke

from .kit import ANY, GOLD, INK, LIGHT, NIGHT, SILVER, SKIN, outline

IW, IH = 480, 180
# The player's faction (Terran as painted) and the rival's (Krigare as painted): dark to light, the
# middle step the faction's main colour (src/client/conquest/data.ts FACTION_COLOURS).
OURS = ['#0c1a66', '#1c32a8', '#3a5cff', '#7c94ff', '#d4ddff']
THEIRS = ['#6a0a28', '#a8143e', '#ff2f6e', '#ff7fa2', '#ffd0de']
# Hired guns' drab, the rebels' rags, fire and smoke.
KHAKI = ['#1e1a12', '#3a3220', '#5c5034', '#84744c', '#b0a070']
FIRE = ['#4a1408', '#9a300c', '#e0661a', '#ffaa3c', '#ffe08c', '#fff8e0']
SMOKE = ['#141018', '#221c26', '#342a34', '#4a3e44', '#665658']
STEEL = SILVER[:4]
BLACK = [NIGHT[0], NIGHT[1], NIGHT[2], NIGHT[3]]


def smooth(x, y, seed=0):
    """Value noise in -1..1, smooth over a cell of one unit."""
    def h(i, j):
        n = (i * 374761393 + j * 668265263 + seed * 2246822519) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 32768 - 1
    i, j = math.floor(x), math.floor(y)
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a, b, c, d = h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm(x, y, seed=0, octaves=4):
    return sum(smooth(x * 2 ** k, y * 2 ** k, seed + k) / 2 ** k for k in range(octaves)) / 1.875


def sky(p, ramp, y0, y1, dither=0.7):
    """The sky from y0 (its top colour, ramp[-1] is the horizon's) down to y1."""
    p.tone(box(0, y0, IW - 1, y1), ramp, lambda x, y: (y - y0) / max(1, y1 - y0), dither)


def stars(p, rnd, n, ymax, colours=(NIGHT[4], '#8a849c', '#dcd8e4')):
    for _ in range(n):
        x, y = rnd.randrange(IW), rnd.randrange(ymax)
        k = rnd.random()
        p.px(x, y, colours[0 if k < 0.6 else 1 if k < 0.9 else 2])


def ridge(p, y, amp, scale, seed, ramp, light=lambda x, y: 0.5, rough=0.4, sharp=False):
    """A band of land whose top is y raised by up to amp along noise (`scale` px a bump), shaded by
    `light`; its top row one step lighter. Returns its top by column."""
    top = []
    for x in range(IW):
        n = fbm(x / scale, 0.5, seed)
        if sharp:
            n = 1 - 2 * abs(n)
        top.append(round(y - amp * (n * 0.5 + 0.5)))
    m = {(x, yy) for x in range(IW) for yy in range(max(0, top[x]), IH)}
    p.tone(m, ramp, lambda x, yy: light(x, yy) + 0.12 * fbm(x / 9, yy / 9, seed + 3) * rough * 2, 0.5)
    for x in range(IW):
        if 0 < x < IW - 1 and top[x] <= top[x - 1] and top[x] <= top[x + 1] or x % 3 == 0:
            p.px(x, top[x], ramp[min(len(ramp) - 1, ramp.index(ramp[-1]))] if light(x, top[x]) > 0.75 else ramp[-2])
    return top


def soldier(armour, visor=None):
    """How the marine's capture is inked here: his plates along `armour`, the rifle and joints steel,
    the suit's black, his face; `visor` lights the hot bits (charge lines)."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, visor or LIGHT[2:5], 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, armour, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, STEEL, 0.2, 0.8),
        (ANY, BLACK, 0.02, 0.36),
    ]


def shadowed(armour):
    """A soldier seen from behind against the light: his plates in their two darkest steps, the rest
    near black, no face. The plates once took only the darkest step and NIGHT, which left the
    player's colour unreadable on his own soldiers once recoloured (review, 2026-12-19)."""
    return [
        (lambda r, g, b, u, v: v < 0.135, [NIGHT[0], NIGHT[1]], 0.1, 0.7),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, [armour[0], armour[0], armour[1]], 0.3, 0.8),
        (ANY, [NIGHT[0], NIGHT[1]], 0.02, 0.6),
    ]


# While a picture is lifted to 960 x 360 (brief_hd.py), its traced figures are taken out of the
# 480 x 180 drawing and kept here, to be traced again at full size: a list, else None.
RECORD = None


def traced(p, ref, x, y, h, kinds, flip=False, rim=None, side=(1, 0), o=INK):
    """A figure traced from a capture onto p; while RECORD is a list, what it drew is wiped again
    and the figure kept there (its arguments and the pixels it took), its mask still returned."""
    if RECORD is None:
        return p.figure(ref, x, y, h, kinds, flip=flip, rim=rim, side=side, o=o, stable=True)
    before = p.im.copy()
    body = p.figure(ref, x, y, h, kinds, flip=flip, rim=rim, side=side, o=o, stable=True)
    xs, ys = [q[0] for q in body] or [x], [q[1] for q in body] or [y]
    took = [(i, j) for i in range(max(0, min(xs) - 2), min(p.w, max(xs) + 3)) for j in range(max(0, min(ys) - 2), min(p.h, max(ys) + 3))
            if p.a[i, j] != before.getpixel((i, j))]
    p.im.paste(before)
    RECORD.append(dict(ref=ref, x=x, y=y, h=h, kinds=kinds, flip=flip, rim=rim, side=side, o=o, took=took, body=body))
    return body


def trooper(p, ref, x, y, h, kinds, flip=False, rim=None, side=(1, 0)):
    """A marine traced from the mode pictures' captures (mode-art/), its top left at (x, y), h tall."""
    return traced(p, 'mode-art/' + ref, x, y, h, kinds, flip=flip, rim=rim, side=side)


def xeno(chitin, dome, acid=('#58d040', '#c8ff80')):
    """How the xeno's capture is inked: its chitin, its domed head, its acid-lit tail tip."""
    return [
        (lambda r, g, b, u, v: r > 150 and g < 140, list(acid), 0.2, 0.8),
        (lambda r, g, b, u, v: v < 0.2 and b < g * 1.12, dome, 0.05, 0.85),
        (ANY, chitin, 0.06, 0.66),
    ]


def crawler(p, ref, x, y, h, kinds, flip=False, rim=None, side=(0, -1), o=INK):
    return traced(p, 'mode-art/' + ref, x, y, h, kinds, flip=flip, rim=rim, side=side, o=o)


def flag(p, x, foot, h, ramp, w=None, wave=1.0, side=1, phase=0.0, torn=0.0, sign=True, pole=STEEL, finial=GOLD):
    """A banner on its pole: the pole from (x, foot) up h px, the cloth flying from its top towards
    `side`, w long, rippling (`wave`), shaded along `ramp` by its folds; its far end swallowtailed
    and frayed by `torn` (0..1). `sign` puts a chevron of the ramp's light on it. Returns its mask."""
    w = w or round(h * 0.55)
    ch = max(4, round(w * 0.62))  # the cloth's height at the pole
    top = foot - h
    staff = stroke([(x, foot), (x, top)], 2 if h > 40 else 1)
    p.tone(staff, pole, lambda a, b: 0.75 - (a - x) * 0.4, 0)
    cloth, shade = set(), {}
    for i in range(w):
        u = i / w
        sag = math.sin(u * 5.2 + phase) * 2.2 * wave * u + u * u * 3 * wave
        hh = ch * (1 - 0.18 * u)
        for j in range(round(hh)):
            v = j / hh
            if u > 0.82 and abs(v - 0.5) < (u - 0.82) / 0.18 * 0.5 + torn * 0.15 * math.sin(j * 2.1 + i):
                continue  # the swallowtail
            if torn and u > 0.55 and math.sin(i * 1.7 + j * 0.9) * math.sin(j * 0.7) > 1 - torn * 0.5:
                continue  # rents
            q = (x + side * (i + 1), round(top + 1 + j + sag))
            cloth.add(q)
            shade[q] = 0.62 + 0.38 * math.cos(u * 5.2 + phase) * min(1, u * 3) - v * 0.18
    p.tone(cloth, ramp, lambda a, b: shade[(a, b)], 0.5)
    if sign and w > 10:
        mid = top + 1 + ch * 0.45
        for i in range(round(w * 0.2), round(w * 0.62)):
            u = i / w
            sag = math.sin(u * 5.2 + phase) * 2.2 * wave * u + u * u * 3 * wave
            k = abs(i - w * 0.41) / (w * 0.21)
            for d in (0, 1) if w > 22 else (0,):
                q = (x + side * (i + 1), round(mid - (1 - k) * ch * 0.22 + sag + d))
                if q in cloth:
                    p.px(*q, ramp[-1] if shade[q] > 0.5 else ramp[-2])
    outline(p, cloth, keep=staff)
    p.fill(ell(x - 1, top - 3, x + 1, top - 1), finial[2])
    p.px(x, top - 3, finial[3])
    return cloth | staff


def flame(p, x, foot, h, w, rnd, ramp=FIRE):
    """A tongue of fire standing on (x, foot), h tall and w wide, hottest at its root."""
    m = set()
    for j in range(h):
        v = j / h
        half = w / 2 * math.sin(math.pi * min(1, (1 - v) * 0.9 + 0.1)) * (1 - v * 0.55)
        dx = math.sin(v * 7 + x) * w * 0.18 * v
        for i in range(round(x - half + dx), round(x + half + dx) + 1):
            m.add((i, foot - j))
    tips = [(round(x + rnd.uniform(-w / 3, w / 3)), foot - h - rnd.randint(1, 3)) for _ in range(2)]
    m |= set(tips)
    p.tone(m, ramp[1:], lambda a, b: 1.05 - (foot - b) / h * 0.85 - abs(a - x) / (w + 1) * 0.6, 0.6)
    return m


def blast(p, x, y, r, rnd):
    """A shell bursting: a white core, rings of fire, a dark crown of smoke and flung debris."""
    for k in range(10):
        a = rnd.uniform(math.pi * 1.05, math.pi * 1.95)
        d = rnd.uniform(r * 1.1, r * 2.0)
        p.line([(round(x + math.cos(a) * r * 0.6), round(y + math.sin(a) * r * 0.6)), (round(x + math.cos(a) * d), round(y + math.sin(a) * d))],
               SMOKE[1] if k % 2 else FIRE[2])
    puff(p, x, y - r * 0.9, r * 0.9, rnd, SMOKE[1:4])
    for k in range(8):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(0, r * 0.5)
        cx, cy = x + math.cos(a) * d, y + math.sin(a) * d * 0.7
        rr = r * rnd.uniform(0.35, 0.6)
        p.tone(ell(cx - rr, cy - rr * 0.8, cx + rr, cy + rr * 0.8), FIRE[1:],
               lambda a, b: 1.0 - math.hypot(a - x, (b - y) / 0.8) / (r * 1.1), 0.7)
    p.glow(x, y, r * 0.5, FIRE[5], 0.9)


def puff(p, x, y, r, rnd, ramp=SMOKE, lit=(-0.6, -0.8), thin=1.0):
    """A cluster of round smoke lobes, lit from `lit` (a direction); `thin` below 1 lets what is
    behind show through an ordered pattern, more at the lobes' edges."""
    for k in range(7):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(0, r * 0.6)
        cx, cy = x + math.cos(a) * d, y + math.sin(a) * d * 0.6
        rr = r * rnd.uniform(0.4, 0.7)
        lobe = ell(cx - rr, cy - rr * 0.85, cx + rr, cy + rr * 0.85)
        if thin < 1:
            lobe = {(a, b) for a, b in lobe
                    if (1 - math.hypot(a - cx, (b - cy) / 0.85) / rr) * 2 * thin > BAYER[b & 3][a & 3] / 16}
        p.tone(lobe, ramp, lambda a, b: 0.45 + ((a - cx) * lit[0] + (b - cy) * lit[1]) / (rr * 2.2), 0.6)


def column(p, x, y, h, rnd, ramp=SMOKE, drift=0.4, thin=1.0):
    """A column of smoke rising h px from (x, y), widening, thinning and leaning with the wind."""
    for k in range(int(h / 6)):
        t = k / (h / 6)
        puff(p, x + drift * h * t * t, y - h * t, 3 + t * 12, rnd, ramp, thin=thin * (1 - t * 0.6))


def tracer(p, a, b, c=LIGHT[4], hot=LIGHT[5], at=(0.0, 1.0)):
    """A streak of fire along a to b, the share `at` of the way: its head hot, its tail its colour."""
    pt = lambda t: (round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t))
    t0, t1 = at
    p.line([pt(t0), pt(t1)], c)
    p.line([pt(t0 + (t1 - t0) * 0.7), pt(t1)], hot)


def tip(m, side=1, rows=(0.15, 0.45)):
    """The muzzle of a traced soldier's rifle: his mask's farthest pixel towards `side` in the rows of
    his chest."""
    y0, y1 = min(y for x, y in m), max(y for x, y in m)
    band = [q for q in m if y0 + (y1 - y0) * rows[0] <= q[1] <= y0 + (y1 - y0) * rows[1]]
    return max(band, key=lambda q: q[0] * side)


def muzzle(p, x, y, side=1):
    p.pxs([(x, y), (x + side, y), (x + 2 * side, y), (x + side, y - 1), (x + side, y + 1)], LIGHT[4])
    p.px(x + side, y, LIGHT[5])


def drone(p, x, y, glow=True):
    """The Dictator's camera drone, filming the fight for his crowd: a dark pod, two rotor arms, the
    teleporter's gold ring for an eye."""
    body = ell(x - 4, y - 2, x + 4, y + 3)
    arms = stroke([(x - 9, y - 2), (x + 9, y - 2)])
    rotors = stroke([(x - 12, y - 4), (x - 6, y - 4)]) | stroke([(x + 6, y - 4), (x + 12, y - 4)])
    p.fill(arms, NIGHT[3])
    p.fill(rotors, NIGHT[4])
    p.tone(body, [NIGHT[1], NIGHT[2], NIGHT[3], SILVER[1]], lambda a, b: 0.9 - (b - y + 2) / 6, 0.3)
    outline(p, body | arms, keep=rotors)
    p.pxs([(x - 1, y + 1), (x + 1, y + 1), (x, y), (x, y + 2)], LIGHT[2])
    p.px(x, y + 1, LIGHT[5])
    if glow:
        p.glow(x, y + 1, 4, LIGHT[1], 0.4)
        p.px(x, y + 1, LIGHT[5])


def sandbags(p, x0, x1, y, rows, ramp=KHAKI, w=9, hh=4):
    """A wall of sandbags, rows high, its top at y; returns its mask."""
    every = set()
    for r in range(rows):
        off = (r % 2) * w // 2
        for bx in range(x0 - off, x1, w):
            bag = ell(bx, y + r * hh, bx + w, y + r * hh + hh + 1)
            p.tone(bag, ramp, lambda a, b, bx=bx, r=r: 0.95 - (b - y - r * hh) / (hh + 2) * 0.7 - abs(a - bx - w / 2) / w * 0.5 - r * 0.09, 0.3)
            outline(p, bag, ramp[0], keep=every)
            every |= bag
    return every


def hedgehog(p, x, foot, s=1.0):
    """A steel anti-vehicle hedgehog: three crossed beams."""
    m = set()
    for a, b in (((-7, 0), (6, -11)), ((7, 0), (-6, -11)), ((-2, -2), (2, -12))):
        m |= stroke([(round(x + a[0] * s), round(foot + a[1] * s)), (round(x + b[0] * s), round(foot + b[1] * s))], 2)
    p.tone(m, STEEL, lambda a, b: 0.6 - (b - foot) / (-14 * s) * 0.2 - (a - x) / 20, 0.3)
    outline(p, m)
    return m


def inked(p, m, c=INK):
    """Ink round m wherever it borders what is not m."""
    for x, y in m:
        for dx, dy in SIDES:
            if (x + dx, y + dy) not in m:
                p.px(x + dx, y + dy, c)


def lit_edge(p, m, c, side):
    p.pxs([(x, y) for x, y in m if (x + side[0], y + side[1]) not in m], c)

