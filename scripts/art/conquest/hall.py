"""What the palace picture casts through its one-point perspective: the stair before the gates, the
gates' carved bronze leaves swung half in, and the throne room beyond them, its polished floor,
coffered vault and colonnade running to the far wall where the Dictator waits.

The facade is the plane z = 0; a point (x, y, z), z its depth behind the facade, shows at
VP + ((x, y) - VP) / (1 + z / D)."""
import math

from scene import BAYER

from .kit import GOLD, LIGHT, NIGHT, PLUM

VX, VY, D = 240, 112, 110  # the vanishing point (the eye's height) and the perspective's depth
X0, X1, TOP, SILL = 176, 304, 18, 146  # the doorway in the facade
OPEN = math.radians(73)  # how far the leaves have swung in
FAR = 300  # the throne room's far wall
WALL, VAULT = 60, -70  # the room's half width and the height of its vault
COLX, COLR = 34, 7  # its columns: how far from the middle, their radius
COLS = range(40, FAR - 40, 50)  # and their depths
STEP, RISE = 2.0, 1.2  # each step of the stair: its depth and its rise
HALO = (VX, 101)  # where his halo glows on the screen

# Cold stone in the moonlight, from its deepest shadow to its lit edges.
STONE = ['#07070f', '#0e1020', '#161a30', '#20263f', '#2c3550', '#3c4763', '#525e7a', '#6e7a94']
# The same stone where the gold light from the gates falls on it.
WSTONE = ['#2a1c22', '#4a3030', '#70482e', '#9c6c3a', '#c8964c']
# The room's gold, from its shadows to the white of the halo.
WARM = [PLUM[1], GOLD[0], GOLD[1], GOLD[2], GOLD[3], LIGHT[3], LIGHT[4], LIGHT[5]]
BRONZE = ['#120a0e', '#24161a', '#3a2420', '#543524', '#704a2c', '#8e6234']


def f(z):
    return 1 / (1 + z / D)


def show(x, y, z):
    k = f(z)
    return VX + (x - VX) * k, VY + (y - VY) * k


def pick(ramp, v, x, y, dither=0.5):
    """The step of `ramp` at v (0..1), an ordered dither blurring `dither` of a step."""
    v = v * len(ramp) + (BAYER[y & 3][x & 3] / 16 - 0.47) * dither
    return ramp[max(0, min(len(ramp) - 1, int(v)))]


def column_hit(dx, z0=0.0):
    """The nearest column the ray of screen offset dx meets beyond depth z0: (z, normal x, normal z) or None."""
    a, b = dx / D, VX + dx
    best = None
    for side in (-1, 1):
        cx = VX + side * COLX
        for cz in COLS:
            qa, qb, qc = a * a + 1, 2 * (a * (b - cx) - cz), (b - cx) ** 2 + cz * cz - COLR * COLR
            disc = qb * qb - 4 * qa * qc
            if disc < 0:
                continue
            z = (-qb - math.sqrt(disc)) / (2 * qa)
            if z > z0 and (best is None or z < best[0]):
                x = b + a * z
                best = (z, (x - cx) / COLR, (z - cz) / COLR)
    return best


def room(x, y):
    """What the screen pixel (x, y) sees of the throne room through the doorway: its colour."""
    dx, dy = x + 0.5 - VX, y + 0.5 - VY
    hits = [(FAR, 'far')]
    if dy > 0:
        hits.append((D * ((SILL - VY) / dy - 1), 'floor'))
    elif dy < 0:
        hits.append((D * ((VAULT - VY) / dy - 1), 'vault'))
    if dx:
        hits.append((D * ((VX + (WALL if dx > 0 else -WALL) - VX) / dx - 1), 'wall'))
    col = column_hit(dx)
    if col:
        hits.append((col[0], 'col'))
    z, what = min((h for h in hits if h[0] >= 0), key=lambda h: h[0])
    near = min(z, FAR) / FAR
    wx, wy = VX + dx / f(z), VY + dy / f(z)
    if what == 'col':
        _, nx, nz = col
        side = 1 if wx > VX else -1
        # Lit from behind by the halo: dark shafts, a hot rim where they turn to the far end, a
        # softer one towards the middle.
        rim = 0.55 if nz > 0.8 else 0.3 if -side * nx > 0.75 else 0.0
        flute = (math.atan2(nz, nx) * 6 / math.pi) % 1 < 0.25
        v = 0.1 + 0.22 * near + rim - flute * 0.06
        if wy > 136:
            v += 0.1 if int(wy) % 4 < 2 else -0.06
        return pick(WARM[2:] if wy < VAULT + 12 else WARM, v, x, y, 0.3)
    if what == 'floor':
        if abs(wx - VX) < 8:  # the runner down the middle, its gilt borders
            return pick(PLUM[1:] + [GOLD[1]], 0.2 + 0.75 * near, x, y, 0.3)
        if abs(wx - VX) < 10:
            return GOLD[3] if near > 0.25 else GOLD[2]
        back = column_hit(dx, z)  # the polished stone mirrors the columns
        glare = max(0.0, 0.28 - abs(wx - VX) / 90) * (0.5 + near)
        joint = int(z) % 30 < 1 + near * 3 or int(wx - VX) % 20 == 0
        v = 0.3 + 0.45 * near + glare - joint * 0.1
        if back and back[0] < FAR:
            v -= 0.22
        return pick(WARM[:7], v, x, y, 0.4)
    if what == 'vault':  # coffers: dark wells in lit ribs
        rib = int(z) % 30 < 5 or abs(int(wx - VX)) % 20 < 3
        return pick(WARM[:5], 0.08 + 0.45 * near + rib * 0.25, x, y, 0.3)
    if what == 'wall':
        return pick(WARM[:6], 0.3 + 0.4 * near - (int(wy) % 30 < 2) * 0.1, x, y, 0.3)  # the aisles, lit
    # The far wall: an apse round the throne, lit by the halo.
    hx, hy = HALO
    glow = max(0.0, 1 - math.hypot(x - hx, (y - hy) * 0.8) / 22)
    apse = abs(wx - VX) < 40 and (wy > 0 or math.hypot(wx - VX, wy) < 40)
    if apse and abs(math.hypot(wx - VX, min(wy, 0.0)) - 40) < 3:
        return GOLD[2]  # the apse's gilt arch
    return pick(WARM[:6], 0.2 + 0.8 * glow ** 0.8 + apse * 0.15, x, y, 0.3)


