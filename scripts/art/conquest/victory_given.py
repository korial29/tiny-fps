"""What the victories the user made (2026-12-24) share: the picture read once, and a breath, a figure's upper body
a step lower."""
import numpy as np

from .given import given

def still(act, name, retouch=None):
    """The user's picture for `name`, kept in the act's look from moment to moment. `retouch`: given()'s."""
    look = {} if act.look is None else act.look
    if 'still' not in look:
        look['still'] = np.asarray(given('conquest-art/%s-2026-12-24/victory' % name, hue=1.8, area=0.35,
                                         retouch=retouch).im.convert('RGB'))
    return look['still']


def spread(m, by):
    """`m` grown by `by` pixels, up, down and sideways."""
    for _ in range(by):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def breathed(out, pic, m, floor, by=2):
    """The figure `m` of `pic` `by` pixels lower in `out`, down to the row `floor`; what it uncovers takes the
    scenery just above it. Two pixels are a block of the drawing where it is painted coarsely."""
    low = np.zeros_like(m)
    low[by:floor] = m[:floor - by]
    both = low | m
    both[:by] = False
    out[both] = np.roll(pic, by, 0)[both]
