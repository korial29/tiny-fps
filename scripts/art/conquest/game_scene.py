"""The Dictator and his game (dictator-game; the user, 2026-12-28: "générer aussi des nouvelles image pixel
art pour introduire le jeu du dictateur"): the prologue's picture, the same for the three factions. One idea:
this man plays with worlds. At night in his box over the arena he cradles a ball of light, his planet, its
land cut in three territories; behind him the stands wait and the teleporter's three rings already burn."""
import numpy as np
from PIL import Image

from . import game_ball as planet
from .game_face import IRIS, gaze
from .game_king import body, bust, collar, lines, padded, panel, rims, soft, throne
from .game_stands import curtain, rail, stands
from .given import DITHER, fitted, nearest, oklab
from .realism import B4, Picture, grid, hexf, paste, place

W, H = 960, 360
CX, TOP = 620, 18  # his middle, the top of his head
BALL = (CX, 240, 57)
COLOURS = 90


def cut_back(c, keep=(), hue=1.6):
    """The float picture in at most COLOURS colours, `keep` exact, clustered in Oklab as the user's own
    pictures are (given.py), so the small vivid parts keep theirs."""
    a = np.clip(c * 255 + 0.5, 0, 255).astype(np.uint8)
    held = np.array([(hexf(k) * 255).round() for k in keep], np.uint8).reshape(-1, 3)
    pal = np.unique(np.vstack([fitted(a, COLOURS - len(held), 0.42, hue), held]), axis=0)
    lab = oklab(a, hue)
    y, x = np.mgrid[0:H, 0:W]
    lab[..., 0] += B4[y & 3, x & 3] * DITHER
    own, _d = nearest(lab.reshape(-1, 3), oklab(pal, hue))
    return Picture(Image.fromarray(pal[own].reshape(a.shape)))


def dictator_game():
    c = curtain(rail(stands(H, W, CX), 0, W))
    seat = throne(c, CX, TOP)
    man, m = bust(CX, TOP, H, W)
    neck = TOP + 104
    col, on, arm, skin, (x, y), _j = body(CX, neck, BALL)
    on &= arm | (np.abs(np.arange(on.shape[1]) + x - CX) < 126)  # his coat's tails stay between the armrests
    whole = place(on, x, y, H, W)
    shadow = soft(np.roll(m | whole, (4, 5), (0, 1)), 4)
    c *= (1 - 0.6 * shadow * seat)[..., None]
    cover = np.zeros((H, W), bool)
    # His lap under the user's robe, then the user's man, then his arms before both.
    lap = on & ~arm
    paste(c, cover, col, lap, x, y)
    collar(c, CX, TOP)
    c[m] = man[m]
    panel(c, CX, np.nonzero(m[:, CX])[0].max() + 1)
    arms = on & arm
    a = place(arms, x, y, H, W)
    a &= ~(m & padded(CX, TOP, H, W))  # they leave from under his epaulettes
    c *= (1 - 0.55 * soft(np.roll(a, 4, 0), 3) * ~a)[..., None]
    full = np.zeros((H, W, 3))
    paste(full, cover, col, on, x, y)
    c[a] = full[a]
    lines(c, a)
    rims(c, m | whole, CX, 0.6)
    gaze(c, m, CX, TOP)
    c = float_ball(c)
    # Night closes on the edges.
    yy, xx = grid(H, W)
    c *= (1 - 0.35 * np.clip(np.abs(xx - W / 2) / (W / 2), 0, 1) ** 4)[..., None]
    return cut_back(c, (*planet.KEEP, IRIS))


def float_ball(c):
    """The planet over his hands, its light on what is near, a thin gold orbit round it."""
    cx, cy, r = BALL
    col, cover, halo = planet.ball(cx, cy, r, H, W)
    c = c + halo[..., None] * np.array([0.42, 0.5, 0.75])
    k = cover[..., None]
    return c * (1 - k) + col
