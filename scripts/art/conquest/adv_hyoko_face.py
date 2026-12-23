"""The Hyoko advisor's face, redrawn whole (the user, 2026-12-23: "revoir l'image du mentor des
Ninja, son visage"): the first one had thin high brows and eyes slid to the corner, so the clan's
weapon-master looked worried. She is about fifty, calm, stern and sure:

- one solid turned 28 degrees to the candle (adv_hyoko_skull.py); the eyes, brows, lips and ear are
  laid on it in head space, so the turn alone narrows the far eye and wraps the mouth;
- brows low and nearly straight, tapered masses of hair going down a little to the nose; steady
  lids with one soft fold; the irises on their balls near the head's own direction, white on both
  sides (no sidelong gaze: the user, 2026-12-23, on the Terran);
- the candle low on our left as the key, its cast shadows on the near cheek, the screens' cool on
  the other side; a few lines of age: the fold by the mouth, one under the eye, the eye's corner."""
import numpy as np

from .adv_hyoko_skull import BALL_R, BALL_Z, EYE_X, EYE_Y, SIZE, TILT_AT, X0, Y0, cast, gauss, lip_line, samples, shaded, \
    soft, to_head, to_picture, to_view, turn
from .advisor_hd import unit
from .dictator_hd import ramp
from .realism import blur, hexf

CANDLE_TO = unit((-0.78, 0.16, 0.62))  # the key, as the picture sees it
MOON_TO = unit((0.86, -0.3, -0.12))  # the screens behind her
CANDLE_COL, MOON_COL = np.array([1.0, 0.9, 0.78]), np.array([0.36, 0.62, 0.86])
SKIN = ('#2a1416', '#3c1e1e', '#522a26', '#68382e', '#7e4838', '#945a44', '#aa6e52', '#c08462', '#d49a76', '#e6b28e', '#f4caa8',
        '#fadcc0')
LIP = ('#3a1418', '#6a2c2c', '#94403e', '#b85c56', '#d88078')
COOL_SKIN = ('#4e3438', '#6a4442', '#74493e', '#8e625c')  # her shaded cheek and neck, turned to the screens
WHITE = ('#3e2c2c', '#7a6660', '#b8a898', '#e2d6c6')
IRIS, IRIS_LIT, PUPIL, LASH = '#2a1610', '#6e4428', '#08060a', '#140a0c'
BROW = '#17121a'
GAZE = np.radians(19)  # the irises' turn from us: a little less than the head's
GAZE_DOWN = 0.03
IRIS_R = 3.35
INNER, OUTER = (8.6, 74.3), (24.6, 72.0)  # an eye's corners across the face and down


def lids(a):
    """The upper and lower lids' heights at a point across an eye, and how far along it is."""
    t = np.clip((a - INNER[0]) / (OUTER[0] - INNER[0]), 0, 1)
    line = INNER[1] + (OUTER[1] - INNER[1]) * t
    up = line - 3.7 * np.sin(np.pi * t ** 0.86) ** 0.75
    low = line + 1.9 * np.sin(np.pi * t ** 1.2) ** 0.9
    return up, low, (a - INNER[0]) / (OUTER[0] - INNER[0])


def over(col, a, tone):
    """`tone` laid over the colours at a (0..1)."""
    return col * (1 - a[:, None]) + (hexf(tone) if isinstance(tone, str) else tone) * a[:, None]


def band(d, half, fuzz=0.45):
    """1 within `half` of a line, fading out over `fuzz`."""
    return np.clip((half - np.abs(d)) / fuzz + 0.5, 0, 1)


