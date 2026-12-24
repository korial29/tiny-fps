"""The Terrans' materials: MATERIALS and marine_kinds, how a marine's capture is traced, for the advisor, the
briefings and the victory. The intro this file drew (2026-12-19, 2026-12-23) gave way on 2026-12-24 to the
user's own picture (given.py)."""
import numpy as np

EYE_WHITE = '#f4f0ea'  # his eye's glint, too small for the palette's cut: kept as it is

# Each material: dark, middle and light colour, how the capture's luma maps onto them (gain), and
# where its shine starts. The capture's red plates are the Terrans' cobalt here (terran.py's).
MATERIALS = {
    'plate': (('#050a2a', '#1c32a8', '#6a88ff'), 1.1, 0.88),
    'suit': (('#04050a', '#171a26', '#3a4054'), 2.4, 2.0),
    'skin': (('#3a2028', '#a87660', '#f4d4b8'), 1.25, 0.95),
    'steel': (('#16161e', '#7c7e8c', '#e8eaf2'), 0.7, 0.92),
    'glow': (('#c8903c', '#ffd27a', '#fff2c8'), 1.0, 2.0),
}


def marine_kinds(head, crown=0.0, arm=None):
    """How a marine's capture splits into materials: skin on his head (rows above `head` of the
    capture), the rifle's orange line its glow, grey steel, the red plates (and their pink shine)
    cobalt, the dark undersuit; above `crown`, all skin. `arm` (u1, v0): the white shine on the
    arm under the rifle, left of u1 and below v0 of the capture, is plate, not the rifle's steel."""
    def classify(rgbf, luma, us, v):
        r, g, b = rgbf[..., 0], rgbf[..., 1], rgbf[..., 2]
        sat = rgbf.max(-1) - rgbf.min(-1)
        kind = np.full(luma.shape, 'suit', dtype=object)
        kind[(sat < 0.13) & (luma > 0.22)] = 'steel'
        kind[(r > 0.27) & (r > g * 1.25)] = 'plate'
        kind[(r > b + 0.05) & (r > g + 0.03) & (luma > 0.4)] = 'plate'  # the plates' pink shine
        kind[(v < head) & (g > r * 0.5) & (b < g) & (r > b * 1.1) & (luma > 0.05)] = 'skin'
        kind[(r > 0.75) & (g > b * 1.35) & (r > g * 1.15) & (g > 0.4)] = 'glow'
        kind[(luma < 0.12) & (kind != 'skin')] = 'suit'
        if arm:
            kind[(kind == 'steel') & (us < arm[0]) & (v > arm[1])] = 'plate'
        kind[v < crown] = 'skin'  # a bald crown seen from behind: its dark speck of shade is skin too
        return kind
    return classify
