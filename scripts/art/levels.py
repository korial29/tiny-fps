"""The conquest's difficulty screen: four levels stacked, each in a lettering of its own, in the spirit
of DOOM's skill menu (the user, 2026-12-21), and the skull that points at one of them.

Every letter is drawn here, from strokes and outlines made for its line: no font, no glyph traced.
From easy to brutal: round and wobbly, leaning and fast, chipped slabs that drip, spiked and on fire.

Usage: python levels.py draws ~/dev/tiny-fps-refs/title-art/levels.png (over the dimmed backdrop, at
2x then 1x); python levels.py --export writes demo/conquest/level-art.ts (the venv of
~/dev/tiny-fps-refs)."""
import gzip
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw

from scene import KEYS

W, H, SKULL = 320, 40, 24
S = 8  # the letters are cut out this many times larger, then thresholded to whole pixels
REFS = os.path.expanduser('~/dev/tiny-fps-refs/title-art')
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47


def rgb(h):
    return np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)])


class Cut:
    """A mask drawn S times larger."""

    def __init__(self):
        self.im = Image.new('L', (W * S, H * S))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, pts, fill=255):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=fill)

    def round(self, pts, r):
        """A round brush along a line."""
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(1, int(math.hypot(bx - ax, by - ay) * 3))
            for k in range(n + 1):
                x, y = ax + (bx - ax) * k / n, ay + (by - ay) * k / n
                self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=255)

    def nib(self, pts, nx, ny):
        """A broad pen held aslant along a line: thick stems, thin joins."""
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(1, int(math.hypot(bx - ax, by - ay) * 3))
            for k in range(n + 1):
                x, y = ax + (bx - ax) * k / n, ay + (by - ay) * k / n
                self.poly([(x - nx, y + ny - 0.8), (x + nx, y - ny - 0.8), (x + nx, y - ny + 0.8), (x - nx, y + ny + 0.8)])

    def mask(self):
        return np.array(self.im.resize((W, H), Image.Resampling.BOX)) > 118


def shift(m, dx, dy):
    """The mask moved, nothing wrapping round."""
    o = np.zeros_like(m)
    h, w = m.shape
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    return o


def grow(m, r=1):
    for _ in range(r):
        m = m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)
    return m


def ramp(c, m, colours, t):
    """Fill the mask along a ramp, t from 0 to 1, a light dither between two steps."""
    y, x = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    k = np.clip(np.round(t * (len(colours) - 1) + B4[y & 3, x & 3] * 0.7), 0, len(colours) - 1).astype(int)
    c[m, :3] = np.array([rgb(h) for h in colours])[k][m]
    c[m, 3] = 255


def flat(c, m, colour):
    c[m, :3] = rgb(colour)
    c[m, 3] = 255


def edges(m):
    """The pixels lit from above, and those in shade underneath."""
    return m & ~shift(m, 0, 1), m & ~shift(m, 0, -1)


def canvas():
    return np.zeros((H, W, 4), np.uint8), np.mgrid[0:H, 0:W].astype(float)


def arc(cx, cy, rx, ry, a, b, n=18):
    return [(cx + rx * math.cos(math.radians(a + (b - a) * k / n)), cy + ry * math.sin(math.radians(a + (b - a) * k / n))) for k in range(n + 1)]


# 1. Round: a fat felt pen, centre lines in a 13 x 19 box.
ROUND = {
    'R': (12, [[(0, 19), (0, 0), (6, 0)] + arc(6.5, 5, 5, 5, -90, 90) + [(1, 10)], [(6, 10), (12, 19)]]),
    'O': (15, [arc(7.5, 9.5, 7.5, 9.5, 0, 360, 40)]),
    'F': (10.5, [[(10.5, 0), (0, 0), (0, 19)], [(0, 9.5), (8, 9.5)]]),
    'T': (13, [[(0, 0), (13, 0)], [(6.5, 0), (6.5, 19)]]),
    'P': (11.5, [[(0, 19), (0, 0), (6, 0)] + arc(6, 5.7, 5.5, 5.7, -90, 90) + [(1, 11.4)]]),
    'U': (13, [[(0, 0), (0, 12)] + arc(6.5, 12.5, 6.5, 6.5, 180, 0) + [(13, 0)]]),
    'I': (0, [[(0, 0), (0, 19)]]),
    'S': (11, [arc(5.7, 4.9, 5.2, 4.9, -25, -270) + arc(5.5, 14.4, 5.5, 4.6, -90, 155)]),
}


