"""The Dictator on his throne at full size, for the realistic pictures (the user, 2026-12-19: "plus
humain et réaliste, là il est trop géométrique"). The sheet's design (dictator.py: a calm,
grey-bearded philosopher-king, bald, pale eyes with a pinprick of gold, pale ceremonial armour, a
flared collar behind his head) modelled as a body, not as flat shapes:

- his face is a height field (skull, brow ridge, sunken temples and sockets, cheekbones, a nose
  with its wings, lips, chin), its normals lit by two lights: the halo behind him, which rims his
  crown, ears, beard and shoulders in gold, and a soft warm fill from the fires in front;
- age: forehead lines, crow's feet, bags under the eyes, the folds from nose to mouth;
- his beard and moustache are strands, each with its own light and shadow, flowing to a point;
- the collar rises behind his neck from his pauldrons and flares out, its inside in shade, so it
  reads as one curved collar, not two ears; under it a plum robe falls in folds;
- the throne behind him is dark tufted velvet in a gilded frame, so he stands out against it.
No capture exists of him (there is no 3D model): proportions are a human head's, about 2/3 as wide
as high, eyes half way down, the ears between brow and nose."""
import math

import numpy as np

from .realism import blur, grid, hexf, selout

GOLD_RIM = np.array([1.0, 0.82, 0.5])
FILL = np.array([1.0, 0.86, 0.72])  # the fires' warm light in front of him
SKIN = ('#2e1618', '#7a4a3e', '#c88e72', '#f0c8a8')
BEARD = ('#24222c', '#6e6a74', '#b8b4b8', '#f2f0ee')
IVORY = ('#1e1a22', '#6a6058', '#c4b49c', '#f4ead6')
PLUM = ('#0c0410', '#2a0e2a', '#5a1e4a', '#8a3a6a')
GILT = ('#2a1808', '#7c5418', '#d4a038', '#fff0b0')
# Kept exact through the palette's cut: the skin's and the beard's steps would merge into the sand's
# beiges, his pale eyes into the gold.
KEEP = SKIN + BEARD[1:] + ('#ffd27a', '#7c8894')


