"""The assault's clean plate (2026-12-24): the user's picture without what moves in it, the dusk, the hills, the slope and
the fort rebuilt behind the two flags, the eight men, every flash and every tracer. The explosion on the slope and the
camp fire stay as painted, as in the scene it replaces: they flicker (cinema/data.ts). The rebuilding is the raid's
(raid_plate.rebuilt): patches of the picture's own pixels, so no colour is new."""
import numpy as np

from .assault_given import RAMPS, lumas
from .defence_plate import along
from .raid_given import H, W, poly, within
from .raid_plate import islands, rebuilt, spread

# A figure is what its dark line and its side's colours close in: his box, how dark that line is, and outlines of what is as
# light as the ground: his rifle, his face, the sun's rim where the line is broken.
FIGURES = {
    'rear': ((144, 214, 226, 304), 33, (((179, 233), (192, 232), (200, 232), (222, 238), (222, 240), (200, 240), (180, 239)),
                                        ((148, 278), (153, 278), (153, 281), (148, 281)), ((183, 268), (187, 273), (185, 274)))),
    'lead': ((252, 194, 356, 306), 33, (((303, 217), (316, 217), (320, 215), (328, 215), (333, 219), (347, 222), (354, 223), (354, 225), (349, 225),
                                         (343, 226), (337, 228), (326, 231), (303, 226)), ((275, 272), (270, 275), (266, 281), (270, 282), (276, 274)), ((285, 240), (288, 239), (288, 249), (284, 249)))),
    'point': ((393, 184, 457, 260), 30, (((422, 201), (432, 199), (440, 199), (456, 204), (456, 205), (450, 206), (444, 208), (436, 209), (422, 207)),
                                         ((417, 188), (421, 186), (425, 186), (428, 190), (428, 199), (423, 199), (417, 194)))),
    'west': ((10, 247, 54, 293), 48, (((24, 264), (40, 265), (52, 265), (52, 267), (40, 270), (24, 271)), ((30, 250), (33, 251), (34, 258), (32, 262), (28, 261)),
                                      ((32, 260), (34, 260), (37, 264), (32, 264)), ((32, 280), (37, 288), (38, 292), (34, 292)))),
    'mid': ((66, 247, 110, 291), 48, (((82, 264), (98, 265), (107, 265), (107, 267), (96, 270), (82, 271)), ((87, 250), (91, 251), (92, 258), (90, 262), (86, 261)), ((90, 259), (92, 259), (95, 264), (90, 264)))),
    'east': ((115, 257, 150, 278), 54, (((126, 269), (147, 269), (148, 270), (134, 273), (126, 273)), ((130, 259), (132, 261), (133, 266), (128, 267)), ((144, 268), (149, 267), (149, 269), (144, 270)))),
    'gunner': ((636, 96, 671, 120), 34, (((636, 107), (645, 106), (651, 106), (658, 107), (655, 110), (640, 110)), ((640, 110), (648, 115), (650, 112)), ((655, 98), (655, 102), (660, 106), (655, 106)))),
    'sentry': ((868, 96, 902, 120), 34, (((868, 107), (890, 107), (887, 110), (872, 110)), ((872, 110), (880, 115), (882, 112)), ((887, 98), (887, 102), (892, 106), (887, 106)))),
}
RUNNERS = ('rear', 'lead', 'point')
WATCH = ('west', 'mid', 'east')
GUNNERS = ('gunner', 'sentry')
# The tracers in the air (from, to, how far their light goes), and who fires each: the picture's lines run back to these muzzles.
# The left slit's is only taken off the plate: nobody fires it (the user, 2026-12-24).
TRAILS = {'point': ((446, 205), (516, 188), 4), 'lead': ((558, 176), (643, 150), 4), 'slit': ((497, 191), (586, 172), 4),
          'sentry': ((588, 172), (682, 151), 4), 'gunner': ((496, 151), (573, 127), 4), 'port': ((536, 204), (596, 186), 4)}
# The flashes: the centre and the reach of their light, and the box of their ray. The right slit's lights the wall.
FLASHES = {'lead': ((362, 225), 18, (355, 222, 389, 229)), 'point': ((462, 206), 15, (456, 203, 480, 210)),
           'gunner': ((631, 109), 17, (617, 107, 636, 112)), 'sentry': ((863, 109), 14, (850, 107, 868, 112)),
           'port': ((689, 158), 15, (683, 150, 696, 166))}