def tourist():
    c, (Y, X) = canvas()
    cut, x = Cut(), 6.0
    tilt = [-7, 5, -4, 6, -5, 4, -6, 0, 6, -5, 4, -5, 5, -4, 7]
    hop = [0, 1.5, -1, 0.5, -1, 1.5, -0.5, 0, -0.5, 1, -1, 1, -0.5, 1, -0.5]
    for ch, a, up in zip('ROOFTOP TOURIST', tilt, hop):
        if ch == ' ':
            x += 6
            continue
        w, lines = ROUND[ch]
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        for line in lines:
            cut.round([(x + w / 2 + (px - w / 2) * ca - (py - 9.5) * sa, 20 + up + (px - w / 2) * sa + (py - 9.5) * ca) for px, py in line], 3.1)
        x += w + 9.9
    m = cut.mask()
    flat(c, grow(m, 2) | shift(grow(m, 1), 0, 2), '#0c1838')
    flat(c, shift(m, 0, 1), '#1c4c9c')
    ramp(c, m, ['#ffffff', '#e4f6ff', '#b8e6ff', '#84d0ff', '#54b4f8', '#3898ec'], (Y - 9) / 23)
    top, low = edges(m)
    flat(c, low, '#2874cc')
    # A wet gleam along the upper left of each stroke, a pixel inside it.
    gleam = shift(top, 0, 2) & m & ~shift(m, 2, 0)
    flat(c, gleam, '#ffffff')
    return c


# 2. Fast: outlines in a 24 x 25 box, corners cut, everything leaning.
FAST = {
    'R': ([(0, 0), (20, 0), (24, 4), (24, 13), (20, 16.5), (25, 25), (16.5, 25), (12.5, 17), (8, 17), (8, 25), (0, 25)], [(8, 6), (16, 6), (16, 11.5), (8, 11.5)]),
    'U': ([(0, 0), (8, 0), (8, 18.5), (16, 18.5), (16, 0), (24, 0), (24, 20), (19, 25), (5, 25), (0, 20)], None),
    'N': ([(0, 0), (8, 0), (16, 13), (16, 0), (24, 0), (24, 25), (16.5, 25), (8, 11.5), (8, 25), (0, 25)], None),
    'A': ([(5, 0), (19, 0), (24, 5), (24, 25), (16, 25), (16, 19), (8, 19), (8, 25), (0, 25), (0, 5)], [(8, 6), (16, 6), (16, 13), (8, 13)]),
    'D': ([(0, 0), (19, 0), (24, 5), (24, 20), (19, 25), (0, 25)], [(8, 6.5), (16, 6.5), (16, 18.5), (8, 18.5)]),
    'G': ([(5, 0), (24, 0), (22, 6.5), (8, 6.5), (8, 18.5), (16, 18.5), (16, 15.5), (12, 15.5), (12, 10.5), (24, 10.5), (24, 25), (5, 25), (0, 20), (0, 5)], None),
}
LEAN = 0.34


