"""What the opening screen's grid loses, placed by hand, pixel by pixel (the user, 2026-12-23: "respecter
les détails"): faces, hands, weapons, teeth, seams. Every place here is a pixel of the 480 x 270 grid,
read on title-v3.png."""
import numpy as np
from PIL import Image, ImageDraw

from conquest.realism import hexf

from . import plates
from .dictator import TONES
from .grid import COLS, ROWS
from .heroes import BLADE, DARK, FANG, GLOW, GOLD, HIDE, INK, PLATE, RED, RIM, SHELL, SKIN, STEEL

# One letter a colour, for the sprites; '.' leaves the picture as it is.
KEY = {'K': INK, 'M': TONES[6], 'W': SHELL[4], 'L': RED[1], 'l': RED[0], 'B': PLATE[2]}
KEY.update(zip('12345', SKIN))
KEY.update(zip('defghi', STEEL))
KEY.update(zip('pqrst', HIDE))
KEY.update(zip('xyz', GLOW))
FACE = dict(zip('kKabcdefgHIJL', TONES))
FACE.update(zip('xyz', GLOW))


def dot(im, x, y, col):
    if 0 <= x < COLS and 0 <= y < ROWS:
        im[y, x] = hexf(col)


def stamp(im, x, y, rows, key=KEY, mirror=False):
    """A sprite, its top left at (x, y); `mirror`: turned over, its top right there."""
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                dot(im, x - i if mirror else x + i, y + j, key[ch])


def path(im, pts, col):
    """A line a pixel wide through pts, without doubled corners."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(n + 1):
            dot(im, round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), col)


def among(im, cols):
    """The pixels already in one of these colours."""
    return np.any([np.abs(im - hexf(c)).sum(-1) < 0.006 for c in cols], 0)


def box(x0, y0, x1, y1):
    m = np.zeros((ROWS, COLS), bool)
    m[y0:y1 + 1, x0:x1 + 1] = True
    return m


def steps(im, m, ramp, by):
    """The pixels of m moved `by` steps along the ramp they are in."""
    ix = np.array([among(im, (c,)) for c in ramp])
    for k in range(len(ramp)):
        im[ix[k] & m] = hexf(ramp[min(len(ramp) - 1, max(0, k + by))])


def recast(im, m, a, b):
    """The pixels of m in the ramp a, in the same steps of the ramp b."""
    for c, d in zip(a, b):
        im[among(im, (c,)) & m] = hexf(d)


def seam(im, pts, col, on):
    """A path that stays on the pixels in the colours `on`, off the rim and the outline."""
    under, ok = im.copy(), among(im, on)
    path(im, pts, col)
    im[~ok] = under[~ok]


def moon(im):
    """Its craters: a floor a step darker, the wall turned to the light a step lighter."""
    grey = ('#4a3348', '#6f4f5e', '#92716f', '#b8958a')
    y, x = np.mgrid[0:ROWS, 0:COLS]
    for cx, cy, r in ((395, 65, 2.3), (404, 71, 2), (411, 63, 2.3), (399, 53, 2), (390, 57, 1.5), (408, 51, 2), (402, 61, 1.5)):
        d = np.hypot(x - cx, y - cy)
        wall = (d > r - 0.2) & (d < r + 0.9) & (x - cx - (y - cy) > r * 0.6)
        steps(im, d < r, grey, -1)
        steps(im, wall, grey, 1)


def wreck(im):
    """The seams of the ship's hull; the fire in its broken back, tongues, not a glow."""
    for pts in (((434, 183), (439, 201)), ((450, 179), (454, 195)), ((390, 198), (394, 211)), ((377, 204), (380, 213))):
        path(im, pts, '#0f0b1d')
    fire = {'a': '#c54f4a', 'b': '#fe714e', 'c': '#ff9f5b', 'd': '#ffbe6a', 'e': '#ffe09a'}
    stamp(im, 415, 176, ('.....b......',
                         '....b.......',
                         '....bb..b...',
                         '..b.bcb.....',
                         '....bccb.b..',
                         '.b.bccdb.b..',
                         '...bcddcbb..',
                         '..bbcdddcb..',
                         '..bccdeddcb.',
                         '.bbcddeedcb.',
                         '.abcdeeedcb.',
                         '..bccdeedcba',
                         '..abcddddcb.',
                         '...bbcddcb..',
                         '....abccb...',
                         '.....abb....'), fire)


