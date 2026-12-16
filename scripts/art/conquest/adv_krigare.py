"""The Krigare advisor: the war band's old chief seen square on, seated behind the stone war table
of his hall (the user, 2026-12-16: frontal and symmetrical, drawn anew after three rejected 3/4
versions). Proportions from the frontal capture of the hunter (hunter_front): a domed steel helmet
and a mask of clear planes (brow ridge, nose ridge, cheek plates, a grilled mouth), its eye slits
lit raspberry from within; bone-ringed locks falling on both sides; layered raspberry pauldrons;
a collar of tusks; netted leather and hide lit by two torches, one each side, deep in shadow
down the middle. One gauntlet rests on the hide map pinned to the table, the other is raised
with its claw: three straight parallel blades.

The body is traced from the game's hunter posed by the shots harness (`npm run shots -- --target
hunter --scene wartable`, cut out in conquest-art/hunter_wartable): arms on the real skeleton,
square to the camera (the user, 2026-12-16, after the freehand body read dislocated). The mask,
locks, collar and plates are painted on the left half and mirrored onto it; the claw, the net,
the table and the old scratches over the whole picture."""
import math

from scene import Scene, box, ell, poly, rgb, stroke

from .advisor import reduce
from .kit import INK, IVORY, RASP, outline
from .krigare import skull
from .relief import noise, norm

IW, IH = 480, 180
AX = IW - 1  # a pixel x of the left half is mirrored to AX - x: the axis runs between 239 and 240
EDGE = 142  # the table's far edge
DY = 17  # the painted head, collar, locks and plates, laid out 17 px higher, moved down onto the traced body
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


def chief_kinds():
    """How the hunter's capture (posed by the shots harness's scene wartable) is inked as the chief:
    his silver plates steel, the olive net over his skin warm hide, his copper locks and rings dark
    and greying, the black straps and belt night."""
    lum = lambda r, g, b: 0.3 * r + 0.59 * g + 0.11 * b
    return [
        (lambda r, g, b, u, v: lum(r, g, b) < 24, LOCK[:3], 0.0, 0.1),
        (lambda r, g, b, u, v: r > g + 12 and r > b + 20, LOCK[1:], 0.08, 0.45),
        (lambda r, g, b, u, v: lum(r, g, b) < 105 and g >= b + 5, HIDE[:7], 0.07, 0.4),
        (lambda r, g, b, u, v: True, STEEL[1:8], 0.1, 0.78),
    ]


def chief(p):
    """The hunter's capture, square on, his belly hidden by the table but for the forearm laid on
    it."""
    arm = poly((227, 131), (266, 131), (303, 138), (305, 166), (228, 166))  # the forearm and fist laid on it
    clip = {(x, y) for x in range(IW) for y in range(IH) if y < EDGE} | arm
    body = p.figure('conquest-art/hunter_wartable', 146, 25, 154, chief_kinds(), o=INK, stable=True, clip=clip)
    darken(p, {(x + 1, y + 3) for x, y in body & arm} - body, 2)  # the forearm's shadow on the map
    steel = {rgb(c): k for k, c in enumerate(STEEL)}
    for x, y in body:  # the hunter's plate over his left breast as the hide of the other side: a chest seen square
        if 236 <= x <= 292 and 92 <= y < EDGE - 4 and p.a[x, y] in steel:
            p.a[x, y] = rgb(HIDE[max(1, min(6, steel[p.a[x, y]] - 1))])
    return body