def gun():
    c, (Y, X) = canvas()
    cut, x = Cut(), 17.0
    at = lambda x, pts: [(x + px + (25 - py) * LEAN, 7.5 + py) for px, py in pts]
    for ch in 'RUN AND GUN':
        if ch == ' ':
            x += 12
            continue
        out, hole = FAST[ch]
        cut.poly(at(x, out))
        if hole:
            cut.poly(at(x, hole), 0)
        # Speed notches: two slits the wind cuts in from behind.
        for y, far in ((9, 4.5), (15.5, 3)):
            cut.poly(at(x, [(-1, y), (far, y), (far - 1, y + 1.3), (-1, y + 1.3)]), 0)
        x += 27.2
    # And the streaks the line leaves behind it.
    for y, a, b in ((4, -8, -2.5), (11, -14, -2.5), (18, -10, -2.5), (22.5, -5, -2.5)):
        cut.poly(at(17, [(a, y + 1.1), (b, y), (b, y + 2.2)]))
    m = cut.mask()
    flat(c, grow(m, 1) | shift(grow(m, 1), 1, 1) | shift(grow(m, 1), 1, 2), '#2a0a08')
    ramp(c, m, ['#ffe0a0', '#ffc060', '#ffa038', '#ff8420', '#f06a14', '#d4500e'], (Y - 8) / 23)
    # A hard horizon across the metal, then the edges.
    flat(c, m & (np.abs(Y - 20) < 0.6), '#ffd890')
    top, low = edges(m)
    flat(c, low, '#a83408')
    flat(c, top, '#fff0cc')
    return c


# 3. Slabs: outlines in a 15 x 27 box, feet as wide as the letter.
SLAB = {
    'B': ([(0, 0), (12, 0), (15.5, 3), (15.5, 10.5), (13.5, 13), (15.5, 15.5), (15.5, 24), (12, 27), (0, 27), (0, 22.5), (1.5, 22.5), (1.5, 4.5), (0, 4.5)], [[(7, 5), (10, 5), (10, 10.5), (7, 10.5)], [(7, 15.5), (10, 15.5), (10, 22), (7, 22)]]),
    'L': ([(0, 0), (9.5, 0), (9.5, 4.5), (7.5, 4.5), (7.5, 21.5), (10.5, 21.5), (10.5, 17), (15, 17), (15, 27), (0, 27), (0, 22.5), (1.5, 22.5), (1.5, 4.5), (0, 4.5)], []),
    'O': ([(4, 0), (11.5, 0), (15.5, 4), (15.5, 23), (11.5, 27), (4, 27), (0, 23), (0, 4)], [[(6, 5.5), (9.5, 5.5), (9.5, 21.5), (6, 21.5)]]),
    'D': ([(0, 0), (11, 0), (15.5, 4.5), (15.5, 22.5), (11, 27), (0, 27), (0, 22.5), (1.5, 22.5), (1.5, 4.5), (0, 4.5)], [[(7, 5.5), (9.8, 5.5), (9.8, 21.5), (7, 21.5)]]),
    'N': ([(0, 0), (6.5, 0), (10, 12), (10, 4.5), (8.8, 4.5), (8.8, 0), (16, 0), (16, 4.5), (15, 4.5), (15, 27), (10, 27), (6, 14), (6, 22.5), (7.2, 22.5), (7.2, 27), (0, 27), (0, 22.5), (1, 22.5), (1, 4.5), (0, 4.5)], []),
    'T': ([(0, 0), (15.5, 0), (15.5, 9.5), (11.5, 9.5), (11.5, 5.5), (10.7, 5.5), (10.7, 22.5), (13, 22.5), (13, 27), (2.5, 27), (2.5, 22.5), (4.8, 22.5), (4.8, 5.5), (4, 5.5), (4, 9.5), (0, 9.5)], []),
    'H': ([(0, 0), (7.2, 0), (7.2, 4.5), (6.2, 4.5), (6.2, 10.8), (9.8, 10.8), (9.8, 4.5), (8.8, 4.5), (8.8, 0), (16, 0), (16, 4.5), (15, 4.5), (15, 22.5), (16, 22.5), (16, 27), (8.8, 27), (8.8, 22.5), (9.8, 22.5), (9.8, 16), (6.2, 16), (6.2, 22.5), (7.2, 22.5), (7.2, 27), (0, 27), (0, 22.5), (1, 22.5), (1, 4.5), (0, 4.5)], []),
    'E': ([(0, 0), (14.5, 0), (14.5, 9), (10.5, 9), (10.5, 5), (7.2, 5), (7.2, 10.8), (11.5, 10.8), (11.5, 15.8), (7.2, 15.8), (7.2, 22), (10.5, 22), (10.5, 18), (14.5, 18), (14.5, 27), (0, 27), (0, 22.5), (1.5, 22.5), (1.5, 4.5), (0, 4.5)], []),
    'A': ([(3.5, 0), (12.5, 0), (15, 22.5), (16, 22.5), (16, 27), (9, 27), (9, 22.5), (10, 22.5), (9.8, 19.5), (6.2, 19.5), (6, 22.5), (7, 22.5), (7, 27), (0, 27), (0, 22.5), (1, 22.5)], [[(7.3, 5.5), (8.7, 5.5), (9.4, 14.5), (6.6, 14.5)]]),
    'R': ([(0, 0), (12, 0), (15.5, 3), (15.5, 12), (13, 14.5), (15, 22.5), (16, 22.5), (16, 27), (10.5, 27), (8, 16.5), (7, 16.5), (7, 22.5), (8, 22.5), (8, 27), (0, 27), (0, 22.5), (1.5, 22.5), (1.5, 4.5), (0, 4.5)], [[(7, 5), (10, 5), (10, 11.5), (7, 11.5)]]),
}


