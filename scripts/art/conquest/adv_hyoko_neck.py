"""The Hyoko advisor's neck, ear and collar cloth, and her head put together over her body (the user,
2026-12-23: her head redrawn). The first neck was a strip cut hard on its right with a stray line
under the chin, the lowered mask a band floating before it. One round neck now, its cords from
behind the ear to the throat's notch, the jaw's shadow on it, sunk in the mask pulled down round it
as thick cloth, which sinks in turn in the suit's collar."""
import numpy as np

from .adv_hyoko_face import CANDLE_COL, CANDLE_TO, MOON_COL, MOON_TO, SKIN, head, lay
from .adv_hyoko_hair import ICE, bun, drawn_back, lock
from .adv_hyoko_skull import SS, X0, Y0, gauss, samples, soft, to_view, turn
from .advisor_hd import unit
from .dictator_hd import ramp
from .realism import blur

CLOTH = ('#06080e', '#0e1624', '#1a273c', '#2c4058', '#4a6684', '#86a0ba')
NECK_TOP, NECK_FOOT = (733.0, 92.0, 25.0), (734.0, 150.0, 29.0)  # its middle and half width, high and low
EAR = np.array((35.4, 82.0, -6.0))  # the ear's middle on her head, between the brow and the nose's foot
EAR_BACK = unit((0.42, 0.0, -0.91))  # it stands a little off the skull
EAR_DOWN = unit((-0.04, 1.0, 0.16))
# The ear's outline: down from its middle, how far it reaches forward and back.
EAR_SHAPE = np.array(((-15.5, 1, 1), (-14, -4.4, 5.5), (-11, -6.6, 8.4), (-6, -7.2, 9.4), (0, -6.8, 8.8), (5, -6.4, 6.8), (9, -6.2, 4.2),
                      (12, -5.6, 1.6), (14, -4.2, -0.6), (15, -2.6, -2.2)))


def shade(s, v, k=1.0):
    """The skin's colour at s, with the screens' cool where it turns to them."""
    return ramp(s, SKIN) * (0.35 * CANDLE_COL + 0.65) + MOON_COL * (0.30 * k * np.clip(v @ MOON_TO, 0, 1) ** 1.6)[..., None]


def ear():
    """Her near ear on a fine layer: the helix rolled round it, the fold inside, the shell's hollow,
    the little flap before it, the lobe."""
    px, py = samples()
    o = np.array(to_view(*EAR))
    e1, e2 = turn(EAR_BACK), turn(EAR_DOWN)
    det = e1[0] * e2[1] - e1[1] * e2[0]
    dx, dy = px - o[0], py - o[1]
    a, b = (dx * e2[1] - dy * e2[0]) / det, (dy * e1[0] - dx * e1[1]) / det
    fore, back = np.interp(b, EAR_SHAPE[:, 0], EAR_SHAPE[:, 1]), np.interp(b, EAR_SHAPE[:, 0], EAR_SHAPE[:, 2])
    inside = np.minimum(np.minimum(a - fore, back - a), np.minimum(b + 15.5, 15 - b))
    m = np.clip(inside * SS * 0.8 + 0.5, 0, 1)
    rim = np.minimum(np.where(b < 6, back - a, 9), np.where(b < -4, b + 15.5, 9))
    rim = np.where((b < -5) & (a < 0), np.minimum(rim, a - fore), rim)
    h = 2.0 * np.exp(-((rim - 1.5) / 1.3) ** 2) - 1.0 * np.exp(-((rim - 3.9) / 1.1) ** 2)  # the helix and the groove inside it
    h += 1.3 * np.exp(-((a - 2.6 + 0.10 * (b + 2) ** 2 * (b > -2)) / 1.4) ** 2) * soft((b + 9) / 4) * soft((8 - b) / 4)
    h -= 2.8 * gauss(a, b, -1.6, 1.5, 3.0, 4.6)  # the shell
    h += 1.5 * gauss(a, b, -5.4, 2.0, 1.7, 2.4)  # the flap before it
    h += 1.3 * gauss(a, b, -2.0, 11.2, 3.2, 3.2)  # the lobe
    ga, gb = np.gradient(h, axis=1) * SS / e1[0], np.gradient(h, axis=0) * SS
    out = turn(unit(np.cross(EAR_DOWN, EAR_BACK)))
    out = out if out[2] > 0 else -out
    n = out - ga[..., None] * e1 - gb[..., None] * e2
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    s = 0.17 + 0.56 * np.clip((n @ CANDLE_TO + 0.35) / 1.35, 0, 1) + 0.045 * h
    s -= 0.16 * gauss(a, b, -1.4, 1.5, 2.6, 4.0)
    col = np.clip(shade(s, n, 0.35) + np.array([0.05, 0.0, 0.0]), 0, 1)
    return np.concatenate([col * m[..., None], m[..., None]], -1)


