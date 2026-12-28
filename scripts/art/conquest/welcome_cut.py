"""How a mentor cut from the user's own advisor picture is stood on his feet (welcome_*.py; the user, 2026-12-28:
"faire des phrases de présentation et bienvenue sur les 3 mentor"): `Piece`s of the source, each turned about a
joint and laid on one sheet at the source's size, brought down once, so nothing is blurred twice.

The parts of the user's Terran advisor (given.advisor_terran, 2026-12-24) the standing officer of
welcome-terran is put together from: outlines in the pixels of the source (3328 x 1248) from ORIGIN."""
import os
from collections import namedtuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from scene import REFS

# part: a name of the outlines; turn: degrees, clockwise, about `pivot`; move: then by so much; light: how much
# of its red, green and blue it keeps; tall: how much longer all is under the pivot's row, once turned (what a table hid or foreshortened).
LIT = (1.0, 1.0, 1.0)
Piece = namedtuple('Piece', 'part turn pivot move light tall', defaults=(0, (0, 0), (0, 0), LIT, 1.0))

SOURCE = 'conquest-art/advisor-terran-2026-12-24/advisor.png'
ORIGIN = (1629, 104)
PARTS = {
    'head': ((598, 452), (588, 425), (586, 395), (586, 365), (579, 325), (571, 290), (569, 255), (563, 215), (562, 175), (566, 138), (580, 100),
             (608, 68), (650, 44), (700, 33), (750, 32), (800, 41), (840, 62), (867, 96), (881, 130), (887, 178), (889, 212),
             (898, 226), (901, 250), (896, 287), (880, 315), (864, 325), (860, 365), (858, 412), (880, 430), (885, 460), (870, 520),
             (600, 520)),
    'trunk': ((597, 447), (560, 468), (468, 489), (462, 530), (468, 600), (480, 650), (470, 688), (490, 730), (520, 795), (546, 850), (556, 872),
              (620, 890), (700, 900), (780, 904), (860, 902), (930, 890), (980, 874), (988, 875), (1005, 835), (1030, 780), (1042, 745), (1036, 700), (1075, 620), (1092, 548), (1035, 522), (980, 498),
              (915, 468), (884, 440), (870, 425), (700, 495), (620, 480)),
    'pad_r': ((468, 492), (430, 465), (380, 461), (330, 474), (285, 505), (262, 540), (236, 575), (208, 602), (200, 640), (226, 648), (262, 640),
              (300, 645), (330, 650), (375, 615), (410, 585), (440, 580), (460, 560)),
    'arm_r': ((205, 640), (160, 690), (108, 740), (108, 756), (160, 775), (210, 800), (290, 815), (330, 825), (372, 795), (420, 735), (462, 690), (478, 655),
              (465, 610), (440, 570), (330, 600)),
    'fore_r': ((100, 778), (60, 795), (32, 840), (26, 880), (40, 920), (80, 945), (130, 950), (220, 985), (330, 1015), (450, 1032), (466, 1020),
               (445, 960), (460, 925), (500, 890), (440, 875), (330, 835), (290, 815), (210, 797), (140, 765)),
    'pad_l': ((1098, 552), (1115, 538), (1160, 532), (1210, 541), (1256, 572), (1280, 612), (1298, 650), (1312, 700), (1326, 742), (1322, 775), (1312, 768), (1300, 735),
              (1240, 725), (1180, 737), (1165, 715), (1140, 700), (1115, 670), (1118, 650), (1080, 630), (1064, 600)),
    'arm_l': ((1100, 640), (1060, 680), (1038, 720), (1050, 760), (1095, 840), (1140, 880), (1180, 908), (1250, 905), (1290, 880), (1360, 880), (1376, 893),
              (1370, 860), (1335, 795), (1318, 770), (1300, 700), (1200, 640)),
    'fore_l': ((1376, 905), (1405, 930), (1422, 980), (1415, 1040), (1395, 1075), (1350, 1090), (1290, 1078), (1160, 1090), (1010, 1086), (920, 1084), (912, 1000),
               (900, 935), (1010, 922), (1130, 908), (1262, 905), (1330, 885), (1370, 890)),
}


def longer(im, row, tall):
    """The picture with all under `row` stretched `tall` times, its foot lost."""
    w, h = im.size
    out = im.copy()
    out.paste(im.crop((0, row, w, row + round((h - row) / tall))).resize((w, h - row), Image.BICUBIC), (0, row))
    return out


def laid(source, origin, parts, pieces, k, at, W, H, change=None):
    """The `pieces`, the first lowest, on a W x H canvas, `k` canvas pixels to one of the source, the origin's
    place there `at`: their colours (H, W, 3) and how much they cover. `change`: a touch to the source's pixels."""
    src = Image.open(os.path.join(REFS, source)).convert('RGB')
    w, h = 1700, round((H - at[1]) / k) + 40
    src = src.crop((origin[0] - 120, origin[1] - 40, origin[0] - 120 + w, origin[1] - 40 + h))
    if change:
        src = Image.fromarray(change(np.asarray(src).copy(), 120, 40))
    sheet, on = Image.new('RGB', (w, h)), Image.new('L', (w, h))
    for p in pieces:
        m = Image.new('L', (w, h))
        ImageDraw.Draw(m).polygon([(x + 120, y + 40) for x, y in parts[p.part]], fill=255)
        m = m.filter(ImageFilter.MinFilter(5))
        im = Image.merge('RGB', [q.point(lambda v, f=f: round(v * f)) for q, f in zip(src.split(), p.light)])
        c = (p.pivot[0] + 120, p.pivot[1] + 40)
        if p.turn or p.move != (0, 0):
            im, m = (q.rotate(-p.turn, Image.BICUBIC, center=c, translate=p.move) for q in (im, m))
        if p.tall != 1:
            im, m = (longer(q, c[1], p.tall) for q in (im, m))
        # Its shade on what it lies over.
        shade = m.filter(ImageFilter.GaussianBlur(16)).point(lambda v: round(v * 0.55))
        sheet.paste((3, 5, 16), (0, 10), shade)
        sheet.paste(im, (0, 0), m)
        on.paste(255, (0, 0), m)
    size = round(w * k), round(h * k)
    a = np.dstack([np.asarray(sheet) * (np.asarray(on)[..., None] / 255.0), np.asarray(on)]).astype(np.float32)
    small = np.dstack([np.asarray(Image.fromarray(a[..., c], 'F').resize(size, Image.LANCZOS)) for c in range(4)])
    cover = np.clip(small[..., 3] / 255, 0, 1)
    rgb = np.clip(small[..., :3] / np.maximum(small[..., 3:], 1), 0, 1)
    sharp = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(0.8, 70, 1))) / 255.0
    out, m = np.zeros((H, W, 3)), np.zeros((H, W))
    x0, y0 = round(at[0] - 120 * k), round(at[1] - 40 * k)
    r0, r1 = max(0, y0), min(H, y0 + size[1])
    out[r0:r1, x0:x0 + size[0]] = sharp[r0 - y0:r1 - y0]
    m[r0:r1, x0:x0 + size[0]] = cover[r0 - y0:r1 - y0]
    return out, m