def banner():
    c, (Y, X) = canvas()
    rnd = random.Random(7)
    cut, x, y0 = Cut(), 3.0, 4.5
    drips = []
    for k, ch in enumerate('BLOOD ON THE BANNER'):
        if ch == ' ':
            x += 6.5
            continue
        out, holes = SLAB[ch]
        dy = rnd.choice((-0.5, 0, 0, 0.5))
        cut.poly([(x + a, y0 + dy + b) for a, b in out])
        for hole in holes:
            cut.poly([(x + a, y0 + dy + b) for a, b in hole], 0)
        # Chips knocked off the slabs, on their outer edge only: the counters keep the letter readable.
        for _ in range(3):
            a, b = rnd.choice(((rnd.uniform(1, 14), 0), (0.3, rnd.uniform(1, 26)), (15.2, rnd.uniform(1, 26)), (rnd.uniform(1, 14), 27)))
            r = rnd.uniform(1.0, 2.1)
            cut.poly([(x + a + r * f * math.cos(t), y0 + dy + b + r * f * math.sin(t)) for t, f in ((0, 1), (1.4, 0.7), (2.6, 1.1), (4.1, 0.8), (5.2, 1.2))], 0)
        if k in (1, 14):  # off the L and the A: under an O, a drip makes a Q
            drips.append((x + (8 if k == 1 else 4.2), 7.2 if k == 1 else 4.5))
        x += 18
    for a, far in drips:
        cut.poly([(a - 2.6, 31), (a + 2.6, 31), (a + 1, 33), (a + 1, 30 + far - 1), (a - 1, 30 + far - 1), (a - 1, 33)])
        cut.round([(a, 30 + far - 0.6), (a, 30 + far - 0.4)], 1.5)
    m = cut.mask()
    flat(c, grow(m, 1) | shift(grow(m, 1), 0, 1), '#140206')
    ramp(c, m, ['#e03428', '#c82420', '#ac181c', '#941218', '#7c0c14'], (Y - 5) / 28)
    # Worn stone: a few scratches and pits a step darker.
    for _ in range(46):
        px, py = rnd.randrange(4, W - 6), rnd.randrange(8, 30)
        for t in range(rnd.choice((1, 1, 2, 3))):
            if m[py + t, px - t] and m[py + t + 1, px - t]:
                c[py + t, px - t, :3] = rgb('#5c0810')
    top, low = edges(m)
    flat(c, low & (Y < 32), '#58060e')
    flat(c, top, '#ff7858')
    for a, far in drips:
        flat(c, m & (np.abs(X - math.floor(a - 0.5)) < 0.5) & (Y > 31) & (Y < 30 + far), '#ff6048')
    return c


