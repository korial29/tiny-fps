"""What every story picture shares: the palettes, the scale the shapes were laid out at, and the
helpers that ink, light and shade (outline, rings of light, shaped plates, rim light, cast shadows)."""
import math

from scene import SIDES, poly, rgb, stroke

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
SAND = ['#1c1220', '#3a2430', '#5e3c3c', '#8c6048', '#c49060', '#f0c888']
ICE = ['#06202c', '#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff']
SLATE = [NIGHT[2], '#16263a', '#223e54', '#356278']
RASP = ['#2a0614', '#5a0a24', '#8c1238', '#c41e50', '#ff2f6e', '#ffa0bc']
CROWD = [NIGHT[3], PLUM[1], PLUM[2], PLUM[3]]
STONE = NIGHT[:4]

# The pictures were first laid out at 2/3 of their size (the user, 2026-12-16: 480 x 180 is now the
# standard for every story scene): z() and Z() carry a coordinate of that layout to the canvas.
K = 1.5


def z(v):
    return round(v * K)


def Z(*pts):
    return [(z(x), z(y)) for x, y in pts]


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


def edge(m, side):
    """The pixels of m whose neighbour towards `side` is outside it."""
    return {(x, y) for x, y in m if (x + side[0], y + side[1]) not in m}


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


def face(p, x, y, half, keys):
    """Rows of art given by their left half, mirrored onto the right: a face seen square on."""
    for j, row in enumerate(half.strip('\n').split('\n')):
        for i, ch in enumerate(row):
            if ch in keys:
                p.px(x + i, y + j, keys[ch])
                p.px(x + 2 * len(row) - 1 - i, y + j, keys[ch])


def plates(p, lames, light, keep=frozenset(), ridge=None, ramp=IVORY, trim=GOLD, spec=None):
    """Lames of armour stacked downwards: the top one bevelled with a ridge of light, each trimmed
    along its lower edge, riveted, and shaded under the one above. `light` (0..1 by x) says how much
    of the key light each column gets. Polished metal takes `spec`, the side (-1 left, 1 right) its
    hard highlight sits on, with the dark band of what it reflects beside it. Returns their union."""
    every = set()
    for k, m in enumerate(lames):
        y0, y1 = min(q[1] for q in m), max(q[1] for q in m)
        p.tone(m, ramp, lambda x, y: light(x) - 0.12 * k + 0.2 - (y - y0) / max(16, (y1 - y0) * 2.2), 0.3)
        every |= m
    p.pxs([q for q in lames[0] if (q[0], q[1] - 1) not in lames[0]], ramp[-1])
    if ridge:
        p.pxs([q for q in stroke(ridge) if q in lames[0]], ramp[-1])
        p.pxs([(x, y + 1) for x, y in stroke(ridge) if (x, y + 1) in lames[0]], ramp[2])
    if spec:
        for m in lames:  # a hard highlight a third of the way in from the lit side, a dark reflection past it
            xs = sorted({x for x, y in m})
            if len(xs) < 4:
                continue
            hx = xs[len(xs) // 4] if spec < 0 else xs[-1 - len(xs) // 4]
            col = sorted(y for x, y in m if x == hx)
            hy = col[len(col) // 3]
            p.pxs([q for q in ((hx, hy), (hx, hy + 1), (hx - spec, hy)) if q in m], ramp[-1])
            p.px(hx, hy, LIGHT[5])
            p.pxs([(hx - spec * 2, y) for y in col[1:-1] if (hx - spec * 2, y) in m], ramp[1])
    for k, m in enumerate(lames):
        low = {q for q in m if (q[0], q[1] + 1) not in m}
        p.pxs(low, trim[2] if k in (0, len(lames) - 1) else trim[1])
        if k:  # the lame above shades the top of this one
            p.pxs([(x, y) for x, y in m if (x, y - 1) in lames[k - 1]], ramp[1])
        xs = sorted({x for x, y in low})
        for x in xs[3:-3:6]:
            y = min(y for q, y in low if q == x)
            p.px(x, y, trim[3])
    outline(p, every, keep=keep)
    return every


def plate(p, ramp, trim, *lames, light=0.6, spec=None, ridge=None):
    """Shaped lames given as point lists of the layout (scaled by Z), through plates()."""
    return plates(p, [poly(*Z(*m)) for m in lames], lambda x: light, ramp=ramp, trim=trim, spec=spec,
                  ridge=Z(*ridge) if ridge else None)


def rimlight(p, body, c, side, reach=5):
    """Light on the outer edges of a figure that face `side`: no body within `reach` px beyond them."""
    for x, y in body:
        if all((x + side[0] * k, y + side[1] * k) not in body for k in range(1, reach + 1)):
            p.px(x, y, c)


# In a shadow each colour of the sand, its light and its stones goes two steps down its ramp.
DARKER = {}
for ramp in (SAND, STONE, IVORY, PLUM, NIGHT):
    for i, c in enumerate(ramp):
        DARKER.setdefault(rgb(c), rgb(ramp[max(0, i - 2)]))
for i, c in enumerate(LIGHT):
    DARKER.setdefault(rgb(c), rgb(SAND[min(5, 1 + i // 2)]))


def cast(p, body, foot, lx, ly, ground, skip=frozenset(), length=0.32):
    """The shadow a figure casts on the sand from the light at (lx, ly) high behind him: thrown
    towards us (down the picture) and away from the light, solid near his feet, dithered out to its
    end. Only pixels below `ground` (the sand's top) darken; `skip` (figures) stays lit."""
    top = min(y for x, y in body)
    tall = max(1, foot - top)
    shade = {}
    for x, y in body:
        h = foot - y
        if h < 0:
            continue
        sx = x + (x - lx) * h / (foot - ly) * 0.8
        sy = foot + h * length
        for q in ((round(sx), round(sy)), (round(sx) + 1, round(sy)), (round(sx), round(sy) + 1)):
            shade[q] = min(shade.get(q, 1), h / tall)
    for (x, y), t in shade.items():
        if y <= ground or (x, y) in body or (x, y) in skip or not (0 <= x < p.w and 0 <= y < p.h):
            continue
        if t > 0.55 and (x + y) % 2 and t > 0.75 or t > 0.85:
            continue
        c = p.a[x, y]
        p.a[x, y] = DARKER.get(c, c)
    for x in range(min(x for x, y in body) - 2, max(x for x, y in body) + 3):  # the contact under his feet
        for y in (foot + 1, foot + 2):
            if (x, y) not in body and any((x + d, foot) in body for d in (-1, 0, 1)) and 0 <= x < p.w and y < p.h:
                p.px(x, y, SAND[0])
