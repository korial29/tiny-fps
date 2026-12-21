"""The Hyoko advisor's bare right hand on the scroll's near roller, modelled instead of traced. The
traced fist was "très moche" (the user, 2026-12-21): the game's ninja has a mitten for a hand, and
shrunk and striped it read as a flat block of parallel bands stuck on the cuff. Built here as the
Terran's arms are (adv_terran_arm.py), as rounded volumes, melted together so it is one skin.

- The grip: her arm reaches out to her right (our left) and down to the scroll, the palm down on
  the roller. So we see the back of the hand; the fingers go over the roller and curl down round
  its far side, their tips under it; the little finger is the highest in the picture (nearest to
  her), the index the lowest (nearest to us). The thumb, on the index's side, lies along the
  hand's lower edge and goes under the roller to meet the fingertips: only its first two bones
  show, close to the palm (no bulge: the user turned down odd thumbs on the Terran, 2026-12-21).
- The roller stays the scroll's own drawing: it goes in under the little finger and comes out
  under the index, over the thumb.
- The size, against her head of 75 x 108 px and an adult's canon: 55 px from the wrist to the bent
  fingers (0.51 head height), 38 px across the four fingers (0.5 head width, a woman's; 46 with
  the thumb, 0.61), the wrist 28 px at the cuff, narrower than the palm.
- The candle, low on our upper left, lights the fingers and the knuckles; the underside and the
  wrist turn away from it, the wrist in the cuff's shade; the screens' cool on the far edge.
- The cuff's mouth is whole: a round opening with its rolled rim, where the trace was cut
  straight down."""
import numpy as np

from .dictator_hd import ramp
from .realism import blur, grid, hexf

S = 4  # samples a pixel each way
X0, Y0, X1, Y1 = 436, 262, 548, 352  # the window worked on
GRIP = (479.6, 306.0)  # the point of the roller's axis under the middle of the hand
ROD_D = np.array([28.0, 88.0]) / np.hypot(28, 88)  # down the roller (scroll() in adv_hyoko.py)
ROD_R = 5.0
FLAME = np.array([408.0, 222.0, 46.0])  # the candle's flame, over the table

# The hand's own frame, in pixels: s from the roller's axis towards the fingers' side, q down
# along the roller (the index's side), z towards us. For each finger its knuckle, its middle
# joint, its last joint and its tip, then their radii.
FINGERS = (
    ('index', (-11, 14, 10.5), (6, 14.2, 12.8), (13, 13, 4), (9, 12, -4), (5.3, 5.0, 4.5, 3.8)),
    ('middle', (-9.5, 4.6, 12.2), (9, 4.8, 13.2), (16, 4.4, 4), (11, 4.2, -4), (5.4, 5.1, 4.6, 3.9)),
    ('ring', (-11, -5, 11), (7.5, -4.8, 12), (14.5, -4.4, 3.5), (10, -4, -4), (5.1, 4.8, 4.4, 3.7)),
    ('little', (-14, -13.5, 8.5), (2, -13.4, 10.5), (9.5, -12.2, 4), (8, -11, -3), (4.6, 4.2, 3.8, 3.2)),
)
WRIST = ((-38, -4.2, 1), (-38, 4.6, 1.5))  # the wrist's two sides (the ulna's, the radius's)
WRIST_R = 7.4
THUMB = ((-31, 8, -1), (-19.5, 18.5, 0), (-8, 22.5, -4), (0, 21, -10))
THUMB_R = (6.4, 5.4, 4.8, 3.8)

CUFF = (516.5, 297.5, 9.5, 21.5)  # the mouth of the cuff: its centre and half sizes
SLATE = ('#05070d', '#0f1826', '#22364a', '#3e6078', '#6f9ab0')


def world(p):
    """A point of the hand's frame in the picture's pixels, z towards us."""
    s, q, z = p
    e1 = np.array([-ROD_D[1], ROD_D[0]])
    xy = np.array(GRIP) + e1 * s + ROD_D * q
    return np.array([xy[0], xy[1], z], dtype=float)


