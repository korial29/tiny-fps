"""The palace at 960 x 360 (brief_hd.py; the user, 2026-12-20): palace.py's gates half open on the
gold throne room, enlarged, its dither smoothed, the light pouring out of the doorway laid smooth
and warming the stone round it."""
from .brief_hd import glow, lift
from .hall import HALO
from .palace import the_palace as drawn

KEY = (HALO[0] * 2, HALO[1] * 2)


def the_palace():
    return lift(drawn, glow(KEY, '#ffd27a', 120, 0.22, vignette=0.34, warm=0.8), KEY, spare=(226, 86, 254, 118))