def stair(p):
    """The stair before the gates across the whole width: treads cold in the moonlight, their noses
    catching it, risers in shadow, and where the light from the gap falls on them, gold. Returns
    each lit pixel and how strongly."""
    lit = {}
    for y in range(SILL, p.h):
        for x in range(p.w):
            dx, dy = x + 0.5 - VX, y + 0.5 - VY
            k = 0
            while True:  # the first tread whose top or riser this pixel meets
                ty = SILL + k * RISE
                z = D * ((ty - VY) / dy - 1)
                if -(k + 1) * STEP <= z <= -k * STEP:
                    face = 'tread'
                    break
                zr = -(k + 1) * STEP
                if ty <= VY + dy / f(zr) <= ty + RISE:
                    z, face = zr, 'riser'
                    break
                k += 1
            wx = VX + dx / f(z)
            reach = 26 * (FAR - z) / (FAR - 50)  # the light through the gap, widening as it comes
            beam = max(0.0, 1 - abs(wx - VX) / reach) ** 0.7
            nose = face == 'tread' and z < -(k + 1) * STEP + 0.7
            cold = 0.42 - abs(z) / 260 + nose * 0.22 - (face == 'riser') * 0.25
            if beam > 0.05 and face == 'tread':
                c = pick(WARM[1:], beam * 0.95 + 0.05 + nose * 0.1 - abs(z) / 500, x, y, 0.8)
                lit[(x, y)] = beam
            elif beam > 0.05:
                c = pick(WSTONE, beam * 0.7, x, y, 0.6)
            else:
                c = pick(STONE, cold + max(0.0, 0.2 - abs(wx - VX) / 300), x, y, 0.5)
            p.px(x, y, c)
    return lit


def leaf(p, x0, sign):
    """A leaf of the gates on its hinge at x0, swung half in: bronze in four tiers of raised panels,
    each bevelled (lit along its top, shaded along its bottom), a halo of rays carved in each, studs
    down the stiles; the gold that leaks round its free edge warms that side. Returns its mask and
    the screen x of its free edge."""
    w = (X1 - X0) / 2
    at = {}
    for i in range(240):
        s = i / 239
        wx, wz = x0 + sign * w * s * math.cos(OPEN), w * s * math.sin(OPEN)
        for j in range(460):
            t = j / 459
            X, Y = show(wx, TOP + (SILL - TOP) * t, wz)
            at[(int(X), int(Y))] = (s, t)
    h = (SILL - TOP) / w  # the leaf's height in widths
    for (x, y), (s, t) in at.items():
        ty = t * h
        v = 0.32 - s * 0.12
        stile = s < 0.1 or s > 0.9 or t < 0.03 or t > 0.97
        tier = min(3, int((ty - 0.06) / ((h - 0.12) / 4))) if 0.06 < ty < h - 0.06 else -1
        if stile or tier < 0:
            v += 0.12
            if s < 0.1 and abs((ty * 6) % 1 - 0.5) < 0.09 and abs(s - 0.05) < 0.025:
                v += 0.35  # a stud
        else:
            t0 = 0.06 + tier * (h - 0.12) / 4
            u, q = (s - 0.1) / 0.8, (ty - t0) / ((h - 0.12) / 4)
            if q < 0.06 or u < 0.06:
                v += 0.3  # the panel's lit bevel
            elif q > 0.94 or u > 0.94:
                v -= 0.18  # its shaded bevel
            else:
                cu, cq = u - 0.5, (q - 0.5) * (h - 0.12) / 4 / 0.8
                r = math.hypot(cu, cq)
                ray = (math.atan2(cq, cu) * 8 / math.pi) % 1 < 0.35
                if abs(r - 0.2) < 0.045:
                    v += 0.42  # the carved ring, gilt
                elif r < 0.16:
                    v += 0.08
                elif r < 0.4 and ray:
                    v += 0.16  # its rays
        warm = max(0.0, (s - 0.62) / 0.38) * (0.4 + 0.6 * t)  # the light leaking round the free edge
        if warm * 1.1 > BAYER[y & 3][x & 3] / 16 + 0.15:
            p.px(x, y, pick([BRONZE[2], BRONZE[4], GOLD[1], GOLD[2], GOLD[3]], v + warm * 0.25, x, y, 0))
        else:
            p.px(x, y, pick(BRONZE, v, x, y, 0))
    m = set(at)
    edge = max(x for x, y in m) if sign > 0 else min(x for x, y in m)
    for x, y in m:  # ink where it stands against the room
        for d in (-1, 1):
            if (x + d, y) not in m and (x + d) * sign > edge * sign - 1:
                p.px(x + d, y, NIGHT[0])
    return m, edge
