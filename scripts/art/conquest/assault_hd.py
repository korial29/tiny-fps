"""The assault briefing at 960 x 360 (brief_hd.py; the user, 2026-12-20): assault.py's scene, its
soldiers and the fort's gunners traced again at full size, lit by the low sun behind our line."""
from .assault import SUN, intro_assault
from .brief_hd import glow, lift

KEY = (SUN[0] * 2, SUN[1] * 2)


def briefing_assault():
    return lift(intro_assault, glow(KEY, '#f6a95a', 130, 0.3, haze=(200, '#43204a', 0.12), warm=1.0), KEY)