# 4. Gothic: a broad pen's lines in a 14 x 21 box, and the ends that grow a spike (x, up or down).
GOTHIC = {
    'D': (13, [[(2, 1), (2, 20)], [(0, 2), (8, 1.5), (12.5, 6), (12.5, 15), (7, 20), (1, 20)]], [(2, -1), (2, 1)]),
    'I': (3, [[(2, 1), (2, 20)]], [(2, -1), (2, 1)]),
    'C': (11.5, [[(11.5, 4), (7.5, 1), (2, 5), (2, 16), (7, 20), (11.5, 16.5)]], [(7, -1), (7, 1)]),
    'T': (12, [[(-0.5, 3.5), (3, 1.5), (9, 3), (13, 1)], [(6.5, 2), (6.5, 20)]], [(6.5, 1), (0, -1), (12.5, -1)]),
    'A': (12, [[(2, 20), (2, 7), (7, 1), (12, 7), (12, 20)], [(2, 13), (12, 13)]], [(7, -1), (2, 1), (12, 1)]),
    'O': (12.5, [[(7.5, 1), (2, 6), (2, 15), (7, 20), (12.5, 15), (12.5, 6), (7.5, 1)]], [(7.5, -1), (7, 1)]),
    'R': (12.5, [[(2, 1), (2, 20)], [(0, 2), (8, 1.5), (12, 4.5), (12, 8), (7.5, 11), (3, 11)], [(7.5, 11), (12.5, 20)]], [(2, -1), (2, 1), (12.5, 1)]),
    "'": (2, [[(1.5, 1), (1.5, 4)]], [(1.5, 1)]),
    'S': (11.5, [[(11.5, 4.5), (7.5, 1), (2, 4), (2, 7.5), (11.5, 12.5), (11.5, 16.5), (6.5, 20), (1.5, 16.5)]], [(7.5, -1), (6.5, 1)]),
    'N': (12.5, [[(2, 1), (2, 20)], [(2, 3), (12.5, 18)], [(12.5, 1), (12.5, 20)]], [(2, -1), (2, 1), (12.5, -1), (12.5, 1)]),
    'G': (12, [[(11.5, 4), (7.5, 1), (2, 5), (2, 16), (7, 20), (12, 16.5), (12, 11.5), (8, 11.5)]], [(7, -1), (7, 1)]),
    'H': (12.5, [[(2, 1), (2, 20)], [(2, 11), (12.5, 10)], [(12.5, 1), (12.5, 20)]], [(2, -1), (2, 1), (12.5, -1), (12.5, 1)]),
    'M': (16.5, [[(2, 1), (2, 20)], [(2, 2), (9.2, 12), (16.5, 2)], [(16.5, 1), (16.5, 20)]], [(2, -1), (2, 1), (16.5, -1), (16.5, 1), (9.2, 1)]),
    'E': (11, [[(11.5, 3.5), (7.5, 1.5), (2, 3), (2, 18), (7.5, 20), (11.5, 17.5)], [(2, 10.5), (9.5, 10)]], [(2, -1), (2, 1)]),
}


