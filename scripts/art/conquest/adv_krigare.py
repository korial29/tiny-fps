"""The Krigare advisor: the war band's old chief in his trophy hall, traced from a capture of the
hunter turned three quarters: a bone mask with glowing slits and tusks, bone rings on his locks, a
cord of teeth, a beast's skull on his lacquered pauldron. His claw (three straight blades on his
wrist) rests on the stone where the coast's map is carved, its grooves filled with glowing
raspberry pigment. Torches behind him."""
import math

from scene import Scene, box, ell, poly, stroke

from .advisor import reduce
from .kit import ANY, GOLD, INK, IVORY, LIGHT, RASP, SAND, SILVER
from .krigare import skull

IW, IH = 480, 180
CX = 300
X0 = 231  # the capture's left edge
BONE = ['#241e1a', '#463c32', '#74685a', '#a49882', '#d2c8b0', '#f2ead6']
STONE = ['#0a0608', '#1a1012', '#2c1c1c', '#422a26', '#5c3c32', '#7a5444']
FIRE = ['#5a1a08', '#b8400c', '#f08a1c', '#ffd060', '#fff4c0']
HIDE = ['#140c08', '#2a1a10', '#46301c', '#64462a', '#86643c', '#a8865a']


def hall(p):
    """The hall: rough stone walls, two torches, hides stretched on frames, skulls on shelves."""
    wall = box(0, 0, IW - 1, IH - 1)
    p.tone(wall, STONE, lambda x, y: 0.55 - min(abs(x - 46), abs(x - 446)) / 260 - y / 500 + 0.08 * math.sin(x * 0.21 + math.sin(y * 0.13) * 2), 0.7)
    for k in range(60):  # the stones' joints
        x0, y0 = (k * 83) % IW, (k * 37) % 120
        p.line([(x0, y0), (x0 + 14 + k % 9, y0 + (k % 3) - 1)], STONE[0])
        p.line([(x0, y0 + 1), (x0 + 12 + k % 9, y0 + 1 + (k % 3) - 1)], STONE[3])
    for tx in (46, 446):  # the torches: an iron cage on a bracket, the flame, its light on the wall
        p.glow(tx, 40, 70, STONE[4], 0.35)
        p.glow(tx, 40, 34, '#8c4a2c', 0.45)
        p.line([(tx, 60), (tx, 82)], INK, 4)
        p.line([(tx - 6, 82), (tx + 6, 82)], INK, 3)
        cage = poly((tx - 6, 48), (tx + 6, 48), (tx + 4, 60), (tx - 4, 60))
        p.fill(cage, '#1a1010')
        for x in (tx - 4, tx, tx + 4):
            p.line([(x, 48), (x, 60)], '#3a2a2a')
        flame = poly((tx - 6, 48), (tx - 4, 36), (tx - 1, 40), (tx + 1, 26), (tx + 4, 38), (tx + 6, 34), (tx + 6, 48))
        p.tone(flame, FIRE, lambda x, y, tx=tx: 1.0 - abs(x - tx) / 9 - (48 - y) / 40, 0.5)
        p.fill(ell(tx - 2, 40, tx + 2, 47), FIRE[4])
    for hx in (130, 392):  # hides stretched on frames of bone
        hide = poly((hx - 26, 20), (hx + 24, 16), (hx + 30, 60), (hx + 18, 92), (hx - 22, 96), (hx - 32, 56))
        p.tone(hide, HIDE, lambda x, y, hx=hx: 0.5 - abs(x - hx) / 90 + 0.05 * math.sin(x * 0.15 + y * 0.1), 0.5)
        p.pxs([(x, y) for x, y in hide if (x * 3 + y * 5) % 23 == 0], HIDE[1])  # its spots
        edge = {(x, y) for x, y in hide if any((x + dx, y + dy) not in hide for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)))}
        p.pxs(edge, HIDE[1])
        glyph = [(hx + round(9 * math.cos(t / 3) * (1 - t / 40)), 56 + round(9 * math.sin(t / 3) * (1 - t / 40))) for t in range(40)]
        p.pxs(glyph, RASP[2])  # a spiral in the band's pigment, and three claw marks
        for k in range(3):
            p.line([(hx - 14 + k * 5, 26), (hx - 18 + k * 5, 40)], RASP[2])
        for a, b in (((hx - 34, 12), (hx + 32, 10)), ((hx - 34, 100), (hx + 30, 98)), ((hx - 34, 12), (hx - 34, 100)), ((hx + 32, 10), (hx + 32, 98))):
            p.line([a, b], IVORY[2], 3)
            p.line([a, b], IVORY[3])
        for x, y in ((hx - 26, 20), (hx + 24, 16), (hx + 18, 92), (hx - 22, 96)):
            p.line([(x, y), (x + (-6 if x < hx else 6), y + (-6 if y < 50 else 4))], SAND[2])
    for x in range(20, IW, 58):  # skulls on a shelf along the wall
        if abs(x - CX) > 70:
            skull(p, x, 104, 'man' if x % 3 else 'beast' if x < 400 else 'man')
    p.fill(box(0, 116, IW - 1, 119), STONE[0])
    p.line([(0, 116), (IW - 1, 116)], STONE[4])