def cone(P, a, b, ra, rb):
    """The distance to a round bone from a to b, its radius from ra to rb."""
    a, b = world(a), world(b)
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
        d = cone(P, w, mcp, WRIST_R, r[0] + 0.5)
        back = d if back is None else melt(back, d, 5)
    fore = tuple(np.array(WRIST[0]) + (-22, 0, 0)), tuple(np.array(WRIST[1]) + (-22, 0, 0))
    for w, f in zip(WRIST, fore):
        back = melt(back, cone(P, w, f, WRIST_R, WRIST_R + 1), 4)
    for _, (a, q, z), _, _, _, r in FINGERS:  # the knuckles, a little proud on the back
        back = melt(back, cone(P, (a - 1, q, z + 0.4), (a, q, z + 0.4), r[0] - 0.4, r[0] - 0.4), 1.5)
    digits = None
    for _, mcp, pip, dip, tip, r in FINGERS:
        d = cone(P, mcp, pip, r[0], r[1])
        d = melt(d, cone(P, pip, dip, r[1] + 0.15, r[2]), 1.2)
        d = melt(d, cone(P, dip, tip, r[2] + 0.1, r[3]), 1.2)
        digits = d if digits is None else melt(digits, d, 0.9)  # the fingers touch, each its own
    body = melt(back, digits, 3)
    th = cone(P, THUMB[0], THUMB[1], THUMB_R[0], THUMB_R[1])
    for k in (1, 2):
        th = melt(th, cone(P, THUMB[k], THUMB[k + 1], THUMB_R[k], THUMB_R[k + 1]), 1.5)
    return melt(body, th, 1.0)


def rod(P):
    d = np.array([ROD_D[0], ROD_D[1], 0])
    v = P - np.array([GRIP[0], GRIP[1], 0])
    return np.linalg.norm(v - (v @ d)[..., None] * d, axis=-1) - ROD_R


def march(P, D, far, scene):
    """How far each ray from P along D goes before it meets the scene, and how clear its way is (1
    clear, 0 blocked, between them where it only grazes: a soft shadow)."""
    t = np.full(P.shape[:-1], 0.0)
    near = np.ones(P.shape[:-1])
    for _ in range(48):
        d = scene(P + D * t[..., None])
        near = np.minimum(near, np.clip(7 * d / np.maximum(t, 0.5), 0, 1))
        t = np.minimum(t + np.maximum(d, 0.02) * 0.9, far)
    return t, near