def ramp(s, cols):
    """s (0..1) along len(cols) colours, dark to light, smoothly."""
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(np.floor(s).astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def bump(X, Y, x0, y0, sx, sy, a):
    return a * np.exp(-(((X - x0) / sx) ** 2 + ((Y - y0) / sy) ** 2))


def throne(c, cx, top, x, y):
    """The seat's back behind him: tufted velvet in a gilded frame. The halo's ring and its beads,
    already there (bright and warm), stay."""
    s = 2  # the seat was laid out at 480 x 180 (arena.seat)
    X0, X1, T = cx - 21 * s, cx + 20 * s, top - 4 * s
    inside = (x >= X0) & (x <= X1) & (y >= T + (np.abs(x - cx) > 11 * s) * (np.abs(x - cx) - 11 * s) * 1.0) & (y <= top + 40 * s)
    lum = c @ np.array([0.3, 0.59, 0.11])
    ring = (lum > 0.42) & (c[..., 0] > c[..., 2] + 0.12)
    ring = blur(ring.astype(float), 1) > 0.2  # the halo and a pixel round it
    rim = inside & ~(np.roll(inside, 4, 0) & np.roll(inside, -4, 0) & np.roll(inside, 4, 1) & np.roll(inside, -4, 1))
    # The velvet: deep plum, its tufts pulling it into diamonds, lit a little from the halo.
    u, v = (x - cx) / 7.0, (y - top) / 7.0
    tuft = np.abs(np.sin((u + v) * math.pi / 2)) * np.abs(np.sin((u - v) * math.pi / 2))
    glow = np.exp(-(np.hypot(x - cx, y - top - 24) / 34) ** 2)
    velvet = ramp(0.18 + 0.32 * tuft + 0.35 * glow, PLUM)
    buttons = inside & ~rim & (tuft < 0.06)
    paint = inside & ~rim & ~ring
    c[paint] = velvet[paint]
    c[buttons & ~ring] = hexf(GILT[1])
    # The gilt frame: a bright bevel on its outer edge, dark on the inner, a polish down the side.
    ins = inside & ~rim
    near_in = blur(ins.astype(float), 1) > 0.05
    g = 0.55 + 0.35 * np.sin(y * 0.35 + x * 0.05) * 0.5
    gilt = ramp(np.where(near_in, 0.3, g + 0.2), GILT)
    c[rim & ~ring] = gilt[rim & ~ring]


def face(X, Y):
    """The head's height field over its own coordinates (X across, -1..1; Y down, crown -1.25 to
    chin about 1): the skull's dome and the features on it."""
    dome = np.sqrt(np.clip(1 - X ** 2 * 0.95 - ((Y + 0.15) / 1.15) ** 2 * 0.9, 0, 1))
    h = dome
    h = h + bump(X, Y, 0, -0.16, 0.55, 0.07, 0.10)  # the brow ridge
    for s in (-1, 1):
        h = h + bump(X, Y, s * 0.34, 0.0, 0.17, 0.09, -0.20)  # the eye sockets
        h = h + bump(X, Y, s * 0.82, -0.3, 0.14, 0.2, -0.10)  # the hollow temples
        h = h + bump(X, Y, s * 0.52, 0.2, 0.15, 0.1, 0.10)  # the cheekbones
        h = h + bump(X, Y, s * 0.55, 0.42, 0.14, 0.14, -0.06)  # the sunken cheeks under them
        h = h + bump(X, Y, s * 0.17, 0.37, 0.08, 0.06, 0.08)  # the nose's wings
    h = h + bump(X, Y, 0, 0.14, 0.12, 0.22, 0.2)  # the nose's bridge and ridge
    h = h + bump(X, Y, 0, 0.33, 0.14, 0.08, 0.12)  # its tip
    h = h + bump(X, Y, 0, 0.58, 0.22, 0.05, 0.06)  # the lower lip
    return h


def king(c, cx, top):
    """The Dictator on his throne: see the module's docstring. (cx, top) as arena.throne's, doubled."""
    H, W, _ = c.shape
    y, x = grid(H, W)
    throne(c, cx, top, x, y)
    hx, hy, rx, ry = cx - 1, top + 25, 11.5, 15.0  # the head: crown at hy - 1.25 ry, chin at hy + ry
    X, Y = (x - hx) / rx, (y - hy) / ry
    # --- Body: robe, pauldrons, the collar behind the neck.
    sh = top + 52  # the shoulders' line
    robe = (np.abs(x - cx) < 30 + (y - sh) * 0.25) & (y >= sh - 2) & (y <= top + 82)
    folds = 0.35 + 0.25 * np.sin((x - cx) * 0.55 + np.sin(y * 0.15) * 1.2) - (y - sh) / 120
    c[robe] = ramp(folds, PLUM)[robe]
    collar = np.zeros((H, W), bool)
    for s in (-1, 1):  # each half rises from the pauldron, leans out and curls at the top
        t = np.clip((sh + 2 - y) / 24, 0, 1)  # 0 at the shoulders, 1 at the top
        inner = 9 + 5 * t + 4 * t * t
        outer = 20 + 12 * t * t
        side = s * (x - cx)
        half = (side > inner) & (side < outer) & (y <= sh + 2) & (y >= sh - 22 - (side - inner) * 0.3)
        collar |= half
        shade = 0.25 + 0.55 * ((side - inner) / np.maximum(outer - inner, 1)) + 0.2 * t
        c[half] = ramp(shade * 0.7, IVORY)[half]  # its face is turned from the halo: in shade
        lip = half & ~np.roll(half, s, 1)  # its outer edge, catching the halo
        c[lip] = hexf(GILT[2])
    top_edge = collar & ~np.roll(collar, 1, 0)
    c[top_edge] = hexf(GILT[3])
    paul = np.zeros((H, W), bool)
    for s in (-1, 1):
        q = np.hypot((x - (cx + s * 23)) / 15, (y - (sh + 5 + s * (x - cx - s * 23) * 0.25)) / 6.5)
        p_ = (q < 1) & (y >= sh - 2)
        paul |= p_
        nz = np.sqrt(np.clip(1 - q ** 2, 0, 1))
        c[p_] = ramp(0.15 + 0.45 * nz - (y - sh) / 60, IVORY)[p_]
        for k in (2, 6):  # the lames' gold trims
            band = p_ & (np.abs(y - (sh + k - 1 + s * (x - cx - s * 23) * 0.25)) < 0.6)
            c[band] = hexf(GILT[2])
    plate = (np.abs(x - cx) < 13 - np.clip(y - sh - 18, 0, 99) * 0.2) & (y >= sh) & (y <= top + 82)
    c[plate] = ramp(0.75 - np.abs(x - cx) / 30 - (y - sh) / 80, IVORY)[plate]
    gem = np.hypot(x - cx, y - sh - 12) < 3.5
    c[gem] = ramp(1 - np.hypot(x - cx + 1, y - sh - 13) / 4, GILT)[gem]
    body = robe | collar | paul | plate
    # --- Head: silhouette, ears, shading by the height field's normals.
    head = (np.hypot(X, (Y + 0.15) / 1.12) < 1) | ((np.abs(X) < 0.82 - np.clip(Y - 0.35, 0, 9) * 0.55) & (Y > -0.2) & (Y < 1.0))
    ears = np.zeros((H, W), bool)
    for s in (-1, 1):
        ear = np.hypot((X - s * 1.0) / 0.16, (Y - 0.08) / 0.27) < 1
        ears |= ear & ~head
    h = face(X, Y)
    gy, gx = np.gradient(h * 9)
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    fill = np.clip(n @ (np.array([-0.35, 0.25, 1.0]) / np.linalg.norm([-0.35, 0.25, 1.0])), 0, 1)
    back = np.clip(n @ (np.array([0.0, -1.0, -0.2]) / np.linalg.norm([0.0, -1.0, -0.2])), 0, 1)
    ao = np.clip(1 + (h - blur(h, 3)) * 2.5, 0.55, 1.1)
    s = (0.05 + 0.6 * fill ** 1.6) * ao
    skin = ramp(s, SKIN) * (0.9 + 0.1 * FILL) + GOLD_RIM * (0.4 * back ** 3)[..., None]
    c[head] = skin[head]
    ears_c = ramp(0.45 - 0.15 * (x < hx), SKIN)
    c[ears] = ears_c[ears]
    # Age: forehead lines, crow's feet, bags, the folds from the nose.
    line = lambda m, col: c.__setitem__(m & head, c[m & head] * 0.55 + hexf(col) * 0.45)
    for fy in (-0.62, -0.48, -0.36):
        line((np.abs(Y - fy - 0.03 * np.cos(X * 3)) < 0.5 / ry) & (np.abs(X) < 0.5) & (np.abs(X) > 0.06), SKIN[1])
    for s_ in (-1, 1):
        ex = s_ * 0.36
        # The eye: a lid's dark crease, the pale eye with its gold pinprick, a bag below.
        lid = (np.abs(Y - (-0.04 + 0.6 * (X - ex) ** 2)) < 0.6 / ry) & (np.abs(X - ex) < 0.2)
        c[lid & head] = hexf(SKIN[0])
        eye = (np.abs(Y - 0.05) < 1.0 / ry) & (np.abs(X - ex) < 0.15)
        c[eye & head] = hexf('#a49c96')
        iris = eye & (np.abs(X - ex) < 1.0 / rx)
        c[iris & head] = hexf('#7c8894')  # his pale eyes
        c[(np.abs(Y - 0.05 + 0.5 / ry) < 0.5 / ry) & (np.abs(X - ex) < 0.5 / rx) & head] = hexf('#ffd27a')
        line((np.abs(Y - (0.15 + 0.4 * (X - ex) ** 2)) < 0.5 / ry) & (np.abs(X - ex) < 0.16), SKIN[1])
        for k in (-1, 0, 1):  # crow's feet
            line((np.abs((Y - 0.02) - k * 0.35 * (X - ex - s_ * 0.2) * s_) < 0.5 / ry) & (s_ * (X - ex) > 0.18) & (s_ * (X - ex) < 0.34),
                 SKIN[1])
        # The brow: white hair over the ridge, thicker at the outside.
        brow = (np.abs(Y - (-0.17 + 0.05 * s_ * (X - ex))) < (0.7 + 2.5 * s_ * (X - ex)) / ry) & \
               (np.abs(X - ex) < 0.22)
        c[brow & head] = ramp(0.75 + 0.2 * (Y[brow & head] < -0.17), BEARD)
        # The white hair left over the ears.
        tuft = (np.abs(X - s_ * 0.92) < 0.13) & (Y > -0.45) & (Y < 0.05)
        strands = 0.6 + 0.3 * np.sin(Y * 14 + X * 4)
        c[tuft & head] = ramp(strands, BEARD)[tuft & head]
    # Nostrils and the shadow under the nose.
    for s_ in (-1, 1):
        c[(np.hypot((X - s_ * 0.1) / 0.06, (Y - 0.4) / 0.035) < 1) & head] = hexf(SKIN[0])
    under = (np.abs(X) < 0.18) & (np.abs(Y - 0.44) < 0.5 / ry) & head
    c[under] = c[under] * 0.6
    # --- Beard and moustache: strands flowing from the cheeks to a point on his chest.
    by = (y - hy) / ry  # Y
    width = np.where(by < 0.6, 0.86, 0.86 * np.clip(1 - (by - 0.6) / 2.1, 0, 1) ** 0.8)
    beard = (np.abs(X) < width) & (by > 0.42 + 0.3 * (1 - np.abs(X) / 0.86)) & (by < 2.7)
    beard &= ~((np.abs(X) < 0.26) & (by < 0.7))  # the mouth and lips clear, the moustache over them
    wave = np.sin(by * 2.2) * 0.12
    strand = np.sin((X + wave) * 15)
    fall = (by - 0.3) / 2.6
    bshade = 0.68 + 0.22 * strand - 0.25 * fall - 0.2 * np.abs(X) / np.maximum(width, 0.1)
    bcol = ramp(bshade, BEARD)
    c[beard] = bcol[beard]
    for s_ in (-1, 1):  # the moustache: two curls from under the nose over the corners of the mouth
        t = (s_ * X - 0.02) / 0.42
        mo = (t > 0) & (t < 1) & (np.abs(by - (0.5 + 0.2 * np.clip(t, 0, 1) ** 1.6)) < 0.07 + 0.05 * np.sin(t * math.pi))
        c[mo] = ramp(0.85 - 0.25 * t + 0.1 * np.sin(X * 20), BEARD)[mo]
        beard |= mo
    mouth = (np.abs(X) < 0.22) & (np.abs(by - (0.6 - 0.12 * X ** 2)) < 0.5 / ry)
    c[mouth & ~beard] = hexf(SKIN[0])  # a gentle, set mouth, its corners lifted a shade
    lip = (np.abs(X) < 0.16) & (np.abs(by - 0.66) < 0.7 / ry)
    c[lip & ~beard] = hexf(SKIN[2])
    figure = body | head | ears | beard
    # --- The halo behind: a gold rim round his whole outline, strongest on the crown.
    for reach, k in ((1, 0.8), (2, 0.4)):
        out = figure & ~(np.roll(figure, reach, 0) & np.roll(figure, -reach, 0) & np.roll(figure, reach, 1) & np.roll(figure, -reach, 1))
        up = np.clip(1.2 - (y - top) / 60, 0.3, 1)[..., None]
        c[out] = c[out] * (1 - k * up[out]) + GOLD_RIM * k * up[out]
    selout(c, figure, 0.3)
    return figure
