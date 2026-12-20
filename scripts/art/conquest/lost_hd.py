"""The conquest lost at 960 x 360 (brief_hd.py; the user, 2026-12-20): lost.py's arena at night,
the torn banner and the bored Dictator, enlarged, its dither smoothed, its glows laid smooth and the
cold night graded over it from his low halo."""
from .arena import HALO
from .brief_hd import glow, lift
from .lost import conquest_lost as drawn

KEY = (HALO[0] * 2, HALO[1] * 2)


def conquest_lost():
    return lift(drawn, glow(KEY, '#e0b060', 70, 0.12, vignette=0.36), KEY, spare=(222, 8, 262, 52))
