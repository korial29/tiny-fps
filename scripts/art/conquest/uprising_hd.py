"""The uprising briefing at 960 x 360 (brief_hd.py; the user, 2026-12-20): uprising.py's square at
night, the banner and the far crowd kept dark (the review of 2026-12-19), lit by the rebels'
fires in the middle of the square."""
from .brief_hd import glow, lift
from .uprising import intro_uprising

KEY = (480, 250)


def briefing_uprising():
    return lift(intro_uprising, glow(KEY, '#ff9a4a', 260, 0.12, vignette=0.3, warm=0.6), KEY)
