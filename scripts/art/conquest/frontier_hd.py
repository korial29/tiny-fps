"""The frontier briefing at 960 x 360 (brief_hd.py; the user, 2026-12-20): frontier.py's empty
desert (intentional, the review of 2026-12-19), our two scouts and the hired guns traced again at
full size, the low sun over the camp."""
from .brief_hd import glow, lift
from .frontier import SUN, intro_frontier

KEY = (SUN[0] * 2, SUN[1] * 2)


def briefing_frontier():
    return lift(intro_frontier, glow(KEY, '#ffd27a', 120, 0.3, haze=(220, '#c8a070', 0.08), warm=1.0), KEY)