def eyes(col, P, view, light):
    """Both eyes on the samples: the lid's shade, the ball seen in the opening, its iris, the lashes."""
    x, y = P[:, 0], P[:, 1]
    a, front = np.abs(x), P[:, 2] > 18
    up, low, t = lids(a)
    in_eye = front & (t > 0) & (t < 1)
    # The lid's fold, following the lashes, and the shade over it under the brow.
    fold = band(y - (up - 2.3 - 0.5 * np.sin(np.pi * np.clip(t, 0, 1))), 0.35, 0.7) * soft((t - 0.02) / 0.2) * soft((1.12 - t) / 0.2)
    col = over(col, 0.5 * fold * front, '#6a3a30')
    col = over(col, 0.35 * front * gauss(a, y, 9.5, 69.5, 4.5, 4), '#5a3028')  # the inner socket, by the nose
    opening = in_eye * np.clip((y - up) / 0.4 + 0.5, 0, 1) * np.clip((low - y) / 0.4 + 0.5, 0, 1)
    for side in (-1, 1):
        k = np.nonzero((opening > 0) & (np.sign(x) == side))[0]
        cx, cy, cz = (float(v) for v in to_view(side * EYE_X, EYE_Y, BALL_Z))
        r = (BALL_R - 0.4) * SIZE
        dx, dy = view[k, 0] - cx, view[k, 1] - cy
        dz = np.sqrt(np.clip(r * r - dx ** 2 - dy ** 2, 0.4, None))
        n = np.stack([dx, dy, dz], -1) / r
        lit = np.clip(n @ CANDLE_TO, 0, 1)
        under = np.clip((y[k] - up[k]) / 2.4, 0, 1)  # the lid's shadow on the ball
        s = (0.30 + 0.62 * lit) * (0.42 + 0.58 * under) * (0.62 + 0.38 * light[k]) * (1 - 0.35 * np.abs(2 * t[k] - 1) ** 3)
        ball = ramp(s, WHITE)
        g = unit((-np.sin(GAZE), GAZE_DOWN, np.cos(GAZE)))
        d = np.linalg.norm(n - g, axis=-1) * r
        disc = np.clip((IRIS_R - d) / 0.4 + 0.5, 0, 1)
        glow = np.clip(0.25 + 0.9 * (n - g) @ unit((0.5, 0.7, 0)) * r / IRIS_R, 0, 1) * soft((IRIS_R * 0.92 - d) / 0.7)
        ir = hexf(IRIS) * (1 - glow[:, None]) + hexf(IRIS_LIT) * glow[:, None]
        ball = ball * (1 - disc[:, None]) + ir * (0.55 + 0.45 * under[:, None]) * disc[:, None]
        ball = over(ball, np.clip((1.45 - d) / 0.4 + 0.5, 0, 1), PUPIL)
        ix, iy = cx + g[0] * r, cy + g[1] * r
        ball = over(ball, np.clip((0.75 - np.hypot(view[k, 0] - ix + 1.1, view[k, 1] - iy + 0.9)) / 0.3 + 0.5, 0, 1), '#fff8f0')
        col[k] = col[k] * (1 - opening[k, None]) + ball * opening[k, None]
    # The lashes: a dark line thinner at the nose, running a little past the outer corner.
    tail = np.where(t > 1, (t - 1) * 5, 0)
    lash = band(y - (up - 0.15 - tail * 0.35), 0.35 + 0.55 * np.clip(t, 0, 1), 0.45) * soft((t + 0.03) / 0.08) * soft((1.13 - t) / 0.08)
    col = over(col, 0.94 * lash * front, LASH)
    rim = band(y - (low + 0.35), 0.3, 0.5) * soft(t / 0.15) * soft((1.02 - t) / 0.1)
    col = over(col, 0.42 * rim * front, '#6a3430')
    lit = band(y - (low + 1.3), 0.4, 0.7) * soft((t - 0.1) / 0.2) * soft((0.95 - t) / 0.2)
    col = over(col, 0.22 * lit * front * light, SKIN[-1])
    bag = band(y - (low + 3.4 - 1.2 * np.abs(2 * t - 0.8) ** 2), 0.3, 1.1) * soft((t - 0.02) / 0.2) * soft((0.85 - t) / 0.3)
    col = over(col, 0.26 * bag * front, '#7e4438')
    for up_, k in ((0.0, 0.3), (2.0, 0.22)):  # the corner's two fine lines
        q = (a - 26.4) / 4.2
        crow = band(y - (72.6 + up_ + (up_ - 0.4) * 0.9 * q), 0.25, 0.6) * soft(q / 0.2 + 0.3) * soft((1 - q) / 0.4)
        col = over(col, k * crow * front, '#6a3a30')
    return col


def brows(col, P):
    """Two low, nearly straight brows, down a little to the nose: thick to two thirds, then a taper;
    hairs lean up and out."""
    a, y = np.abs(P[:, 0]), P[:, 1]
    t = (a - 6.4) / 23.0
    mid = np.interp(t, (0, 0.3, 0.68, 1.0), (65.7, 64.4, 62.8, 65.0))
    half = np.interp(t, (0, 0.12, 0.5, 0.75, 1.0), (0.8, 1.35, 1.3, 0.85, 0.25))
    m = band(y - mid, half, 0.9) * soft(t / 0.1 + 0.2) * soft((1.02 - t) / 0.08) * (P[:, 2] > 8)
    hairs = 0.5 + 0.5 * np.sin((a * 1.0 + (y - mid) * (1.1 - 0.7 * t)) * 4.1 + np.sin(a * 1.7))
    return over(col, m * (0.66 + 0.3 * hairs) * (0.72 + 0.28 * soft(t / 0.25)), BROW)


