"""The Dictator's face in game_scene.py, drawn again at the picture's own grain over the user's (given.intro_krigare,
enlarged by game_king.bust): the same outline, the same places for the brow, eyes, nose, moustache and mouth, but
lines one pixel thin where the enlarged ones were blots (the review of 2026-12-28: "coarser than the rest",
"bring it back to the user's proportions", "still serene").

He is serene and kind to look at: heavy lids at rest, pale irises fixed on us, a trace of a smile. What is wrong
with him: nothing in the eyes smiles, and each pupil holds a pinprick of the teleporter's gold."""
import numpy as np
from PIL import Image, ImageDraw

from .realism import blur, grid, hexf

SKIN = ('#3a1c12', '#7c4a30', '#b87c50', '#dca676', '#f6d8ae')
SILVER = ('#4e4a5e', '#8c8a9e', '#bcbccc', '#e4e6f0', '#fbfcff')
IRIS = '#8098a6'  # exact in the palette, or the planet's cyan takes it
FINE = 8  # samples a pixel, a side, of a drawn line

# Lines of the right half (at our right) from the middle of his head and its crown, pixels: points, width, colour, strength.
DARK, WARM, LIT = '#4a2416', '#8a5234', '#fbe0b8'
WRINKLES = (
    (((0, 26), (7, 25.4), (14, 26.4), (20, 28.6)), 1.0, WARM, 0.75), (((0, 27.4), (7, 26.8), (14, 27.8), (19, 29.8)), 0.8, LIT, 0.55),
    (((0, 31.5), (6, 30.4), (13, 30.8), (21, 34)), 1.0, WARM, 0.8), (((1, 32.8), (6, 31.8), (13, 32.2), (20, 35)), 0.8, LIT, 0.5),
    (((2, 20.6), (8, 20.2), (14, 21.6)), 0.8, WARM, 0.4),
    (((3, 36), (3.6, 39), (3, 42)), 0.9, WARM, 0.8),  # between the brows
    (((23.5, 46), (27, 43.6)), 0.8, WARM, 0.8), (((24, 48.2), (28.5, 48)), 0.8, WARM, 0.8), (((23.5, 50.4), (27.4, 53)), 0.8, WARM, 0.75),
    (((5.5, 53.4), (10, 56.6), (15, 57), (20.5, 54)), 1.0, WARM, 0.85), (((7, 55), (11, 58.4), (16, 58.6), (21, 56)), 0.8, LIT, 0.5),  # the bag
    (((8, 59.5), (13, 62.5), (19, 62)), 0.8, WARM, 0.4),
    (((6.5, 62), (10, 66), (14.5, 70.5)), 1.1, WARM, 0.9), (((8, 61.6), (12, 65.6), (16, 69.5)), 0.9, LIT, 0.5),  # nose to mouth
    (((27, 55), (24, 61), (20.5, 67)), 1.0, WARM, 0.55),  # the hollow of the cheek
    (((24, 58), (20, 60.4), (16, 60)), 1.4, LIT, 0.35),  # the cheekbone's light
    (((3.4, 45), (3.8, 53), (4.6, 60)), 1.4, WARM, 0.6),  # the nose's side
    (((5.4, 61.5), (7, 64.4), (5.8, 67.4)), 1.0, WARM, 0.9), (((2.2, 67.6), (4.6, 67)), 1.3, DARK, 0.95),  # wing, nostril
)
LID, CREASE = ((4.6, 49.4), (7.6, 47.6), (12.2, 46.7), (17, 47.3), (22, 50.2)), ((5.6, 45), (9.6, 42.4), (14.4, 41.8), (19.4, 43.6), (24, 48.6))
UNDER = ((5.2, 50), (8.4, 51.9), (13, 52.6), (17.6, 52.1), (21.8, 50.4))


