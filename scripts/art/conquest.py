"""The solo conquest's story pictures (the user, 2026-12-16): the Dictator, and each faction's intro.

Needs: pip install pillow, and the captures scene.py reads. Run from this folder:
python conquest.py <folder>, which writes the pictures there as PNG, at 1x and 4x, with a sheet.

The Dictator is an original design: a calm grey-bearded philosopher-king in pale ceremonial
armour, a tall flared collar behind his head. His signs are the teleporter's gold light: a ring
of it behind his head like a saint's halo, which is the very ring that snatches soldiers, a mote
of it held in his open palm, and a pinprick of it in each pale eye. His smile is a shade too gentle.
"""
import math
import os
import random
import sys

from PIL import Image

from scene import BAYER, SIDES, Scene, box, ell, poly, stroke

ANY = lambda r, g, b, u, v: True
INK = '#08060c'
# The teleporter's light: white at its heart, gold, then a violet fringe.
LIGHT = ['#3c2266', '#7a4a8c', '#c8903c', '#ffd27a', '#fff2c8', '#ffffff']
SKIN = ['#3a2028', '#6e4440', '#a87660', '#d8a888', '#f4d4b8']
SILVER = ['#2c2c3c', '#5c5c70', '#9494a4', '#c8c8d0', '#f0f0f4']
IVORY = ['#2a2630', '#5a5258', '#968a80', '#cec0a8', '#f0e6d0', '#fffaf0']
GOLD = ['#3c2410', '#7c5418', '#c8902c', '#f4cc60']
PLUM = ['#12081a', '#2a1230', '#4a1e48', '#6c3060']
NIGHT = ['#06050c', '#0c0a18', '#151228', '#211a3c', '#2e2250']
COBALT = ['#060c30', '#0c1a66', '#1c32a8', '#3a5cff', '#7c94ff', '#d4ddff']


def mirror(m, cx):
    """Mask m mirrored about the column between cx and cx + 1 (cx + 0.5)."""
    return {(2 * cx + 1 - x, y) for x, y in m}


def outline(p, m, c=INK, keep=()):
    """Ink round mask m: the pixels next to it that are neither in it nor in `keep`."""
    for x, y in m:
        for dx, dy in SIDES:
            q = (x + dx, y + dy)
            if q not in m and q not in keep:
                p.px(*q, c)


def lit(p, m, ramp, lx, ly, r, base=0.0, dither=0.8):
    """Mask m along ramp, brightest at (lx, ly), falling off over r pixels."""
    p.tone(m, ramp, lambda x, y: base + 1.0 - math.hypot(x - lx, y - ly) / r, dither)


def ring(p, cx, cy, r, w, ramp, nodes=0, flat=1.0, only=None):
    """A ring of the teleporter's light, its heart on the middle of its width, `nodes` beads on it."""
    for y in range(int(cy - r * flat) - 2, int(cy + r * flat) + 3):
        for x in range(int(cx - r) - 2, int(cx + r) + 3):
            d = math.hypot(x - cx, (y - cy) / flat)
            t = 1 - abs(d - r) / (w / 2)
            if t > 0 and (only is None or (x, y) in only):
                p.px(x, y, ramp[min(len(ramp) - 1, int(t * len(ramp)))])
    for k in range(nodes):
        a = 2 * math.pi * k / nodes - math.pi / 2
        x, y = round(cx + r * math.cos(a)), round(cy + r * flat * math.sin(a))
        if only is None or (x, y) in only:
            p.pxs([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], ramp[-2])
            p.px(x, y, ramp[-1])


# The Dictator ------------------------------------------------------------------------------------

DW, DH = 80, 90


def face(p, x, y, half, keys):
    """Rows of art given by their left half, mirrored onto the right: a face seen square on."""
    for j, row in enumerate(half.strip('\n').split('\n')):
        for i, ch in enumerate(row):
            if ch in keys:
                p.px(x + i, y + j, keys[ch])
                p.px(x + 2 * len(row) - 1 - i, y + j, keys[ch])


