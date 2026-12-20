"""The defence briefing at 960 x 360 (brief_hd.py; the user, 2026-12-20): defence.py's line held
under the rival's flare, our defenders in OURS with their fire rim (the review of 2026-12-19) and
the attackers traced again at full size."""
from .brief_hd import glow, lift
from .defence import FLARE, intro_defence

KEY = (FLARE[0] * 2, FLARE[1] * 2)


def briefing_defence():
    return lift(intro_defence, glow(KEY, '#ff7a3a', 110, 0.35, warm=1.0), KEY)