def slab(p):
    """The stone table and the coast carved in it: deep grooves for the shore and the borders, the
    pigment in them glowing, bone pegs on the band's holdings."""
    top = poly((0, 134), (IW - 1, 134), (IW - 1, 160), (0, 160))
    p.tone(top, STONE, lambda x, y: 0.62 - abs(x - CX) / 700 + 0.06 * math.sin(x * 0.7 + y * 1.3), 0.6)
    front = box(0, 161, IW - 1, IH - 1)
    p.tone(front, STONE, lambda x, y: 0.32 - (y - 161) / 60 + 0.05 * math.sin(x * 0.3), 0.5)
    p.line([(0, 134), (IW - 1, 134)], STONE[5])
    p.line([(0, 160), (IW - 1, 160)], STONE[4])
    p.line([(0, 161), (IW - 1, 161)], INK)
    for k in range(9):  # chisel marks on the front
        x = 18 + k * 53
        p.line([(x, 166), (x + 8, 174)], STONE[0])
    coast = [(40, 156), (70, 146), (110, 150), (150, 140), (200, 144), (250, 138), (300, 142), (350, 138), (400, 146), (440, 142)]
    rivers = [[(110, 150), (118, 157)], [(250, 138), (246, 150), (258, 157)], [(350, 138), (356, 148)]]
    for line in [coast] + rivers:
        groove = stroke(line, 2)
        p.pxs(groove, RASP[1])
        p.pxs([(x, y) for x, y in stroke(line)], RASP[4])
        p.pxs([(x, y - 2) for x, y in stroke(line)], STONE[0])
        p.pxs([(x, y + 2) for x, y in stroke(line)], STONE[5])
    for x, y in ((130, 145), (226, 141), (380, 141)):  # bone pegs on the holdings
        p.line([(x, y), (x, y - 7)], IVORY[3], 2)
        p.px(x, y - 8, IVORY[5])
        p.px(x + 1, y, INK)
    p.glow(250, 150, 110, RASP[1], 0.18)


HEAD = [(0.38, 0.0), (0.82, 0.0), (0.82, 0.2), (0.64, 0.3), (0.56, 0.44), (0.38, 0.44), (0.33, 0.24)]  # the helmet in the capture, 0 to 1