def lips(col, P, s, spec):
    """Her closed mouth on the muzzle: the upper lip in shade, the lower one lit, a firm level line."""
    x, y = P[:, 0], P[:, 1]
    a, line = np.abs(x), lip_line(x)
    w = np.clip(1 - (a / 12.6) ** 2, 0, 1)
    top = line - (3.7 * w ** 0.8 + 0.5 * np.exp(-((a - 3.0) / 2.2) ** 2) - 0.7 * np.exp(-(a / 1.3) ** 2))
    foot = line + 5.3 * w ** 0.62
    on = (P[:, 2] > 20) & (a < 12.6)
    m = on * np.clip((y - top) / 0.6 + 0.4, 0, 1) * np.clip((foot - y) / 0.8 + 0.4, 0, 1)
    tone = ramp(np.where(y < line, 0.10 + 0.62 * s, 0.22 + 0.78 * s), LIP) + 0.10 * spec[:, None]
    col = over(col, 0.86 * m, tone)
    seam = band(y - line, 0.42, 0.5) * (a < 13.4) * soft((13.6 - a) / 1.5) * on.max()
    col = over(col, 0.85 * seam * (P[:, 2] > 20), '#2e1014')
    return over(col, 0.3 * gauss(a, y, 13.4, 108.9, 1.3, 1.2) * (P[:, 2] > 15), '#3c1c1c')


def skin(P, n, ao, light):
    """The skin's colour: the candle wrapped round the forms with a warm turn into the shade, the
    screens' cool from behind, a soft shine."""
    v = turn(n)
    key = v @ CANDLE_TO
    diff = np.clip((key + 0.16) / 1.16, 0, 1) * light
    s = (0.15 + 0.08 * v[:, 2] + 0.80 * diff ** 0.92) * (0.52 + 0.48 * ao)
    s += 0.17 * gauss(P[:, 0], P[:, 1], 5, 87, 5, 14) * (P[:, 2] > 40)  # her cheek's light back on the nose's far side
    col = ramp(s, SKIN) * (0.35 * CANDLE_COL + 0.65)
    edge = np.clip(key + 0.25, 0, 1) * np.clip(0.55 - key, 0, 1)
    col += np.array([0.10, 0.012, 0.0]) * (edge * 1.6 * light)[:, None]
    col += MOON_COL * (0.36 * np.clip(v @ MOON_TO, 0, 1) ** 1.6 * ao * soft((P[:, 0] - 14) / 14))[:, None]
    half = unit(CANDLE_TO + np.array([0, 0, 1.0]))
    spec = np.clip(v @ half, 0, 1) ** 22 * light
    col += CANDLE_COL * (0.10 * spec)[:, None]
    x, y = np.abs(P[:, 0]), P[:, 1]
    blood = 0.5 * gauss(x, y, 22, 88, 9, 7) + 0.6 * gauss(x, y, 0, 94, 9, 4)  # cheeks and nose, a little redder
    col *= 1 - blood[:, None] * np.array([0.0, 0.07, 0.07])
    return col, s, spec


def nostrils(col, P, n):
    a, y = np.abs(P[:, 0]), P[:, 1]
    hole = np.clip((1 - np.hypot((a - 4.3) / 2.5, (y - 97.5) / 1.1)) / 0.35 + 0.3, 0, 1) * (P[:, 2] > 40)
    return over(col, 0.8 * hole, '#30141a')


def head(hair_paint):
    """The head's fine layer: skin, features, then its hair by `hair_paint(P, n, ao, light)`; and the
    hair's coverage on the picture."""
    hit, P, n, ao = cast()
    to = unit(np.array(to_head(*(CANDLE_TO + [0, TILT_AT, 0]))) - np.array(to_head(0, TILT_AT, 0)))
    light = np.zeros(hit.shape)
    light[hit] = 1 - 0.8 * shaded(P, n, to)
    w = np.maximum(blur(hit.astype(float), 5), 1e-3)
    light = (blur(light * hit, 5) / w)[hit]  # a flame's soft-edged shadow
    px, py = samples()
    view = np.stack([px[hit], py[hit]], -1)
    col, s, spec = skin(P, n, ao, light)
    col = nostrils(col, P, n)
    col = lips(col, P, s, spec)
    col = eyes(col, P, view, light)
    col = brows(col, P)
    locks, a = hair_paint(P, n, ao, light)
    col = col * (1 - a[:, None]) + locks * a[:, None]
    layer = np.zeros(hit.shape + (5,))
    layer[hit, :3], layer[hit, 3], layer[hit, 4] = np.clip(col, 0, 1), 1, a
    return layer[..., :4], to_picture(layer[..., 4:])[..., 0]


def lay(c, fine):
    """A fine layer (its colours times its coverage in the last channel) over the canvas."""
    out = to_picture(fine)
    h, w = out.shape[:2]
    part = c[Y0:Y0 + h, X0:X0 + w]
    part[:] = part * (1 - out[..., 3:]) + out[..., :3]
    full = np.zeros(c.shape[:2])
    full[Y0:Y0 + h, X0:X0 + w] = out[..., 3]
    return full
