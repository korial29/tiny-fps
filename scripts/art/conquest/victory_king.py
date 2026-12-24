"""The Dictator on his knees, the same in the three victories: the user liked the Krigare picture's best
("je trouve ce dictateur le plus réussi", 2026-12-24), so he is cut out of it, whole, and laid over the
faceless one of the other two before their palette is cut."""
import os

import numpy as np
from PIL import Image, ImageDraw

from scene import REFS

from .given import SIZE

W, H = SIZE
SOURCE = 'conquest-art/victory-krigare-2026-12-24/victory.png'
# His outline there, clockwise from his brow: his collar, his epaulette, his cape on the ground, his knees.
OUTLINE = ((452, 213), (456, 210), (464, 209), (474, 210), (476, 208), (488, 208), (497, 213), (498, 221), (492, 229),
           (486, 234), (486, 239), (491, 239), (498, 235), (512, 235), (517, 240), (519, 246), (520, 260), (521, 272),
           (526, 284), (530, 296), (533, 306), (537, 314), (543, 320), (552, 323), (560, 328), (570, 332), (570, 336),
           (562, 339), (553, 340), (551, 342), (538, 342), (531, 338), (526, 338), (522, 342), (515, 344), (510, 352),
           (500, 356), (490, 354), (484, 348), (481, 341), (474, 339), (466, 344), (456, 348), (444, 348), (438, 342),
           (437, 332), (441, 326), (441, 285), (443, 275), (446, 267), (449, 260), (440, 259), (440, 243), (445, 240),
           (447, 237), (441, 233), (441, 229), (446, 223), (450, 220))
# The one he replaces, in both of the others: a box round him and a hand's outline, his cape's end included.
OLD = ((464, 185), (481, 185), (488, 194), (490, 203), (499, 204), (505, 210), (505, 222), (509, 230), (513, 246), (516, 256),
       (524, 258), (531, 264), (536, 271), (533, 275), (508, 275), (500, 281), (486, 282), (478, 276), (470, 276), (458, 277),
       (457, 263), (459, 240), (457, 224), (456, 218), (450, 213), (450, 203), (454, 196), (458, 190))
SCALE, KNEES = 0.68, (482, 281)  # as tall as the men round him allow; where the middle of his knees rests
WAIST = 235  # the row he breathes above there, his belt under it


def poly(points):
    """The pixels a polygon holds, its line too."""
    im = Image.new('1', SIZE)
    ImageDraw.Draw(im).polygon(points, fill=1, outline=1)
    return np.asarray(im).copy()


def placed():
    """Him at his place in the other two: his colours (H, W, 3) and his mask."""
    src = Image.open(os.path.join(REFS, SOURCE)).convert('RGB')
    k = src.width / W  # cut at the source's own size, brought down once
    cut = Image.new('L', src.size)
    ImageDraw.Draw(cut).polygon([(x * k, y * k) for x, y in OUTLINE], fill=255)
    a = np.dstack([np.asarray(src) * (np.asarray(cut)[..., None] / 255.0), np.asarray(cut)]).astype(np.float32)
    x0, y0, x1, y1 = 430, 204, 578, 360
    size = round((x1 - x0) * SCALE), round((y1 - y0) * SCALE)
    small = np.dstack([np.asarray(Image.fromarray(a[..., c], 'F').resize(size, Image.LANCZOS, box=(x0 * k, y0 * k, x1 * k, y1 * k)))
                       for c in range(4)])
    left, top = round(KNEES[0] - (480 - x0) * SCALE), round(KNEES[1] - (356 - y0) * SCALE)
    out, m = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool)
    own = small[..., 3] > 127
    rgb = np.clip(small[..., :3] / np.maximum(small[..., 3:], 1) * 255, 0, 255)
    out[top:top + size[1], left:left + size[0]][own] = rgb[own]
    m[top:top + size[1], left:left + size[0]] = own
    return out, m


def breast():
    """His pixels above his waist, at that place."""
    m = placed()[1]
    m[WAIST:] = False
    return m


def replaced(a):
    """The picture `a` with him in place of the old one, whose last pixels take the floor and the steps beside
    them, along their row: all there runs level."""
    out, old = a.copy(), poly(OLD)
    for y in np.nonzero(old.any(1))[0]:
        xs, free = np.nonzero(old[y])[0], np.nonzero(~old[y])[0]
        out[y, xs] = a[y, free[np.abs(free[:, None] - xs).argmin(0)]]
    him, m = placed()
    out[m] = him[m]
    return out
