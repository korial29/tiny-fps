"""What the briefings with a faction's own fighters share (the user, 2026-12-25): how such a scene is put together for
actors.py, every fighter and every shot apart and laid whole over a picture with none of them, and the shots
themselves: the hunters' ball of plasma and wrist laser, the ninja's arrow of light."""
import numpy as np
from PIL import Image

from scene import rgb

from . import fighter_hyoko as hyoko
from . import fighter_krigare as krigare
from .fighter_palette import thinned
from .fighters import rigid
from .realism import Picture

ROLES = {'krigare': krigare, 'hyoko': hyoko}
# How far along its way each pose has a shot: first the picture's, then none, leaving, farther, striking.
FAR = (0.24, None, 0.03, 0.7, 1.0)
FLIGHT = len(FAR)
# A shot's tones, its glow's to its heart's; its tail and its half width in pixels; whether it is a ball or a shaft.
SHOTS = {'bolt': (('#dd5a24', '#fa8656', '#f9cd79', '#fcfae8'), 34, 3.4, True),
         'laser': (('#8a1a18', '#bc2620', '#e4503c', '#fbe097'), 26, 2.6, False),
         'arrow': (hyoko.GLOW, 30, 2.2, False)}


def staged(name, act, setup, behind, lay, order):
    """A scene with `name`'s fighters, in the moment `act`. `setup()`: the picture without our men, its plate, and what else to
    keep; `behind(look, act)`: what else moves, without our fighters, and its mask; `lay(out, role, who, k, look)` draws one
    of `order`, who stand from the back to the front, and returns his pixels."""
    role = ROLES[name]
    look = {} if act.look is None else act.look
    if 'still' not in look:
        pic, plate, more = setup()
        look['still'], look['near'] = thinned(pic, role.COLOURS)
        look['plate'] = look['near'](plate)
        look.update(more)
    if act.firing is None and not any(act.poses.values()):
        out, mask = look['still'].copy(), None
    else:
        out, mask = behind(look, act)
    for who in order:
        if who not in act.gone:
            top = out.copy()
            m = lay(top, role, who, act.pose(who), look)
            out[m] = look['near'](top[m])
            mask = m if act.poses.get(who) is not None else mask
    pic = Picture(Image.fromarray(out))
    pic.mask = mask
    return pic


def shot(out, who, way, k, kind=None, size=1.0, near=FAR[0]):
    """The shot on its `way`, (from, to), in its pose k; returns its pixels. `kind`: which of SHOTS, its name's own by
    default; `size`: a smaller one's; `near`: how far the picture's own has flown."""
    far = FAR[k] if k else near
    h, w = out.shape[:2]
    m = np.zeros((h, w), bool)
    if far is None:
        return m
    tones, long, wide, ball = SHOTS[kind or who]
    (ax, ay), (bx, by) = way
    y, x = np.mgrid[0:h, 0:w].astype(float)
    d = np.array([bx - ax, by - ay]) / np.hypot(bx - ax, by - ay)
    px, py = ax + (bx - ax) * far, ay + (by - ay) * far
    u, v = ((x - px) * d[0] + (y - py) * d[1]) / size, ((y - py) * d[0] - (x - px) * d[1]) / size
    if not ball:  # an arrow and a laser are rigid: one straight bar, its steps even (the user, 2026-12-25)
        _p, _d, u, v = rigid(x, y, (px, py), d)
        u, v = u / size, v / size
    r = np.hypot(x - px, y - py) / size
    odd = (np.mgrid[0:h, 0:w].sum(0) % 2) == 0

    def dab(where, tone):
        out[where] = rgb(tone)
        m[where] = True
    if far == 1:  # a burst where it strikes
        rays = np.abs(np.sin(np.arctan2(y - py, x - px) * 2.5 + 0.4))
        dab((r < 9) & odd, tones[0])
        dab(r < 7 - 5 * rays, tones[1])
        dab(r < 4.4 - 2 * rays, tones[2])
        dab(r < 2, tones[3])
        return m
    long = 7 if far < 0.1 else long
    tail = (u <= 0) & (u > -long)
    if ball:
        thin = wide * np.clip(1 + u / long, 0, 1)
        dab((r < 7) & odd | tail & (np.abs(v) < thin + 1) & odd, tones[0])
        dab((r < 5) | tail & (np.abs(v) < thin), tones[1])
        dab((r < 3.9) | tail & (np.abs(v) < thin * 0.6) & (u > -long * 0.6), tones[2])
        dab(r < 2.3, tones[3])
    elif (kind or who) == 'laser':
        dab((u <= 3) & (u > -long) & (np.abs(v) < wide) & odd, tones[0])
        dab((u <= 3) & (u > -long) & (np.abs(v) < 1.5), tones[1])
        dab((u <= 2) & (u > -long * 0.9) & (np.abs(v) < 1), tones[2])
        dab((u <= 1) & (u > -long * 0.7) & (np.abs(v) < 0.6), tones[3])
    else:
        dab(tail & (np.abs(v) < wide) & odd, tones[0])
        dab(tail & (np.abs(v) < 1) & (u > -long * 0.8), tones[1])
        dab((u <= 5) & (u > -13) & (np.abs(v) < 0.75), '#c2c2be')
        dab((u <= 7) & (u > 1) & (np.abs(v) < 2.4 - np.clip(u - 1, 0, 6) * 0.36), tones[2])
        dab((u <= 5) & (u > 1) & (np.abs(v) < 0.75), tones[3])
    if far < 0.1:  # leaving: a flash at the muzzle
        fx = (x - ax) * np.abs(d[0]) + (y - ay) * np.abs(d[1]) * np.sign(d[0] * d[1] or 1)
        r = np.hypot(fx * 0.7, y - ay) / size
        dab((r < 6) & odd, tones[0])
        dab(r < 3.6, tones[2])
        dab(r < 2, tones[3])
    return m
