"""The Hyōkō intro, realistic, at 960 x 360 (the user, 2026-12-19: every picture redone like the
Krigare pilot): the clan taken from its ruined chapel, the broken arch come with them. hyoko.py's
composition, coordinates doubled, lit as one scene from the Dictator's halo (arena_hd.py):

- the archer on the arch's pillar, drawing on the throne, traced from his capture at full size;
- the one crouched on the fallen block, traced from the crouch capture at full size (the 480 x 180
  picture drew him by hand, a blur: "muddy", the brief of 2026-12-19), his katana lowered to the
  stone, its edge alight;
- the swordsman come forward with his blade drawn, traced head to soles from a new capture of the
  game's model (the shots harness's `fullq` camera, `--set blade:1`, 2026-12-19): his own planted,
  bent stance replaces the drawn stiff legs under the old mid-step capture;
- the clan's colours: slate suits, the sash and the plates' lacquer in the clan's ice, steel blades
  alight; the stands and their crowd at full size, the Dictator modelled (dictator_hd.py)."""
import random

import numpy as np

from .arena import CX, SANDY, landing, rests, seat
from .arena_hd import GOLD_LIGHT, HALO, background, light, motes, ramp3, trace, with_masks
from .dictator_hd import KEEP as SKIN_KEEP, ROBES, king
from .hyoko import chapel
from .realism import Picture, grid, hexf, quantise, selout, shadow

W, H = 960, 360
BEAMS = (((248, 320), 192), ((788, 320), 144))  # each beam's foot and width there
POOLS = ((248, 318, 90), (788, 322, 74))  # where they strike the sand, and their reach
ICE_LIGHT = np.array([0.55, 0.92, 1.0])
# The dark suits lifted against the dark crowd (the user, 2026-12-19, "très dark"): the folds drawn
# out of the capture's luma, a wider gold rim, the cool bounce in the clan's ice. Colours unchanged.
LIFT = dict(detail=1.6, rim_reach=3, bounce=np.array([0.35, 0.75, 0.95]))
# The clan's ice: the sash and the lit gear take few pixels, and a palette cut by counts would
# swallow them into the slate: kept as they are.
ICE_KEEP = ('#0a4f60', '#1a8ca4', '#4fe6ff', '#c8f8ff')

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts.
MATERIALS = {
    'suit': (('#06070e', '#1e2e44', '#56789a'), 3.4, 2.0),
    'plate': (('#0a1424', '#2c4c66', '#9ccce0'), 1.35, 0.8),
    'sash': (('#06202c', '#1a8ca4', '#c8f8ff'), 2.6, 0.9),
    'skin': (('#3a2028', '#a87660', '#f4d4b8'), 2.6, 2.0),
    'glow': (('#1a8ca4', '#4fe6ff', '#e8fcff'), 1.0, 0.9),
}


def ninja_kinds(head):
    """How a ninja's capture splits into materials: the blade's and the gear's ice glow, skin in the
    hood's slit (rows above `head`), the brown sash and collar in the clan's ice, the grey plates,
    the dark suit."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        kind = np.full(luma.shape, 'suit', dtype=object)
        kind[(rgbf.max(-1) > 0.28) & (b > r - 0.05)] = 'plate'
        kind[(r > 0.11) & (r > g * 1.08) & (r > b * 1.18)] = 'sash'
        kind[(v < head) & (r > 0.2) & (r > g * 1.25) & (r > b * 1.6)] = 'skin'
        kind[(b > 0.58) & (g > 0.55) & (b > r + 0.1)] = 'glow'
        return kind
    return classify


def sky(rgbf, luma):
    """The sky left round the ninjas' captures: a pale blue grey."""
    return (rgbf[..., 2] > rgbf[..., 0] + 0.1) & (luma > 0.4)


def katana(c, hilt, tip, width=3.2):
    """A katana's blade from its hilt to its tip, alight: the steel's flat, its edge white-hot ice,
    a glow round it, the gold tsuba at the hilt. Returns its mask."""
    y, x = grid(H, W)
    (hx, hy), (tx, ty) = hilt, tip
    L = np.hypot(tx - hx, ty - hy)
    dx, dy = (tx - hx) / L, (ty - hy) / L
    t = (x - hx) * dx + (y - hy) * dy
    s = (x - hx) * -dy + (y - hy) * dx
    half = width / 2 * np.clip((L - t) / 10, 0.3, 1)
    on = (t > 0) & (t < L) & (np.abs(s) <= half)
    glow = np.exp(-(np.abs(s) / 5) ** 2) * ((t > -4) & (t < L + 4)) * ~on
    c[:] = c + ICE_LIGHT * (0.35 * glow)[..., None]
    across = np.clip((s / np.maximum(half, 0.5) + 1) / 2, 0, 1)
    steel = ramp3(1 - across * 0.7, MATERIALS['glow'][0])
    c[on] = steel[on]
    guard = np.hypot((t + 1) / 1.6, s / 5.5) < 1
    c[guard] = ramp3(0.6 - s[guard] / 12, ('#3c2410', '#c8902c', '#f4cc60'))
    return on | guard