def dictator(im):
    """His glare, his forehead, his nose, the strands of his beard."""
    # The forehead's lines, a dark fold and the lit skin under it, drawn down where he frowns.
    for y0, half in ((59, 10), (64, 13), (69, 14)):
        for x in range(240 - half, 240 + half):
            y = y0 + round(1.4 * np.cos((x - 239.5) / half * np.pi)) + (x > 243)
            dot(im, x, y, TONES[1])
            dot(im, x, y + 1, TONES[4 if x < 232 else 3] if y0 > 59 else TONES[3])
    brow = ('..HIIIH.........',
            '.IJLLJJIH.......',
            'HIIJJLLJJIH.....',
            '..kkHIJJLLJIH...',
            '....kkkHIJJLJIH.',
            '.......kkkHIJJJH',
            '..........kkHIIH',
            '............kkk.')
    eye = ('..kkkkkkkkk.',
           '.kkkkkkkkkkk',
           'bkkkxyyxkkkk',
           'ckkxyzzyxkkk',
           'dckkxyyxkkkb',
           'edckkxxkkkbc',
           '.fedccccccd.')
    stamp(im, 226, 80, eye, FACE)
    stamp(im, 253, 80, tuple(r.translate(str.maketrans('bcdef', 'abbcd')) for r in eye), FACE, mirror=True)
    stamp(im, 222, 74, brow, FACE)
    stamp(im, 257, 74, brow, FACE, mirror=True)
    # Between the brows, two folds; the nose lit on the fire's side, its wings, its nostrils.
    stamp(im, 236, 78, ('.k..k.',
                        '.kfdk.',
                        '..fd..',
                        '..fda.',
                        '.dgeaa',
                        '.dgeaa',
                        '.egeaa',
                        '.egeba',
                        '.fgfba',
                        '.fgfba',
                        'dfggca',
                        'efggcb'), FACE)
    stamp(im, 233, 90, ('.aefggfdbbb..',
                        'aefggggfdcbb.',
                        'afgffggfeccba',
                        'bfgffgffdccba',
                        '.ekkkffekkkb.'), FACE)
    path(im, [(232, 90), (230, 93), (229, 97)], TONES[3])  # the furrow from his nose to his beard
    path(im, [(247, 90), (249, 93), (249, 95)], TONES[1])
    path(im, [(227, 89), (231, 90)], TONES[5])
    # The beard under his lip, his white temples in strands.
    stamp(im, 233, 103, ('HbcccccbH', 'IHHbbbHHI', 'JIHIHIHIJ', 'JIJHIJHIJ', 'JIJHIJHIJ'), FACE)
    # The moustache's two curls over his mouth.
    stamp(im, 222, 95, ('...........JLLLLJH.HJLLJ',
                        '........IJJLLLJJIHkHIJJJ',
                        '.....IJJLLJJLJIHHkkkHIIJ',
                        '...IJLLJJJJIIHkkkkkkkHHI',
                        '..JLLJJIIHHkkkkaaaakkkkH',
                        '.JLJJIHHkk.bdeeeeedcbkkk',
                        '.JLJIHk....HcddddddcbHkk',
                        '..JJIH.....IHHbbbbHHIIHk'), FACE)
    locks(im)
    # What hair he has left, combed back from the temples over the ears, in tapering strands.
    for pts, col in ((((216, 66), (214, 72), (213, 80), (214, 86)), 'H'), (((218, 67), (216, 73), (215, 81), (216, 87)), 'I'),
                     (((217, 69), (215, 75), (214, 82)), 'J'), (((220, 71), (218, 77), (217, 84)), 'H'), (((219, 73), (217, 79)), 'I'),
                     (((264, 66), (266, 72), (267, 80), (266, 89)), 'H'), (((262, 67), (264, 73), (265, 81), (264, 91)), 'I'),
                     (((263, 70), (265, 76), (266, 83)), 'H'), (((260, 71), (262, 77), (263, 85)), 'H')):
        path(im, pts, FACE[col])


