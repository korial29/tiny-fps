"""The Hyoko advisor's bare right hand on the scroll's near roller, modelled instead of traced. The
traced fist was "très moche" (the user, 2026-12-21): the game's ninja has a mitten for a hand, and
shrunk and striped it read as a flat block of parallel bands stuck on the cuff. Built here as the
Krigare's arms are (adv_krigare_arm.py), as rounded volumes, melted together so it is one skin.

- Flat on the table, in its perspective (the user, 2026-12-21: "la main doit être moins de face et
  plus à plat sur la table, respecter la perspective"; the first redraw closed the hand round the
  roller, its back turned to us like a wall). The hand is built in the table's own space (across,
  towards us, up) and seen from the scroll's view: the sheet is drawn 78 px deep; a hand scroll is
  about 36 cm deep, 173 px at her scale (her head 108 px for 22.5 cm), so depth on the table is
  drawn at 0.45 of its size and the eye looks down 27 degrees. Lengths across keep their size.
- The pose: her arm reaches out to her right (our left), palm down on the roller, the fingers
  relaxed over it, their tips on the paper to hold the scroll open. Palm down and pointing to our
  left, the index and the thumb are on our side, the little finger on hers, behind and higher.
  The thumb lies forward beside the palm, its end on the roller (no bulge: the user turned down
  odd thumbs on the Terran, 2026-12-21).
- The size: 81 px from the wrist to the bent fingers' ends, 0.7 of her head's height as enlarged
  the same day (0.75 for an open hand, straight).
- The roller stays the scroll's own drawing; it goes in under the little finger's side and comes
  out under the thumb.
- The candle behind and above lights the hand's top; the side towards us is in soft shade.
- The cuff's mouth is whole: a round opening with its rolled rim, where the trace was cut
  straight down; the wrist comes out low in it, just over the table."""
import numpy as np

from .dictator_hd import ramp
from .realism import blur, grid, hexf

S = 4  # samples a pixel each way
X0, Y0, X1, Y1 = 416, 262, 548, 352  # the window worked on
DEPTH = 0.45  # the table's depth as drawn, against its real one
RISE = np.sqrt(1 - DEPTH ** 2)  # a height as drawn
EYE = np.array([0, RISE, DEPTH])  # towards the eye, in the table's space
# The table's space, in pixels: x as in the picture, v towards us, h up from the table. The
# roller's axis passes over (AXIS_X, v 0) at its radius; the table there is drawn at GROUND_Y.
AXIS_X, ROD_R, GROUND_Y = 479.0, 5.0, 304 + 5 * RISE
ROD_D = np.array([28.0, 88 / DEPTH, 0]) / np.hypot(28, 88 / DEPTH)
FLAME = np.array([408.0, -95.0, 95.0])  # the candle, raised so it rakes the hand's top

# The hand's frame: s from the roller towards the fingers' ends, v and h as the table's. For each
# finger its knuckle, its middle joint, its last joint and its tip, then their radii.
FINGERS = (
    ('index', (2, 25.5, 15.5), (19, 27, 16), (29.5, 27.5, 10.5), (36, 27.5, 5), (5.8, 5.2, 4.7, 4.0)),
    ('middle', (3, 16.5, 17), (22, 16.8, 17.8), (33.5, 16.5, 11.5), (41, 16, 5), (5.8, 5.2, 4.7, 4.0)),
    ('ring', (1, 7.5, 16.5), (19, 6, 17.8), (31, 4.5, 11.5), (38.5, 3.5, 5), (5.5, 4.9, 4.5, 3.8)),
    ('little', (-3, -1, 15), (11, -5, 16.5), (21, -7.5, 11), (28, -9, 4.5), (4.9, 4.3, 3.9, 3.3)),
)
WRIST = ((-37, 9, 13), (-37, 19, 12.5))  # the wrist's two sides (the ulna's, the radius's)
WRIST_R = 8.4
THUMB = ((-30, 22, 11), (-15, 32, 10), (-3, 38, 12.5), (7, 40, 13))
THUMB_R = (7.4, 5.6, 4.7, 3.7)

CUFF = (516.5, 297.5, 9.5, 21.5)  # the mouth of the cuff: its centre and half sizes
SLATE = ('#05070d', '#0f1826', '#22364a', '#3e6078', '#6f9ab0')
E1 = np.array([-ROD_D[1], ROD_D[0], 0])  # the fingers' way, square to the roller