def nightmare():
    c, (Y, X) = canvas()
    rnd = random.Random(23)
    cut, x, y0 = Cut(), 3.5, 12.3
    for ch in "DICTATOR'S NIGHTMARE":
        if ch == ' ':
            x += 6
            continue
        w, lines, spikes = GOTHIC[ch]
        for line in lines:
            cut.nib([(x + a, y0 + b) for a, b in line], 2.1, 1.3)
        for a, way in spikes:
            y = y0 + (2 if way < 0 else 19)
            if ch == "'":
                y = y0 + 4
            if ch == 'M' and a == 9.2:
                y = y0 + 12
            cut.poly([(x + a - 2, y - way), (x + a + 2, y - way), (x + a + 0.4 * way, y + way * 6.6)])
        x += w + 4.6
    m = cut.mask()
    # The fire behind the letters: tongues of uneven height, leaning, that lick up from each top.
    first = np.where(m.any(0), m.argmax(0), H)
    fire = np.full((H, W), -1.0)
    tongues, px = [], 3.0
    while px < W - 10:
        tongues.append((px, rnd.uniform(4.5, 11), rnd.uniform(2.0, 3.4), rnd.uniform(-1, 2.2)))
        px += rnd.uniform(3.6, 7.5)
    for px, tall, half, lean in tongues:
        near = first[max(0, int(px) - 2):int(px) + 3].min()
        if near > 20 or first[max(0, int(px) - 3):int(px) + 4].max() == H:  # a flame needs a letter under all of it
            continue
        root = near + 4
        for y in range(max(1, int(root - tall - 3)), int(root) + 1):
            t = min(1, (root - y) / (tall + 3))
            wide = half * (1 - t) ** 0.8
            mid = px + lean * t * t * 2 + math.sin(t * 5 + px) * 0.7
            for xx in range(max(1, math.floor(mid - wide)), min(W - 1, math.ceil(mid + wide) + 1)):
                if abs(xx + 0.0 - mid) <= wide:
                    heat = 1 - t - abs(xx - mid) / (half * 5)
                    fire[y, xx] = max(fire[y, xx], heat)
    f = (fire >= 0) & ~m
    flat(c, grow(m, 1) | shift(grow(m, 1), 0, 1) | grow(f, 1), '#160308')
    ramp(c, f, ['#8c1410', '#c42c10', '#f05a14', '#ff9424', '#ffd050'], np.clip(fire * 1.25, 0, 1))
    c[0], c[-1] = 0, 0
    ink = grow(m, 1) & ~m
    flat(c, ink, '#160308')
    ramp(c, m, ['#fff8b8', '#ffe45c', '#ffc030', '#ff941c', '#f86414', '#dc3810', '#b01c10', '#841010'], (Y - 10) / 26)
    top, low = edges(m)
    left, right = m & ~shift(m, 1, 0), m & ~shift(m, -1, 0)
    ramp(c, right | low, ['#ffb024', '#f07818', '#d04410', '#a02010', '#700a0e', '#54060e'], (Y - 10) / 26)
    ramp(c, left | top, ['#ffffe8', '#fff4a0', '#ffe060', '#ffb83c', '#ff8424', '#f05020'], (Y - 10) / 26)
    # Sparks off the fire.
    for _ in range(13):
        px, py = rnd.randrange(8, W - 12), rnd.randrange(1, 7)
        if not grow(c[..., 3] > 0, 1)[py, px]:
            flat(c, (X == px) & (Y == py), rnd.choice(('#ff9424', '#f05a14')))
    return c


# The cursor's skull: its left half, mirrored, lit from the left; the Dictator's high collar behind.
HALF = [
    '............', '.......ooooo', '.....oo45555', '....o4555555', '...o44555555', '...o45555555',
    '...o44555555', '...o43444555', '...o3oo34445', '...o3xxoo344', '...o3xEExo34', '...o3xEEEx33',
    '...oo3xxxo3x', '....oo3333xx', '.....oo333xx', '......o34444', '......oxoxox', '......o5o5o5',
    '......o4o4o4', '.......ooooo', '............', '............', '............', '............',
]
BONE = {'o': '#1a0a12', 'x': '#2a0e18', '3': '#8c7468', '4': '#c8b49c', '5': '#f0e4cc'}
DUSK = {'3': '#64504e', '4': '#947e74', '5': '#ccb8a0'}


