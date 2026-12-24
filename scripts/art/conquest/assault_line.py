"""What moves on the assault beside its runners (2026-12-24): the two flags, the shots of the wall and of the
runners, and our three on watch behind the sandbags. The flags wave as the defence's do (defence_line.unfurl), on the picture's own
folds; a shot is the picture's own flash and tracer; the watch only breathe and shift their rifles."""
import numpy as np

from .assault_given import COLOURS, FLAG, RAMPS
from .assault_plate import GUNNERS, TRAILS, flash
from .assault_rig import MEN, moved
from .defence_line import Cloth, toned, unfurl
from .defence_plate import along
from .raid_given import H, W, within
from .raid_plate import spread

FLAGS = {'banner': Cloth(0, 60, 1, 78, 3.2, 30, 0.6, 0.35), 'colours': Cloth(5, 799, -1, 56, 1.7, 18, 0.55, 0.3)}
SIGNS = {'banner': (79, 182, 134, 206), 'colours': (739, 16, 787, 37)}
LINE = {'banner': (17, 19, 36), 'colours': (70, 14, 34)}  # their dark edges
CRENEL = 119  # the first row of the wall's top, which hides their men's hips
# The left slit's flash is lost in the smoke of the picture: the right one's, as far left as the slits stand apart.
SLITS = -58
# Our three on watch: the row their hips begin, and the column from which a rifle dips or rises.
WATCH = {'west': (273, 30), 'mid': (273, 88), 'east': (275, 132)}


def flags(out, pic, act):
    """Both flags, on `out`, where there are none; the picture's own pose is scene()'s."""
    for who, zone in (('banner', FLAG), ('colours', COLOURS)):
        k, f = act.pose(who), FLAGS[who]
        if not k:
            continue
        top = 3 if who == 'colours' else 2  # their folds go one step lighter
        parts = toned(pic, f.base, within(zone if who == 'colours' else (59, 170, 144, 231)), SIGNS[who], top)
        unfurl(out, f, parts, LINE[who], k, top, True)


def lit(out, pic, bare, zone, dx=0, dy=0, least=6):
    """The light of a shot, from the picture: what `zone` shows over the plate."""
    luma = np.array([0.3, 0.59, 0.11])
    ys, xs = np.nonzero(zone & (pic @ luma > bare @ luma + least))
    out[ys + dy, xs + dx] = pic[ys, xs]


def shot(out, pic, bare, men, who, k=0):
    """`who` fires: his flash where his rifle is in that pose, and his tracer. `men`: the silhouettes."""
    trail = along(TRAILS[who])
    pink = trails_of(pic)
    if who == 'slit':
        lit(out, pic, bare, flash('port') & ~pink, SLITS, 0, 24)
    elif who == 'port':
        lit(out, pic, bare, flash(who) & ~pink, least=2)
    elif who in GUNNERS:
        lit(out, pic, bare, flash(who) & ~spread(men[who]), 1, 0)
    else:
        dx, dy = moved(MEN[who], k)
        others = np.logical_or.reduce([along(t) for name, t in TRAILS.items() if name != who])
        lit(out, pic, bare, flash(who) & ~men[who] & ~others & ~(trail & (np.mgrid[0:H, 0:W][1] > 477)), dx, dy)
    warm = trail & (np.abs(pic.astype(int) - bare).max(-1) > 24)
    if who in ('slit', 'lead'):  # the two lie one on the other in the picture
        warm &= (np.mgrid[0:H, 0:W][1] < 562) == (who == 'slit')
    if who in ('slit', 'point'):
        warm &= pink == (who == 'slit')
    out[warm] = pic[warm]
    if who == 'slit':  # its far end, whole where our own hides it
        for x in range(500, 519):
            y = int(round(189.2 - (x - 500) * 0.21))
            out[y:y + 2, x] = RAMPS[[9, 7]]
    if who == 'lead':  # a pink edge shows under his
        out[warm & pink] = pic[173, 570]


def trails_of(pic):
    """The pink of their tracers."""
    return (pic[:, :, None] == RAMPS[5:]).all(-1).any(-1) & np.logical_or.reduce([along(t) for t in TRAILS.values()])


def gunner(out, pic, sil, kick):
    """One of their two on the wall, down to the wall's top: a shot throws his rifle and his shoulders back."""
    y = np.mgrid[0:H, 0:W][0]
    ys, xs = np.nonzero(sil & (y < CRENEL))
    far = np.where(ys < 112, 2, np.where(ys < 116, 1, 0)) if kick else 0
    out[ys, xs + far] = pic[ys, xs]


def watch(out, pic, sil, who, k):
    """One of our three on watch in his pose k: 1 a breath in, his shoulders a pixel up; 2 his rifle up with them; 3 the rifle
    lowered, his weight a little forward. His hips and his legs stay."""
    waist, gun = WATCH[who]
    y, x = np.mgrid[0:H, 0:W]
    up = np.zeros((H, W), int)
    fore = np.zeros((H, W), int)
    above = y < waist
    if k in (1, 2):
        up[above] = 1
    if k == 2:
        up[above & (x > gun) & (y > waist - 14)] = 2
    if k == 3:
        up[above & (x > gun + 8) & (y > waist - 14)] = -1
        fore[y < waist - 8] = 1
    sy, sx = np.clip(y + up, 0, H - 1), np.clip(x - fore, 0, W - 1)
    m = sil[sy, sx]
    out[m] = pic[sy, sx][m]