def locks(im):
    """His beard in five wavy locks, each with its lit crown, its body and the dark between it and the next,
    a loose hair in some."""
    y, x = np.mgrid[0:ROWS, 0:COLS]
    hair = among(im, TONES[9:]) & (box(218, 104, 241, 124) | box(259, 96, 264, 124))
    q = (x - 221 - 1.3 * np.sin((y - 103) * 0.36 + x * 0.10) + (y - 103) * 0.10 * (x - 236) / -12) / 4.6
    n, f = np.floor(q), q % 1
    k = np.where(f < 0.2, 9, np.where(f < 0.45, 12, np.where(f < 0.72, 11, 10)))
    k = np.where((k == 12) & ((y + 5 * n) % 13 > 8), 11, k)  # the light breaks along each wave
    im[hair] = np.array([hexf(c) for c in TONES])[k.astype(int)][hair]


def ninja(im, m):
    # As in title-v5.png (the user, 2026-12-23: "revert le ninja aussi").
    stamp(im, 123, 95, ('deeeeeeeeeee.',
                        'dddddddddded.',
                        '1222222222de.',
                        '1qqq323qqqde.',
                        '3WK1434WK1de.',
                        '3444354443dg.',
                        'ghhhiihhhgdg.',
                        'gghhghiihhdg.',
                        'fgghdhhiigdg.',
                        'fgggdghhhgdg.',
                        'fggfgghfggdg.',
                        'ffgfgfhfgfde.',
                        'dfffffgffdde.',
                        'ddddffffddde.'))
    y, x = np.mgrid[0:ROWS, 0:COLS]
    scale = (y % 2 == 0) & ((x + (y // 2 % 2) * 2) % 4 == 0)  # the mail, its scales in staggered rows
    steps(im, scale & (box(116, 126, 139, 148) | box(123, 162, 129, 190)) & among(im, STEEL[2:4]), STEEL, -1)
    for pts in (((136, 119), (140, 119), (144, 115), (148, 114)), ((137, 123), (141, 123), (145, 119), (149, 119)),
                ((112, 119), (115, 118), (119, 115)), ((113, 123), (116, 122), (118, 119))):
        path(im, pts, STEEL[1])
    # The bracer's straps, the fist before his belt, four fingers down over it.
    path(im, [(131, 145), (133, 150)], STEEL[0])
    path(im, [(142, 141), (144, 147)], STEEL[0])
    path(im, [(134, 145), (141, 142)], STEEL[5])
    stamp(im, 119, 148, ('.eeffggfeee',
                         'efggfgfgfee',
                         'dgfdgfdgfde',
                         'dfedfedfedd',
                         '.dedddeddd.'))
    path(im, [(122, 158), (133, 157), (145, 154)], GOLD[0])
    path(im, [(131, 154), (138, 153), (144, 151)], GOLD[0])
    path(im, [(130, 155), (138, 154), (144, 152)], GOLD[2])
    stamp(im, 125, 153, ('hhhh', 'hKKh', 'hKKg', 'gggg'))
    for y0 in (209, 216, 224):  # his boots' straps
        seam(im, [(106, y0), (117, y0 - 1)], STEEL[0], STEEL)
        seam(im, [(132, y0 + 2), (146, y0 - 1)], STEEL[0], STEEL)
    # The blade's light on his arm and the near half of his chest, in its two dark blues.
    y, x = np.mgrid[0:ROWS, 0:COLS]
    d = (x - 116) * 0.752 - (y - 151) * 0.660  # how far right of the blade
    lit = m & (d > 0) & (y > 108) & (y < 158) & ~among(im, RIM)
    im[lit & (d < 17) & among(im, STEEL[4:]) & (x < 124) & (y < 150)] = hexf(BLADE[1])
    near = among(im, STEEL[5:]) & box(112, 114, 123, 127) & m
    im[near & ~np.roll(near, 1, 1)] = hexf(BLADE[1])  # the breast's edge towards the blade
    im[lit & (d < 16) & among(im, STEEL[3:4]) & (y < 150) & (x < 124)] = hexf(BLADE[0])
    im[lit & (d < 4.6) & among(im, STEEL[1:3]) & (y < 150)] = hexf(BLADE[0])
    saber(im)


def saber(im):
    """The saber: a white core, its cyan edge, its glow a ring of blue and a checker past it."""
    y, x = np.mgrid[0:ROWS, 0:COLS]
    (ax, ay), (bx, by) = (116, 151), (66, 94)
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    d = np.hypot(x - ax - t * vx, y - ay - t * vy) / np.clip((1.05 - t) * 12, 0.45, 1)
    im[(d < 4.2) & ((x + y) % 2 == 0)] = hexf(BLADE[0])
    im[d < 2.9] = hexf(BLADE[0])
    im[d < 2.2] = hexf(BLADE[1])
    im[d < 1.65] = hexf(BLADE[2])
    im[d < 0.95] = hexf(BLADE[3])
    # The hilt, and the four fingers round it.
    path(im, [(117, 152), (121, 156)], STEEL[4])
    path(im, [(116, 153), (120, 157)], INK)
    stamp(im, 112, 149, ('..KKKK..',
                         '.KgfehK.',
                         'KgfehgfK',
                         'KfehgfeK',
                         'KehgfedK',
                         '.KgfedK.',
                         '..KKKK..'))


def hunter(im, m):
    # As in title-v5.png (the user, 2026-12-23: "revert le Hunter qui était bien avant").
    y, x = np.mgrid[0:ROWS, 0:COLS]
    # His net, on the chest and the thighs.
    net = (((x + y) % 6 == 0) | ((x - y) % 6 == 0)) & (box(179, 104, 198, 119) | box(170, 165, 215, 186))
    steps(im, net & among(im, HIDE[1:4]), HIDE, -1)
    # The greaves, steel wound in bands; the notches of the blades on his kilt.
    legs = box(163, 180, 181, 224) | box(196, 188, 223, 224)
    recast(im, legs, HIDE, (STEEL[1], STEEL[2], STEEL[3], STEEL[3], STEEL[4]))
    for y0 in (200, 207, 214):
        seam(im, [(164, y0), (181, y0 - 5)], STEEL[0], STEEL)
        seam(im, [(200, y0 + 1), (222, y0 - 8)], STEEL[0], STEEL)
    seam(im, [(196, 181), (214, 184)], STEEL[1], HIDE + STEEL)
    for y0 in range(145, 170, 5):
        seam(im, [(186, y0 + 1), (193, y0 - 2)], STEEL[1], STEEL[3:])
        seam(im, [(212, y0 - 1), (218, y0 + 3)], STEEL[1], STEEL[3:] + HIDE[3:])
    # The mask: the brow's ridge, the eyes' slits under it, the nose's edge in the light, the cheeks.
    path(im, [(196, 83), (201, 80), (206, 75)], STEEL[5])
    path(im, [(187, 83), (193, 84), (198, 83), (203, 79), (207, 76)], INK)
    stamp(im, 186, 84, ('grrrsttsssg......',
                        'gKKKKKtKKKKKg....',
                        'grKKKKiKKKKghhg..',
                        'grrqqriighhhhhgf.',
                        'grrrrriihhhhggff.',
                        'grrrrqtihhhgffgh.',
                        'grrrrqtihggfghhg.',
                        'grrrrqtighfghhgf.',
                        'gqrrrqsihfghhgf..',
                        'gqrrrqstgghhgfe..',
                        'gqqrrqstghhgfe...',
                        'gqqqrqsshggfe....',
                        'gKqqqqrsgffe.....',
                        '.KKKKKKKKKK......'))
    # The dreads, a lit side and a dark one, ringed with bronze.
    for pts, ring in (((((203, 85), (202, 95), (199, 112))), 100), (((205, 84), (205, 98), (202, 116)), 93), (((207, 84), (208, 98), (206, 113)), 103),
                      (((210, 86), (211, 96), (210, 106)), 92), (((179, 90), (177, 100), (176, 111)), 98), (((182, 88), (180, 98), (179, 108)), 104)):
        for off, col in ((-1, INK), (0, HIDE[2]), (1, HIDE[0]), (2, INK)):
            if off in (0, 1) or pts[0][0] > 190:
                path(im, [(a + off, b) for a, b in pts], col)
        for a, b in zip(pts, pts[1:]):
            if a[1] <= ring < b[1]:
                rx = round(a[0] + (b[0] - a[0]) * (ring - a[1]) / (b[1] - a[1]))
                stamp(im, rx, ring, ('ts', 'ts'))
    # The raised fist, the blades out of its wrist.
    stamp(im, 165, 85, ('gsspssps',
                        'grrprrpr',
                        'gqrpqrpr',
                        'gqqpqqpq',
                        '.rssrqqr',
                        '.qrrrrq.'))
    for base in (166, 171):
        for y_ in range(64, 85):
            t = (84 - y_) / 20
            cx = base + round(3 * t ** 2)
            w = 3 if t < 0.55 else 2 if t < 0.82 else 1
            row = {3: (FANG[0], FANG[1], FANG[2]), 2: (FANG[1], FANG[2]), 1: (FANG[2],)}[w]
            for i, col in enumerate(row):
                dot(im, cx + 1 - w + i, y_, col)
            dot(im, cx - w, y_, INK)
            dot(im, cx + 2, y_, INK)
        dot(im, base + 3, 63, INK)
    # The other fist, its fingers curled towards us, and the bracer's bands.
    stamp(im, 176, 118, ('...rsssr......',
                         '..sttssrq.....',
                         '.rsssrrqpq....',
                         '.ppppppppqr...',
                         'rsttssrqpqr...',
                         'qssrrrqqpqr...',
                         'pppppppppqr...',
                         'rssssrqqpqq...',
                         'qrrrrqqqpqq...',
                         '.pppppppqq....',
                         '.qrrrqqpq.....'))
    path(im, [(197, 123), (197, 129)], STEEL[2])
    path(im, [(210, 122), (210, 129)], STEEL[2])
    stamp(im, 186, 135, ('hiihhhgg', 'hgggggfe', 'hgffffee', 'ggfffeee', 'feeeeeee'))


def astro(im, m):
    plates.astro(im, m)
    # The visor with the sky in it, the mask's lit nose and its two filters.
    stamp(im, 319, 97, ('...ffggggggf..',
                        '.dKKKKKKKKKKf.',
                        'dKKKKKKKghhKg.',
                        'dKKKKKKKKKgKg.',
                        '.dKKKKKKKKKKg.',
                        '..dKKKKKKKKKf.'), {**KEY})
    shell = dict(zip('abcde', SHELL), K=INK, d_=INK)
    stamp(im, 319, 103, ('.baaeeedaaaaaa.',
                         '.cbaeeedbbbbaba',
                         '.cbaeeedbKKbKba',
                         '.dbaeeecbbbbbba',
                         '.dbaeeecbKKbKba',
                         '.dcadeecbbbbbba',
                         '.ccadeebaKKaKaa',
                         '..babeebaaaaaa.',
                         '..aKbddbaaaaaa.'), shell)
    stamp(im, 312, 111, ('KKKKK', 'KKKKK', 'aaaaa'), {'a': SHELL[0], 'K': INK})  # the dark under it
    stamp(im, 327, 112, ('KKKK', 'KKKK'))
    path(im, [(313, 104), (316, 101), (318, 96)], SHELL[2])  # the helmet's side seam
    # The carbine: its tan shroud, the bands, the black muzzle, the grip under his fist.
    glove = {**KEY, 'a': DARK[1], 'b': DARK[2], 'c': STEEL[2], 'd': STEEL[3], 'e': STEEL[5], 'm': DARK[3], 'n': DARK[2]}
    stamp(im, 312, 132, ('...KKKKKKKKKKKKKKKKK.....KKKK..',
                         '..KttttttttttttttttttKKKKeeeeK.',
                         '.KttttqttttttqttttttsKmmmmmmmmK',
                         '.KssssqssssssqsssssssKnnnnKKKnK',
                         '.KrrrrqrrrrrrqrrrrrrrKnnnnKKKnK',
                         '.KqqqqqqqqqqqqqqqqqqqKKKKKKKKK.',
                         '..KKKKKKKKKKKKKKKKKKK..........'), glove)
    # His left hand: four fingers up over the shroud, the palm under it. His right on the grip: the back
    # of the hand to us, the forefinger along the trigger.
    stamp(im, 320, 135, ('.KKKKKKKKKKKK..',
                         'KedKedKedKedK..',
                         'KdcKdcKdcKdcKK.',
                         'KdcKdcKdcKdcKcK',
                         'KcbKcbKcbKcbKcK',
                         'KKKcccccccccccK',
                         '.KbbbccccccbbK.',
                         '..KKKKKKKKKKK..'), glove)
    im[box(311, 139, 320, 141)] = hexf(DARK[0])  # the shotgun's shade on his belt
    im[box(311, 131, 315, 138)] = hexf(DARK[0])  # room between the fist and the shroud
    path(im, [(312, 139), (315, 139), (316, 137)], STEEL[3])  # the trigger's guard
    stamp(im, 300, 132, ('..KKKKKK.....',
                         '.KcdeedcK....',
                         'KccdeeddKKKKK',
                         'KbcddeddddeeK',
                         'KbccdddcKKKKK',
                         '.KbccddKdeeK.',
                         '.KbbccdKKKKK.',
                         '..KbbccKddeK.',
                         '..KbbbcKKKKK.',
                         '...KbbcKcddK.',
                         '....KKKKKKK..',
                         '.....KtsrK...',
                         '.....KssrK...',
                         '.....KsrqK...',
                         '......KKK....'), glove)
    im[box(298, 129, 304, 132) & m & among(im, RIM)] = hexf(DARK[1])
    path(im, [(334, 121), (338, 127)], RED[1])  # the one red band of his rank, on the shoulder


def xeno(im, m):
    plates.xeno(im, m)
    y, x = np.mgrid[0:ROWS, 0:COLS]
    im[box(376, 208, 401, 224) & m & among(im, RIM)] = hexf(STEEL[2])  # no dusk in the small gaps under it
    im[box(378, 212, 385, 220) & ~m] = hexf(INK)
    # The dome's glare.
    stamp(im, 354, 179, ('...ii', '..iii', '.iiih', 'iiih.', 'iihh.', 'hhg..', 'gg...'))
    path(im, [(362, 180), (366, 176), (369, 171), (372, 167)], STEEL[5])
    path(im, [(363, 180), (367, 176), (370, 171), (373, 167)], STEEL[4])
    # The ridges behind it, the cheek's cords.
    for pts in (((374, 187), (375, 178), (379, 172), (387, 170)), ((377, 188), (378, 180), (381, 175), (387, 173)), ((380, 187), (381, 182), (384, 178), (388, 176))):
        path(im, [(a + 1, b + 1) for a, b in pts], STEEL[0])
        path(im, pts, STEEL[3])
    for k in range(4):
        path(im, [(368 + 2 * k, 191 + k // 2), (371 + 2 * k, 196 + k // 2), (376 + k, 199)], STEEL[3 if k % 2 else 0])
    # The jaws: two rows of pointed teeth in a black mouth, the lips shining.
    stamp(im, 353, 193, ('........gghhgf..',
                         '.gghhhhhggffee..',
                         'ghggggffKKKKKKd.',
                         'KKKKKKKKWKWKWKKd',
                         'KWKWKWKWiKiKiKKd',
                         'KiKiKiKiKKKKKKd.',
                         '.KKKKKKKKWKWKe..',
                         '.KWKWKWKWiKigf..',
                         '.giKiKihhgggf...',
                         '..ghhhggfee.....',
                         '...eeeed........'))
    sting = ((412, 1), (412, 1), (412, 2), (412, 3), (413, 3), (413, 3), (413, 4), (413, 4), (414, 4), (414, 4), (414, 4), (415, 4), (415, 4), (416, 3), (416, 3))
    for k, (x0, w) in enumerate(sting):  # the blade that ends its tail
        y = 89 + k
        for i, col in enumerate({1: (RIM[1],), 2: (RIM[1], STEEL[4]), 3: (RIM[1], STEEL[5], STEEL[2]), 4: (RIM[1], STEEL[5], STEEL[3], STEEL[1])}[w]):
            dot(im, x0 + i, y, col)
        dot(im, x0 - 1, y, INK)
        dot(im, x0 + w, y, INK)
    dot(im, 412, 88, INK)
    path(im, [(415, 104), (419, 104)], INK)
    for cx, cy in ((364, 245), (367, 246), (370, 245)):  # its claws
        dot(im, cx, cy, SHELL[4])
        dot(im, cx, cy - 1, STEEL[4])
    for cx, cy in ((327, 239), (329, 240), (331, 240), (333, 239)):
        dot(im, cx, cy, SHELL[4])
        dot(im, cx, cy - 1, STEEL[4])
        dot(im, cx, cy - 2, STEEL[4])
        dot(im, cx + 1, cy - 1, STEEL[0])
        dot(im, cx + 1, cy - 2, STEEL[0])


def marine(im, m):
    plates.marine(im, m)
    under, off = im.copy(), ~m | among(im, RIM)
    im[box(250, 98, 269, 121) & ~off & ~among(im, SKIN)] = hexf(SKIN[1])
    # His face, in planes, turned where he looks: the cropped scalp, the ear, a firm brow, the jaw.
    stamp(im, 252, 99, ('....1112222211...',
                        '..1111122233221..',
                        '.11111222333322..',
                        '1111112233443332.',
                        '11111122334443332',
                        '11111222333333332',
                        '1111222q22333332.',
                        '231122qqqqq2qqqq.',
                        '3431211qqqq1qqq1.',
                        '34311221WgK12WgK.',
                        '2311233321133211.',
                        '.112234443214433.',
                        '.111234443215543.',
                        '.11122333211513..',
                        '.1111233322333...',
                        '.1111223llllll...',
                        '..1111223MMM32...',
                        '..p11122222223...',
                        '..1p111223443....',
                        '..11pp11233p.....',
                        '..112ppppppp.....',
                        '..1122211111.....',
                        '..1222221111.....'))
    im[off] = under[off]
    glove = {**KEY, 'a': DARK[1], 'b': DARK[2], 'c': STEEL[2], 'd': STEEL[3], 'e': STEEL[5]}
    # His right hand on the grip: the back of the hand to us, the thumb on the far side, the forefinger
    # along the trigger, three fingers going round.
    stamp(im, 256, 140, ('.KKKK........',
                         'KcddcKKKK....',
                         'KcdeddccKKKK.',
                         'KbcdeddcKeddK',
                         'KbccdddcKKKK.',
                         'KabccddKeddK.',
                         '.KabccdKbccK.',
                         '..KabccKddK..',
                         '...KabbKbcK..',
                         '....KKKKKK...'), glove)
    # His left hand under the fore-end: four fingers up over the tube, the palm below, the tube's end past them.
    stamp(im, 268, 146, ('.KKK..............',
                         'KdedKKK...........',
                         'KddcKedKKK........',
                         'KdccKddcKedKK.....',
                         'KccbKddcKddcKKK...',
                         'KccbKdccKddcKedKKK',
                         'KcbbKccbKdccKddKgeK',
                         '.KbaKccbKccbKdcKeKfK',
                         '.KKaKcbbKccbKccKeKfK',
                         '..KKKKbaKcbbKcbKgfK.',
                         '...KbcKKKbaaKbaKKK.',
                         '....KbcccKKKKaaK...',
                         '.....KbbcccccbK....',
                         '......KKKKKKKK.....'), glove)
    # The hot line along the rifle, the lamp at its muzzle, the three on its flank.
    for x in range(254, 297):
        y = 135 + round((x - 254) * 0.437)
        dot(im, x, y - 1, INK)
        dot(im, x, y, GLOW[2] if 254 < x < 295 else GLOW[1])
        dot(im, x, y + 1, GLOW[1] if x % 9 else GLOW[2])
        dot(im, x, y + 2, GLOW[0])
    stamp(im, 299, 154, ('.x.', 'xyx', 'xzy', '.x.'))
    path(im, [(264, 131), (270, 134)], STEEL[1])
    for x, y, col in ((264, 131, GLOW[2]), (266, 132, BLADE[2]), (268, 133, GLOW[2])):
        dot(im, x, y, col)
    stamp(im, 261, 164, ('aaaa', 'abba', '.aa.'), {'a': PLATE[4], 'b': PLATE[5]})  # the badge


def step(im):
    """The slab he stands on, broken off a step lower and nearer than the roof: his feet are the lowest
    in the picture. Straight breaks, a top in the shade of the edge behind it, a thick front.
    Dark enough for the page's "press any key", which lies on it."""
    top = ((196, 249), (330, 249), (337, 254), (322, 258), (318, 263), (289, 263), (285, 260), (262, 260), (258, 262), (230, 262), (226, 258), (203, 258), (193, 253))
    front = top[2:]
    facet(im, [(x, y + 5) for x, y in front] + [(193, 253), (337, 254)], '#0f0b1d')
    facet(im, top, '#1d1226')
    for x0, x1 in ((196, 202), (232, 256), (264, 283), (291, 316)):  # the lip, where the light behind reaches it
        for x in range(x0, x1):
            ys = [y for y in range(248, 266) if among(im[y:y + 1, x:x + 1], ('#1d1226',))[0, 0]]
            if ys:
                dot(im, x, max(ys), '#4d2136')
    for pts in ([(247, 249), (251, 253), (248, 257), (250, 261)], [(250, 254), (262, 256)], [(318, 249), (314, 253), (317, 257)], [(212, 258), (212, 262)], [(274, 260), (274, 264)], [(303, 263), (303, 267)]):
        path(im, pts, '#07050c')  # cracks, the joints of its front


def rest(im, cx, cy, w):
    """The dark a foot rests in, flat on the ground."""
    y, x = np.mgrid[0:ROWS, 0:COLS]
    d = np.hypot((x - cx) / w, (y - cy) / 2.6)
    im[(d < 1.35) & (y >= cy - 1)] = hexf('#0f0b1d')
    im[d < 1] = hexf('#07050c')


def feet(im):
    """The others', each at his own depth on the roof."""
    for at in ((111, 242, 13), (147, 241, 11), (168, 234, 14), (213, 234, 11), (315, 235, 11), (333, 233, 9), (331, 242, 11), (367, 247, 11), (388, 247, 9), (423, 245, 10)):
        rest(im, *at)


ROCK = ('#0f0b1d', '#1d1226', '#2d172f', '#4a3348', '#6f4f5e', '#d58a5f')


def rubble(im):
    """The lumps of concrete on the roof's edge, in facets: the top in the dusk's light, the side
    towards the glow half lit, the face to us in the dark, a chip of light where they meet."""
    for cx, cy, w, h, cut_ in ((18, 238, 13, 9, 3), (75, 244, 8, 6, -2), (98, 247, 4, 3, 1), (178, 243, 8, 6, 2), (205, 248, 5, 4, -1),
                               (338, 248, 6, 5, -2), (447, 243, 8, 6, -3), (466, 235, 13, 10, 2), (411, 248, 5, 4, 1)):
        s = 1 if cx < COLS / 2 else -1  # the glow is towards the middle
        at = lambda *p: [(cx + s * a * w, cy + b * h) for a, b in p]
        ridge = cut_ / w
        facet(im, at((-1, 1), (-0.95, -0.1), (-0.5, -0.75), (0.45, -0.85), (1, 0.1), (0.9, 1)), ROCK[1])
        facet(im, at((-0.95, -0.1), (-0.5, -0.75), (0.45, -0.85), (0.35 + ridge * 0.4, -0.15), (-0.3, 0.05)), ROCK[4])
        facet(im, at((0.45, -0.85), (1, 0.1), (0.9, 1), (0.4, 1), (0.35 + ridge * 0.4, -0.15)), ROCK[3])
        facet(im, at((-0.3, 0.05), (0.35 + ridge * 0.4, -0.15), (0.4, 1), (-0.15, 1)), ROCK[2])
        facet(im, at((-1, 1), (-0.95, 0.65), (0.9, 0.75), (0.9, 1)), ROCK[0])
        for x in range(round(cx - w), round(cx + w) + 1):  # its foot, broken into the gravel
            for y in range(round(cy + h) - (x * 7 % 5 > 2) - (x * 3 % 7 == 1), round(cy + h) + 2):
                dot(im, x, y, '#07050c')
        a, b, c, d = [(round(p), round(q)) for p, q in at((-0.95, -0.1), (-0.5, -0.75), (0.45, -0.85), (1, 0.1))]
        path(im, [a, b, c, d], ROCK[5])


def facet(im, pts, col):
    k = 4
    pic = Image.new('L', (COLS * k, ROWS * k))
    ImageDraw.Draw(pic).polygon([(x * k, y * k) for x, y in pts], fill=255)
    im[np.asarray(pic).reshape(ROWS, k, COLS, k).mean((1, 3)) > 127] = hexf(col)