def line(pts, r):
    """The pixels within r of the polyline `pts`."""
    y, x = grid(H, W)
    out = np.zeros((H, W), bool)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L2 = max((bx - ax) ** 2 + (by - ay) ** 2, 1e-6)
        t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1)
        out |= np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= r
    return out


def yumi(c, hand, nock, up, down, bulge, aim):
    """The archer's yumi, drawn again over the capture, whose upper limb the frame cut: the long
    upper limb and the short lower one through the bow hand, lacquered dark and lit on its
    edge, the string to the nock at his cheek, the arrow laid towards `aim`, its head the clan's
    ice. Returns the bow's mask."""
    hx, hy = hand
    curve = lambda t, n: (hx + bulge * np.sin(np.pi * t) * (1 if n else 0.8) - 6 * t ** 2, hy + (-up if n else down) * t)
    upper = [curve(t, True) for t in np.linspace(0, 1, 12)]
    lower = [curve(t, False) for t in np.linspace(0, 1, 9)]
    limb = line(upper[::-1] + lower, 1.6)
    c[limb] = hexf('#2a1a12')
    lit = line([(x + 0.9, y) for x, y in upper[::-1] + lower], 0.6) & limb
    c[lit] = hexf('#c8902c')
    string = line([upper[-1], nock, lower[-1]], 0.45) & ~limb
    c[string] = hexf('#e8e0d0')
    dx, dy = aim[0] - nock[0], aim[1] - nock[1]
    k = 80 / np.hypot(dx, dy)
    tip = (nock[0] + dx * k, nock[1] + dy * k)
    shaft = line([nock, tip], 0.6)
    c[shaft] = hexf('#f0e6d0')
    head = line([(tip[0] - dx * k * 0.08, tip[1] - dy * k * 0.08), tip], 1.3)
    c[head] = hexf('#4fe6ff')
    fletch = line([nock, (nock[0] + dx * k * 0.12, nock[1] + dy * k * 0.12)], 1.4)
    c[fletch] = hexf('#1a8ca4')
    grip = line([(hx, hy - 4), (hx, hy + 4)], 2.2)
    c[grip] = hexf('#1a8ca4')
    return limb | string | shaft | head | fletch | grip


def props(p):
    """The chapel's broken arch and fallen block, and where the light set each down, at 480 x 180
    (hyoko.py's)."""
    rnd = random.Random(12)
    landing(p, 124, 160, 45, rnd)
    chapel(p, rnd)
    landing(p, 394, 162, 36, rnd)


@with_masks
def intro_hyoko():
    rnd = random.Random(11)
    c = background(rnd, ((124, 96), (394, 72)), (224, 452), lambda p, cx, top: rests(p, cx, top, seat(p, cx, top)), props)
    light(c, BEAMS, POOLS)
    cover = np.zeros((H, W), bool)
    # The archer on the pillar, drawing on the throne.
    archer = trace(c, cover, 'conquest-art/ninja_bow_lift', 328, 40, 162, True, ninja_kinds(0.12), MATERIALS, fringe=sky, **LIFT,
                   cut=(0, 0.16, 0.36, 0.7))  # the capture's bow, its upper limb cut by the frame
    selout(c, archer, 0.3)
    yumi(c, (417, 59), (369, 61), 56, 76, 9, (CX * 2, 52))
    # The one crouched on the fallen block, facing the throne, his blade lowered to the stone.
    crouch = trace(c, cover, 'conquest-art/ninja_crouch_lift', 176, 140, 132, True, ninja_kinds(0.2), MATERIALS, fringe=sky, **LIFT)
    selout(c, crouch, 0.3)
    katana(c, (279, 213), (324, 262))
    # The swordsman, standing in his circle of light, his blade out to his right.
    sword = trace(c, cover, 'conquest-art/ninja_sword_lift', 690, 76, 250, False, ninja_kinds(0.13), MATERIALS, fringe=sky, **LIFT)
    selout(c, sword, 0.25)
    # His blade, in the fist he holds out (the capture's fists are empty): the leftmost of his
    # figure at mid chest, the grip through it, the blade raised towards the throne.
    ys, xs = np.nonzero(sword[140:180])
    fx, fy = xs.min() + 4, ys[xs.argmin()] + 140 + 2
    grip = line([(fx + 9, fy + 8), (fx - 3, fy - 2)], 1.6)
    c[grip] = hexf('#1a1418')
    katana(c, (fx - 3, fy - 2), (fx - 92, fy - 70))
    shadow(c, sword, np.nonzero(sword)[0].max(), HALO, SANDY * 2 + 2)
    his = king(c, CX * 2, 12)
    motes(c, cover, BEAMS, rnd, 70)
    return Picture(quantise(np.clip(c, 0, 1), keep=ICE_KEEP + SKIN_KEEP + ROBES, calm=(his, 0.4)))
