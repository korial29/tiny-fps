"""Steps along a ramp for painted lines, left from the 480 x 180 advisors for lost.py (the advisors are
given pictures since 2026-12-24, given.py)."""


def step(p, pts, ramp, by=-1):
    """Move each pixel `by` steps along `ramp` (darker when negative), if its colour is on it."""
    from scene import rgb
    at = {rgb(c): i for i, c in enumerate(ramp)}
    for x, y in pts:
        if 0 <= x < p.w and 0 <= y < p.h and p.a[x, y] in at:
            p.a[x, y] = rgb(ramp[max(0, min(len(ramp) - 1, at[p.a[x, y]] + by))])