def dictator():
    """A half-figure on a dark ground: halo of light, flared collar, grey beard, a mote in his palm."""
    p = Scene(DW, DH)
    every = box(0, 0, DW - 1, DH - 1)
    p.tone(every, NIGHT, lambda x, y: 1.0 - math.hypot((x - 40) / 46, (y - 28) / 50), 0.6)
    p.glow(40, 28, 26, LIGHT[0], 0.45)
    ring(p, 39.5, 28, 25, 3.2, LIGHT[1:], nodes=12)

    # The mantle: dark plum falling from the shoulders behind the arms.
    mantle = poly((0, 66), (14, 54), (65, 54), (79, 66), (79, 89), (0, 89))
    lit(p, mantle, PLUM, 40, 54, 44, 0.2, 0.4)
    outline(p, mantle)

    # The collar: two tall flared wings standing behind the head, ivory edged with gold.
    wing = poly((18, 64), (11, 30), (13, 22), (21, 30), (29, 44), (30, 64))
    right = mirror(wing, 39)
    wings = wing | right
    p.tone(wing, IVORY, lambda x, y: 0.3 + (x - 11) / 24 - (y - 30) / 90, 0.5)
    p.tone(right, IVORY, lambda x, y: 0.85 - (x - 50) / 22 - (y - 30) / 90, 0.5)
    trim = {q for q in wings if any((q[0] + dx, q[1] + dy) not in wings for dx, dy in SIDES)}
    p.fill(trim, GOLD[2])
    p.pxs([q for q in trim if q[1] < 40], GOLD[3])
    inner = wings - trim
    seam = {q for q in inner - {r for r in inner if all((r[0] + dx, r[1] + dy) in inner for dx in (-2, 0, 2) for dy in (-2, 0, 2))}} - {
        q for q in inner if any((q[0] + dx, q[1] + dy) not in inner for dx, dy in SIDES)}
    p.pxs([q for q in seam if q[1] < 58], IVORY[2])
    outline(p, wings, keep=mantle)

    # The pauldrons: low sloped plates in two layers, and the breastplate between them.
    pa = poly((2, 70), (6, 62), (16, 57), (28, 57), (32, 62), (32, 72), (2, 74))
    pa2 = poly((0, 76), (3, 70), (30, 70), (31, 80), (0, 82)) - pa
    pas = pa | mirror(pa, 39)
    chest = poly((28, 58), (51, 58), (53, 89), (26, 89))
    p.tone(chest, IVORY, lambda x, y: 0.95 - abs(x - 36) / 24 - (y - 60) / 70, 0.5)
    outline(p, chest)
    for m, lx in ((pa, 14), (mirror(pa, 39), 54)):
        lit(p, m, IVORY, lx, 58, 26, 0.1 if lx < 40 else -0.05, 0.5)
    for m, lx in ((pa2, 12), (mirror(pa2, 39), 58)):
        lit(p, m, IVORY, lx, 70, 30, -0.2, 0.5)
        outline(p, m, keep=pas)
    for m in (pa, mirror(pa, 39)):
        p.fill({q for q in m if (q[0], q[1] + 1) not in m}, GOLD[1])
        p.fill({q for q in m if (q[0], q[1] + 1) in m and (q[0], q[1] + 2) not in m}, GOLD[3])
        outline(p, m)
    # The medallion: the ring and its heart, the teleporter's sign.
    ring(p, 39.5, 81, 4.3, 2.4, GOLD[1:])
    p.fill(ell(38, 80, 41, 83), LIGHT[3])
    p.pxs([(39, 81), (40, 81)], LIGHT[5])

    # The beard, long and combed to a point over the breastplate.
    beard = poly((28, 37), (32, 38), (35, 33), (44, 33), (47, 38), (51, 37), (51, 46), (46, 62), (41, 74), (38, 74), (33, 62), (28, 46))
    p.tone(beard, SILVER, lambda x, y: 0.98 - abs(x - 37) / 18 - (y - 38) / 60, 0.4)
    for k, x0 in enumerate(range(30, 50, 3)):  # combed strands, a lock of light beside each
        x1 = round(39.5 + (x0 - 39.5) * 0.2)
        line = [q for q in stroke([(x0, 44 + k % 2 * 3), (x1, 72)]) if q in beard]
        p.pxs(line, SILVER[1])
        p.pxs([(x + 1, y) for x, y in line if (x + 1, y) in beard and y < 66 and x < 44], SILVER[4])
    outline(p, beard, keep=chest)

    # The head: an old man's face, bald, the hair swept back over the ears.
    head = ell(27, 11, 52, 46) - beard
    p.tone(head, SKIN, lambda x, y: 1.05 - math.hypot((x - 35) / 18, (y - 18) / 28), 0.5)
    hair = poly((26, 25), (28, 20), (30, 24), (31, 34), (29, 39), (26, 36))
    hair |= mirror(hair, 39)
    p.tone(hair, SILVER, lambda x, y: 0.95 - (y - 22) / 22, 0.4)
    outline(p, head | hair | beard, keep=chest | wings | pas)
    face(p, 27, 18, '''
.............
.....rrrrrrrr
.............
.......aab...
...aaaab.....
...ooo...o...
..OOOOOO.....
..ociigOr..h.
...rhhhr...h.
..o.r...o..h.
.o.......o.h.
.......o..oh.
........ooOO.
..r....mmmmmm
..o..mmmMMMMM
....mMMMMt...
....mM....ttt
....m......cc
''', {'a': SILVER[4], 'b': SILVER[2], 'o': SKIN[1], 'O': SKIN[0], 'r': SKIN[2], 'h': SKIN[4],
      'c': SKIN[3], 'i': '#d8eef8', 'g': LIGHT[3], 'm': SILVER[3], 'M': SILVER[2], 't': SKIN[0]})

    # His open hand, palm up before the breastplate, the mote of light above it.
    arm = poly((50, 89), (52, 84), (62, 83), (66, 89))
    p.tone(arm, PLUM, lambda x, y: 1.0 - (y - 83) / 8, 0.4)
    outline(p, arm)
    p.rows(51, 76, '''
..k.k.k.k...
.kfkfkfkfk..
.kfhfhfhfkkk
kshhhhhhhhhk
ksssssssssk.
.kooooooook.
..kGGGGGGk..
''', {'f': SKIN[3], 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'k': INK, 'G': GOLD[2]})
    mote = ell(52, 65, 62, 75)
    p.fill(mote, LIGHT[0])
    outline(p, mote)
    p.glow(57, 70, 6, LIGHT[1], 0.9, only=mote)
    ring(p, 57, 70, 4.0, 1.8, LIGHT[3:])
    p.pxs([(57, 69), (57, 70), (57, 71)], COBALT[4])  # a soldier, caught: the one held in the light
    p.px(57, 68, SKIN[3])
    return p


