"""The Terran mentor greets the player (welcome-terran; the user, 2026-12-28: "faire des phrases de présentation et
bienvenue sur les 3 mentor, pour expliquer la situation et ce qu'on attend de nous", "générer une nouvelle image
pixel art pour ça"). The veteran of the user's advisor picture, on his feet at parade rest on the fleet's bridge,
his eyes on the player: the Dictator's planet waits in the window, a rank of marines stands by behind him, and the
deck before him is free: it is ours. The two sister pictures (Hyoko, Krigare) follow the same plan."""
import json
import os

import numpy as np

from scene import REFS

from .game_scene import cut_back
from .realism import blur, edge, grid, place
from .solid import Lamp
from .welcome_armour import armoured, body
from .welcome_bay import EYE, room
from .welcome_body import POSES, lacquered, marine, worn
from .welcome_cut import HEAD, ORIGIN, SOURCE, laid

W, H = 960, 360
METRE = 345  # pixels a metre at the officer's distance: his arm is 1.5 heads long, his forearm 1.3
YAW = 20
HIM = (566, 619)  # his feet's origin on the canvas, under it
K = 0.1665  # canvas pixels to one of the source: his head 69 pixels high
AT = (444, 12)  # where the source's ORIGIN falls, the chin on the staged neck
# The rank behind him: middle of each man, his height in pixels, the nearest last.
RANK = (('guard', 722, 146, 31), ('guardLoose', 764, 163, 22), ('guardBare', 814, 194, 30), ('guardTurned', 880, 222, 24))
ONE = np.ones(3)


def over(c, colour, cover, k=0.32):
    """`colour` laid on the canvas where it covers more than half a pixel, dark along its own edge."""
    m = cover > 0.5
    c[m] = colour[m]
    ring = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    c[ring] *= k
    return m


def seen(g, colour, cover, x, y):
    """A body's crop on a whole canvas, its feet's origin at (x, y)."""
    left, top = round(x - g.box[0]), round(y - g.box[1])
    m = place(cover > 0.5, left, top, H, W)
    out = np.zeros((H, W, 3))
    sub = np.nonzero(m)
    out[sub] = colour[sub[0] - top, sub[1] - left]
    return out, m


def rank(c):
    """The marines standing by, in the half light of the bay, each smaller towards the far wall."""
    yy, xx = grid(H, W)
    for pose, x, tall, deg in RANK:
        scale = tall / 1.83
        g = marine(pose, scale, deg)
        near = (tall - 130) / 100
        col, cover = lacquered(g, [Lamp((-0.75, 0.45, 0.35), ONE * (0.62 + 0.2 * near), 0.1, True), Lamp((0.5, 0.8, -0.4), ONE * 0.3, 0.0)],
                               ((0.2,) * 3, (0.1,) * 3))
        foot = EYE + 1.4 * scale
        whole, m = seen(g, col, cover, x, foot)
        # Their feet's shade and their image on the polished deck.
        d = np.hypot((xx - x) / (0.34 * scale), (yy - foot) / (0.1 * scale))
        c *= (1 - 0.6 * np.clip(1.2 - d, 0, 1))[..., None]
        low = np.clip(2 * int(foot) - np.arange(H) + 4, 0, H - 1)
        back = m[low] & (yy > foot + 2) & ~m
        c[back] = c[back] * 0.72 + whole[low][back] * 0.2
        haze = 0.34 - 0.2 * near
        whole = whole * (1 - haze) + np.array([0.05, 0.08, 0.16]) * haze
        over(c, whole, m.astype(float), 0.4)
        lit = edge(m, -1, 0, 1)
        c[lit] = c[lit] * 0.55 + np.array([0.75, 0.5, 0.36]) * 0.45 * (0.6 + 0.4 * near)
    return c


def eyes(a, dx, dy):
    """His gaze brought from the window to us: each iris carried across, the white it leaves filled from beside it."""
    for x0, x1, y0, y1, by in ((600, 629, 233, 257, 7), (698, 727, 231, 254, 9)):
        x0, x1, y0, y1 = x0 + dx, x1 + dx, y0 + dy, y1 + dy
        iris = a[y0:y1, x0:x1].copy()
        a[y0:y1, x0:x0 + by] = a[y0:y1, x0 - 1:x0]
        a[y0:y1, x0 + by:x1 + by] = iris
    return a


def officer(c):
    """The veteran: one staged body in the advisor's armour, and the user's own head on it."""
    g = body(METRE, YAW)
    joints = np.array(json.load(open(os.path.join(REFS, POSES + 'officer.json'))))
    lights = [Lamp((-0.72, 0.45, 0.62), ONE * 0.9, 0.08, True), Lamp((0.75, 0.6, -0.35), ONE * 0.4, 0.0)]
    col, cover = armoured(g, YAW, lights, ((0.2,) * 3, (0.08,) * 3), joints)
    col, on = seen(g, worn(col, False), cover, *HIM)
    head, h = laid(SOURCE, ORIGIN, HEAD, K, AT, W, H, eyes)
    on[:round(AT[1] + K * 470)] &= False  # the staged head
    whole = on | (h > 0.5)
    c *= (1 - 0.5 * blur(np.roll(whole, (3, 6), (0, 1)).astype(float), 5) * ~whole)[..., None]
    over(c, col, on.astype(float), 0.55)
    c *= (1 - 0.45 * blur(np.roll(h > 0.5, 3, 0).astype(float), 2) * (on & (h <= 0.5)))[..., None]
    over(c, head, h, 0.6)
    lit = edge(whole, -1, 0, 1)
    c[lit] = c[lit] * 0.62 + np.array([0.95, 0.5, 0.28]) * 0.38
    return whole


def welcome_terran():
    c = rank(room(H, W))
    officer(c)
    yy, xx = grid(H, W)
    c *= (1 - 0.35 * np.clip(np.abs(xx - 500) / 480, 0, 1) ** 3)[..., None]
    return cut_back(c, hue=1.8)