def neck(jaw):
    """Her neck on a fine layer: `jaw` is the head's coverage on the same grid, whose shadow falls on it."""
    px, py = samples()
    t = (py - NECK_TOP[1]) / (NECK_FOOT[1] - NECK_TOP[1])
    mid = NECK_TOP[0] + (NECK_FOOT[0] - NECK_TOP[0]) * t
    half = NECK_TOP[2] + (NECK_FOOT[2] - NECK_TOP[2]) * t ** 2
    half = half + (6 * soft((0.25 - t) / 0.3) + 6 * soft((t - 0.4) / 0.6)) * (px > mid)  # the shoulder's slope
    u = (px - mid) / half
    m = np.clip((1 - np.abs(u)) * half * SS + 0.5, 0, 1) * (t > 0)
    uu = np.clip(u, -0.995, 0.995)
    cord = 0.86 - 1.18 * t  # from behind the ear to the notch
    d = (u - cord) * half
    h = 1.5 * np.exp(-(d / 3.6) ** 2) + 0.9 * np.exp(-((u + 0.62) * half / 4.0) ** 2) - 0.8 * np.exp(-((d + 7) / 4) ** 2)
    slope = np.gradient(h, axis=1) * SS
    n = np.stack([uu - slope * 0.9, np.full_like(uu, 0.12), np.sqrt(1 - uu * uu)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    drop = np.zeros_like(px)
    for k, w in ((3, 0.34), (7, 0.26), (12, 0.22), (17, 0.18)):  # the jaw's shadow, softer as it falls
        j = np.zeros_like(jaw)
        j[k * SS:] = jaw[:-k * SS]
        drop += w * blur(j, 2 + k // 3)
    s = 0.13 + 0.62 * np.clip((n @ CANDLE_TO + 0.12) / 1.12, 0, 1)
    s = s * (1 - 0.62 * np.clip(drop, 0, 1)) - 0.10 * soft((py - 134) / 12)
    ring = np.exp(-((py - 135.5 - 2.5 * (1 - u ** 2)) / 0.7) ** 2) * soft((0.5 - u) / 0.4)  # one fine line of age
    col = np.clip(shade(s - 0.035 * ring, n, 0.7), 0, 1)
    return np.concatenate([col * m[..., None], m[..., None]], -1)


def cloth():
    """The half-mask pulled down round her throat: thick slate cloth in soft folds that hang from her
    nape to the front, its rolled edge up, the clan's ice in a thin hem under the roll."""
    px, py = samples(1.0)
    u = (px - 732.0) / 37.0
    top = 139.5 - 4.5 * u - 5.5 * u ** 2 + 2.0 * np.exp(-((u + 0.35) / 0.35) ** 2)
    foot = 158.5 - 1.0 * u - 8.5 * u ** 2  # hanging round over the chest, inside the collar (2026-12-23)
    v = (py - top) / (foot - top)  # 0 at the rolled edge, 1 where it sinks in the collar
    m = np.clip((1 - np.abs(u)) * 37 * SS + 0.5, 0, 1) * np.clip((py - top) * SS + 0.5, 0, 1) * np.clip((foot - py) * SS + 0.5, 0, 1)
    ph = v * 2.6 + 0.35 * np.sin(u * 3.2 + 0.6) + 0.12 * np.sin(u * 9)
    h = 1.6 * np.sqrt(np.clip(1 - ((v - 0.13) / 0.16) ** 2, 0, 1)) + 1.7 * (0.5 + 0.5 * np.cos(2 * np.pi * ph)) * soft((v - 0.26) / 0.14)
    gy, gx = np.gradient(blur(h, 1) * SS)
    uu = np.clip(u, -0.98, 0.98)
    n = np.stack([uu * 0.95 - gx, -gy + 0.05, np.sqrt(1 - uu * uu) + 0.15], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    weave = 0.02 * np.sin(px * 3.1 + py * 2.2)
    warm = np.clip((n @ CANDLE_TO + 0.1) / 1.1, 0, 1)
    s = 0.10 + 0.52 * warm + 0.05 * (h - 1) + weave - 0.16 * soft((v - 0.7) / 0.3) - 0.12 * soft((np.abs(u) - 0.75) / 0.25)
    col = ramp(s, CLOTH) * (0.75 + 0.25 * CANDLE_COL) + np.array([0.05, 0.025, 0.005]) * warm[..., None]
    col += MOON_COL * (0.30 * np.clip(n @ MOON_TO, 0, 1) ** 1.4)[..., None]
    hem = np.clip(1 - np.abs(v - 0.31) * (foot - top) / 0.55, 0, 1)
    col = col * (1 - 0.85 * hem[..., None]) + ramp(0.12 + 0.5 * warm + 0.2 * np.clip(u, 0, 1), ICE) * 0.85 * hem[..., None]
    return np.concatenate([np.clip(col, 0, 1) * m[..., None], m[..., None]], -1)


def whole(c, suit, body, behind, wings):
    """Her head, neck and hair on the canvas `c` with her body (`suit`, where `body` is) in its place:
    what of it is `behind` her neck first, the collar's `wings` over the cloth round her throat (the
    user, 2026-12-23: "le col a revoir"). Returns what the head's pieces cover and the hair's."""
    layer, hair = head(drawn_back)
    shape = layer.shape[:2]
    c[behind] = suit[behind]
    on = lay(c, lock(shape))
    on = np.maximum(on, lay(c, bun(shape)))
    on = np.maximum(on, lay(c, neck(layer[..., 3])))
    front = body & ~behind
    c[front] = suit[front]
    on[front] = 0
    lobe = ear()
    # The ear's shade on the skin and the hair behind it.
    dark = np.roll(np.roll(lobe[..., 3], 2 * SS, 1), SS, 0)
    layer[..., :3] *= (1 - 0.45 * blur(dark, 3))[..., None]
    on = np.maximum(on, lay(c, cloth()))
    c[wings] = suit[wings]
    on[wings] = 0
    for piece in (layer, lobe):
        on = np.maximum(on, lay(c, piece))
    locks = np.zeros(on.shape)
    locks[Y0:Y0 + hair.shape[0], X0:X0 + hair.shape[1]] = hair
    return on > 0.5, locks > 0.5