def model():
    """The hand seen from the front: per sample its height, normal, light, shade and what is hit."""
    h, w = (Y1 - Y0) * S, (X1 - X0) * S
    gy, gx = grid(h, w)
    x, y = X0 + (gx + 0.5) / S - 0.5, Y0 + (gy + 0.5) / S - 0.5
    P = np.stack([x, y, np.full_like(x, 32.0)], -1)
    D = np.array([0, 0, -1.0])
    t, _ = march(P, D, 60, flesh)
    Q = P + D * t[..., None]
    hit = flesh(Q) < 0.15
    ss = (x - GRIP[0]) * -ROD_D[1] + (y - GRIP[1]) * ROD_D[0]
    rz = np.where(np.abs(ss) < ROD_R, np.sqrt(np.clip(ROD_R ** 2 - ss ** 2, 0, None)), -99)
    seen = hit & (Q[..., 2] > rz)  # the roller hides the thumb's end
    e = 0.35
    n = np.stack([flesh(Q + np.eye(3)[k] * e) - flesh(Q - np.eye(3)[k] * e) for k in range(3)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9

    def both(p):
        return np.minimum(flesh(p), rod(p))

    ao = np.zeros(t.shape)
    for r, k in ((1.5, 0.5), (3, 0.3), (6, 0.2)):
        ao += k * np.clip(1 - both(Q + n * r) / r, 0, 1)
    L = FLAME - Q
    dist = np.linalg.norm(L, axis=-1, keepdims=True)
    _, lit = march(Q + n * 0.8, L / dist, 60, both)
    # What the hand shades on what lies under it: the paper and the table a roller's radius down.
    G = np.stack([x, y, np.where(rz > -50, rz, -ROD_R)], -1)
    GL = FLAME - G
    _, ground = march(G + np.array([0, 0, 0.3]), GL / np.linalg.norm(GL, axis=-1, keepdims=True), 60, flesh)
    touch = np.clip(1 - flesh(G) / 4, 0, 1)
    return dict(x=x, y=y, seen=seen, n=n, L=L / dist, lit=lit, ao=ao, ground=ground, touch=touch)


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


def hand(c, body, back, skin, warm, cool):
    """The traced mitten taken out (`back`, the table and the scroll, again) and the modelled hand
    put in, with its shadow. Returns the body's new mask and the hand's own."""
    y, x = grid(*body.shape)
    old = body & (x < 516) & (y > 270)
    c[old] = back[old]
    body = body & ~old
    v = model()
    n, L = v['n'], v['L']
    diff = np.clip(((n * L).sum(-1) + 0.25) / 1.25, 0, 1)
    s = 0.25 + 0.6 * diff * (0.4 + 0.6 * v['lit']) + 0.1 * np.clip(n[..., 2], 0, 1) - 0.32 * v['ao']
    # Each finger's middle joint: its skin creased just short of the bend, the bend itself lit.
    rel = np.stack([v['x'] - GRIP[0], v['y'] - GRIP[1]], -1)
    hs, hq = rel @ np.array([-ROD_D[1], ROD_D[0]]), rel @ ROD_D
    for _, _, (ps, pq, _), _, _, r in FINGERS:
        across = np.exp(-((hq - pq) / (r[1] * 0.75)) ** 4)
        bow = ps + 0.05 * (hq - pq) ** 2
        s += across * (0.09 * np.exp(-((hs - bow - 2) / 2) ** 2) - 0.11 * np.exp(-((hs - bow + 1.5) / 0.9) ** 2))
    # The wrist goes into the cuff's shade.
    s -= 0.22 * np.clip((v['x'] - 502) / 14, 0, 1)
    col = ramp(s, skin) * (1 - 0.9 * np.clip((v['x'] - 511) / 13, 0, 1) ** 1.3)[..., None]
    edge = np.clip(1 - n[..., 2], 0, 1) ** 2
    col += (0.22 * edge * np.clip(-n[..., 0] - 0.4 * n[..., 1], 0, 1) * v['lit'])[..., None] * warm
    col += (0.18 * edge * (1 - v['ao']) ** 2 * np.clip(n[..., 0] * 0.8 + n[..., 1] * 0.5, 0, 1))[..., None] * cool
    a = shrink(v['seen'].astype(float))
    col = shrink(col * v['seen'][..., None]) / np.maximum(a, 1e-3)
    win = (slice(Y0, Y1), slice(X0, X1))
    shade = shrink(0.55 * (1 - v['ground']) + 0.35 * v['touch'] ** 2)[..., 0]
    # Only close to the hand: further off the shadow is lost in the room's dark.
    shade *= np.clip(blur((a[..., 0] > 0.5).astype(float), 5) * 3.5, 0, 1)
    under = ~body[win]
    dark = np.clip(shade, 0, 0.75)[..., None] * np.array([0.86, 1.0, 1.14])  # a warm shadow
    c[win] = np.where(under[..., None], c[win] * (1 - dark), c[win])
    # The line of contact under the fingers, on the paper and the roller.
    core = a[..., 0] > 0.5
    line = ~core & (np.roll(core, 1, 0) | np.roll(np.roll(core, 1, 0), 1, 1)) & (x[win] < 494) & under
    c[win] = np.where(line[..., None], c[win] * np.array([0.55, 0.42, 0.36]), c[win])
    cuff = mouth(c, body)
    # Over the paper, the roller and the cuff's mouth, lost in its dark on the right.
    cx, cy, ca, cb = CUFF
    deep = np.hypot((x[win] - cx) / (ca + 1), (y[win] - cy) / (cb - 2)) < 1
    a = a * ((x[win] < cx) | deep)[..., None]
    c[win] = c[win] * (1 - a) + col * a
    m = np.zeros(body.shape, bool)
    m[win] = a[..., 0] > 0.5
    return body | m | cuff, m
