"""The raid briefing at 960 x 360 (brief_hd.py; the user, 2026-12-20): raid.py's night, the xenos
pouring out of the rift up the lit rise (the review of 2026-12-19) and our gunners on the bunker,
traced again at full size under the moon."""
from .brief_hd import glow, lift
from .raid import MOON, intro_raid

KEY = (MOON[0] * 2, MOON[1] * 2)


def briefing_raid():
    return lift(intro_raid, glow(KEY, '#9cb4d8', 90, 0.25, vignette=0.28), KEY)