def skull(lit):
    c = np.zeros((SKULL, SKULL, 4), np.uint8)
    big = Image.new('L', (SKULL * S, SKULL * S))
    fold = Image.new('L', big.size)
    for im, wing in ((big, [(1, 5), (4, 10.5), (6, 17), (12, 21), (12, 23), (4.5, 23), (1.6, 17)]), (fold, [(1, 5), (4, 10.5), (6, 17), (12, 21), (12, 22), (6, 20.5), (3, 14.5)])):
        d = ImageDraw.Draw(im)
        for side in (1, -1):
            d.polygon([((px if side > 0 else SKULL - px) * S, y * S) for px, y in wing], fill=255)
    m = np.array(big.resize((SKULL, SKULL), Image.Resampling.BOX)) > 100
    inner = np.array(fold.resize((SKULL, SKULL), Image.Resampling.BOX)) > 100
    flat(c, grow(m), '#1a0a12')
    flat(c, m, '#7c1220')
    flat(c, m & inner, '#c42830')
    flat(c, edges(m)[0], '#ff7050')
    flat(c, edges(m)[1], '#4c0a18')
    for y, row in enumerate(HALF):
        for x, ch in enumerate(row + row[::-1]):
            if ch == '.':
                continue
            if ch == 'E':
                deep = (min(x, 23 - x), y) in ((7, 10), (8, 11))
                h = ('#fff0a0' if deep else '#ff3018') if lit else ('#8c2018' if deep else '#4c1018')
            else:
                h = DUSK[ch] if x > 15 and ch in DUSK else BONE[ch]
            c[y, x] = (*rgb(h), 255)
    # The red of the eyes on the bone round them.
    if lit:
        for x, y in ((5, 8), (6, 8), (4, 9), (4, 10), (4, 11), (5, 12), (9, 12), (8, 9)):
            for px in (x, 23 - x):
                c[y, px] = (*rgb('#a01c18'), 255)
    # The clasp.
    for x, h in ((11, '#ffd070'), (12, '#c88830')):
        c[21, x] = c[22, x] = (*rgb(h), 255)
    return c


def coded(c):
    """As scene.coded, a space where nothing is drawn (KEYS starts past it)."""
    kept = sorted({tuple(p[:3]) for p in c.reshape(-1, 4).tolist() if p[3]})
    assert len(kept) <= len(KEYS) and ' ' not in KEYS
    key = {p: KEYS[k] for k, p in enumerate(kept)}
    return ''.join('%02x%02x%02x' % p for p in kept), ''.join(key[tuple(p[:3])] if p[3] else ' ' for p in c.reshape(-1, 4).tolist())


def export(path):
    pic = lambda c: "  [\n    '%s',\n    '%s',\n  ],\n" % coded(c)
    ts = """// Generated by scripts/art/levels.py --export: the conquest's difficulty screen (the user, 2026-12-21),
// its four levels' wordmarks from easy to brutal and the skull that points at one, eyes dim then lit.
// Coded as the modes' pictures (../mode-art), with a space for a transparent pixel.
import type { ModePicture } from '../mode-art';

export const LEVEL_W = %d;
export const LEVEL_H = %d;
export const LEVEL_ART: ModePicture[] = [
%s];

export const SKULL_PX = %d;
export const SKULL_ART: ModePicture[] = [
%s];
""" % (W, H, ''.join(pic(f()) for f in LEVELS), SKULL, ''.join(pic(skull(lit)) for lit in (False, True)))
    with open(path, 'w') as f:
        f.write(ts)
    print(path, [len(coded(f())[0]) // 6 for f in LEVELS], len(gzip.compress(ts.encode(), 9)), 'B gzip')


LEVELS = (tourist, gun, banner, nightmare)


def preview():
    back = np.array(Image.open(os.path.join(REFS, 'backdrop.png')).convert('RGB')).astype(float)
    small = Image.fromarray((back * 0.32 + rgb('#0b0714') * 0.68).astype(np.uint8))
    s = Image.new('RGB', (1200, 540))
    s.paste(small.crop((0, 0, 780, 540)), (0, 0))
    s.paste(small.crop((180, 0, 600, 540)), (780, 0))
    for k, f in enumerate(LEVELS):
        im = Image.fromarray(f(), 'RGBA')
        big = im.resize((W * 2, H * 2), Image.Resampling.NEAREST)
        s.paste(big, (80, 60 + 105 * k), big)
        s.paste(im, (840, 130 + 60 * k), im)
    for k, (at, lit) in enumerate(((0, False), (3, True))):
        im = Image.fromarray(skull(lit), 'RGBA')
        big = im.resize((48, 48), Image.Resampling.NEAREST)
        s.paste(big, (22, 78 + 105 * at), big)
        s.paste(im, (808, 138 + 60 * at), im)
    out = os.path.join(REFS, 'levels.png')
    s.save(out)
    print(out)


if __name__ == '__main__':
    if sys.argv[1:] == ['--export']:
        export(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'demo', 'conquest', 'level-art.ts')))
    else:
        preview()
