"""The Krigare advisor: the war band's old chief seen square on, seated behind the stone war table
of his hall (the user, 2026-12-16: frontal and symmetrical, drawn anew after three rejected 3/4
versions). Proportions from the frontal capture of the hunter (hunter_front): a domed steel helmet
and a mask of clear planes (brow ridge, nose ridge, cheek plates, a grilled mouth), its eye slits
lit raspberry from within; bone-ringed locks falling on both sides; layered raspberry pauldrons;
a collar of tusks; netted leather and hide lit by two torches, one each side, deep in shadow
down the middle. One gauntlet rests on the hide map pinned to the table, the other is raised
with its claw: three straight parallel blades.

The symmetric figure is painted on the left half and mirrored about the picture's middle; the
forearms, the claw, the table and the old scratches are painted after, over the whole picture."""
import math

from scene import Scene, box, ell, poly, rgb, stroke

from .advisor import reduce
from .kit import INK, IVORY, RASP, outline
from .krigare import skull
from .relief import noise, norm

IW, IH = 480, 180
AX = IW - 1  # a pixel x of the left half is mirrored to AX - x: the axis runs between 239 and 240
EDGE = 128  # the table's far edge
TORCHES = ((50, 40), (AX - 50, 40))

STEEL = ['#09080c', '#17151b', '#27242c', '#3a3640', '#524c55', '#726a70', '#a0948e', '#d8cab8', '#fff2de']
HIDE = ['#0a0607', '#1a100c', '#2e1e14', '#48301e', '#68462a', '#8e6238', '#b8844c']
LOCK = ['#0a0808', '#1c1816', '#302a26', '#4a423a', '#6c6256', '#968a7a']  # going grey: an old chief
WALL = ['#050306', '#0b070a', '#130c0e', '#1c1214', '#281a18', '#38241e']
SLAB = ['#0a0608', '#181012', '#261a1a', '#362622', '#4a342a', '#62463a']
FIRE = ['#5a1a08', '#b8400c', '#f08a1c', '#ffd060', '#fff4c0']
TRIM = [STEEL[1], STEEL[3], STEEL[6], STEEL[7]]

# The left torch's light on the left half (x towards the viewer's left, y down, z towards the
# viewer); the mirror gives the right half the right torch's.
LIT = norm((-0.85, -0.35, 0.42))


def lit(n, side=-1):
    """How much of a torch a surface facing n gets, 0 to 1: the left torch (side -1), or the right
    one (1), its mirror."""
    n = norm(n)
    return max(0.0, -side * n[0] * LIT[0] + n[1] * LIT[1] + n[2] * LIT[2])


class Half(Scene):
    """A canvas that remembers the pixels painted on it: the figure's half, to be mirrored."""

    def __init__(self, w, h):
        super().__init__(w, h)
        self.m = set()

    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[x, y] = rgb(c)
            self.m.add((x, y))


def shade(p, m, ramp, n, amb=0.1, extra=None, dither=0.5, side=-1):
    """Mask m as a plane facing n, lit by the torch; `extra(x, y)` bends it (a gradient, a curve)."""
    v0 = amb + (1 - amb) * lit(n, side)
    p.tone(m, ramp, lambda x, y: v0 + (extra(x, y) if extra else 0), dither)


def curved(p, m, ramp, cx, rx, ny=0.0, amb=0.08, extra=None, dither=0.6, side=-1):
    """Mask m as a surface curving round a vertical axis at x = cx (a limb, a chest)."""
    def f(x, y):
        nx = max(-0.98, min(0.98, (x - cx) / rx))
        v = amb + (1 - amb) * lit((nx, ny, math.sqrt(1 - nx * nx)), side)
        return v + (extra(x, y) if extra else 0)
    p.tone(m, ramp, f, dither)


def tube(p, a, b, ra, rb, ramp, amb=0.06, extra=None, side=-1, dither=0.5, paint=True):
    """A limb from a to b, its radius ra to rb, shaded round its axis. Returns its mask."""
    (ax, ay), (bx, by) = a, b
    n = math.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / n, (by - ay) / n
    m, across = set(), {}
    for y in range(int(min(ay, by) - max(ra, rb)) - 1, int(max(ay, by) + max(ra, rb)) + 2):
        for x in range(int(min(ax, bx) - max(ra, rb)) - 1, int(max(ax, bx) + max(ra, rb)) + 2):
            t = max(0.0, min(1.0, ((x - ax) * ux + (y - ay) * uy) / n))
            r = ra + (rb - ra) * t
            s = ((x - ax) * -uy + (y - ay) * ux) / r
            if math.hypot(x - ax - ux * n * t, y - ay - uy * n * t) < r:
                m.add((x, y))
                across[(x, y)] = max(-0.97, min(0.97, s))
    if paint:
        def f(x, y):
            s = across[(x, y)]
            v = amb + (1 - amb) * lit((-uy * s, ux * s, math.sqrt(1 - s * s)), side)
            return v + (extra(x, y) if extra else 0)
        p.tone(m, ramp, f, dither)
    return m


