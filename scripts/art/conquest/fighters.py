"""The figures of the briefings' faction versions (the user, 2026-12-25: Krigare and Hyoko fighters in the scenes, not the
Terran's marines recoloured, "after the ninja and the hunters of the Dictator's defeat"). No body is freehand: each stands
on the joints of the game's own run and stance (fighter_joints.ts), turned a little to us, his arms brought to
his weapon with their bones' lengths kept. On the joints go round solids, one to a muscle or a plate, drawn a pixel at a
time: flat tones of a few steps, a dark line round the figure and between his parts, and the scene's light put on his edges,
as on the victories' figures. What each class wears is in fighter_krigare.py and fighter_hyoko.py."""
import json
import os
from collections import namedtuple

import numpy as np

from scene import rgb

JOINTS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fighter_joints.json')))
PELVIS, SPINE, CHEST, NECK, HEAD, CLAV_L, ARM_L, FORE_L, HAND_L, CLAV_R, ARM_R, FORE_R, HAND_R, \
    THIGH_L, SHIN_L, FOOT_L, TOE_L, THIGH_R, SHIN_R, FOOT_R, TOE_R = range(21)
CYCLE = 34  # frames of the sprint, both strides
TURN = np.radians(24)  # how far a runner is turned to us from straight across
LIGHT = np.array([-0.55, 0.62, 0.56])  # the low sun behind them on the left, the sky over them, and a little on our side
ROOM, FLOOR = (300, 250), (140, 210)  # a figure's own canvas, and where his soles' middle is on it
GLOW, STRING = 11, 12  # the limbs of a blade's light and of a bow's string, which no dark line goes round

# What a part is drawn in: its tones dark to light, and the shares of light between them. `net`: the body net, a checker of
# the middle tone and the one under it.
Stuff = namedtuple('Stuff', 'tones steps net', defaults=((0.1, 0.5, 0.86), False))


def frame(name, at):
    """The joints of the move at a frame that may fall between two."""
    f = np.array(JOINTS[name], float)
    k = int(np.floor(at))
    return f[k] * (1 - at + k) + f[min(k + 1, len(f) - 1)] * (at - k)


def stride(name, turn):
    """The joints of the run, `turn` of its cycle in: 0 a stance with the knees crossing, a quarter on both feet off the ground."""
    return frame(name, 0.5 + turn % 1 * CYCLE)


def lean(j, degrees):
    """The body from the hips up bent ahead by so much more."""
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    up = slice(SPINE, HAND_R + 1)
    a, u = (j[up, k] - j[PELVIS, k] for k in (0, 1))
    j[up, 0], j[up, 1] = j[PELVIS, 0] + a * c + u * s, j[PELVIS, 1] + u * c - a * s
    return j


def longer(j, by):
    """The arms with both their bones longer: beside a masked head, the game's own look short (the user's rule on human
    proportions, 2026-12-21)."""
    for a, b, c in ((ARM_L, FORE_L, HAND_L), (ARM_R, FORE_R, HAND_R)):
        upper, fore = (j[b] - j[a]) * by, (j[c] - j[b]) * by
        j[b] = j[a] + upper
        j[c] = j[b] + fore
    return j


def reach(j, side, hand, pole):
    """The arm on that side brought to `hand`, its elbow towards `pole`, both bones as long as they are."""
    a, b, c = (ARM_L, FORE_L, HAND_L) if side == 'l' else (ARM_R, FORE_R, HAND_R)
    p, q = np.hypot.reduce(j[b] - j[a]), np.hypot.reduce(j[c] - j[b])
    way = np.asarray(hand, float) - j[a]
    d = min(np.hypot.reduce(way), (p + q) * 0.985)
    way = way / np.hypot.reduce(way)
    u = (p * p - q * q + d * d) / (2 * d)
    out = np.asarray(pole, float) - way * (way @ pole)
    j[b] = j[a] + way * u + out / np.hypot.reduce(out) * np.sqrt(max(0, p * p - u * u))
    j[c] = j[a] + way * d


# A rigid bar's slopes, the short side to the long: those whose pixels climb by even steps.
SLOPES = (0, 1 / 8, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 1)