def inside(u, v, poly_):
    """Whether (u, v) is inside the polygon (even-odd rule)."""
    hit = False
    for (x0, y0), (x1, y1) in zip(poly_, poly_[1:] + poly_[:1]):
        if (y0 > v) != (y1 > v) and u < x0 + (v - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def chief_kinds():
    """How the hunter's capture is inked as the chief: his helmet a bone mask, the tan rings on his
    locks bone, his netted hide brown, his plates the band's raspberry lacquer, his dark locks and
    straps night."""
    lum = lambda r, g, b: 0.3 * r + 0.59 * g + 0.11 * b
    return [
        (lambda r, g, b, u, v: lum(r, g, b) < 30, ['#08060a', '#140c10', '#22161a'], 0.0, 0.12),
        (lambda r, g, b, u, v: r > b * 1.2 and lum(r, g, b) > 70 and v < 0.6, BONE[2:], 0.25, 0.7),
        (lambda r, g, b, u, v: inside(u, v, HEAD), BONE, 0.1, 0.75),
        (lambda r, g, b, u, v: b > r + 3 and lum(r, g, b) > 80, RASP[:5], 0.2, 0.85),
        (ANY, HIDE[1:5], 0.06, 0.32),
    ]


def chief(p):
    """The hunter's capture as the chief, turned three quarters, the stone hiding him below its
    edge."""
    clip = {(x, y) for x in range(IW) for y in range(IH) if y < 134 or x < X0 + 34}  # but the claw's hand
    return p.figure('conquest-art/hunter_story', X0, 6, 160, chief_kinds(), o=INK, stable=True, clip=clip, crop=(0, 0, 246, 300),
                    rim=FIRE[3], side=(1, 0))


def smooth(p, region, k=2):
    """Each pixel of `region` takes the commonest colour round it (a (2k+1) square): the capture's
    specks gone, its planes kept."""
    was = {q: p.a[q] for q in region}
    for x, y in sorted(region):
        near = [was[q] for q in ((x + i, y + j) for i in range(-k, k + 1) for j in range(-k, k + 1)) if q in was]
        p.a[x, y] = max(sorted(set(near)), key=near.count)


def hide(p, body):
    """His netted hide in clear values: lit by the torch on his right, falling to deep shadow on his
    left, no speck; the mesh's cords a shade darker across it, a knot lit where they cross on the
    lit side."""
    from scene import rgb
    skin = {rgb(c) for c in HIDE}
    dark = {rgb(c) for c in ('#08060a', '#140c10', '#22161a')}
    on = {(x, y) for x, y in body if y < 134 and (p.a[x, y] in skin or (p.a[x, y] in dark and x > 298 and y > 96))}
    light = lambda x, y: 0.2 + (x - 266) / 110 - (y - 80) / 300
    p.tone(on, HIDE[:5], light)
    p.pxs([(x, y) for x, y in on if ((x + y) % 6 == 0 or (x - y) % 6 == 0) and light(x, y) > 0.3], HIDE[2])
    p.pxs([(x, y) for x, y in on if (x + y) % 12 == 0 and (x - y) % 12 == 0 and light(x, y) > 0.5], HIDE[5])
    bone = {rgb(c) for c in BONE}
    smooth(p, {(x, y) for x, y in body if p.a[x, y] in bone})  # the mask's planes, clean


def lacquer(p, m, light=0.6, ridge=True):
    """One lacquered plate: raspberry toned along it, the torch's light on its top, its edge inked,
    its top rim polished."""
    ys, xs = [y for _, y in m], [x for x, _ in m]
    y0, y1, x0, x1 = min(ys), max(ys), min(xs), max(xs)
    mid = x0 + (x1 - x0) * 0.62  # the curve's crest, towards the torch
    p.tone(m, RASP[:5], lambda x, y: light - abs(x - mid) / (x1 - x0) * 0.9 - (y - y0) / max(1, y1 - y0) * 0.35, 0.25)
    p.pxs([(x, y) for x, y in m if (x, y + 1) not in m or (x - 1, y) not in m or (x + 1, y) not in m], INK)
    if ridge:
        p.pxs([(x, y) for x, y in m if (x, y - 1) not in m and (x - 1, y) in m and (x + 1, y) in m], RASP[5])


def pauldron(p):
    """His pauldron: three lacquered lames, each over the one below, a beast's skull lashed on top."""
    for k in (2, 1, 0):
        d = k * 9
        lacquer(p, poly((316, 46 + d), (330, 40 + d), (346, 40 + d), (360, 50 + d), (366, 66 + d), (354, 71 + d), (334, 65 + d), (318, 61 + d)), 0.7 - k * 0.12)
        p.pxs([(325 + j * 9, 49 + d + j * 2) for j in range(4)], GOLD[3])  # rivets
    skull(p, 345, 50, 1)
    for k in (1, 0):  # the near shoulder's two lames, in the shadow side
        d = k * 8
        lacquer(p, poly((256, 92 + d), (268, 84 + d), (282, 84 + d), (292, 90 + d), (290, 101 + d), (276, 105 + d), (260, 106 + d)), 0.42 - k * 0.1)
        p.pxs([(265 + j * 9, 91 + d - j) for j in range(3)], GOLD[2])


def mask_(p):
    """The mask's face: eye slits lit raspberry from within, a grille at the mouth, tusks from its
    jaw, old scratches across the dome."""
    front = poly((282, 40), (300, 37), (318, 35), (323, 48), (317, 66), (305, 78), (291, 78), (283, 66))
    nose = 302
    p.tone(front, BONE, lambda x, y: (0.62 if x >= nose else 0.4) + (x - nose) / 90 - max(0, y - 58) / 50
           + (0.18 if 42 <= y <= 46 else 0))  # two planes either side of the ridge, the brow's ledge lit
    p.pxs([(nose, y) for y in range(40, 72)], BONE[4])
    p.pxs([(nose - 1, y) for y in range(40, 72)], BONE[1])
    p.pxs([(x, y) for x, y in front if (x, y + 1) not in front or (x - 1, y) not in front], INK)
    for slit in (poly((286, 51), (298, 48), (300, 52), (289, 55)), poly((305, 48), (312, 46), (313, 49), (306, 51))):
        p.fill(slit, INK)
        p.pxs([(x, y) for x, y in slit if (x, y - 1) in slit and (x, y + 1) in slit], RASP[4])
    p.px(293, 51, RASP[5])
    for k in range(3):
        p.line([(290 + k, 63 + k * 3), (301 - k, 62 + k * 3)], INK)
    for a, b in (((286, 70), (279, 86)), ((300, 72), (303, 88))):
        t = stroke([a, ((a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2), b], 2)
        p.tone(t, IVORY, lambda x, y: 0.9 - (y - 70) / 30, 0.3)
        p.px(*b, IVORY[1])
    for a, b in (((300, 14), (318, 30)), ((295, 22), (304, 36)), ((312, 12), (322, 20))):
        p.pxs([q for k, q in enumerate(sorted(stroke([a, b]))) if k % 4 != 3], BONE[1])


def locks(p):
    """His locks, grey and thick, falling from under the mask's rim each side of it to his chest,
    each ringed with bone."""
    ramp = ['#0a0808', '#24201c', '#46403a', '#6e675c', '#9a9284']
    for k, pts in enumerate(([(281, 36), (275, 60), (271, 92)], [(279, 28), (269, 52), (263, 82)],
                             [(330, 30), (336, 58), (334, 94)], [(324, 36), (327, 64), (324, 100)], [(335, 26), (343, 50), (344, 84)])):
        lock = stroke(pts, 5)
        lit = k >= 2  # the torch's side
        p.tone(lock, ramp, lambda x, y: (0.75 if lit else 0.45) - (y - pts[0][1]) / 160 + 0.15 * ((x + y) % 3 == 0), 0)
        p.pxs([(x, y) for x, y in lock if (x - 1, y) not in lock or (x + 1, y) not in lock], INK)
        for j, t in enumerate((0.35, 0.65, 0.9)):
            seg = pts[0] if t < 0.5 else pts[1]
            nxt = pts[1] if t < 0.5 else pts[2]
            u = t / 0.5 if t < 0.5 else (t - 0.5) / 0.5
            x, y = round(seg[0] + (nxt[0] - seg[0]) * u), round(seg[1] + (nxt[1] - seg[1]) * u)
            if (j + k) % 2 == 0:
                p.pxs([(x - 1, y), (x, y), (x + 1, y), (x - 1, y + 1), (x, y + 1), (x + 1, y + 1)], IVORY[3] if lit else IVORY[2])
                p.pxs([(x - 1, y), (x, y)], IVORY[5] if lit else IVORY[4])
                p.pxs([(x - 2, y), (x + 2, y), (x - 2, y + 1), (x + 2, y + 1)], INK)


def collar(p):
    """The trophy collar under the mask: a raspberry band and a fringe of tusks and teeth, the
    biggest in the middle, curving out."""
    pts = [(276 + k * 3, round(78 + 8 * math.sin(k / 18 * math.pi))) for k in range(19)]
    band = set()
    for x, y in pts:
        band |= {(x + i, y + j) for i in range(3) for j in range(3)}
    p.tone(band, RASP[:5], lambda x, y: 0.3 + (x - 276) / 60, 0)
    p.pxs([(x, y) for x, y in band if (x, y - 1) not in band or (x, y + 1) not in band], INK)
    for k, (x, y) in enumerate(pts[1:-1:2]):
        n = 14 - 2 * abs(k - 4)  # the tusks longest at the middle
        bend = 1 if x > 304 else -1
        t = stroke([(x + 1, y + 3), (x + 1 + bend, y + 3 + n // 2), (x + 1 + bend * 4, y + 2 + n)], 3 if n > 8 else 2)
        p.tone(t, IVORY, lambda xx, yy: 0.95 - (yy - y) / (n + 4) - (0.3 if x < 296 else 0), 0)
        p.pxs([q for q in t if (q[0] - 1, q[1]) not in t], INK)


def harness(p):
    """A leather baldric from the pauldron across his chest, studded, and a lacquered bracer on the
    claw's forearm."""
    strap = stroke([(326, 68), (304, 96), (284, 126)], 5)
    p.tone(strap, ['#0e0806', '#20120c', '#381e12', '#54301a'], lambda x, y: 0.7 - (x - 284) / 80, 0.2)
    p.pxs([(x, y) for x, y in strap if (x + 1, y) not in strap], INK)
    for t in (0.15, 0.4, 0.65, 0.9):
        x, y = round(326 - 42 * t), round(68 + 58 * t)
        p.px(x, y, GOLD[3])
    lacquer(p, poly((250, 120), (268, 112), (282, 124), (276, 132), (262, 138)), 0.55)


def blades(p):
    """The claw's three straight blades, parallel, from the housing on his wrist out past his
    knuckles and onto the carved map."""
    housing = poly((244, 130), (262, 128), (264, 140), (246, 142))
    p.tone(housing, SILVER, lambda x, y: 0.85 - (y - 128) / 14, 0.3)
    p.pxs([(x, y) for x, y in housing if (x, y + 1) not in housing or (x - 1, y) not in housing], INK)
    for off in (0, 5, 10):
        root, tip = (246, 132 + off), (196, 140 + off)
        p.line([root, tip], INK, 3)
    for off in (0, 5, 10):
        root, tip = (246, 132 + off), (196, 140 + off)
        p.line([root, tip], SILVER[2])
        p.line([(root[0], root[1] - 1), (tip[0] + 2, tip[1] - 1)], SILVER[4])
        p.px(tip[0] + 12, tip[1] - 3, LIGHT[5])
        p.px(*tip, RASP[4])


def advisor_krigare():
    p = Scene(IW, IH)
    hall(p)
    slab(p)
    body = chief(p)
    hide(p, body)
    harness(p)
    pauldron(p)
    collar(p)
    locks(p)
    mask_(p)
    blades(p)
    return reduce(p)
