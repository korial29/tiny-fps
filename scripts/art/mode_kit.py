"""What the game modes' pictures share (modes.py, mode_war.py): colour ramps, how a capture is inked, the muzzle flash."""
from scene import ell

ANY = lambda r, g, b, u, v: True
RED = ['#2c0810', '#5e101a', '#981c24', '#cc3430', '#f0605a', '#ffb0a0']
BLUE = ['#081030', '#10245e', '#1a439c', '#2c6cd8', '#5ca0f4', '#b4dcff']
WHITE = ['#23262e', '#474c58', '#787e8a', '#acb0b6', '#dcdcd8', '#ffffff']
BLACK = ['#0a0a12', '#151620', '#262836', '#40465a']
SKIN = ['#3a1c14', '#6c3a24', '#a06440', '#d0946a', '#f0c090']
STEEL = ['#10141c', '#26303e', '#46566a', '#7488a0', '#b4c8d8']
HOT = ['#b8341a', '#ff7a20', '#ffd050', '#fffbe0']


def marine(armour):
    """How a marine's capture is inked, his plates along `armour`."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, HOT, 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, armour, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, STEEL, 0.2, 0.8),
        (ANY, BLACK, 0.02, 0.36),
    ]


def xeno(chitin, dome):
    return [
        (lambda r, g, b, u, v: r > 150 and g < 140, ['#58d040', '#c8ff80'], 0.2, 0.8),
        (lambda r, g, b, u, v: v < 0.2 and b < g * 1.12, dome, 0.05, 0.85),
        (ANY, chitin, 0.06, 0.66),
    ]


def flash(p, x, y, r):
    """A muzzle flash: a star, white at its heart."""
    for dx, dy, k in ((1, 0, 1.7), (-1, 0, 0.7), (0, 1, 1), (0, -1, 1), (0.7, 0.7, 0.8), (0.7, -0.7, 0.8)):
        p.line([(x, y), (round(x + dx * r * k), round(y + dy * r * k))], '#ff9a30', 2)
    p.fill(ell(x - r // 2, y - r // 2, x + r // 2, y + r // 2), '#ffe070')
    p.fill(ell(x - r // 4, y - r // 4, x + r // 4, y + r // 4), '#ffffff')
