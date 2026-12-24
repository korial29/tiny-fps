"""The frontier's clean plate (2026-12-24): the user's picture without what moves in it, the sky, the buttes and the plain
rebuilt behind the two flags, the scouts and the two guards on the wall, all above their belts. It is patched from the picture's own
pixels (raid_plate.rebuilt), the sky on its own finer grid, so its dither goes on and no colour is new."""
import numpy as np

from .frontier_flags import cloth
from .frontier_given import FLAG, H, W, big, drawing, lumas, poly, sky_of, within
from .frontier_rig import WATCHERS, silhouette
from .raid_plate import patched, spread

# The skyline behind what is taken out, from the left; over it is sky. The left butte runs down behind our flag, a paler one stands
# between the scouts, hills lie behind the second's rifle; the buttes behind the guards.
SKYLINES = (((0, 86), (12, 83), (61, 83), (66, 85), (74, 87), (84, 92), (93, 99), (104, 103), (112, 103), (133, 103), (140, 107), (152, 115), (164, 120), (186, 121)),
            ((310, 126), (314, 127), (320, 130), (324, 131), (338, 131)), ((544, 119), (549, 119), (549, 114), (576, 114)), ((464, 60), (494, 60)))


def holes(pic):
    """What moves, and with a block or two round it, where its line may have run over."""
    front = silhouette('scout', pic)
    m = {who: silhouette(who, pic) for who in WATCHERS}
    for who in ('banner', 'pennant'):
        m[who] = cloth(who, pic, front)[0]
    y, x = np.mgrid[0:H, 0:W]
    out = np.zeros((H, W), bool)
    tight = np.logical_or.reduce(list(m.values()))
    for who, one in m.items():
        near = spread(one, 2) if who in WATCHERS else spread(one)
        if who in WATCHERS:
            near &= y < WATCHERS[who].belt
        out |= near
    pole = within((44, 84, 48, 170)) | within((494, 0, 499, 60))
    return tight & ~pole, out & ~pole


def plate(full, pic):
    """The picture (`full`, its pixels; `pic`, its blocks) with neither flag, scout nor guard above the belt."""
    y, x = np.mgrid[0:H, 0:W]
    tight, hole = holes(pic)
    over = np.zeros((H, W), bool)
    for line in SKYLINES:
        over |= (x >= line[0][0]) & (x <= line[-1][0]) & (y < np.interp(x, *zip(*line)))
    sky, land = hole & over, hole & ~over
    solid = spread(np.logical_or.reduce([poly(w.outline) for w in WATCHERS.values()]) | within(FLAG), 1) | hole
    out = full.copy()
    # The land in blocks, never from the sky, the men's legs, the wall, the tower nor the tents.
    camp = (x > 286) & (y > 134) | within((464, 10, 526, 240)) | within((336, 118, 420, 240))
    legs = within((80, 120, 116, 180)) | within((120, 132, 162, 184)) | within((44, 84, 48, 170))
    new = patched(pic, land, solid | over | camp | legs)
    m = big(land)
    out[m] = big(new)[m]
    # The sky in its dots, from the open sky alone: a dot counts as drawn when any of its pixels is.
    def fine(m):
        m = big(m)
        return m[::2, ::2] | m[1::2, ::2] | m[::2, 1::2] | m[1::2, 1::2]

    smoke = (y > 84) & (within((338, 0, 380, H)) | within((428, 0, 474, H)))
    new = patched(full[::2, ::2], fine(sky), fine(~sky_of(drawing()[0]) | solid | smoke))
    m = big(sky)
    out[m] = big(new, 2)[m]
    # Round them the picture stays as painted, but for what is left of their line.
    margin = big(hole & ~tight) & (np.abs(lumas(full) - lumas(out)) < 16) & (full[..., 0] > full[..., 2])
    out[margin] = full[margin]
    return out
