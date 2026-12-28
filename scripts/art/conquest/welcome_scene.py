"""The Terran mentor greets the player (welcome-terran; the user, 2026-12-28: "faire des phrases de présentation et
bienvenue sur les 3 mentor, pour expliquer la situation et ce qu'on attend de nous", "générer une nouvelle image
pixel art pour ça"). The veteran of the user's advisor picture, on his feet at parade rest on the fleet's bridge,
his eyes on the player: the Dictator's planet waits in the window, a rank of marines stands by behind him, and the
deck before him is free: it is ours. The two sister pictures (Hyoko, Krigare) follow the same plan."""
import numpy as np

from .game_scene import cut_back
from .realism import blur, edge, grid, place
from .solid import Lamp
from .welcome_bay import EYE, room
from .welcome_body import lacquered, marine, midriff, trunk, worn
from .welcome_cut import ORIGIN, PARTS, SOURCE, Piece, laid

W, H = 960, 360
K, AT = 0.175, (424, 14)  # canvas pixels to one of the source, and where ORIGIN falls: his head 73 pixels high
METRE = 306  # pixels a metre at his distance
# The rank behind him: middle of each man, his height in pixels, the nearest last.
RANK = ((722, 146), (762, 166), (812, 192), (876, 226))
ONE = np.ones(3)
# Parade rest: his arms let down from the table, the forearms gone behind his back in the shade.
SHADE = (0.5, 0.48, 0.66)
STANCE = (Piece('fore_l', -37, (1345, 960), (-112, 50), SHADE), Piece('fore_r', 30, (85, 860), (200, 164), SHADE),
          None,
          Piece('arm_l', 0, (1200, 700), tall=1.38), Piece('arm_r', -27, (400, 575), tall=1.32),
          Piece('trunk', 0, (0, 800), tall=2.2), Piece('pad_l'), Piece('pad_r', -12, (430, 500)), Piece('head'))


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
    for k, (x, tall) in enumerate(RANK):
        scale = tall / 1.83
        g = marine(scale, (31, 24, 29, 26)[k])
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
    """The veteran: the user's own from the crown to the belly plate, the staged body under it."""
    yy, xx = grid(H, W)
    g = trunk(METRE, 18)
    lights = [Lamp((-0.7, 0.45, 0.6), ONE * 0.85, 0.1, True), Lamp((0.7, 0.6, -0.4), ONE * 0.35, 0.0)]
    legs, cover = lacquered(g, lights, ((0.22,) * 3, (0.1,) * 3), 0.92, midriff)
    legs = worn(legs)
    legs, on = seen(g, legs, cover, AT[0] + K * 772, AT[1] + K * 12 + 1.777 * METRE)
    cut = STANCE.index(None)
    behind, b = laid(SOURCE, ORIGIN, PARTS, STANCE[:cut], K, AT, W, H)
    front, f = laid(SOURCE, ORIGIN, PARTS, STANCE[cut + 1:], K, AT, W, H, eyes)
    whole = on | (b > 0.5) | (f > 0.5)
    c *= (1 - 0.5 * blur(np.roll(whole, (3, 6), (0, 1)).astype(float), 5) * ~whole)[..., None]
    over(c, behind, b)
    c *= (1 - 0.5 * blur(on.astype(float), 3) * ((b > 0.5) & ~on))[..., None]
    over(c, legs, on.astype(float))
    c *= (1 - 0.6 * blur(np.roll(f > 0.5, 3, 0).astype(float), 3) * (on & (f <= 0.5)))[..., None]
    over(c, front, f, 0.45)
    # The planet's rust light along his side turned to the window.
    lit = edge(whole, -1, 0, 1)
    c[lit] = c[lit] * 0.45 + np.array([0.95, 0.62, 0.4]) * 0.55
    return whole


def welcome_terran():
    c = rank(room(H, W))
    officer(c)
    yy, xx = grid(H, W)
    c *= (1 - 0.35 * np.clip(np.abs(xx - 500) / 480, 0, 1) ** 3)[..., None]
    return cut_back(c, hue=1.8)