def place(p):
    """A point of the hand's frame in the table's space."""
    s, v, h = p
    return np.array([AXIS_X, 0, 0]) + E1 * s + ROD_D * v + np.array([0, 0, h])


def cone(P, a, b, ra, rb):
    """The distance to a round bone from a to b, its radius from ra to rb."""
    a, b = place(a), place(b)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def melt(a, b, k):
    """The union of two volumes, their meeting filled over about k pixels, as skin does."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def flesh(P):
    """The distance from the points P to the hand's skin."""
    back = None
    for (_, mcp, _, _, _, r), side in zip(FINGERS, (1, 0.7, 0.3, 0)):
        w = tuple(np.array(WRIST[0]) * (1 - side) + np.array(WRIST[1]) * side)
        d = cone(P, w, mcp, WRIST_R, r[0] + 0.4)
        back = d if back is None else melt(back, d, 5)
    for w in WRIST:  # the forearm rising into the cuff
        back = melt(back, cone(P, w, (w[0] - 24, w[1], w[2] + 6), WRIST_R, WRIST_R + 1), 4)
    digits = None
    for _, mcp, pip, dip, tip, r in FINGERS:
        d = cone(P, mcp, pip, r[0], r[1])
        d = melt(d, cone(P, pip, dip, r[1] + 0.15, r[2]), 1.2)
        d = melt(d, cone(P, dip, tip, r[2] + 0.1, r[3]), 1.2)
        digits = d if digits is None else melt(digits, d, 0.8)  # the fingers touch, each its own
    th = cone(P, THUMB[0], THUMB[1], THUMB_R[0], THUMB_R[1])
    for k in (1, 2):
        th = melt(th, cone(P, THUMB[k], THUMB[k + 1], THUMB_R[k], THUMB_R[k + 1]), 1.5)
    return melt(melt(back, digits, 3), th, 3)


def rod(P):
    v = P - np.array([AXIS_X, 0, ROD_R])
    return np.linalg.norm(v - (v @ ROD_D)[..., None] * ROD_D, axis=-1) - ROD_R


def march(P, D, far, scene):
    """How far each ray from P along D goes before it meets the scene, and how clear its way is (1
    clear, 0 blocked, between them where it only grazes: a soft shadow)."""
    t = np.full(P.shape[:-1], 0.0)
    near = np.ones(P.shape[:-1])
    for _ in range(56):
        d = scene(P + D * t[..., None])
        near = np.minimum(near, np.clip(7 * d / np.maximum(t, 0.5), 0, 1))
        t = np.minimum(t + np.maximum(d, 0.02) * 0.9, far)
    return t, near