SLIT = (694, 156, 706, 163)  # the hole itself and its sill
GLOW = (625, 151, 641, 163)  # the left slit's light through the smoke
# The hills' line behind our flag, the hills' behind the point man, and the slope's edge: (column, row).
CREST = ((56, 176), (66, 173), (84, 174), (104, 181), (126, 189), (147, 197))
RANGE = ((0, 172), (145, 197), (180, 182), (250, 184), (270, 189), (330, 182), (384, 198), (400, 195), (417, 197), (428, 191), (440, 187), (455, 189), (480, 194))
SLOPE = ((0, 300), (60, 293), (80, 290), (90, 287), (100, 283), (112, 278), (118, 277), (130, 276), (138, 275), (143, 274), (146, 272), (152, 271), (158, 270), (163, 269), (166, 269), (182, 261), (200, 255), (210, 250),
         (220, 245), (230, 242), (245, 240), (285, 242), (296, 240), (318, 233), (340, 228), (355, 224), (370, 220), (384, 214), (391, 211), (400, 209), (411, 208), (428, 205),
         (443, 200), (460, 192), (474, 186), (480, 184), (506, 184), (530, 181), (545, 178), (566, 172), (585, 167), (592, 165))
POLES = ((58, 168, 63, 300), (799, 2, 803, 52))


def silhouettes(pic):
    """Each figure's pixels."""
    luma, worn = lumas(pic), (pic[:, :, None] == RAMPS).all(-1).any(-1)
    out = {}
    for who, (box, dark, light) in FIGURES.items():
        m = within(box)
        held = np.logical_or.reduce([poly(p) for p in light])
        wall = (luma < dark) & (pic[..., 2].astype(int) >= pic[..., 0].astype(int) - 14) | worn | held
        if who in WATCH:  # in the haze their line is no darker than the hills, but bluer
            wall = (pic[..., 2].astype(int) >= pic[..., 0].astype(int) - 1) | held | worn
        rim = m & spread(~m) & ~wall
        while True:
            grown = spread(rim) & m & ~wall
            if (grown == rim).all():
                break
            rim = grown
        left = m & ~rim
        if who in WATCH:  # specks of the haze
            for _ in range(3):
                left &= sum(np.roll(left, (dy, dx), (0, 1)).astype(int) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) > 3
        out[who] = max(islands(left), key=np.sum)
    return out


def flash(who):
    (cx, cy), r, ray = FLASHES[who]
    y, x = np.mgrid[0:H, 0:W]
    glow = np.hypot(x - cx, y - cy) <= r
    if who in ('gunner', 'sentry'):  # clear of the crenels and the tower
        glow &= (y < 119) & (x > 848 if who == 'sentry' else True)
    return (glow | within(ray)) & ~(within(SLIT) if who == 'port' else False)


def cloths():
    """What each flag hides, its dark edge with it."""
    y, x = np.mgrid[0:H, 0:W]
    return within((58, 167, 147, 232)), within((732, 2, 799, 51)) & ~((y >= 50) & (x >= 742))


def line(points):
    """The row of a line at every column."""
    return np.interp(np.arange(W), *zip(*points))[None]