def curve(points, n=10):
    """The points joined by a smooth line (Catmull-Rom)."""
    p = [points[0], *points, points[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.arange(n) / n:
            out.append(tuple(0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t
                                    + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3) for i in (0, 1)))
    return [*out, tuple(points[-1])]


class Pen:
    """Draws on the canvas in pixels from his head's middle and crown, both halves alike, smoothed."""
    def __init__(self, c, cx, top):
        self.c, self.cx, self.top = c, cx, top

    def mark(self, draw, colour, k=1.0, sides=(1, -1)):
        x0, y0 = self.cx - 40, self.top - 4
        for s in sides:
            im = Image.new('L', (81 * FINE, 110 * FINE))
            draw(ImageDraw.Draw(im), lambda q, s=s: ((q[0] * s + 40.5) * FINE, (q[1] + 4.5) * FINE))
            a = np.asarray(im.resize((81, 110), Image.BOX))[..., None] / 255.0 * k
            box = self.c[y0:y0 + 110, x0:x0 + 81]
            a = a[max(0, -y0):]
            box[:] = box * (1 - a) + hexf(colour) * a

    def line(self, points, width, colour, k=1.0, sides=(1, -1)):
        self.mark(lambda d, at: d.line([at(q) for q in curve(points)], fill=255, width=round(width * FINE), joint='curve'), colour, k, sides)

    def fill(self, points, colour, k=1.0, sides=(1, -1)):
        self.mark(lambda d, at: d.polygon([at(q) for q in points], fill=255), colour, k, sides)

    def dot(self, u, v, r, colour, k=1.0, sides=(1, -1)):
        def draw(d, at):
            x, y = at((u, v))
            d.ellipse((x - r * FINE, y - r * FINE, x + r * FINE, y + r * FINE), fill=255)
        self.mark(draw, colour, k, sides)


def ramp(s, cols):
    cs = np.array([hexf(c) for c in cols])
    s = np.clip(s, 0, 1) * (len(cols) - 1)
    i = np.clip(s.astype(int), 0, len(cols) - 2)
    f = (s - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def flesh(c, m, u, v):
    """The skin smoothed of its blots: the user's own broad light on it, on one ramp, over the form of a skull."""
    rgb = c.copy()
    skin = m & (v < 86) & (np.abs(u) < 33) & (rgb[..., 0] > rgb[..., 2] * 1.25)
    skin |= m & (np.abs(u) < 25) & (v > 6) & (v < 66)
    # Ears apart: they keep the user's drawing.
    skin &= np.abs(u) < np.interp(v, (0, 20, 40, 64, 70, 90), (33, 33, 31.5, 28, 12, 9))
    luma = rgb @ [0.3, 0.59, 0.11]
    w = blur(skin.astype(float), 2).clip(1e-3)
    broad = blur(np.where(skin, luma, 0), 2) / w
    near = blur(np.where(skin, luma, 0), 1) / blur(skin.astype(float), 1).clip(1e-3)
    # His own furrows stay, softened; his old eyes and mouth go.
    keep = np.ones(u.shape)
    for s in (-1, 1):
        keep *= 1 - np.exp(-(((u - s * 13) / 11) ** 4 + ((v - 48) / 8.5) ** 4))
    form0 = (near - broad) * 1.5 * keep
    # The skull: lit from the upper left, sunken at the temples and under the brow.
    form = 0.60 - 0.0075 * (u + 8) - 0.0000105 * np.abs(u) ** 3 * 1.6 + 0.27 * np.exp(-(((u + 7) / 13) ** 2 + ((v - 13) / 8) ** 2))
    for s in (-1, 1):
        form -= 0.20 * np.exp(-(((u - s * 12.5) / 9.5) ** 2 + ((v - 44) / 5) ** 2))  # the socket
        form -= 0.12 * np.exp(-(((u - s * 28) / 4) ** 2 + ((v - 40) / 9) ** 2))
        form -= 0.14 * np.exp(-(((u - s * 21) / 7) ** 2 + ((v - 67) / 7) ** 2))
        form += 0.13 * np.exp(-(((u - s * 17) / 7) ** 2 + ((v - 59.5) / 3.6) ** 2))
        form += 0.08 * np.exp(-(((u - s * 13) / 9) ** 2 + ((v - 37) / 2.4) ** 2))
    form += 0.24 * np.exp(-((u + 0.8) / 2.3) ** 2) * ((v > 41) & (v < 69)) - 0.09 * np.exp(-((u - 4.5) / 2) ** 2) * ((v > 46) & (v < 66))
    form += 0.1 * np.exp(-((u ** 2 + (v - 65) ** 2) / 7))
    rng = np.random.default_rng(3)
    grain = rng.random(u.shape) - 0.5
    lum = 0.66 * form + 0.36 * broad + form0 + 0.05 * grain - 0.02
    k = blur(skin.astype(float), 1)[..., None] * skin[..., None]
    c[:] = c * (1 - k) + ramp(lum, SKIN) * k
    # The gold of the arena on his crown, as the user lit it.
    crown = m & (v < 40) & ~(np.roll(m, 1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    c[crown] = hexf('#ffe6b0')
    return skin


def silver(c, m, u, v):
    """His beard in single hairs, a pixel each, over the user's own locks: gathered to its point."""
    grey = np.abs(c[..., 0] - c[..., 2]) < 0.16
    beard = m & (v > 63) & (v < 180) & grey & (np.abs(u) < np.interp(v, (60, 105, 180), (34, 31, 5))) & (c.mean(-1) > 0.2)
    beard = blur(beard.astype(float), 1) > 0.5
    half = np.interp(v, (60, 105, 135, 160, 178), (33, 30, 21, 11, 2))
    q = u / half
    rng = np.random.default_rng(9)
    n = 58
    i = (q + 1.02) / 2.04 * n + 0.8 * np.sin(v / 17 + q * 5) + 0.4 * np.sin(v / 7.3 + q * 11)
    tone = rng.random(n + 8)[np.clip(i.astype(int), -4, n + 3) + 4]
    luma = c @ [0.3, 0.59, 0.11]
    lock = blur(np.where(beard, luma, 0), 3) / blur(beard.astype(float), 3).clip(1e-3)
    lock = 0.62 + 1.5 * (luma - lock) + 0.6 * (lock - 0.72)
    fall = 0.07 * np.sin(v / 9 + 9 * tone)
    lum = np.clip(0.02 + 0.92 * lock + 0.42 * (tone - 0.45) + fall - 0.1 * np.clip(u / 30, -0.4, 1), 0, 1)
    c[beard] = ramp(lum, SILVER)[beard]
    return beard


def gaze(c, m, cx, top):
    """His face on the canvas, his head's middle at `cx`, its crown at `top`; `m`: where the user's man is."""
    y, x = grid(*m.shape)
    u, v = x - cx, y - top
    silver(c, m, u, v)
    flesh(c, m, u, v)
    pen = Pen(c, cx, top)
    for points, width, colour, k in WRINKLES:
        pen.line(points, width, colour, k)
    # The eyes: white in the lid's shade, a pale iris on us, the lid heavy over its top.
    pen.fill(curve(LID)[:-1] + curve(UNDER)[::-1], '#cfc8c4')
    pen.line(((6.5, 48.4), (12, 46.4), (19.5, 48.2)), 1.6, '#8c8690', 0.8)
    pen.dot(12.8, 48.6, 3.5, '#24424e')
    pen.dot(12.8, 48.7, 2.7, IRIS)
    pen.dot(12.8, 49.8, 1.6, '#b4c2c8', 0.6)
    pen.dot(12.8, 48.4, 1.35, '#08080e')
    pen.fill(curve(LID) + curve(CREASE)[::-1], '#b0764c')  # the lid, down over a third of the iris
    pen.line(((8, 45.4), (13, 44.2), (19, 45.4)), 1.0, '#d8a274', 0.8)
    pen.line(LID, 1.3, '#2a1410')
    pen.line(CREASE, 1.0, WARM, 0.9)
    pen.line(((7, 41.4), (12, 40.2), (18, 41.2)), 1.2, LIT, 0.35)
    pen.line(UNDER, 0.9, '#7a4030', 0.8)
    pen.dot(4.9, 49.6, 0.8, '#b06a58')
    for u0 in (11.6, -13.8):  # the light in each eye from our left, the gold in each pupil
        pen.dot(u0, 48.0, 0.6, '#ffffff', 1, (1,))
    for u0 in (13.3, -12.4):
        pen.dot(u0, 49.0, 0.5, '#ffc85a', 1, (1,))
    # The brows: silver hairs, level, their ends hanging.
    for k in range(15):
        a = 4.4 + k * 1.3
        b = 41.4 - 1.9 * np.sin((a - 4) / 20 * np.pi) + 0.11 * max(0, a - 15) ** 1.5
        pen.line(((a, b + 1.3), (a + 1.2, b - 0.3), (a + 3.0, b - 0.2 + 0.05 * k)), 1.0, SILVER[2 + k % 3], 0.95)
    # The mouth, at rest, its corners a little up in the moustache.
    pen.fill(((-4, 79), (4, 79), (8, 83), (6, 90.4), (-6, 90.4), (-8, 83)), '#9a5e40', 0.9, (1,))
    pen.fill(((0, 83.6), (2.6, 82.8), (5.6, 84), (7.6, 85), (0, 86)), '#9a5a48')
    pen.fill(((0, 86), (7.4, 85.2), (4.8, 87.8), (0, 88.6)), '#c08468')
    pen.line(((0, 86), (3.4, 85.8), (6.2, 85.2), (8.6, 83.8)), 0.95, '#3a1812')
    pen.line(((0, 87.7), (2.8, 87.4)), 0.8, '#e6b090', 0.7)
    pen.line(((0, 90), (4, 89.4)), 1.0, '#5e3222', 0.7)
    # The moustache: two locks parted under the nose, swept out and down into the beard.
    for k in range(9):
        a = k / 8
        tip = (15.4 + 5.6 * a, 88.4 - 13.9 * a)
        way = ((1.3 + 1.2 * a, 77 - 6 * a), (7 + 3 * a, 77.6 - 7.8 * a), (12 + 4.5 * a, 81.6 - 10.4 * a), tip)
        pen.line(way, 1.8, SILVER[(1, 3, 4, 3, 2, 4, 3, 4, 3)[k]], 0.95)
    pen.line(((2.0, 78.4), (6.6, 79.6), (11, 83.6), (14, 89)), 1.1, '#5c4a52', 0.85)
    pen.line(((3, 69.8), (10, 68.6), (17, 71), (21.6, 75.4)), 0.8, '#5c4a52', 0.45)