def model():
    """The hand seen from the scroll's view: per sample its normal, light and shade, and where it is seen."""
    gy, gx = grid((Y1 - Y0) * S, (X1 - X0) * S)
    x, y = X0 + (gx + 0.5) / S - 0.5, Y0 + (gy + 0.5) / S - 0.5
    P = np.stack([x, DEPTH * (y - GROUND_Y), -RISE * (y - GROUND_Y)], -1) + EYE * 75
    t, _ = march(P, -EYE, 150, flesh)
    tr, _ = march(P, -EYE, 150, rod)
    tg = P[..., 2] / DEPTH  # where the ray meets the table
    Q = P - EYE * t[..., None]
    seen = (flesh(Q) < 0.15) & (t < tr) & (t < tg)
    e = 0.35
    n = np.stack([flesh(Q + np.eye(3)[k] * e) - flesh(Q - np.eye(3)[k] * e) for k in range(3)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9

    def all_(p):
        return np.minimum(np.minimum(flesh(p), rod(p)), p[..., 2])

    ao = np.zeros(t.shape)
    for r, k in ((1.5, 0.5), (3, 0.3), (6, 0.2)):
        ao += k * np.clip(1 - all_(Q + n * r) / r, 0, 1)
    L = FLAME - Q
    L /= np.linalg.norm(L, axis=-1, keepdims=True)
    _, lit = march(Q + n * 0.8, L, 60, flesh)
    # What the hand shades of the paper, the table and the roller.
    G = P - EYE * np.where(rod(P - EYE * tr[..., None]) < 0.1, np.minimum(tr, tg), tg)[..., None]
    GL = FLAME - G
    _, ground = march(G + EYE * 0.3, GL / np.linalg.norm(GL, axis=-1, keepdims=True), 60, flesh)
    touch = np.clip(1 - flesh(G) / 5, 0, 1)
    rel = Q - np.array([AXIS_X, 0, 0])
    return dict(x=x, seen=seen, n=n, L=L, lit=lit, ao=ao, ground=ground, touch=touch, s=rel @ E1, v=rel @ ROD_D)


def shrink(a):
    h, w = a.shape[:2]
    return a.reshape(h // S, S, w // S, S, -1).mean((1, 3))


def mouth(c, body):
    """The cuff's round mouth: its dark inside and its rolled rim, the candle on the rim's top
    and left. Returns its mask."""
    y, x = grid(*body.shape)
    cx, cy, a, b = CUFF
    e = np.hypot((x - cx) / a, (y - cy) / b)
    m = (e < 1) & (x < cx + 1)
    c[m] = hexf('#05060a')
    ring = m & (np.hypot((x - cx) / (a - 2), (y - cy) / (b - 2)) >= 1)
    c[ring] = ramp(0.44 - (y - cy) / b * 0.2, SLATE)[ring]
    return m


def details(v):
    """What the skin adds to the light, over the hand's own frame: each middle joint creased just
    short of its bend. No nails: seen this flat they are under a pixel and a half and read as specks."""
    s, q = v['s'], v['v']
    out = np.zeros(s.shape)
    for _, _, (ps, pq, _), _, _, r in FINGERS:
        across = np.exp(-((q - pq) / r[1]) ** 4)
        out += across * (0.07 * np.exp(-((s - ps - 2) / 2) ** 2) - 0.09 * np.exp(-((s - ps + 1.5) / 0.9) ** 2))
    return out


def hand(c, body, back, skin, warm, cool):
    """The traced mitten taken out (`back`, the table and the scroll, again) and the modelled hand
    put in, with its shadow. Returns the body's new mask and the hand's own."""
    y, x = grid(*body.shape)
    old = body & (x < 516) & (y > 270)
    c[old] = back[old]
    body = body & ~old
    v = model()
    n = v['n']
    facing = n @ EYE
    down = n[..., 1] * DEPTH - n[..., 2] * RISE  # the normal's way down the picture
    diff = np.clip(((n * v['L']).sum(-1) + 0.25) / 1.25, 0, 1)
    # The lit paper throws some of the candle back on the side towards us.
    bounce = 0.12 * np.clip(-n[..., 2] + 0.5, 0, 1) * np.clip((500 - v['x']) / 30, 0, 1)
    s = 0.33 + 0.56 * diff * (0.45 + 0.55 * v['lit']) + bounce - 0.24 * v['ao'] + details(v)
    # The wrist goes into the cuff's shade.
    s -= 0.2 * np.clip((v['x'] - 502) / 14, 0, 1)
    col = ramp(s, skin) * (1 - 0.9 * np.clip((v['x'] - 511) / 13, 0, 1) ** 1.3)[..., None]
    edge = np.clip(1 - facing, 0, 1) ** 2
    col += (0.22 * edge * np.clip(-n[..., 0] - 0.6 * down, 0, 1) * v['lit'])[..., None] * warm
    col += (0.18 * edge * (1 - v['ao']) ** 2 * np.clip(n[..., 0] * 0.8 + down * 0.5, 0, 1))[..., None] * cool
    a = shrink(v['seen'].astype(float))
    col = shrink(col * v['seen'][..., None]) / np.maximum(a, 1e-3)
    win = (slice(Y0, Y1), slice(X0, X1))
    shade = shrink(0.5 * (1 - v['ground']) + 0.4 * v['touch'] ** 2)[..., 0]
    # Only close to the hand: further off the shadow is lost in the room's dark.
    shade *= np.clip(blur((a[..., 0] > 0.5).astype(float), 5) * 3.5, 0, 1) * (x[win] < CUFF[0] + 8)
    under = ~body[win]
    dark = np.clip(shade, 0, 0.8)[..., None] * np.array([0.86, 1.0, 1.14])  # a warm shadow
    c[win] = np.where(under[..., None], c[win] * (1 - dark), c[win])
    cuff = mouth(c, body)
    # Over the paper, the roller and the cuff's mouth, lost in its dark on the right.
    cx, cy, ca, cb = CUFF
    deep = np.hypot((x[win] - cx) / (ca + 1), (y[win] - cy) / (cb - 2)) < 1
    a = a * ((x[win] < cx) | deep)[..., None]
    c[win] = c[win] * (1 - a) + col * a
    m = np.zeros(body.shape, bool)
    m[win] = a[..., 0] > 0.5
    return body | m | cuff, m