# The Terran intro --------------------------------------------------------------------------------

IW, IH = 240, 90


SAND = ['#1c1220', '#3a2430', '#5e3c3c', '#8c6048', '#c49060', '#f0c888']
CROWD = [NIGHT[3], PLUM[1], PLUM[2], PLUM[3]]
STONE = NIGHT[:4]


def wedge(top, foot, w0, w1):
    """A beam from `top` to `foot`, w0 wide at the top and w1 at the foot: its mask and its place across."""
    (tx, ty), (fx, fy) = top, foot
    at = {}
    for y in range(int(ty), int(fy) + 1):
        t = (y - ty) / (fy - ty)
        cx, hw = tx + (fx - tx) * t, (w0 + (w1 - w0) * t) / 2
        for x in range(int(cx - hw), int(cx + hw) + 1):
            at[(x, y)] = 1 - abs(x - cx) / hw
    return at


def beam(p, at, share=0.85):
    """Light falling along a wedge: dithered gold at its edges, white along its heart."""
    for (x, y), u in at.items():
        if u > 0.9:
            p.px(x, y, LIGHT[5] if u > 0.96 else LIGHT[4])
        elif u * u * share > BAYER[y & 3][x & 3] / 16:
            p.px(x, y, LIGHT[3] if u > 0.6 else LIGHT[2])


def column(p, cx, top, foot, r):
    """The column of light a soldier stands in, fading as it rises."""
    for y in range(top, foot):
        t = (y - top) / (foot - top)
        for x in range(cx - r, cx + r + 1):
            u = 1 - abs(x - cx) / r
            if t * (0.35 + 0.4 * u) > BAYER[y & 3][x & 3] / 16 + 0.08:
                p.px(x, y, LIGHT[2] if t < 0.75 else LIGHT[3])


def landing(p, cx, y, r):
    """The ring of light a soldier is set down in, flat on the sand."""
    p.glow(cx, y, r + 6, LIGHT[2], 0.6, flat=0.3)
    ring(p, cx, y, r, 2.2, LIGHT[2:], flat=0.28)


