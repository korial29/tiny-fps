"""The armour of the marine and of the white trooper, plate by plate (the user, 2026-12-23: "essaie
d'améliorer cette image en gardant l'esprit pixel art"): their capture's shines made pale blobs of it.
Each plate is a polygon read on the front capture (title-art/cut/<name>_front.png, in its pixels),
shaded as a barrel in flat steps of its ramp under one light, its upper edge a step lighter, its lower
one a step darker; what lies between the plates is the dark suit. The outline and the dusk's rim stay
heroes.py's."""
import numpy as np
from PIL import Image, ImageDraw

from conquest.realism import hexf

from .grid import COLS, ROWS
from .heroes import DARK, INK, PLATE, RIM, SHELL, STEEL

LIGHT = np.array([-0.58, -0.42, 0.70])  # over his right shoulder, in front


class Suit:
    """A hero's plates: where his capture lies on the grid (its top left, a pixel's size) and the
    pixels he may paint, his own but for the rim."""
    def __init__(self, im, m, left, top, scale, head):
        rim = np.any([np.abs(im - hexf(c)).sum(-1) < 0.006 for c in RIM], 0)
        self.im, self.on = im, m & ~rim
        self.on[:head] = False
        self.left, self.top, self.scale = left, top, scale

    def place(self, pts):
        return [(self.left + a * self.scale, self.top + b * self.scale) for a, b in pts]

    def inside(self, pts):
        k = 6
        pic = Image.new('L', (COLS * k, ROWS * k))
        ImageDraw.Draw(pic).polygon([(x * k, y * k) for x, y in self.place(pts)], fill=255)
        return (np.asarray(pic).reshape(ROWS, k, COLS, k).mean((1, 3)) > 127) & self.on

    def fill(self, col):
        self.im[self.on] = hexf(col)

    def flat(self, pts, col):
        self.im[self.inside(pts)] = hexf(col)

    def plate(self, pts, ramp, lo, hi, axis=(0, 1), shine=None, bevel=True, fall=0.12):
        """The polygon pts as a barrel along `axis`, in the steps lo..hi of `ramp`; `shine`: the part of
        its length (0..1) its one glint runs over, a pixel or two wide, a step past hi."""
        m = self.inside(pts)
        if not m.any():
            return m
        ax = np.array(axis, float) / np.hypot(*axis)
        y, x = np.nonzero(m)
        t, p = x * ax[0] + y * ax[1], x * -ax[1] + y * ax[0]
        row = np.round(t).astype(int) - int(round(t.min()))
        near, far = np.full(row.max() + 1, 1e9), np.full(row.max() + 1, -1e9)
        np.minimum.at(near, row, p)
        np.maximum.at(far, row, p)
        half = np.maximum((far - near)[row] / 2 + 0.5, 1)
        u = (p - (near + far)[row] / 2) / half
        t = (t - t.min()) / max(1, np.ptp(t))
        z = np.sqrt(np.clip(1 - u ** 2, 0, 1))
        s = -ax[1] * u * LIGHT[0] + ax[0] * u * LIGHT[1] + z * LIGHT[2]
        s = np.clip(s, 0, 1) - fall * t
        k = np.round(lo + (hi - lo) * np.clip((s - 0.12) / 0.74, 0, 1)).astype(int)
        if bevel:
            up = ~np.roll(m, 1, 0)[y, x]
            under = ~np.roll(m, -1, 0)[y, x] | ~np.roll(m, -1, 1)[y, x]
            k = np.where(up, np.minimum(k + 1, hi + 1), np.where(under, np.maximum(k - 1, lo - 1), k))
        if shine:
            peak = -ax[1] * LIGHT[0] + ax[0] * LIGHT[1]
            peak = peak / np.hypot(peak, LIGHT[2])
            k[(np.abs(u - peak) * half < 0.75) & (t > shine[0]) & (t < shine[1])] = hi + 1
        self.im[y, x] = np.array([hexf(c) for c in ramp])[np.clip(k, 0, len(ramp) - 1)]
        return m

    def line(self, pts, col):
        """A groove a pixel wide."""
        P = [(int(x), int(y)) for x, y in self.place(pts)]
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for k in range(n + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                if self.on[y, x]:
                    self.im[y, x] = hexf(col)

    def disc(self, cx, cy, rx, ry, ramp, lo, hi):
        """A knee's cup: a dome, a glint on its shoulder, the dark under it."""
        a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
        self.flat([(cx + (rx + 5) * np.cos(q), cy + (ry + 6) * np.sin(q)) for q in a], INK)
        m = self.inside([(cx + rx * np.cos(q), cy + ry * np.sin(q)) for q in a])
        y, x = np.nonzero(m)
        gx, gy = self.place([(cx, cy)])[0]
        u, v = (x + 0.5 - gx) / rx / self.scale, (y + 0.5 - gy) / ry / self.scale
        s = u * LIGHT[0] + v * LIGHT[1] + np.sqrt(np.clip(1 - u ** 2 - v ** 2, 0, 1)) * LIGHT[2]
        k = np.round(lo + (hi - lo) * np.clip((s - 0.1) / 0.75, 0, 1)).astype(int)
        k[np.hypot(u + 0.38, v + 0.38) < 0.24] = hi + 1
        self.im[y, x] = np.array([hexf(c) for c in ramp])[np.clip(k, 0, len(ramp) - 1)]


BOOT = (INK, DARK[1], DARK[2], STEEL[2], STEEL[3], STEEL[4])  # leather, its shine the cool sky's


def marine(im, m):
    s = Suit(im, m, 215, 95, 0.2175, 121)
    s.fill(DARK[0])
    P = PLATE
    # The belly first, the breast over it, then the arms.
    s.plate([(90, 312), (120, 326), (152, 342), (173, 343), (186, 328), (224, 316), (222, 352), (218, 367), (145, 369), (112, 356), (100, 345)], P, 1, 3, shine=None)
    s.plate([(84, 135), (95, 140), (160, 146), (214, 139), (232, 146), (226, 250), (222, 308), (183, 321), (170, 334), (152, 331), (90, 300), (73, 247), (76, 200)], P, 1, 3)
    s.plate([(250, 246), (249, 285), (224, 317), (210, 313), (184, 276), (212, 268), (236, 252)], P, 1, 4, axis=(-1, 1))
    s.plate([(230, 137), (258, 140), (273, 155), (284, 180), (284, 230), (262, 211), (232, 190), (219, 165)], P, 1, 4, shine=(0.12, 0.5))
    s.plate([(33, 164), (50, 157), (67, 166), (78, 189), (32, 194), (6, 210), (6, 190)], P, 1, 3, axis=(-0.5, 1))
    s.plate([(54, 126), (86, 129), (95, 137), (86, 146), (82, 158), (52, 151), (30, 160), (36, 142)], P, 1, 4, axis=(-1, 0.55), shine=(0.35, 0.8))
    s.plate([(0, 218), (14, 203), (30, 195), (90, 192), (90, 245), (24, 252), (6, 240)], P, 1, 4, axis=(1, 0), shine=(0.3, 0.85))
    s.plate([(94, 190), (106, 190), (112, 214), (108, 243), (94, 245)], P, 1, 4, axis=(1, 0), fall=0.3)
    # The hips: a girdle, its cod in relief.
    s.plate([(70, 377), (108, 391), (160, 396), (236, 386), (238, 402), (203, 440), (150, 428), (118, 414)], P, 1, 3)
    s.flat([(143, 406), (207, 406), (212, 428), (203, 462), (170, 466), (143, 442)], INK)
    s.plate([(149, 412), (201, 412), (206, 427), (199, 456), (173, 460), (149, 440)], P, 1, 3)
    # The thighs: a side strip, the plate, the cup of the knee; the shins' side strips.
    s.plate([(50, 395), (62, 400), (66, 470), (92, 550), (96, 566), (84, 545), (48, 470)], P, 0, 2, bevel=False)
    s.plate([(66, 398), (95, 424), (126, 437), (160, 455), (173, 490), (170, 541), (97, 552), (82, 510), (70, 465)], P, 1, 4, axis=(0.12, 1), shine=(0.12, 0.62))
    s.plate([(192, 474), (238, 440), (262, 490), (276, 556), (198, 568), (178, 520)], P, 1, 4, axis=(0.15, 1), shine=(0.25, 0.7))
    s.plate([(96, 566), (108, 575), (112, 630), (100, 638)], P, 1, 2, bevel=False)
    s.plate([(172, 535), (186, 566), (220, 628), (212, 656), (196, 600)], P, 1, 2, bevel=False)
    s.disc(141, 581, 28, 31, P, 1, 4)
    s.disc(254, 607, 25, 30, P, 1, 4)
    # The thighs' panels: a groove across, a groove down the outside.
    s.line([(80, 505), (118, 516), (172, 506)], P[0])
    s.line([(196, 535), (234, 536), (274, 522)], P[0])
    s.line([(152, 455), (150, 505)], P[1])
    s.line([(240, 450), (252, 500), (254, 526)], P[1])
    # The breastplate's middle, the ribs' edge.
    s.line([(150, 262), (156, 300), (164, 326)], P[1])
    s.line([(74, 268), (100, 278), (128, 292), (152, 296)], P[1])
    boot(s, [(90, 636), (170, 636), (166, 700), (150, 760), (90, 760)], 100, 160, 636, 760)
    boot(s, [(198, 642), (276, 636), (268, 700), (240, 760), (190, 760)], 204, 264, 642, 760)


def boot(s, pts, x0, x1, top, foot):
    """A boot's shaft: leather, a turned cuff, a steel guard on the shin with its light, two straps."""
    s.plate(pts, BOOT, 1, 3, bevel=False)
    w = x1 - x0
    s.plate([(x0 + w * 0.18, top + 26), (x0 + w * 0.7, top + 26), (x0 + w * 0.62, foot), (x0 + w * 0.2, foot)], BOOT, 2, 4, shine=(0.05, 0.5), fall=0.35)
    s.plate([(x0 - 20, top), (x1 + 20, top), (x1 + 20, top + 16), (x0 - 20, top + 16)], BOOT, 2, 4)
    s.flat([(x0 - 20, top + 16), (x1 + 20, top + 16), (x1 + 20, top + 21), (x0 - 20, top + 21)], INK)


def astro(im, m):
    s = Suit(im, m, 284.5, 91, 0.165, 113)
    s.fill(DARK[1])
    W = SHELL
    # The pack's side behind the arm, in the shade.
    s.plate([(108, 225), (146, 225), (150, 340), (112, 340)], DARK, 1, 3)
    # The breast's two plates, the belly.
    s.plate([(157, 154), (177, 142), (205, 148), (290, 145), (307, 157), (297, 165), (285, 168), (270, 181), (245, 186), (225, 178), (200, 163)], W, 1, 3)
    s.plate([(200, 188), (225, 193), (250, 197), (273, 192), (294, 194), (296, 210), (280, 268), (240, 300), (160, 300), (155, 248), (175, 215)], W, 0, 3)
    s.plate([(168, 350), (200, 330), (240, 352), (270, 347), (296, 325), (290, 380), (240, 390), (200, 380)], W, 0, 2)
    # His left arm, down to the fore-end; his right, bent back to the grip.
    s.plate([(309, 155), (325, 158), (342, 175), (352, 195), (350, 236), (328, 218), (312, 204), (298, 194), (300, 170)], W, 0, 3)
    s.plate([(266, 262), (270, 226), (290, 214), (312, 218), (328, 236), (330, 262)], W, 0, 3)
    s.plate([(100, 130), (128, 133), (160, 147), (162, 170), (150, 190), (137, 203), (112, 196), (86, 176), (100, 155)], W, 1, 4, axis=(-1, 0.8))
    s.plate([(66, 180), (82, 190), (96, 212), (92, 226), (72, 219), (50, 222), (32, 233), (14, 224), (0, 230), (6, 212)], W, 1, 4, axis=(-1, 0.75))
    s.plate([(55, 230), (120, 254), (122, 278), (112, 300), (40, 284), (0, 268), (0, 256), (30, 256), (44, 246)], W, 0, 3, axis=(1, 0.32))
    # The hips and the cod.
    s.plate([(128, 390), (170, 386), (200, 398), (300, 392), (302, 408), (272, 436), (205, 436), (150, 408)], W, 0, 3)
    s.flat([(208, 422), (274, 422), (272, 472), (238, 484), (208, 470)], INK)
    s.plate([(214, 429), (267, 429), (265, 466), (240, 477), (215, 465)], W, 0, 2)
    # The legs.
    s.plate([(110, 410), (134, 404), (160, 422), (205, 446), (230, 480), (233, 558), (168, 568), (150, 580), (120, 480)], W, 0, 4, axis=(0.15, 1), shine=None)
    s.plate([(246, 505), (300, 466), (330, 500), (344, 580), (283, 590), (252, 545)], W, 0, 3, axis=(0.15, 1))
    s.plate([(150, 580), (166, 580), (176, 640), (162, 655)], W, 0, 1, bevel=False)
    s.plate([(236, 520), (248, 545), (284, 630), (272, 665), (262, 610)], W, 0, 1, bevel=False)
    s.disc(205, 600, 28, 30, W, 0, 3)
    s.disc(318, 625, 25, 30, W, 0, 3)
    for pts, cuff, shin, ankle, toe in (
            ([(150, 652), (232, 652), (222, 740), (206, 790), (212, 825), (240, 860), (236, 880), (140, 880), (140, 815), (150, 740)], (160, 226, 652), ((176, 685), (206, 685), (194, 780), (172, 780)), (152, 210, 800), (150, 230, 858)),
            ([(256, 650), (345, 652), (335, 700), (306, 760), (302, 795), (340, 830), (336, 848), (230, 848), (232, 800), (258, 740)], (262, 334, 655), ((282, 688), (312, 688), (292, 760), (268, 760)), (244, 306, 776), (240, 336, 826))):
        s.plate(pts, BOOT, 1, 3, bevel=False)
        s.plate(shin, BOOT, 2, 4, shine=(0.05, 0.55), fall=0.3)
        x0, x1, y0 = cuff
        s.plate([(x0 - 20, y0), (x1 + 20, y0), (x1 + 20, y0 + 20), (x0 - 20, y0 + 20)], BOOT, 2, 4)
        s.flat([(x0 - 20, y0 + 20), (x1 + 20, y0 + 20), (x1 + 20, y0 + 27), (x0 - 20, y0 + 27)], INK)
        x0, x1, y0 = ankle
        s.flat([(x0 - 9, y0), (x1 + 6, y0), (x1 + 6, y0 + 7), (x0 - 9, y0 + 7)], INK)
        x0, x1, y0 = toe
        s.plate([(x0 + 14, y0 - 26), (x0 + 48, y0 - 26), (x1 - 4, y0 - 2), (x0 + 2, y0 - 2)], BOOT, 2, 4, axis=(1, 0.3))
        s.flat([(x0 - 14, y0), (x1 + 14, y0), (x1 + 14, y0 + 6), (x0 - 14, y0 + 6)], STEEL[1])


def xeno(im, m):
    """Its limbs told apart: each barrel in the cool sky's light, a dark line round it, over a ribbed
    chest left in the shade."""
    s = Suit(im, m, 323.5, 101, 0.22, 150)
    S = STEEL
    # The far limbs and the belly a step down.
    s.flat([(160, 470), (290, 440), (330, 480), (330, 560), (200, 560)], S[0])
    for k in range(5):  # the ribs
        s.line([(172 + 16 * k, 486 + 3 * k), (190 + 15 * k, 512 - 2 * k), (222 + 11 * k, 520 - 7 * k)], S[2])
    # The hind leg: the great thigh, the shin, the foot.
    around(s, [(338, 345), (372, 350), (405, 395), (432, 470), (448, 530), (425, 556), (395, 540), (355, 470), (340, 420)], S, 0, 3, (0.45, 1), None)
    for a in (0, 18, 36):
        s.line([(352 + a, 372 + a * 0.4), (378 + a, 440), (408 + a * 0.8, 520)], S[2 if a else 4])
    around(s, [(430, 465), (452, 470), (478, 545), (476, 600), (470, 640), (446, 640), (452, 560), (440, 520)], S, 1, 3, (0.1, 1), None)
    # The two blades of its back on our side.
    around(s, [(285, 402), (318, 330), (362, 246), (368, 256), (345, 340), (306, 410)], S, 1, 4, (-0.42, 1), (0.1, 0.6))
    for a in (0.45, 0.62, 0.78):
        s.line([(362 - 80 * a, 246 + 158 * a), (374 - 68 * a, 254 + 160 * a)], S[0])
    around(s, [(236, 386), (290, 300), (334, 234), (342, 246), (320, 320), (276, 402)], S, 1, 4, (-0.55, 1), (0.1, 0.6))
    for a in (0.45, 0.62, 0.78):
        s.line([(332 - 98 * a, 238 + 152 * a), (346 - 70 * a, 250 + 155 * a)], S[0])
    # The near arm: the forearm back to the wrist, the hand, then the upper arm over it.
    around(s, [(296, 552), (326, 556), (322, 584), (250, 600), (208, 612), (196, 590), (240, 572)], S, 1, 4, (1, -0.25), (0.2, 0.7))
    around(s, [(190, 588), (214, 594), (216, 640), (206, 662), (176, 655), (172, 630)], S, 1, 4, (0.1, 1), None)
    around(s, [(276, 436), (308, 420), (344, 452), (338, 490), (312, 556), (280, 556), (266, 500)], S, 1, 4, (-0.1, 1), (0.1, 0.5))
    s.line([(318, 440), (326, 480), (304, 548)], S[0])  # its cords
    s.line([(300, 436), (306, 490), (292, 545)], S[1])
    s.line([(230, 594), (262, 580), (304, 570)], S[1])
    # The far arm.
    around(s, [(118, 440), (150, 455), (138, 482), (92, 530), (66, 520), (84, 480)], S, 1, 3, (-0.8, 1), None)
    around(s, [(62, 516), (90, 530), (76, 560), (48, 588), (30, 578), (46, 545)], S, 1, 4, (-0.6, 1), None)


def around(s, pts, ramp, lo, hi, axis, shine):
    """A limb with the dark line that parts it from what is behind."""
    m = s.inside(pts)
    s.plate(pts, ramp, lo, hi, axis=axis, shine=shine)
    p = np.pad(m, 1)
    s.im[(p[2:, 1:-1] | p[:-2, 1:-1] | p[1:-1, 2:] | p[1:-1, :-2]) & ~m & s.on] = hexf(INK)
