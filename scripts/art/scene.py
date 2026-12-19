"""The canvas of the game modes' pictures (modes.py): 240 x 135 pixels, plain hex colours.

Characters are traced from cut-out captures of the game's own models in action, kept outside the
repo in ~/dev/tiny-fps-refs/ (or $ART_REFS): each kind of colour (armour, skin, steel...) takes a
ramp chosen by hand, then the figure gets its outline and the light of the scene on its edges.
"""
import os
from contextlib import contextmanager

from PIL import Image, ImageDraw

W, H = 240, 135
# The masks below cover MW x MH: room for the widest canvas (the conquest's 480 x 180 story pictures).
MW, MH = 480, 180
REFS = os.environ.get('ART_REFS', os.path.expanduser('~/dev/tiny-fps-refs'))
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
SIDES = ((1, 0), (-1, 0), (0, 1), (0, -1))


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


@contextmanager
def masks(w, h):
    """Masks over w x h inside the block (a picture bigger than MW x MH, the conquest's 960 x 360
    pilot, review 2026-12-19), MW x MH again after: the masks clip at the canvas they cover, and
    the pictures drawn at 480 x 180 rely on that clipping at their edges."""
    global MW, MH
    was = MW, MH
    MW, MH = w, h
    try:
        yield
    finally:
        MW, MH = was


def mask(draw):
    """A mask (a set of pixels) of what draw(d) paints in 1 on a PIL drawing."""
    im = Image.new('L', (MW, MH), 0)
    draw(ImageDraw.Draw(im))
    a, at = im.load(), im.getbbox()
    if not at:
        return set()
    x0, y0, x1, y1 = at
    return {(x, y) for y in range(y0, y1) for x in range(x0, x1) if a[x, y]}


def poly(*pts):
    return mask(lambda d: d.polygon(pts, fill=1))


def ell(x0, y0, x1, y1):
    return mask(lambda d: d.ellipse((x0, y0, x1, y1), fill=1))


def stroke(pts, w=1):
    return mask(lambda d: d.line(pts, fill=1, width=w))


def box(x0, y0, x1, y1):
    return {(x, y) for y in range(max(0, y0), min(MH, y1 + 1)) for x in range(max(0, x0), min(MW, x1 + 1))}


class Scene:
    """A canvas, W x H by default. The masks above cover MW x MH, so a canvas is at most that big."""
    def __init__(self, w=W, h=H):
        self.w, self.h = w, h
        self.im = Image.new('RGB', (w, h))
        self.a = self.im.load()

    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[x, y] = rgb(c)

    def fill(self, m, c):
        for x, y in m:
            self.px(x, y, c)

    def pxs(self, pts, c):
        for x, y in pts:
            self.px(x, y, c)

    def line(self, pts, c, w=1):
        self.fill(stroke(pts, w), c)

    def tone(self, m, ramp, f, dither=0.0):
        """Mask m along `ramp`: f(x, y) in 0..1 picks the step, an ordered pattern blurs `dither` of one."""
        n = len(ramp)
        for x, y in m:
            v = max(0.0, min(0.9999, f(x, y))) * n
            if dither:
                v += (BAYER[y & 3][x & 3] / 16 - 0.47) * dither
            self.px(x, y, ramp[max(0, min(n - 1, int(v)))])

    def grad(self, m, ramp, a, b, dither=0.0):
        (ax, ay), (bx, by) = a, b
        q = (bx - ax) ** 2 + (by - ay) ** 2
        self.tone(m, ramp, lambda x, y: ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / q, dither)

    def glow(self, cx, cy, r, c, share=0.8, only=None, flat=1.0):
        """Light of colour c round a point, thinning out to r, in an ordered pattern over what is there."""
        for y in range(int(cy - r * flat), int(cy + r * flat) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                d = ((x - cx) ** 2 + ((y - cy) / flat) ** 2) ** 0.5 / r
                if d < 1 and (1 - d) * share > BAYER[y & 3][x & 3] / 16 and (only is None or (x, y) in only):
                    self.px(x, y, c)

    def rows(self, x, y, art, keys):
        for j, row in enumerate(art.strip('\n').split('\n')):
            for i, ch in enumerate(row):
                if ch in keys:
                    self.px(x + i, y + j, keys[ch])

    def figure(self, ref, x, y, h, kinds, flip=False, o='#07060a', rim=None, side=(1, 0), crop=None, clip=None, over=False, stable=False):
        """The capture `ref` h pixels high, its top left corner at (x, y). `kinds` is a list of
        (test(r, g, b, u, v), ramp, lo, hi): the first whose test passes paints the pixel along its
        ramp, light lo to hi; u and v are its place in the figure, 0 to 1. `rim` lights the edges
        facing `side` but the feet's; `over` hangs it upside down. `stable` breaks the ties of the
        stray pixels' cleaning in a fixed order: without it they follow the run's string hashing,
        so a picture can change between runs (kept for the pictures made before). Returns the figure's mask."""
        src = Image.open(os.path.join(REFS, ref + '.png'))
        if crop:
            src = src.crop(crop)
        w = round(src.width * h / src.height)
        # Premultiplied (RGBa), so the sky behind does not bleed into the edges.
        s = src.convert('RGBa').resize((w, h), Image.BOX).convert('RGBA').load()
        ink = {}
        for j in range(h):
            for i in range(w):
                r, g, b, a = s[i, j]
                if a > 127:
                    for test, ramp, lo, hi in kinds:
                        if test(r, g, b, i / w, j / h):
                            v = ((0.3 * r + 0.59 * g + 0.11 * b) / 255 - lo) / (hi - lo)
                            ink[(i, j)] = ramp[int(max(0.0, min(0.9999, v)) * len(ramp))]
                            break
        # Stray single pixels join their neighbours: flat clusters, no noise.
        for _ in range(2):
            was = dict(ink)
            for (i, j), c in was.items():
                near = [was.get((i + dx, j + dy)) for dx, dy in SIDES]
                if c not in near:
                    seen = set(near)
                    if stable:
                        seen = sorted(seen, key=lambda c: (c is None, c or ''))
                    best = max(seen, key=near.count)
                    if best and near.count(best) > 1:
                        ink[(i, j)] = best
        at = {(x + (w - 1 - i if flip else i), y + (h - 1 - j if over else j)): c for (i, j), c in ink.items()}
        if clip is not None:
            at = {q: c for q, c in at.items() if q in clip}
        for (i, j) in at:
            for dx, dy in SIDES:
                q = (i + dx, j + dy)
                if o and q not in at and (clip is None or q in clip):
                    self.px(*q, o)
        for q, c in at.items():
            self.px(*q, c)
        if rim:
            for (i, j) in at:
                if (i + side[0], j + side[1]) not in at and j < y + h * 0.7:
                    self.px(i, j, rim)
        return set(at)


# The characters a picture's pixel is written with in the game's data (demo/mode-art.ts,
# demo/conquest/story-art.ts): printable, no quote, no backslash.
KEYS = ''.join(chr(c) for c in range(35, 127) if chr(c) not in "'\\")


def coded(im):
    """A picture as its palette and a character a pixel, its rarest colours merged into their nearest past KEYS' length."""
    seen = sorted(im.getcolors(im.width * im.height), reverse=True)
    kept = [c for _, c in seen[:len(KEYS)]]
    near = {c: min(range(len(kept)), key=lambda k: sum((a - b) ** 2 for a, b in zip(c, kept[k]))) for _, c in seen}
    a = im.load()
    return ''.join('%02x%02x%02x' % c for c in kept), ''.join(KEYS[near[a[x, y]]] for y in range(im.height) for x in range(im.width))