def throne(p, cx, top):
    """The Dictator, small, high on his throne: the sheet's figure, its halo the teleporter itself."""
    back = poly((cx - 10, top + 19), (cx - 10, top + 2), (cx - 6, top - 2), (cx + 5, top - 2), (cx + 9, top + 2), (cx + 9, top + 19))
    p.tone(back, PLUM, lambda x, y: 1 - abs(x - cx) / 11, 0.5)
    outline(p, back)
    ring(p, cx - 0.5, top + 6, 10, 2.4, LIGHT[1:], nodes=8)
    p.pxs([(cx - 10, top + 1), (cx + 9, top + 1)], GOLD[3])
    face(p, cx - 7, top, '''
....kkk
...khhh
W..khhh
WW.kaas
WW.ksco
WW.kssh
WW.kamm
WWkaamt
WWkaaam
WIkaaam
WIIkaaa
kIIIkaa
kIIIIka
kIIIIIk
kIIIIGG
khhIIII
kPIIIII
kPPIIII
kPPPIII
kkkkkkk
''', {'k': INK, 'h': SKIN[4], 's': SKIN[3], 'o': SKIN[2], 'c': LIGHT[4], 'a': SILVER[4], 'm': SILVER[3],
       't': SILVER[1], 'G': GOLD[3], 'I': IVORY[4], 'P': PLUM[3], 'W': IVORY[3]})
    p.pxs([(cx - 7 + 3, top + 2), (cx + 6 - 3, top + 2)], GOLD[3])  # the wings' gold tips
    p.fill(box(cx - 11, top + 20, cx + 10, top + 20), GOLD[2])