def evening(out, pic, men):
    """The dusk behind our flag: only a few rows of it ever show, over the cloth and beside it. The sky comes down in step with
    its dither, the sun's disc is closed, and the hills' line goes on behind the cloth."""
    y, x = np.mgrid[0:H, 0:W]
    cloth = cloths()[0]
    sky = cloth & (y < line(CREST))
    ys, xs = np.nonzero(sky)
    out[ys, xs] = pic[ys - 4 * ((ys - 163) // 4), xs]
    disc = sky & (np.hypot(x - 128, y - 173) <= 13.4)
    out[disc] = pic[165, 128]
    barred = (y < 198) | (x > 145) & (y < 200) | men | cloth | (y >= line(SLOPE)) | within(POLES[0])
    part = np.s_[170:250, 0:240]
    out[part] = rebuilt(out[part], (cloth & ~sky)[part], barred[part], reach=(60, 8), stray=0.3)


def lip(out, pic, hole):
    """The slope's lit edge, where it was hidden: as it runs where the picture shows it."""
    top = np.round(line(SLOPE)[0]).astype(int)
    for x in range(115, 470):
        like = 374 + (x - 115) % 34
        for d in (0, 1):
            if hole[top[x] + d, x]:
                out[top[x] + d, x] = pic[top[like] + d, like]


def gunport(out, pic):
    """The slit without its flash. Its light on the stones is taken back, so that their joints stay; what the flash itself
    hides comes from the same course farther along; and the hole has its near end back."""
    y, x = np.mgrid[0:H, 0:W]
    (cx, cy), _, _ = FLASHES['port']
    far = np.hypot(x - cx, y - cy)
    zone = (far < 21) & (y > 140) & (y < 165) & ~within(SLIT)
    star = zone & ((lumas(pic) > 112) | (far < 6))
    out[star] = np.roll(pic, -34, 1)[star]
    stones = np.unique(pic[140:165, 715:745].reshape(-1, 3), axis=0).astype(int)
    dimmed = zone & ~star
    want = out[dimmed] * (1 - 0.4 * np.clip(1.25 - far[dimmed] / 17, 0, 1))[:, None]
    out[dimmed] = stones[np.argmin(((stones[None] - want[:, None]) ** 2).sum(-1), axis=1)]
    out[156:161, 692:695] = pic[158, 697]
    out[161:163, 691:695] = pic[161, 700]


def plate(pic, men):
    """The picture with nobody moving, no cloth on the poles and nothing in the air. `men`: silhouettes()."""
    y, x = np.mgrid[0:H, 0:W]
    ours, theirs = cloths()
    luma = lumas(pic)
    smoke = pic[..., 2].astype(int) > pic[..., 0].astype(int) - 14
    everyone = np.logical_or.reduce([spread(m, 2) for m in men.values()])
    out = pic.copy()
    evening(out, pic, everyone)
    body = np.logical_or.reduce([spread(men[who], 2) for who in RUNNERS])
    body |= np.logical_or.reduce([spread(men[who], 2) for who in WATCH]) & (y < 280)  # their legs stay
    body |= np.logical_or.reduce([spread(men[who], 2) for who in GUNNERS]) & (y < 119)
    port, trails = flash('port'), np.logical_or.reduce([along(t) for t in TRAILS.values()])
    air = np.logical_or.reduce([flash(who) for who in FLASHES if who != 'port'] + [trails, within(GLOW)])
    fixed = np.logical_or.reduce([within(p) for p in POLES]) | (y > 291) & (x < 147) | (y > 299) & (x < 160) | within(SLIT)
    hole = (body | air) & ~ours & ~fixed & ~(port & ~trails)
    hole |= within((850, 96, 890, 119))  # the sky that the right one's flash reddens
    barred = hole | port | ours | theirs | fixed | everyone
    tower = (x > 742) & (x < 862) & (y > 49) & (y < 82) | (x > 749) & (x < 850) & (y > 49) & (y < 175)
    fort = tower | (x > 589) & (x < 950) & (y > 118) & (y < 175)
    ground = (x < 590) & (y >= line(SLOPE)) | (x >= 590) & (y >= 166)
    night = (x > 572) & (y < 119)
    # Their flag and their two men: the night beside them, on the same rows; and the gap in the wall lit by a flash.
    part = np.s_[0:119, 560:960]
    out[part] = rebuilt(out[part], ((hole | theirs) & night & ~tower)[part], (barred | tower | ~night | within((848, 88, W, 97)))[part], reach=(70, 5), stray=0.4)
    out[119:131, 859:871] = pic[119:131, 915:927]
    gunport(out, pic)
    walls = fort & ~tower & (y > 138) & (x < 745) & ~ground
    part = np.s_[132:176, 588:760]
    out[part] = rebuilt(out[part], (hole & walls)[part], (barred | ~walls | smoke & (x < 700) & (luma < 60) & (luma > 34))[part], reach=(60, 1), stray=0.3)
    # The sky, the hills and the slope, each from its own.
    hills = ~ground & (y > 160) & (y >= line(RANGE)) & (x < 480)
    sky = ~ground & ~hills & ~fort & ~night
    blast = (np.hypot(x - 526, y - 214) < 32) | within((482, 204, 500, 218))
    part = np.s_[100:312, 0:760]
    for zone, other, reach in ((sky, luma < 105, (90, 6)), (hills, luma > 100, (90, 6)), (ground, blast | (y > 306) | (luma < 46) | smoke, (90, 6))):
        out[part] = rebuilt(out[part], (hole & zone)[part], (barred | ~zone | other)[part], reach=reach, stray=0.6)
    lip(out, pic, hole)
    for cloth, ramp in ((ours, RAMPS[:5]), (theirs, RAMPS[5:])):  # round a cloth and its dark line, what the picture shows
        seen = cloth & ~spread((pic[:, :, None] == ramp).all(-1).any(-1) & cloth)
        out[seen] = pic[seen]
    out[172:226, 58:63] = np.resize(pic[236:256, 58:63], (54, 5, 3))  # our pole goes on up behind its cloth
    for x_ in range(762, 784):  # their cloth's red line on the crenels
        out[50, x_] = pic[50, 745] if lumas(pic)[52, x_] > 60 else out[48, x_]
    return out


def lit():
    """All that a shot lights in the picture."""
    return np.logical_or.reduce([flash(who) for who in FLASHES] + [along(t) for t in TRAILS.values()] + [within(GLOW)])


def muzzled(pic, men):
    """The picture the runners are cut from: the point man's muzzle, lost in his own shot, is the leader's."""
    out = pic.copy()
    out[203:207, 449:456] = pic[222:226, 348:355]
    men['point'][:, 449:] = False
    men['point'][203:207, 449:456] = men['lead'][222:226, 348:355]
    return out