def rigid(x, y, p, way):
    """The axis of a rigid thing (the user, 2026-12-25: "les sabres ne sont pas droits"): blades, arrows and spears are one
    straight bar, drawn at its final angle on a staircase of even steps, never bent, turned or resampled. The axis goes
    through the pixel nearest `p`, along the slope nearest `way`. Returns that pixel, the axis' direction, and for the pixels
    x, y how far along it they are and how many pixels off it."""
    p, way = np.floor(np.asarray(p, float) + 0.5), np.asarray(way, float)
    long = int(abs(way[1]) > abs(way[0]))
    slope = min(SLOPES, key=lambda s: abs(np.arctan(s) - np.arctan(abs(way[1 - long] / way[long]))))
    d = np.where(way < 0, -1.0, 1.0) * ((slope, 1) if long else (1, slope))
    a, b = (y - p[1], x - p[0]) if long else (x - p[0], y - p[1])
    off = b - np.floor(a * d[1 - long] / d[long] + 0.5)
    d = d / np.hypot(*d)
    return p, d, a / d[long], off  # along by whole steps, so that a point narrows evenly on both sides


class Figure:
    """A figure on his own canvas. Lengths are the body's centimetres, `size` pixels to one."""
    def __init__(self, size, turn=TURN, light=LIGHT):
        w, h = ROOM
        self.light = light
        self.size, self.turn = size, turn
        self.depth = np.full((h, w), -1e9)
        self.ink = np.zeros((h, w, 3), np.uint8)
        self.limb, self.part, self.lined = np.zeros((h, w), int), np.zeros((h, w), int), np.zeros((h, w), bool)
        self.count = 0
        self.unlit = np.zeros((h, w), bool)  # what no light edges: a blade, steel or cyan, a string
        self.y, self.x = np.mgrid[0:h, 0:w].astype(float)

    def at(self, v):
        """A point of the body, ahead, up and to his right, on the canvas: across, down, and towards us."""
        a, u, r = v
        c, s = np.cos(self.turn), np.sin(self.turn)
        return np.array([FLOOR[0] + (a * c - r * s) * self.size, FLOOR[1] - u * self.size, a * s + r * c])

    def put(self, m, z, colours, limb, lined):
        self.count += 1
        m = m & (z > self.depth)
        self.depth[m] = np.broadcast_to(z, m.shape)[m]
        self.ink[m] = np.broadcast_to(colours, (*m.shape, 3))[m]
        self.limb[m], self.part[m], self.lined[m] = limb, self.count, lined
        self.unlit[m] = False
        return m

    def solid(self, a, b, ra, rb, stuff, limb, lined=False, dim=0, seen=None, lift=0):
        """A round solid from a to b, its radius from ra to rb. `lined`: a dark line parts it from what it lies on; `dim`:
        steps darker (a limb on the far side); `seen`: a mask of its own of (along 0..1, across -1..1); `lift`: nearer to us."""
        p, q, k = self.at(a), self.at(b), self.size
        d = q[:2] - p[:2]
        long = max(1e-6, d @ d)
        t = np.clip(((self.x - p[0]) * d[0] + (self.y - p[1]) * d[1]) / long, 0, 1)
        r = (ra + (rb - ra) * t) * k
        ox, oy = self.x - p[0] - t * d[0], self.y - p[1] - t * d[1]
        off = np.hypot(ox, oy) / r
        m = off <= 1
        rise = np.sqrt(np.clip(1 - off * off, 0, 1))
        light = (ox / r * self.light[0] - oy / r * self.light[1] + rise * self.light[2]) * 0.55 + 0.45
        if seen is not None:
            side = (ox * -d[1] + oy * d[0]) / np.sqrt(long) / r
            m &= seen(t, side)
        tone = np.clip(np.digitize(light, stuff.steps) - dim, 0, len(stuff.tones) - 1)
        if stuff.net:  # the checker shows where the hide is half lit
            odd = (self.x + self.y) % 2 == 0
            tone = np.where(odd & (light > 0.36) & (tone > 0), tone - 1, tone)
        colours = np.array([rgb(c) for c in stuff.tones], np.uint8)[tone]
        return self.put(m, p[2] + (q[2] - p[2]) * t + rise * r / k + lift, colours, limb, lined)

    def flat(self, points, colour, limb, z, lined=False):
        """A flat piece, its outline on the canvas."""
        return self.put(inside(self.x, self.y, points), z, np.array(rgb(colour), np.uint8), limb, lined)

    def line(self, points, colour, limb, z, width=1.0, lined=False):
        """A line through points of the canvas."""
        return self.put(self.along(points, width), z, np.array(rgb(colour), np.uint8), limb, lined)

    def bar(self, p, way, a, b, colour, limb, z, lo, hi, point=0, odd=False):
        """A rigid bar on the axis through p along `way`, from a to b pixels along it, its sides `lo` to `hi` pixels off it;
        its end comes to a point over the last `point`; `odd`: one pixel in two, a glow."""
        _p, _d, u, off = rigid(self.x, self.y, p, way)
        slim = np.clip((b - u + 0.5) / point, 0, 1) if point else 1
        m = (u >= a) & (u <= b) & (off >= lo * slim) & (off <= hi * slim)
        if odd:
            m &= (self.x + self.y) % 2 == 0
        return self.put(m, z, np.array(rgb(colour), np.uint8), limb, False)

    def along(self, points, width):
        """The pixels of that line."""
        m = np.zeros(self.x.shape, bool)
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            d = np.array([bx - ax, by - ay])
            t = np.clip(((self.x - ax) * d[0] + (self.y - ay) * d[1]) / max(1e-6, d @ d), 0, 1)
            m |= np.hypot(self.x - ax - t * d[0], self.y - ay - t * d[1]) <= width / 2
        return m

    def stamp(self, rows, colours, x, y, limb, z):
        """A small drawing, a character a pixel, its top left corner there; a point is left clear."""
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c != '.':
                    m = np.zeros(self.x.shape, bool)
                    m[y + j, x + i] = True
                    self.put(m, z, np.array(rgb(colours[c]), np.uint8), limb, False)
        self.part[self.limb == limb] = self.count

    def done(self, line, sun=(), sky=(), ahead=False):
        """The figure's colours and mask, his dark lines drawn and his edges lit: `sun` the colours of those that face it, from
        the brightest, `sky` of those that face away; none, and the edge keeps its own. `ahead`: the sun is before him, not behind."""
        on = self.depth > -1e8
        z, ink = self.depth, self.ink.copy()
        cut = np.zeros(on.shape, bool)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            def near(v):
                return np.roll(v, (dy, dx), (0, 1))
            over = (near(z) > z) & ~near(self.unlit)
            cut |= on & near(on) & over & (near(self.limb) != self.limb)
            cut |= on & near(on) & (near(self.part) != self.part) & near(self.lined) & ~near(self.unlit) & (over | ~self.lined)
        left, right = on & ~np.roll(on, 1, 1), on & ~np.roll(on, -1, 1)
        top, under = on & ~np.roll(on, 1, 0), on & ~np.roll(on, -1, 0)
        free = ~cut & ~self.unlit
        if ahead:
            left, right = right, left
        if sun:
            soft = (self.limb != 6) & (self.limb != 8)  # steel keeps its own shine
            ink[free & top & soft & ~np.roll(on, (1, -2 if ahead else 2), (0, 1))] = rgb(sun[-1])
            ink[free & left & ~under] = rgb(sun[0])
        if sky:
            edge = free & right & ~left & ~under & (self.limb != 8)
            ink[edge] = rgb(sky[0])
            ink[edge & ((self.limb == 3) | (self.limb == 4))] = rgb(sky[-1])  # fainter down the legs
        ink[cut] = rgb(line)
        grown = on.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            grown |= np.roll(on & (self.limb != GLOW) & (self.limb != STRING), (dy, dx), (0, 1))
        ink[grown & ~on] = rgb(line)
        return ink, grown


def inside(x, y, points):
    """The pixels whose centre a polygon holds."""
    m = np.zeros(x.shape, bool)
    for (ax, ay), (bx, by) in zip(points, [*points[1:], points[0]]):
        if ay != by:
            m ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return m


def laid(out, figure, x, y):
    """Lays a done() figure on the picture, his soles' middle at x, y; returns his mask there."""
    ink, m = figure
    ys, xs = np.nonzero(m)
    ty, tx = ys - FLOOR[1] + y, xs - FLOOR[0] + x
    ok = (ty >= 0) & (tx >= 0) & (ty < out.shape[0]) & (tx < out.shape[1])
    out[ty[ok], tx[ok]] = ink[ys[ok], xs[ok]]
    whole = np.zeros(out.shape[:2], bool)
    whole[ty[ok], tx[ok]] = True
    return whole
