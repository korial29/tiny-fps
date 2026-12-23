"""The Terran advisor's haircut (the user, 2026-12-23: "it runs down onto his forehead"): the first
one was cut by one straight slant from the crown to the ear, with a hole of the capture's showing as
a dark patch. A short military crew cut now, on the skull taken as an egg on the head's own axis and
turn (adv_terran_eyes.py): the hairline crosses the top of the forehead along the brows' line, draws
back a little at the temples, turns down at the temple's corner before the ear, a short sideburn,
then over the ear to the back. The skin in front is the capture's own.

Thicker on top, faded into the skin at the sides. One volume of grey: the dawn on its top, the
globe's cold light on our left, darker to the back; short strands that follow the skull, no noise."""
import numpy as np

from .adv_terran_eyes import AXIS, SLOPE, YAW
from .advisor_hd import unit
from .dictator_hd import ramp
from .realism import blur, grid, hexf

SKULL = (44.0, 85.0, 46.0, 55.0)  # half its breadth; its middle's height on the picture; half its height; half its length
# The hairline: degrees round the head from the face's middle to his left (our right), and how low
# the hair comes there on the picture (before the lines' slope).
HAIRLINE = ((-90, 66), (-60, 62), (-30, 57.5), (-12, 60), (0, 61), (12, 60), (28, 57), (44, 58), (52, 63), (58, 74), (63, 90),
            (67, 105), (78, 107), (82, 90), (90, 86), (120, 88))
GREY = ('#1f1b20', '#362f35', '#5c565e', '#7c7c84', '#b4b4ba', '#d8d8de')
# The palette of the hair alone, all colours the picture has: its greys, a cold one, the skin's
# shades for the fade.
HAIR_LOOK = ('#251819', '#362f35', '#46464e', '#5c565e', '#7c717e', '#7c7c84', '#b4b4ba', '#4e2a24', '#64382c', '#7a4636',
             '#8e5644', '#a26a52', '#b87e64', '#cc9478')


def skull():
    """Each pixel's place on the skull: degrees round from the face's middle, the normal as we see
    it (right, down, to us), and whether it falls on the skull."""
    y, x = np.mgrid[0:200, 0:960].astype(float)
    a, cy, h, b = SKULL
    cs, sn = np.cos(YAW), np.sin(YAW)
    u, v = x - AXIS, (y - cy) / h
    # The point X = u cs + w sn, Z = w cs - u sn on the egg, w towards us.
    A = (sn / a) ** 2 + (cs / b) ** 2
    B = u * cs * sn * (1 / a ** 2 - 1 / b ** 2)
    C = (u * cs / a) ** 2 + (u * sn / b) ** 2 + np.minimum(v, 0) ** 2 - 1
    disc = B * B - A * C
    w = (-B + np.sqrt(np.clip(disc, 0, None))) / A
    X, Z = u * cs + w * sn, w * cs - u * sn
    nx, nz, ny = X / a ** 2, Z / b ** 2, np.minimum(v, 0) / h
    n = np.stack([nx * cs - nz * sn, ny, nx * sn + nz * cs], -1)
    return np.degrees(np.arctan2(X / a, Z / b)), unit_rows(n), x, y


def unit_rows(n):
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def hair(c, body):
    """The crew cut on the canvas; returns where the hair hides the skin."""
    round_, n, x, y = skull()
    H = len(y)
    at, low = zip(*HAIRLINE)
    line = np.interp(round_, at, low) - SLOPE * 0.8 * (x - AXIS)
    hole = body[:H] & (y > 44) & (y < 72) & (x > 655) & (x < 725) & (c[:H, :, 2] > c[:H, :, 0])
    c[:H][hole] = hexf('#6a3c2f')  # the capture's dark patch: skin, under the hair and by it
    on = (y < line) & body[:H]
    side = np.clip((round_ - 40) / 25, 0, 1)  # 0 on top and in front, 1 on the sides
    front, soft = blur(on.astype(float), 1), blur(on.astype(float), 3)
    edge = front * (1 - side) + soft * side
    inside = blur(body[:H].astype(float), 3)  # the skull's own outline does not fade
    a = np.clip((edge / np.maximum(inside, 0.3) - 0.3 + 0.1 * side) / (0.4 + 0.45 * side), 0, 1) * body[:H]
    a = np.maximum(a, np.clip((line - y - 7) / 5, 0, 1) * body[:H] * (x > AXIS + 20))  # whole at the back of the crown
    # Strands: short dashes along the skull's meridians, each its own length and tone.
    k = np.floor(round_ / 2.0)
    seat = np.modf(np.abs(np.sin(k * 12.9898) * 43758.5))[0]
    dash = np.floor((y + seat * 7) / 3.4)
    tone = np.modf(np.abs(np.sin(k * 78.233 + dash * 37.719) * 24634.6))[0] - 0.5
    dawn = np.clip(n @ unit((-0.15, -1, 0.1)), 0, 1)
    globe = np.clip(n @ unit((-0.85, 0.1, 0.5)), 0, 1)
    s = 0.20 + 0.36 * globe + 0.22 * dawn + 0.14 * n[..., 2] - 0.06 * side + 0.19 * tone * (1 - 0.35 * side)
    col = ramp(s, GREY)
    col += (0.10 * dawn ** 3)[..., None] * (hexf('#e0ac90') - 0.4)  # a little of the dawn's warmth
    # The strands reach the hairline unevenly: cropped ends, no cut-out edge.
    a = np.clip(a + tone * 0.7 * (a > 0) * (a < 1), 0, 1)
    c[:H] = c[:H] * (1 - a[..., None]) + col * a[..., None]
    full = np.zeros(body.shape, bool)
    full[:H] = a > 0.5
    return full