def figure(p):
    """The traced body, then the chief's painted pieces: their left half on its own canvas, moved
    down onto the body and mirrored over the picture."""
    body = chief(p)
    raised = {q: p.a[q] for q in body if q[0] < 205 and q[1] < EDGE}  # the raised arm, as traced
    h = Half(IW, IH)
    collar(h)
    pauldron(h)
    locks(h)
    head(h)
    half = {(x, y) for x, y in h.m if x <= 239 and y + DY < IH}
    for x, y in half:
        p.a[x, y + DY] = h.a[x, y]
        p.a[AX - x, y + DY] = h.a[x, y]
    painted = {(x, y + DY) for x, y in half} | {(AX - x, y + DY) for x, y in half}
    # The raised arm passes in front of its pauldron (the user, 2026-12-16): drawn again over the
    # plate, inked where it crosses it, its thin shadow on the plate beside it.
    lacquer = {rgb(c) for c in RASP + TRIM + [INK]}
    plate = {(x, y + DY) for x, y in half if x < 222 and h.a[x, y] in lacquer}  # not his locks, in front of it
    upper = poly((158, 107), (204, 103), (206, 140), (150, 140))  # his upper arm, a clean top edge over the plate
    guard = {rgb(c): rgb(HIDE[5]) for c in STEEL[5:] + LOCK[5:]}  # the hunter's own shoulder guard, as the arm's hide
    raised = {q: guard.get(c, c) if q in upper else c for q, c in raised.items() if q in upper or q not in painted}
    plate -= set(raised)
    for q, c in raised.items():
        p.a[q] = c
    outline(p, {q for q in raised}, keep=set(raised) | (body - plate))
    darken(p, {(x, y - d) for x, y in raised for d in (1, 2)} & plate - set(raised), 2)
    body |= painted
    rim = [(x, y) for x, y in body if x < 236 and y < EDGE and (x - 1, y) not in body and (x - 2, y) not in body]
    for x, y in rim:  # the torches' light on his outer edges
        p.a[x, y] = rgb(FIRE[2] if y > 100 else FIRE[3])
    rim = [(x, y) for x, y in body if x > 243 and y < EDGE and (x + 1, y) not in body and (x + 2, y) not in body]
    for x, y in rim:
        p.a[x, y] = rgb(FIRE[2] if y > 100 else FIRE[3])
    return body