def intro_terran():
    """The Terran soldiers, snatched from their fleet, set down in the arena by the Dictator's light."""
    p, rnd = Scene(IW, IH), random.Random(5)
    every = box(0, 0, IW - 1, IH - 1)
    p.tone(every, NIGHT, lambda x, y: 0.9 - y / 70, 0.6)
    # The stands: tiers rising to the sky, a crowd on every one, brighter where the light falls.
    cx, ring_y = 120, 9
    beams = [wedge((cx, ring_y), (x, 80), 4, w) for x, w in ((38, 30), (120, 24), (202, 30))]
    lit_at = {}
    for at in beams:
        for q, u in at.items():
            lit_at[q] = max(lit_at.get(q, 0), u)
    for k, y in enumerate(range(8, 52, 5)):
        p.fill(box(0, y + 3, IW, y + 4), STONE[1 + (k > 4)])
        p.fill(box(0, y + 3, IW, y + 3), STONE[2 + (k > 4)])
        for x in range(rnd.randint(0, 3), IW, 4):
            if rnd.random() < 0.12:
                continue
            near = max((lit_at.get((x + dx, y), 0) for dx in (-6, 0, 6)), default=0)
            depth = k / 8
            body = CROWD[min(3, int(depth * 2.2 + near * 2))]
            head = SKIN[min(4, int(1.6 + depth * 1.2 + near * 2.4))]
            p.fill(box(x - 1, y + 2, x + 2, y + 2), body)
            p.fill(box(x, y, x + 1, y + 1), head)
            p.px(x + 1, y + 1, SKIN[max(0, SKIN.index(head) - 1)])
            if rnd.random() < 0.08 + near * 0.3:
                p.px(x + (rnd.random() < 0.5) * 1, y - 1, head)  # an arm up, cheering
                p.px(x + (rnd.random() < 0.5) * 1, y - 2, head)
    # The arena wall and its gold band, the sand under it.
    p.fill(box(0, 52, IW, 59), STONE[1])
    p.fill(box(0, 52, IW, 52), GOLD[2])
    p.fill(box(0, 53, IW, 53), GOLD[0])
    for x in range(6, IW, 16):
        p.fill(box(x, 55, x + 9, 58), STONE[0])
    sand = box(0, 60, IW, IH)
    p.tone(sand, SAND, lambda x, y: 0.05 + (y - 60) / 120 + max(0.0, 0.55 - min(abs(x - fx) for fx in (38, 120, 202)) / 50), 0.8)
    p.fill(box(0, 60, IW, 60), INK)
    # His balcony high over the crowd, his banners hanging from it.
    for bx in (cx - 30, cx + 22):
        flag = box(bx, 28, bx + 7, 44) - {(bx + i, 44 - abs(i - 3) // 2) for i in range(8)}
        p.tone(flag, PLUM, lambda x, y: 0.9 - (y - 28) / 30, 0.4)
        outline(p, flag)
        ring(p, bx + 3.5, 35, 2.4, 1.6, GOLD[2:])
    bal = box(cx - 26, 24, cx + 25, 28)
    p.tone(bal, IVORY, lambda x, y: 0.9 - (y - 24) / 8, 0.4)
    p.fill(box(cx - 26, 24, cx + 25, 24), GOLD[3])
    outline(p, bal)
    # The beams fan out of his halo to the sand.
    for at in beams:
        beam(p, at)
    throne(p, cx, 3)
    for fx, top in ((38, 6), (120, 26), (202, 6)):
        column(p, fx, top, 79, 17)
        landing(p, fx, 79, 16)
    # The soldiers: two set down, one still forming out of the light.
    rim = LIGHT[4]
    blue = terran()
    face_on(p, p.figure('mode-art/aim_r', 24, 15, 66, blue, rim=rim, side=(0, -1)), 1)
    face_on(p, set(q for q in p.figure('mode-art/aim_q', 110, 33, 48, blue, rim=rim, side=(0, -1))), 1)
    behind = p.im.copy()
    body = p.figure('mode-art/aim_r', 174, 15, 66, blue, flip=True, rim=rim, side=(0, -1))
    forming(p, body, behind, 15, 46, rnd)
    return p


def terran():
    """How a marine's capture is inked here, his plates cobalt: modes.marine on this picture's ramps."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, LIGHT[2:], 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, COBALT, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, SILVER[:4], 0.2, 0.8),
        (ANY, STONE, 0.02, 0.36),
    ]


def face_on(p, body, facing):
    """A brow and an eye on a marine's head, on the side he faces: the head is the top rows of skin."""
    a = p.a
    skin = {rgb for rgb in (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in SKIN)}
    head = [q for q in body if a[q] in skin]
    top = min(y for x, y in head)
    row = [x for x, y in head if y == top + 4]
    x = (max(row) - 2) if facing > 0 else (min(row) + 2)
    p.pxs([(x - 1, top + 3), (x, top + 3), (x + 1, top + 3)], SKIN[0])
    p.px(x, top + 4, '#ffffff')
    p.px(x + facing, top + 4, SKIN[0])


def forming(p, body, behind, top, cut, rnd):
    """A soldier still being set down: above `cut` he is bands of light, the arena still seen between them."""
    was = behind.load()
    for x, y in body | {(x + dx, y + dy) for x, y in body for dx, dy in SIDES}:
        if y < cut:
            t = (y - top) / (cut - top)
            band = (y - top) % 3
            if band == 0:
                p.px(x, y, LIGHT[5])
            elif band == 1 and rnd.random() < 0.3 + t:
                p.px(x, y, LIGHT[3])
            elif 0 <= x < p.w and 0 <= y < p.h:
                p.a[x, y] = was[x, y]
    for _ in range(30):  # motes still falling into him
        x, y = rnd.choice(sorted(body))
        if y < cut + 4:
            p.px(x + rnd.randint(-4, 4), y - rnd.randint(1, 7), LIGHT[5])


PICTURES = (('dictator', dictator), ('intro-terran', intro_terran))


def save(folder):
    os.makedirs(folder, exist_ok=True)
    big = []
    for name, paint in PICTURES:
        im = paint().im
        print(name, im.size, len(im.getcolors(1 << 16)), 'colours')
        im.save(os.path.join(folder, name + '.png'))
        b = im.resize((im.width * 4, im.height * 4), Image.NEAREST)
        b.save(os.path.join(folder, name + '@4.png'))
        big.append(b)
    pad = 16
    sheet = Image.new('RGB', (sum(b.width for b in big) + pad * (len(big) + 1), max(b.height for b in big) + 2 * pad), (14, 12, 20))
    x = pad
    for b in big:
        sheet.paste(b, (x, pad))
        x += b.width + pad
    sheet.save(os.path.join(folder, 'sheet.png'))


if __name__ == '__main__':
    save(sys.argv[1] if len(sys.argv) > 1 else '.')
