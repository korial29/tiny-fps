"""The user's Terran advisor (given.advisor_terran, 2026-12-24) lends welcome-terran his head: its outline in the
pixels of the source (3328 x 1248) from ORIGIN, and `laid`, which brings a cut down to the canvas once."""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from scene import REFS

SOURCE = 'conquest-art/advisor-terran-2026-12-24/advisor.png'
ORIGIN = (1629, 104)
# His head and his rolled collar, whole.
HEAD = ((596, 446), (588, 425), (586, 395), (586, 365), (579, 325), (571, 290), (569, 255), (563, 215), (562, 175), (566, 138), (580, 100),
        (608, 68), (650, 44), (700, 33), (750, 32), (800, 41), (840, 62), (867, 96), (881, 130), (887, 178), (889, 212),
        (898, 226), (901, 250), (896, 287), (880, 315), (864, 325), (860, 365), (858, 412), (880, 430), (886, 455), (882, 500),
        (888, 575), (860, 582), (800, 600), (755, 604), (700, 594), (650, 566), (610, 548), (590, 500), (582, 462))


def laid(source, origin, outline, k, at, W, H, change=None):
    """What `outline` holds of the source on a W x H canvas, `k` canvas pixels to one of the source, the origin's
    place there `at`: its colours (H, W, 3) and how much it covers. `change`: a touch to the source's pixels."""
    src = Image.open(os.path.join(REFS, source)).convert('RGB')
    xs, ys = zip(*outline)
    # The cut's box, on whole canvas pixels.
    x0, y0 = (math.floor(at[i] + min(v) * k) - 2 for i, v in enumerate((xs, ys)))
    x1, y1 = (math.ceil(at[i] + max(v) * k) + 2 for i, v in enumerate((xs, ys)))
    box = [(q - at[i % 2]) / k for i, q in enumerate((x0, y0, x1, y1))]
    a = np.asarray(src).copy()
    if change:
        a = change(a, *origin)
    m = Image.new('L', src.size)
    ImageDraw.Draw(m).polygon([(x + origin[0], y + origin[1]) for x, y in outline], fill=255)
    m = np.asarray(m.filter(ImageFilter.MinFilter(5))).astype(np.float32)
    a = np.dstack([a * (m[..., None] / 255), m]).astype(np.float32)
    box = [v + origin[i % 2] for i, v in enumerate(box)]
    small = np.dstack([np.asarray(Image.fromarray(a[..., c], 'F').resize((x1 - x0, y1 - y0), Image.LANCZOS, box=box)) for c in range(4)])
    rgb = np.clip(small[..., :3] / np.maximum(small[..., 3:], 1), 0, 1)
    out, cover = np.zeros((H, W, 3)), np.zeros((H, W))
    out[y0:y1, x0:x1] = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(0.8, 70, 1))) / 255.0
    cover[y0:y1, x0:x1] = np.clip(small[..., 3] / 255, 0, 1)
    return out, cover