def darken(p, m, k):
    """Each pixel of m k steps down whichever of the table's ramps its colour is on."""
    down = {}
    for ramp in (SLAB, HIDE, RASP, WALL):
        for i, c in enumerate(ramp):
            down.setdefault(rgb(c), rgb(ramp[max(0, i - k)]))
    for q in m:
        if 0 <= q[0] < IW and 0 <= q[1] < IH and p.a[q] in down:
            p.a[q] = down[p.a[q]]


def edge_(m, k):
    """The pixels of m within k of its outside."""
    return {(x, y) for x, y in m if any((x + d, y) not in m or (x, y + d) not in m for d in range(-k, k + 1))}


# The hall.

def hall(p):
    """Dark stone walls in courses, a lintel, two torches on brackets with their light on the
    stone, and two hide banners hanging between them and the chief, dim so they keep behind him."""
    def wall(x, y):
        d = min(math.hypot(x - tx, (y - ty) * 1.3) for tx, ty in TORCHES)
        return 0.78 - d / 150 + 0.04 * noise(x // 3, y // 3)
    p.tone(box(0, 0, IW - 1, EDGE), WALL, wall, 0.8)
    for row, y in enumerate(range(10, EDGE, 13)):  # the courses: a dark joint, its lower lip lit near a torch
        p.pxs([(x, y) for x in range(IW) if noise(x // 5, row) > -0.85], WALL[0])
        p.pxs([(x, y + 1) for x in range(IW) if wall(x, y) > 0.5], WALL[4])
        for x in range((row % 2) * 17, IW, 34):
            p.line([(x, y + 1), (x, y + 12)], WALL[0])
    lintel = box(0, 0, IW - 1, 7)
    p.tone(lintel, SLAB, lambda x, y: 0.4 - y / 30 + 0.06 * noise(x // 4, 0), 0.4)
    p.line([(0, 8), (IW - 1, 8)], INK)
    for k, (tx, ty) in enumerate(TORCHES):
        p.glow(tx, ty, 46, WALL[5], 0.5)
        p.glow(tx, ty, 26, '#6a3020', 0.55)
        s = -1 if k else 1  # the flame's tip leans towards the middle
        p.line([(tx, ty + 10), (tx, ty + 34)], INK, 4)
        p.line([(tx - 1, ty + 10), (tx - 1, ty + 33)], '#3a2420')
        p.line([(tx - 7, ty + 34), (tx + 7, ty + 34)], INK, 3)
        cage = poly((tx - 6, ty), (tx + 6, ty), (tx + 4, ty + 11), (tx - 4, ty + 11))
        p.fill(cage, '#1a1010')
        for x in (tx - 4, tx, tx + 4):
            p.line([(x, ty), (x, ty + 10)], '#4a3028')
        flame = poly((tx - 6, ty + 1), (tx - 5, ty - 9), (tx - 2, ty - 5), (tx + s, ty - 18), (tx + 3, ty - 8),
                     (tx + 6, ty - 12), (tx + 6, ty + 1))
        p.tone(flame, FIRE, lambda x, y, tx=tx, ty=ty: 1.05 - abs(x - tx) / 8 - (ty - y) / 26, 0.5)
        p.fill(ell(tx - 2, ty - 6, tx + 2, ty), FIRE[4])
    for bx in (106, AX - 106):  # the banners: a hide on a bone rod, cut in two tails, the band's claw mark on it
        rod = stroke([(bx - 30, 14), (bx + 30, 14)], 3)
        p.tone(rod, IVORY, lambda x, y: 0.55 - (y - 13) / 6, 0.3)
        for x in (bx - 30, bx + 30):
            p.fill(ell(x - 2, 12, x + 2, 16), IVORY[3])
        hide = poly((bx - 24, 15), (bx + 24, 15), (bx + 24, 100), (bx, 88), (bx - 24, 100))
        p.tone(hide, HIDE[:5], lambda x, y, bx=bx: 0.42 - abs(x - bx) / 120 - (y - 15) / 260 + 0.05 * noise(x // 2, y // 3), 0.6)
        p.pxs([(x, y) for x, y in hide if (x * 7 + y * 3) % 31 == 0], HIDE[1])  # its spots
        p.pxs(edge_(hide, 2), HIDE[1])
        outline(p, hide)
        for k in range(3):  # three claw marks and the band's ring, in old pigment
            x0 = bx - 9 + k * 7
            p.line([(x0 + 3, 28), (x0 - 1, 56)], RASP[1], 3)
            p.pxs([q for q in stroke([(x0 + 3, 28), (x0, 50)]) if q[1] % 3], RASP[2])
        ring = {(x, y) for x, y in ell(bx - 9, 62, bx + 9, 78) if math.hypot(x - bx, y - 70) > 6.5}
        p.pxs(ring, RASP[1])


# The figure's left half.

def torso(p):
    """His chest under a net of cords, curving away from the torch into deep shadow at the
    middle; the hide vest over it, lit warm, its fur edge bright; the belt's top at the table; the
    bone disc on his chest; behind them the upper arm hanging to the table."""
    arm = poly((169, 100), (190, 96), (192, EDGE + 4), (171, EDGE + 4))
    curved(p, arm, HIDE[:6], 181, 12, amb=0.02, extra=lambda x, y: -0.05 - (y - 100) / 160)
    p.pxs([(x, y) for x, y in arm if ((x + y) % 6 == 0 or (x - y) % 6 == 0) and x > 174], HIDE[1])  # netted too
    outline(p, arm)
    body = poly((239, 56), (226, 58), (212, 64), (198, 72), (190, 90), (189, EDGE + 4), (239, EDGE + 4))
    curved(p, body, HIDE[:5], 239.5, 54, amb=0.0, extra=lambda x, y: -0.1 - 0.4 * max(0.0, 1 - (239.5 - x) / 30) - (y - 70) / 250)
    for x, y in body:  # the net: cords a shade darker, knots lit on the torch's side
        if (x + y) % 7 == 0 or (x - y) % 7 == 0:
            p.px(x, y, HIDE[0])
        if (x + y) % 7 == 0 and (x - y) % 14 == 0 and x < 226:
            p.px(x, y, HIDE[3])
    for x, y in body:  # the chest's lower edge under the net, lit on the torch's side
        cy = 98 - (239.5 - x) ** 2 / 120
        if 0 <= y - cy < 1 and x > 211:
            p.px(x, y, HIDE[0])
            if x < 226:
                p.px(x, y - 1, HIDE[3])
    vest = poly((216, 63), (200, 70), (191, 88), (190, EDGE + 4), (210, EDGE + 4), (212, 100), (220, 70))
    curved(p, vest, HIDE, 239.5, 50, amb=0.2, extra=lambda x, y: 0.05 * noise(x // 2, y) - (y - 70) / 200)
    p.pxs([(x, y) for x, y in vest if (x * 5 + y * 11) % 29 == 0], HIDE[2])  # its pores and scars
    fur = [(x, y) for x, y in vest if (x + 1, y) not in vest or (x + 2, y) not in vest]
    p.pxs(fur, HIDE[5])
    p.pxs([(x + 1, y) for x, y in fur if y % 3 == 0 and (x + 2, y) not in vest], HIDE[6])  # its tufts over the net
    p.pxs([(x + 2, y) for x, y in fur if y % 3 == 1 and (x + 2, y) not in vest], HIDE[4])
    p.pxs([(x + 1, y) for x, y in fur if y % 3 == 2 and (x + 2, y) not in vest], HIDE[0])
    belt = box(189, 120, 239, EDGE + 4)  # the belt's top, at the table's edge
    shade(p, belt, HIDE[:5], (-0.3, -0.3, 0.9), amb=0.0, extra=lambda x, y: -0.35 * max(0.0, 1 - (239.5 - x) / 30) - (y - 120) / 20)
    p.pxs([(x, 120) for x in range(189, 240)], HIDE[4])
    p.pxs([(x, 123) for x in range(192, 236, 6)], STEEL[6])  # its studs
    buckle = box(232, 119, 239, 127)
    p.tone(buckle, IVORY, lambda x, y: 0.5 - (y - 119) / 14, 0.3)
    p.pxs([(x, y) for x in range(234, 240) for y in (121, 122, 123, 124, 125) if not (x > 236 and 122 <= y <= 124)], IVORY[1])
    outline(p, buckle, keep={(239, y) for y in range(IH)})
    disc = ell(232, 97, 247, 112)
    p.tone(disc, IVORY, lambda x, y: 0.75 - (y - 97) / 30 + (232 - x) / 40, 0.4)
    outline(p, disc)
    p.fill(ell(236, 101, 243, 108), RASP[2])
    p.pxs([(237, 103), (238, 102), (237, 104)], RASP[4])
    p.px(238, 103, RASP[5])
    outline(p, vest, keep=body)


def pauldron(p):
    """Three lacquered lames round the shoulder, each tucked under the one above: lit as one ball
    of the shoulder by the torch, a steel rim on each lower edge casting a shade on the lame below,
    a polished highlight on the cap, and a bone horn standing from it."""
    lames = [poly((212, 83), (198, 86), (182, 90), (167, 94), (164, 108), (180, 103), (195, 99), (208, 97)),
             poly((218, 71), (202, 75), (186, 80), (171, 82), (166, 97), (183, 92), (199, 88), (213, 85)),
             poly((221, 62), (207, 58), (191, 60), (179, 68), (171, 84), (186, 81), (202, 76), (219, 73))]
    for k, m in enumerate(lames):  # the lowest first: each lame above overlaps it

        def ball(x, y, k=k):
            nx, ny = (x - 196) / 34, (y - 86) / 34
            nz = math.sqrt(max(0.05, 1 - nx * nx - ny * ny))
            s = max(0.0, 1 - math.hypot(nx + 0.62, ny + 0.5) * 4.5)  # the polished highlight
            return 0.02 + 0.95 * lit((nx, ny, nz)) - 0.08 * (2 - k) + s * 0.6
        p.tone(m, RASP, ball, 0.5)
        low = {(x, y) for x, y in m if (x, y + 1) not in m}
        p.pxs(low, TRIM[2])
        p.pxs([(x, y - 1) for x, y in low if (x, y - 1) in m], TRIM[1])
        p.pxs([(x, y + 1) for x, y in low], RASP[0])  # its shade on the lame below
        p.pxs([(x, y + 2) for x, y in low if x % 2], RASP[1])
        top = [(x, y) for x, y in m if (x, y - 1) not in m]
        p.pxs([q for q in top if q[0] < 200], RASP[5] if k == 2 else RASP[4])
        for x in (180, 194, 208):  # rivets along the rim
            ys = [y for xx, y in low if xx == x]
            if ys:
                p.px(x, ys[0] - 2, TRIM[3])
                p.px(x, ys[0] - 1, STEEL[1])
    every = set().union(*lames)
    outline(p, every)
    horn = stroke([(192, 66), (186, 57), (185, 49), (188, 43)], 3) | stroke([(193, 68), (188, 60)], 4)
    p.tone(horn, IVORY, lambda x, y: 0.95 - (y - 42) / 40 - (x - 184) / 20, 0.3)
    p.pxs([(x, y) for x, y in horn if y % 4 == 0 and 50 < y < 64], IVORY[2])  # its rings
    outline(p, horn, keep=every)


def collar(p):
    """A cord round his neck and the trophies on it: tusks and teeth, the longest at the middle,
    hanging away from the throat."""
    neck = poly((226, 56), (239, 56), (239, 84), (220, 72))
    p.tone(neck, HIDE[:4], lambda x, y: 0.35 - (y - 56) / 60, 0.4)
    cord = lambda x: 64 + 18 * (1 - ((239.5 - x) / 31) ** 2)
    band = {(x, round(cord(x)) + j) for x in range(209, 240) for j in (0, 1)}
    p.pxs(band, RASP[2])
    p.pxs([(x, y) for x, y in band if (x, y - 1) not in band and x < 230], RASP[4])
    p.pxs({(x, y + d) for x, y in band for d in (-1, 2)} - band, INK)
    axis = {(239, yy) for yy in range(IH)}
    for k, x in enumerate((212, 217, 222, 227, 232, 238)):
        y = round(cord(x)) + 2
        dx, dy = norm((x - 239.5, y - 44))
        n = 6 + k * 1.4 if x < 238 else 13
        tusk = stroke([(x, y), (x + dx * n * 0.6, y + dy * n * 0.6), (x + dx * n + (1 if x < 238 else 0), y + dy * n)], 3 if k > 2 else 2)
        if x == 238:
            tusk = {q for q in tusk if q[0] <= 239}
        p.tone(tusk, IVORY, lambda xx, yy, y=y, n=n: 0.98 - (yy - y) / (n + 6) - 0.25 * (xx > 230), 0.3)
        p.pxs([q for q in tusk if (q[0] - 1, q[1]) not in tusk], IVORY[5] if x < 228 else IVORY[3])
        outline(p, tusk, keep=axis)


def locks(p):
    """His locks, falling from under the helmet's rim over the pauldron, beside the mask, each
    ringed with bone, lit on the torch's side."""
    for k, pts in enumerate(([(209, 36), (199, 60), (194, 86)], [(213, 44), (207, 70), (204, 102)],
                             [(217, 52), (214, 74), (213, 92)])):
        lock = stroke(pts, 4)
        y0, y1 = pts[0][1], pts[-1][1]
        for x, y in lock:
            left, right = (x - 1, y) not in lock, (x + 1, y) not in lock
            v = 4.6 if left else 1 if right else 3 if (x - 2, y) not in lock else 2
            v -= (y - y0) / (y1 - y0) * 1.4 + 0.35 * k
            if (y + 2 * k) % 5 == 0 and not left:
                v -= 1  # the twists
            p.px(x, y, LOCK[max(0, min(5, round(v)))])
        outline(p, lock)
        for t in ((0.35, 0.8) if k % 2 else (0.55, 0.92)):  # bone rings
            a, b = pts[0 if t < 0.5 else 1], pts[1 if t < 0.5 else 2]
            u = (t if t < 0.5 else t - 0.5) * 2
            x, y = round(a[0] + (b[0] - a[0]) * u), round(a[1] + (b[1] - a[1]) * u)
            ring = box(x - 2, y, x + 3, y + 2)
            p.tone(ring, IVORY, lambda xx, yy, x=x, y=y: 0.98 - (xx - x + 2) / 8 - (yy - y) / 8 - 0.1 * k, 0)
            p.pxs([(x - 3, y), (x - 3, y + 1), (x - 3, y + 2), (x + 4, y), (x + 4, y + 1), (x + 4, y + 2)], INK)
            p.pxs([(xx, y - 1) for xx in range(x - 2, x + 4)] + [(xx, y + 3) for xx in range(x - 2, x + 4)], INK)


def head(p):
    """The helmet's dome with its crest, the brow ridge, and the mask under it in planes: the cheek
    plates turned to the torch, the front in shade, the nose ridge, the jaw plate, a grille for the
    mouth; the eye slit glowing under the brow."""
    side = poly((212, 34), (219, 37), (219, 54), (214, 56), (211, 46))  # the helmet's sides behind the mask
    shade(p, side, STEEL, (-0.9, 0.2, 0.2), amb=0.02, extra=lambda x, y: -0.25)
    outline(p, side)
    dome = {(x, y) for x, y in ell(215, 9, 264, 58) if y <= 42 and x <= 239}

    def sphere(x, y):
        nx, ny = (x - 239.5) / 25, (y - 33) / 24
        nz = math.sqrt(max(0.02, 1 - nx * nx - ny * ny))
        s = max(0.0, 1 - math.hypot(nx + 0.55, ny + 0.45) * 3.2)  # the torch's hard highlight
        return -0.1 + 0.85 * lit((nx, ny, nz)) - 0.3 * max(0.0, 1 - abs(nx) * 1.6) + s * 0.9  # dark down the middle, away from both torches
    p.tone(dome, STEEL, sphere, 0.55)
    crest = poly((235, 10), (239, 9), (239, 36), (235, 34))  # one ridge from brow to nape, its spine lit by both torches
    shade(p, crest, STEEL, (-0.3, -0.25, 0.9), amb=0.0, extra=lambda x, y: -0.12 - (y - 9) / 80 + (x - 235) / 14)
    p.pxs([(239, y) for y in range(9, 36)], STEEL[7])
    p.pxs([(238, y) for y in range(10, 35) if y % 3], STEEL[6])
    p.pxs([(234, y) for y in range(12, 34)], STEEL[1])  # the crease at its foot
    brow = poly((213, 31), (239, 35), (239, 42), (216, 38))
    shade(p, brow, STEEL, (-0.45, -0.6, 0.65), extra=lambda x, y: 0.2 - (y - 31) / 22 - (x - 213) / 110)
    p.pxs([(x, y) for x, y in brow if (x, y - 1) not in brow], STEEL[7])
    p.pxs([(x, y + 1) for x, y in brow if (x, y - 1) not in brow and x < 232], STEEL[6])
    p.pxs([(x, y + 1) for x, y in brow if (x, y + 1) not in brow], INK)  # the shadow under the brow
    p.pxs([(x, y + 2) for x, y in brow if (x, y + 1) not in brow], STEEL[0])
    outline(p, dome | brow | crest, keep=side)
    mask = poly((217, 39), (239, 43), (239, 70), (235, 70), (225, 61), (218, 50))
    cheek = poly((217, 39), (226, 41), (230, 58), (225, 61), (218, 50))
    jaw = poly((225, 61), (230, 58), (239, 63), (239, 70), (235, 70))
    nose = poly((235, 43), (239, 43), (239, 59), (237, 59))
    front = mask - cheek - jaw - nose
    shade(p, front, STEEL, (-0.15, 0.1, 0.98), amb=0.0, extra=lambda x, y: -0.26 - (y - 44) / 70)
    shade(p, cheek, STEEL, (-0.8, 0.05, 0.6), extra=lambda x, y: -0.16 + (y - 40) / 160 - (x - 217) / 45)
    shade(p, jaw, STEEL, (-0.3, 0.6, 0.75), amb=0.02, extra=lambda x, y: -(y - 58) / 40)
    shade(p, nose, STEEL, (-0.65, 0.05, 0.75), extra=lambda x, y: -(y - 43) / 70)
    p.pxs([(x, y) for x, y in cheek if (x + 1, y) not in cheek and (x + 1, y) in mask], STEEL[7])  # the cheek's ridge
    p.pxs([(x + 1, y) for x, y in cheek if (x + 1, y) not in cheek and (x + 1, y) in front], STEEL[1])
    p.pxs([(x, y) for x, y in jaw if (x, y - 1) not in jaw], STEEL[5])
    p.pxs([(x - 1, y) for x, y in nose if (x - 1, y) in front], STEEL[1])  # the nose's crease
    p.pxs([(239, y) for y in range(44, 59)], STEEL[5])  # its crest
    for y in (61, 64, 67):  # the mouth's grille
        p.pxs([(x, y) for x in range(233 + (y - 61) // 3, 240)], INK)
        p.pxs([(x, y + 1) for x in range(234 + (y - 61) // 3, 240)], STEEL[4])
    tusk = stroke([(225, 61), (221, 66), (222, 72)], 2)  # a short tusk from each cheek's corner
    p.tone(tusk, IVORY, lambda x, y: 0.95 - (y - 61) / 16, 0)
    outline(p, mask | tusk, keep=dome | brow)
    slit = {(x, 45) for x in range(225, 235)} | {(x, y) for x in range(227, 234) for y in (44, 46)}
    p.pxs({(x + dx, y + dy) for x, y in slit for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0))} - slit, STEEL[0])
    p.pxs(slit, RASP[4])
    p.pxs([(x, 45) for x in range(228, 234)], RASP[5])
    p.pxs([(x, y) for x in range(226, 235) for y in (42, 48) if (x + y) % 2], RASP[1])  # its glow on the steel round it


def figure(p):
    """The chief's left half painted on its own canvas, then mirrored over the picture."""
    h = Half(IW, IH)
    torso(h)
    collar(h)
    pauldron(h)
    locks(h)
    head(h)
    half = {(x, y) for x, y in h.m if x <= 239}
    for x, y in half:
        p.a[x, y] = h.a[x, y]
        p.a[AX - x, y] = h.a[x, y]
    body = half | {(AX - x, y) for x, y in half}
    rim = [(x, y) for x, y in body if x < 236 and y < EDGE and (x - 1, y) not in body and (x - 2, y) not in body]
    for x, y in rim:  # the torches' light on his outer edges
        p.a[x, y] = rgb(FIRE[2] if y > 90 else FIRE[3])
        p.a[AX - x, y] = p.a[x, y]
    return body


# The table and the asymmetric pieces.

def table(p):
    """The stone slab, the hide map pinned on it with the conquest's lands in raspberry lines, and
    trophies at its ends."""
    top = box(0, EDGE, IW - 1, 160)
    p.tone(top, SLAB, lambda x, y: 0.55 - abs(x - 239.5) / 600 + (y - EDGE) / 120 + 0.05 * noise(x // 3, y // 2), 0.6)
    p.line([(0, EDGE), (IW - 1, EDGE)], SLAB[5])
    p.line([(0, EDGE - 1), (IW - 1, EDGE - 1)], INK)
    front = box(0, 161, IW - 1, IH - 1)
    p.tone(front, SLAB, lambda x, y: 0.3 - (y - 161) / 50 + 0.04 * noise(x // 4, y // 3), 0.5)
    p.line([(0, 160), (IW - 1, 160)], SLAB[5])
    p.line([(0, 161), (IW - 1, 161)], INK)
    for k in range(10):  # chisel marks on its face
        x = 14 + k * 50
        p.line([(x, 166), (x + 6, 173)], SLAB[0])
        p.line([(x + 1, 166), (x + 7, 173)], SLAB[3])
    sheet = poly((156, 133), (324, 133), (340, 158), (140, 158))
    p.tone(sheet, HIDE[2:], lambda x, y: 0.55 - abs(x - 240) / 400 + (y - 133) / 90 + 0.05 * noise(x // 2, y), 0.6)
    p.pxs(edge_(sheet, 1), HIDE[2])
    outline(p, sheet)
    for x, y in ((157, 134), (323, 134), (141, 157), (339, 157)):  # bone pegs at its corners
        p.pxs([(x, y), (x + 1, y)], IVORY[4])
        p.px(x, y + 1, IVORY[1])
    coast = [(172, 150), (186, 140), (206, 143), (224, 137), (246, 140), (266, 136), (290, 142), (308, 139), (318, 149),
             (300, 154), (272, 151), (244, 155), (214, 152), (190, 155), (172, 150)]
    borders = [[(206, 143), (210, 153)], [(246, 140), (242, 155)], [(266, 136), (276, 151)], [(224, 137), (226, 146), (244, 147)],
               [(290, 142), (292, 153)]]
    held = poly((246, 140), (266, 136), (276, 151), (244, 155), (244, 147))  # the band's lands, hatched
    p.pxs([(x, y) for x, y in held if (x + y) % 3 == 0], RASP[2])
    for line in [coast] + borders:
        p.pxs(stroke(line), RASP[3])
    p.pxs([(x, y - 1) for x, y in stroke(coast)], RASP[4])
    for x, y in ((256, 145), (196, 148)):  # carved marks on the holdings
        p.pxs([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], RASP[5])
    skull(p, 92, 118, 'man')
    skull(p, 108, 120, 'man')
    skull(p, 372, 111, 'beast')
    for x0, x1 in ((90, 120), (370, 386)):  # their shadows on the stone
        p.pxs([(x, EDGE + 2) for x in range(x0, x1)], SLAB[0])


def resting(p):
    """His right arm at rest: the elbow at the table's edge, the forearm laid inwards on the map in
    a leather wrap under a lacquered bracer, the steel gauntlet flat at its end, four fingers on
    the hide and the thumb along the inner side."""
    arm = tube(p, (180, 130), (213, 146), 8, 6.5, None, paint=False) | tube(p, (209, 144), (226, 154), 7, 6, None, paint=False)
    darken(p, {(x - 1, y + 4) for x, y in arm} - arm, 2)  # its shadow on the map and the stone, the torch high on the left
    fore = tube(p, (180, 130), (213, 146), 8, 6.5, HIDE[1:], extra=lambda x, y: 0.1)
    bracer = tube(p, (186, 133), (203, 141), 8.5, 7.5, RASP[:5], extra=lambda x, y: -0.05)
    for cx, cy in ((186, 133), (203, 141)):  # its steel rims
        p.pxs([q for q in bracer if abs((q[0] - cx) * 0.9 + (q[1] - cy) * 0.44) < 1.2], TRIM[2])
    p.pxs([(x, y) for x, y in fore - bracer if (x + y) % 4 == 0], HIDE[1])  # the wrap's turns
    outline(p, fore | bracer)
    fingers = set()
    for k in range(4):  # the fingers, fanned a little, their joints lit
        a = (221 + k * 1.2, 142 + k * 3.4)
        b = (a[0] + 10 - k * 0.5, a[1] + 5 + k * 1.8)
        f = tube(p, a, b, 1.8, 1.5, STEEL, extra=lambda x, y: 0.12 - 0.04 * k)
        p.pxs([(x, y) for x, y in f if (x, y + 1) not in f], STEEL[1])  # its underside, against the next
        p.pxs([(round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t) - 1) for t in (0.3, 0.7)], STEEL[7])
        p.px(round(b[0]), round(b[1]), STEEL[1])  # its clawed tip
        fingers |= f
    hand = tube(p, (209, 144), (216, 147), 7, 6.5, STEEL, extra=lambda x, y: 0.12)
    p.pxs([(x, y) for x, y in hand if (x, y - 1) not in hand], STEEL[7])
    p.pxs([(213, 145), (217, 146)], STEEL[8])  # rivets on the back of the hand
    thumb = tube(p, (215, 140), (227, 140), 2.5, 2, STEEL, extra=lambda x, y: 0.1)
    outline(p, hand | fingers | thumb)

def raised(p):
    """His left arm raised from the elbow on the table: the bracer, the steel housing along the back
    of the wrist, the fist, its back to us, and the claw: three straight parallel blades from the
    housing out past the knuckles, lit on their right edges by the right torch."""
    elbow, wrist = (302, 132), (314, 100)
    fore = tube(p, elbow, wrist, 8, 6.5, HIDE[1:], side=1, extra=lambda x, y: 0.1)
    bracer = tube(p, (305, 122), (311, 107), 8.5, 7.5, RASP[:5], side=1, extra=lambda x, y: -0.05)
    for cx, cy in ((305, 122), (311, 107)):  # its steel rims
        p.pxs([q for q in bracer if abs((q[0] - cx) * 0.35 + (q[1] - cy) * -0.94) < 1.2], TRIM[2])
    p.pxs([(x, y) for x, y in fore - bracer if (x + y) % 4 == 0], HIDE[1])
    outline(p, fore | bracer)
    d = norm((wrist[0] - elbow[0], wrist[1] - elbow[1]))
    q = (-d[1], d[0])  # across the hand, towards the viewer's right
    at = lambda u, v: (wrist[0] + d[0] * u + q[0] * v, wrist[1] + d[1] * u + q[1] * v)  # u along the forearm, v across
    back = poly(at(-1, -8), at(-1, 8), at(13, 8.5), at(13, -8.5))  # the back of the hand, to us
    shade(p, back, STEEL, (0.3, -0.25, 0.9), side=1, extra=lambda x, y: (x - 312) / 70 - 0.05)
    knuckles = set()
    for k, v in enumerate((-6, -2, 2, 6)):  # the curled fingers' knuckles along its top
        cx, cy = at(14.5, v)
        f = ell(cx - 2.4, cy - 2.4, cx + 2.4, cy + 2.4)
        shade(p, f, STEEL, (0.2, -0.6, 0.75), side=1, extra=lambda x, y, cy=cy: -(y - cy) / 8 + 0.05 * k)
        knuckles |= f
    thumb = tube(p, at(1, -8), at(9, -11), 3, 2.5, STEEL, side=1, extra=lambda x, y: -0.05)
    outline(p, back | knuckles | thumb)
    for v in (-4, 0, 4):  # the gaps between the fingers
        p.px(*map(round, at(15.5, v)), STEEL[0])
    roots = [(*at(6, 5 * k), 46 - abs(k) * 4) for k in (-1, 0, 1)]
    housing = tube(p, at(-4, 0), at(9, 0), 6, 6, STEEL, side=1, extra=lambda x, y: 0.1)
    for u in (-1, 3, 7):  # its ribs
        p.pxs(stroke([at(u, -5), at(u, 5)]), STEEL[2])
    p.pxs(stroke([at(-3, 4), at(8, 4)]), STEEL[7])
    outline(p, housing, keep=back)
    blades = set()
    for bx, by, n in roots:
        blades |= stroke([(bx, by), (bx + d[0] * (n - 6), by + d[1] * (n - 6))], 3) | stroke([(bx, by), (bx + d[0] * n, by + d[1] * n)], 1)
    outline(p, blades, keep=housing | back | knuckles)
    for bx, by, n in roots:
        core = stroke([(bx, by), (bx + d[0] * (n - 6), by + d[1] * (n - 6))], 3)
        p.fill(core, STEEL[4])
        p.pxs([(x, y) for x, y in core if (x + 1, y) not in core], STEEL[7])
        p.pxs([(x, y) for x, y in core if (x - 1, y) not in core], STEEL[2])
        p.pxs(stroke([(bx + d[0] * (n - 6), by + d[1] * (n - 6)), (bx + d[0] * n, by + d[1] * n)]), STEEL[6])
        g = (round(bx + d[0] * n * 0.62) + 1, round(by + d[1] * n * 0.62))
        p.pxs([g, (g[0], g[1] + 1)], STEEL[8])

def wear(p):
    """An old chief's helmet: a few long scratches across the dome and a notch in the brow, on one
    side only."""
    for a, b in (((248, 14), (258, 24)), ((244, 20), (249, 27)), ((224, 24), (229, 31))):
        line = stroke([a, b])
        p.pxs(line, STEEL[1])
        p.pxs([(x, y + 1) for x, y in line if (x, y + 1) not in line], STEEL[6])
    p.pxs([(250, 37), (251, 38), (250, 38)], INK)

def advisor_krigare():
    p = Scene(IW, IH)
    hall(p)
    figure(p)
    wear(p)
    table(p)
    resting(p)
    raised(p)
    return reduce(p)