def table(p):
    """The stone slab, the hide map pinned on it with the conquest's lands in raspberry lines, and
    trophies at its ends."""
    top = box(0, EDGE, IW - 1, 164)
    p.tone(top, SLAB, lambda x, y: 0.55 - abs(x - 239.5) / 600 + (y - EDGE) / 120 + 0.05 * noise(x // 3, y // 2), 0.6)
    p.line([(0, EDGE), (IW - 1, EDGE)], SLAB[5])
    p.line([(0, EDGE - 1), (IW - 1, EDGE - 1)], INK)
    front = box(0, 165, IW - 1, IH - 1)
    p.tone(front, SLAB, lambda x, y: 0.3 - (y - 165) / 40 + 0.04 * noise(x // 4, y // 3), 0.5)
    p.line([(0, 164), (IW - 1, 164)], SLAB[5])
    p.line([(0, 165), (IW - 1, 165)], INK)
    for k in range(10):  # chisel marks on its face
        x = 14 + k * 50
        p.line([(x, 169), (x + 5, 175)], SLAB[0])
        p.line([(x + 1, 169), (x + 6, 175)], SLAB[3])
    M = lambda *pts: [(x, round(143 + (y - 133) * 0.8)) for x, y in pts]  # the map's layout, laid on the top
    sheet = poly(*M((156, 133), (324, 133), (340, 158), (140, 158)))
    p.tone(sheet, HIDE[2:], lambda x, y: 0.55 - abs(x - 240) / 400 + (y - 143) / 72 + 0.05 * noise(x // 2, y), 0.6)
    p.pxs(edge_(sheet, 1), HIDE[2])
    outline(p, sheet)
    for x, y in M((157, 134), (323, 134), (141, 157), (339, 157)):  # bone pegs at its corners
        p.pxs([(x, y), (x + 1, y)], IVORY[4])
        p.px(x, y + 1, IVORY[1])
    coast = M((172, 150), (186, 140), (206, 143), (224, 137), (246, 140), (266, 136), (290, 142), (308, 139), (318, 149),
             (300, 154), (272, 151), (244, 155), (214, 152), (190, 155), (172, 150))
    borders = [M((206, 143), (210, 153)), M((246, 140), (242, 155)), M((266, 136), (276, 151)), M((224, 137), (226, 146), (244, 147)),
               M((290, 142), (292, 153))]
    held = poly(*M((246, 140), (266, 136), (276, 151), (244, 155), (244, 147)))  # the band's lands, hatched
    p.pxs([(x, y) for x, y in held if (x + y) % 3 == 0], RASP[2])
    for line in [coast] + borders:
        p.pxs(stroke(line), RASP[3])
    p.pxs([(x, y - 1) for x, y in stroke(coast)], RASP[4])
    for x, y in M((256, 145), (196, 148)):  # carved marks on the holdings
        p.pxs([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], RASP[5])
    skull(p, 92, 130, 'man')
    skull(p, 108, 132, 'man')
    skull(p, 372, 123, 'beast')
    for x0, x1 in ((90, 120), (370, 386)):  # their shadows on the stone
        p.pxs([(x, EDGE + 2) for x in range(x0, x1)], SLAB[0])


def net(p, body):
    """The net of cords over his chest and arms, a shade darker on the traced hide, a knot lit where
    two cross; his chest falls to deep shadow down the middle, away from both torches."""
    hide = {rgb(c): k for k, c in enumerate(HIDE)}
    for x, y in body:
        k = hide.get(p.a[x, y])
        if k is None or y < 90 or (225 <= x <= 262 and y > 130):  # not the fist
            continue
        k -= abs(x - 239.5) < 16 and k > 1
        if (x + y) % 6 == 0 or (x - y) % 6 == 0:
            k -= 1
        if (x + y) % 6 == 0 and (x - y) % 12 == 0 and abs(x - 239.5) > 20:
            k += 2
        p.a[x, y] = rgb(HIDE[max(0, min(6, k))])


def claw(p):
    """The claw on his raised right wrist: a steel housing on the back of the bracer, and three
    straight parallel blades from it, thin over the back of the fist so it still shows, then out
    past the knuckles, lit on their left edges by the left torch."""
    housing = box(160, 70, 173, 77)
    shade(p, housing, STEEL, (-0.4, -0.2, 0.9), extra=lambda x, y: -(x - 160) / 40)
    p.line([(161, 74), (172, 74)], STEEL[2])
    p.pxs([(x, 70) for x in range(160, 174)], STEEL[7])
    outline(p, housing)
    xs = (161, 166, 171)
    for x in xs:  # over the fist: a thin edge, its shadow beside it
        p.pxs([(x, y) for y in range(50, 70)], STEEL[6])
        p.pxs([(x + 1, y) for y in range(50, 70)], INK)
    blades = set()
    for x in xs:
        blades |= box(x - 1, 20, x + 1, 49) | {(x, y) for y in range(13, 20)}
    outline(p, blades)
    for x in xs:
        p.pxs([(x - 1, y) for y in range(20, 50)], STEEL[7])
        p.pxs([(x, y) for y in range(20, 50)], STEEL[4])
        p.pxs([(x + 1, y) for y in range(20, 50)], STEEL[2])
        p.pxs([(x, y) for y in range(13, 20)], STEEL[6])
        p.pxs([(x - 1, 34), (x - 1, 35)], STEEL[8])


def wear(p):
    """An old chief's helmet: a few long scratches across the dome and a notch in the brow, on one
    side only."""
    for a, b in (((248, 31), (258, 41)), ((244, 37), (249, 44)), ((224, 41), (229, 48))):
        line = stroke([a, b])
        p.pxs(line, STEEL[1])
        p.pxs([(x, y + 1) for x, y in line if (x, y + 1) not in line], STEEL[6])
    p.pxs([(250, 54), (251, 55), (250, 55)], INK)

def advisor_krigare():
    p = Scene(IW, IH)
    hall(p)
    table(p)
    body = figure(p)
    net(p, body)
    claw(p)
    wear(p)
    return reduce(p)
