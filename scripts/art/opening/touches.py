"""What the opening screen's grid loses, placed by hand, pixel by pixel (the user, 2026-12-23: "respecter
les détails"): faces, hands, weapons, teeth, seams. Every place here is a pixel of the 480 x 270 grid,
read on title-v3.png."""
import numpy as np

from conquest.realism import hexf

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
    y, x = np.mgrid[0:ROWS, 0:COLS]
    steps(im, (x % 3 == 0) & (box(212, 66, 217, 90) | box(262, 66, 268, 90)) & among(im, TONES[9:12]), TONES[9:], 1)
    # The moustache's two curls over his mouth.
    stamp(im, 222, 95, ('...........JLLLLJH.HJLLJ',
                        '........IJJLLLJJIHkHIJJJ',
                        '.....IJJLLJJLJIHHkkkHIIJ',
                        '...IJLLJJJJIIHkkkkkkkHHI',
                        '..JLLJJIIHHkkkkaaaakkkkH',
                        '.JLJJIHHkk.bdeeeeedcbkkk',
                        '.JLJIHk....HcddddddcbHkk',
                        '..JJIH.....IHHbbbbHHIIHk'), FACE)
    for x, y0, y1, col in ((223, 104, 118, 'L'), (226, 103, 121, 'H'), (228, 104, 122, 'L'), (230, 105, 121, 'H'), (232, 106, 121, 'J'),
                           (234, 105, 121, 'H'), (236, 104, 120, 'J'), (238, 104, 120, 'H'), (240, 105, 113, 'I')):
        for y in range(y0, y1):
            if among(im[y:y + 1, x:x + 1], TONES[9:])[0, 0]:
                dot(im, x + (y > 112) * (1 if x < 236 else 0), y, FACE[col])


def ninja(im):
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


def hunter(im):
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


def astro(im):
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
    seam(im, [(320, 164), (322, 162), (331, 162)], STEEL[0], SHELL + DARK)
    # The carbine: its tan shroud, the bands, the black muzzle; two gloves, the fingers round it.
    stamp(im, 313, 133, ('...ttttttttttttttttt.....KKKK..',
                         '.sttttqttttttqttttttsKKKKmmmmK.',
                         'sttsssqssssssqsssssssKmmmnnnnnK',
                         'sssssrqssssssqssssrrrKnnnKKKKnK',
                         'rrrrrrqrrrrrrqrrrrrrrKnnnKKKKKK',
                         '.qqqqqqqqqqqqqqqqqqqqKKKKKKKKK.',
                         '..KKKKKKKKKKKKKKKKKKK..........',
                         '...KLLKKLLLlKKKK...............',
                         '....KKKKmnKmnKmnKmnK...........',
                         '.....KKKnnKnnKnnKnnK...........',
                         '......KKonKonKonKonK...........',
                         '......KKKoKKoKKoKKKK...........',
                         '.......KKKKKKKKKKKK............'), {**KEY, 'm': DARK[3], 'n': DARK[2], 'o': DARK[1]})
    stamp(im, 306, 135, ('.KKmnK',
                         'KmnKnn',
                         'Knonnn',
                         'KmnKno',
                         '.Knnoo',
                         '.KmnKo',
                         '..KnoK',
                         '..KmnK',
                         '...KoK'), {**KEY, 'm': DARK[3], 'n': DARK[2], 'o': DARK[1]})


def xeno(im):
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


def marine(im):
    stamp(im, 243, 97, ('...223333333322..',
                        '..2223334443332..',
                        '.222333445544333.',
                        '2222333455543333.',
                        '2222333445543333.',
                        '2222333344433333.',
                        '2122333333333333.',
                        '212233qqqq343qqq.',
                        '21223311qqq4qq13.',
                        '1121231111143111.',
                        '1112231WgKW43WgK.',
                        '1212232211245211.',
                        '1122233333345333.',
                        '212223344433533..',
                        '.21223344432544..',
                        '.22222334332453..',
                        '.1222223331q11...',
                        '.12222223323332..',
                        '.12222222llll2...',
                        '.12222232MMM23...',
                        '.112222211112....',
                        '.111222234443....',
                        '..11112223332....',
                        '...1111111111....'))
    # The rifle: a grey shell, its top edge in the light, the hot line along it and the one lamp under.
    stamp(im, 257, 129, ('.aaaaaaa', 'aacccaaa', '.acccaaa', '..accaaa', '...acaa.', '....aaa.'), {'a': PLATE[4], 'c': PLATE[2]})
    for x in range(236, 276):
        top = 126 if x < 249 else 126 + (x - 249) * 0.82
        low = 131.5 + (x - 236) * 0.47
        for y in range(round(top) - (x > 249), round(low) + 1):
            k = (y - top) / max(1, low - top)
            dot(im, x, y, STEEL[5] if y <= round(top) else STEEL[4] if k < 0.4 else STEEL[3] if k < 0.75 else STEEL[2])
    path(im, [(248, 128), (252, 134), (259, 137)], STEEL[2])  # its plates' joints
    path(im, [(259, 136), (264, 141)], STEEL[2])
    stamp(im, 240, 128, ('ff.ff.ff', 'ee.ee.ee'))
    for x in range(238, 272):
        y = 133 + round((x - 238) * 0.47)
        dot(im, x, y - 1, INK)
        dot(im, x, y, GLOW[2] if 239 < x < 270 else GLOW[1])
        dot(im, x, y + 1, GLOW[1] if x % 9 else GLOW[2])
        dot(im, x, y + 2, GLOW[0])
    stamp(im, 239, 144, ('.KxxxxK.', 'KxyyyyxK', 'xyzzzzyx', 'KxyyyyxK', '.KxxxxK.'))
    # The glove under it: four fingers, each a knuckle in the light.
    for i in range(4):
        stamp(im, 250 + 4 * i, 143 + 2 * i, ('.mn.', 'mmnK', 'nnnK', 'nnoK', 'nooK', '.oK.'), {'m': STEEL[4], 'n': DARK[3], 'o': DARK[1], 'K': INK})
    # The seams of his plates, the badge.
    recast(im, box(222, 183, 246, 214), DARK, PLATE[:2] + PLATE[1:3])
    seam(im, [(246, 187), (248, 184), (257, 184)], INK, PLATE)
    path(im, [(235, 160), (241, 164), (250, 168)], INK)
    path(im, [(255, 167), (262, 163)], INK)
    stamp(im, 251, 165, ('aaaa', 'abba', 'aaaa'), {'a': PLATE[4], 'b': PLATE[5]})
