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
from .heroes import DARK, GOLD, HIDE, INK, PLATE, RIM, SHELL, STEEL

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
    """In his combat-ready idle, legs apart, his weight low (the user, 2026-12-23: "une posture de combat
    ressemblant à sa posture idle", "il a les jambes écartées et est à l'affût"): cut/marineready_*.png."""
    s = Suit(im, m, 221, 98, 0.2, 122)
    s.fill(DARK[0])
    P = PLATE
    # The belly, the breast over it, the arms.
    s.plate([(128, 306), (160, 326), (196, 345), (218, 345), (232, 327), (272, 309), (268, 345), (246, 364), (200, 373), (156, 365), (137, 346)], P, 1, 3)
    s.plate([(118, 138), (165, 142), (200, 152), (255, 134), (280, 138), (278, 210), (274, 299), (232, 318), (215, 334), (198, 334), (162, 314), (126, 294), (120, 240), (118, 180)], P, 1, 3)
    s.line([(130, 262), (160, 276), (200, 290), (206, 330)], P[1])  # the ribs' edge
    s.plate([(222, 268), (244, 268), (252, 294), (280, 302), (266, 314), (244, 312), (226, 298)], P, 1, 4, axis=(1, 0.6))
    s.plate([(270, 124), (290, 118), (310, 128), (328, 155), (328, 214), (298, 198), (270, 180), (268, 150)], P, 1, 4, shine=(0.12, 0.45))
    s.plate([(84, 183), (100, 176), (126, 186), (128, 214), (98, 215), (82, 222), (66, 246), (60, 215)], P, 1, 3, axis=(-0.4, 1))
    s.plate([(76, 134), (105, 128), (128, 133), (140, 145), (126, 162), (128, 182), (100, 170), (80, 178), (62, 210), (48, 214), (56, 180), (64, 150)], P, 1, 4, axis=(-1, 0.6))
    s.plate([(94, 219), (162, 211), (162, 266), (88, 282), (70, 274), (80, 256), (96, 246)], P, 1, 4, axis=(1, -0.1))
    s.plate([(166, 210), (174, 213), (182, 230), (180, 262), (166, 266)], P, 1, 4, axis=(1, 0), fall=0.3)
    # The hips: the girdle, its cod in relief.
    s.plate([(108, 366), (150, 385), (200, 392), (260, 385), (280, 366), (288, 378), (262, 415), (232, 420), (225, 408), (178, 406), (168, 422), (164, 442), (130, 405)], P, 1, 3, fall=0)
    s.flat([(175, 402), (225, 402), (235, 419), (220, 448), (204, 460), (188, 448), (164, 419)], INK)
    s.plate([(180, 408), (221, 408), (228, 419), (214, 442), (204, 452), (194, 442), (172, 419)], P, 1, 2)
    # The legs. Each thigh narrows to the knee: the guard, its lower lame over it, the flap inside.
    s.plate([(148, 500), (168, 486), (150, 520), (104, 572), (94, 566)], P, 0, 2, axis=(-0.6, 0.8), bevel=False)
    s.plate([(103, 396), (116, 425), (130, 450), (152, 478), (138, 505), (108, 545), (88, 556), (50, 534), (26, 530), (42, 480), (72, 432)], P, 1, 4, axis=(-0.48, 0.88))
    lap(s, [(44, 488), (84, 508), (128, 520), (108, 547), (88, 556), (50, 534), (26, 530)], P, 1, 3)
    s.plate([(234, 462), (262, 480), (290, 508), (308, 545), (312, 590), (300, 582), (286, 542), (250, 510), (226, 494)], P, 0, 2, axis=(0.6, 0.8), bevel=False)
    s.plate([(232, 418), (292, 414), (316, 428), (346, 484), (310, 486), (298, 500), (284, 495), (262, 470), (222, 458), (236, 440)], P, 1, 4, axis=(0.55, 0.83))
    lap(s, [(280, 474), (300, 458), (330, 450), (348, 484), (310, 486), (298, 500), (284, 494)], P, 1, 3)
    s.plate([(84, 560), (92, 562), (74, 592), (78, 616), (60, 634), (54, 616), (68, 580)], P, 0, 2, bevel=False)
    knee(s, 35, 578, 30, 32, P, 1)
    knee(s, 330, 521, 31, 28, P, 1)
    for glint in (((94, 436), (70, 484)), ((254, 432), (292, 460)), ((104, 226), (148, 222))):  # one a limb, along it
        s.line(glint, P[5])
    # The boots: a cuff, a steel guard down the shin, the ankle's fold, the toe, the sole flat on the ground.
    s.plate([(0, 604), (80, 604), (78, 650), (70, 690), (76, 745), (76, 780), (-6, 780), (16, 725), (22, 690), (8, 640)], BOOT, 1, 3, bevel=False)
    s.plate([(20, 634), (52, 634), (56, 690), (54, 722), (28, 722), (26, 690)], BOOT, 2, 4, shine=(0.05, 0.5), fall=0.3)
    s.plate([(6, 606), (78, 612), (78, 630), (6, 626)], BOOT, 2, 4)
    s.flat([(4, 626), (78, 630), (78, 636), (4, 632)], INK)
    s.plate([(-4, 762), (22, 734), (62, 732), (78, 750), (78, 768), (-4, 768)], BOOT, 2, 4, axis=(1, -0.2), fall=0.2)
    s.line([(22, 729), (64, 727)], INK)
    s.flat([(-6, 767), (78, 762), (78, 784), (-6, 784)], INK)
    s.plate([(300, 552), (368, 548), (374, 610), (384, 680), (394, 735), (444, 778), (444, 795), (320, 790), (322, 760), (340, 735), (330, 690), (308, 610)], BOOT, 1, 3, axis=(0.18, 1), bevel=False)
    s.plate([(320, 590), (350, 586), (364, 690), (370, 726), (348, 730), (340, 690)], BOOT, 2, 4, axis=(0.18, 1), shine=(0.05, 0.5), fall=0.3)
    s.plate([(300, 562), (370, 554), (374, 574), (302, 584)], BOOT, 2, 4)
    s.flat([(300, 584), (374, 574), (374, 580), (302, 590)], INK)
    s.plate([(322, 760), (346, 742), (388, 740), (414, 758), (444, 778), (444, 784), (322, 772)], BOOT, 2, 4, axis=(1, 0.25), fall=0.2)
    s.line([(342, 737), (388, 734)], INK)
    s.flat([(318, 774), (444, 783), (444, 796), (318, 796)], INK)
    # The rifle: the shell, its upper facet in the light, the dark under it.
    s.flat([(134, 190), (172, 190), (376, 282), (374, 292), (300, 282), (236, 262), (188, 236), (178, 212)], DARK[0])
    s.plate([(130, 166), (148, 140), (205, 168), (290, 222), (380, 274), (396, 288), (372, 284), (300, 254), (160, 190), (132, 192)], S_, 2, 4, axis=(1, 0.5), fall=0, bevel=False)
    s.plate([(206, 176), (217, 160), (240, 160), (264, 168), (336, 220), (404, 284), (396, 287), (370, 268), (290, 220)], S_, 3, 4, axis=(1, 0.62), fall=0)
    s.line([(206, 178), (290, 224), (380, 276)], S_[1])
    s.line([(156, 146), (146, 188)], INK)
    s.line([(162, 150), (152, 186)], S_[2])
    s.line([(268, 178), (330, 224), (376, 264)], S_[2])


S_ = STEEL


def lap(s, pts, ramp, lo, hi):
    """A plate over another: its shade on the one behind, its own upper edge lit."""
    m = s.inside(pts)
    s.im[np.roll(m, -1, 0) & ~m & s.on] = hexf(ramp[0])
    s.plate(pts, ramp, lo, hi, axis=(0.1, 1), fall=0.25)


def knee(s, cx, cy, rx, ry, ramp, k):
    """A knee's guard folded along its middle: the lit half, the shaded one, the bevel over them."""
    out = [(-1, -0.45), (-0.55, -1), (0.55, -1), (1, -0.45), (0.8, 0.45), (0.1, 1), (-0.75, 0.5)]
    at = lambda pts, f=1: [(cx + a * rx * f, cy + b * ry * f) for a, b in pts]
    s.flat(at(out, 1.25), INK)
    s.flat(at(out), ramp[k])
    s.flat(at([(-1, -0.45), (-0.55, -1), (0.05, -1), (0.1, 1), (-0.75, 0.5)]), ramp[k + 2])
    s.flat(at([(-0.8, -0.5), (-0.5, -0.95), (0.5, -0.95), (0.8, -0.5)]), ramp[k + 3])
    s.flat(at([(0.12, -0.5), (0.8, -0.5), (0.55, -0.95), (0.05, -0.95)]), ramp[k + 1])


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
            # His far foot, set down 3 px lower: from the opening picture's low eye it hung over the roof.
            ([(256, 650), (345, 652), (335, 700), (306, 768), (302, 808), (340, 848), (336, 868), (230, 868), (232, 814), (258, 744)], (262, 334, 655), ((282, 688), (312, 688), (292, 766), (268, 766)), (244, 306, 788), (240, 336, 844))):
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
    # One limb, from the shoulder to the claws: one dark line round the whole, none at the joints.
    upper = [(276, 436), (308, 420), (344, 452), (340, 500), (334, 566), (300, 572), (278, 540), (266, 500)]
    fore = [(290, 536), (322, 530), (340, 556), (330, 588), (290, 602), (232, 618), (194, 612), (196, 588), (240, 566)]
    hand = [(192, 590), (214, 586), (226, 612), (218, 640), (206, 662), (176, 655), (172, 630)]
    ringed(s, (upper, fore, hand))
    s.plate(upper, S, 1, 3, axis=(-0.1, 1), shine=(0.08, 0.45), bevel=False)
    s.plate(fore, S, 1, 3, axis=(1, -0.42), bevel=False, fall=0)
    s.plate(hand, S, 1, 3, axis=(-0.3, 1), bevel=False)
    s.line([(318, 440), (324, 480), (312, 526)], S[0])  # its cords, the elbow's knob, the wrist's bones
    s.line([(312, 540), (326, 546), (332, 560)], S[5])
    s.line([(226, 584), (262, 568), (292, 552)], S[4])
    s.line([(222, 602), (262, 592), (300, 582)], S[0])
    s.line([(206, 598), (202, 622), (200, 642)], S[4])
    around(s, [(446, 622), (474, 618), (478, 640), (462, 654), (420, 660), (408, 652), (430, 640)], S, 1, 3, (1, -0.2), None)
    # The far arm.
    around(s, [(118, 440), (150, 455), (138, 482), (92, 530), (66, 520), (84, 480)], S, 1, 3, (-0.8, 1), None)
    around(s, [(62, 516), (90, 530), (76, 560), (48, 588), (30, 578), (46, 545)], S, 1, 4, (-0.6, 1), None)


def ringed(s, parts):
    """The dark line round limbs that make one."""
    m = np.any([s.inside(p) for p in parts], 0)
    s.im[grown(m) & ~m & s.on] = hexf(INK)


def grown(m):
    p = np.pad(m, 1)
    return p[2:, 1:-1] | p[:-2, 1:-1] | p[1:-1, 2:] | p[1:-1, :-2] | m


def around(s, pts, ramp, lo, hi, axis, shine):
    """A limb with the dark line that parts it from what is behind."""
    m = s.inside(pts)
    s.plate(pts, ramp, lo, hi, axis=axis, shine=shine)
    p = np.pad(m, 1)
    s.im[(p[2:, 1:-1] | p[:-2, 1:-1] | p[1:-1, 2:] | p[1:-1, :-2]) & ~m & s.on] = hexf(INK)


def ninja(im, m):
    """His cloth in folds, the mail, the shoulders' lames, the wraps of his shins."""
    s = Suit(im, m, 102, 90.5, 0.175, 110)
    S = STEEL
    s.fill(S[0])
    # The trousers, a soft sheen; their folds gather at the hip and over the greaves.
    s.plate([(95, 392), (122, 392), (106, 570), (99, 648), (38, 648), (36, 600), (50, 520), (85, 430)], S, 0, 2, axis=(-0.18, 1), bevel=False)
    s.plate([(160, 390), (224, 385), (236, 515), (266, 518), (246, 600), (246, 672), (180, 674), (176, 600), (160, 490)], S, 0, 2, axis=(0.1, 1), bevel=False)
    for fold in (((46, 575), (66, 584), (92, 578)), ((42, 612), (62, 624), (92, 618)), ((66, 480), (80, 500), (98, 506)),
                 ((180, 598), (204, 612), (234, 602)), ((184, 640), (208, 650), (236, 640)), ((172, 440), (190, 470), (214, 480))):
        s.line([(x, y + 6) for x, y in fold], S[0])
        s.line(fold, S[3])
    # The side flaps, the tabard's scales.
    s.plate([(80, 410), (92, 416), (72, 518), (44, 512), (60, 440)], S, 1, 3)
    s.flat([(214, 380), (222, 380), (232, 524), (224, 524)], INK)
    s.plate([(222, 378), (272, 375), (280, 405), (272, 518), (232, 520)], S, 1, 3, axis=(0.05, 1))
    s.line([(228, 498), (268, 497)], S[1])
    s.flat([(112, 390), (174, 388), (160, 582), (98, 580)], INK)
    scales(s, s.plate([(118, 390), (168, 388), (152, 575), (104, 573)], S, 2, 3, axis=(-0.08, 1)))
    # The mail, cut open at the throat over a bound edge.
    scales(s, s.plate([(74, 175), (116, 146), (196, 142), (220, 205), (208, 260), (200, 345), (100, 345), (94, 290), (75, 220)], S, 1, 4, bevel=False, fall=0.3))
    s.flat([(112, 120), (196, 118), (166, 150), (150, 154), (132, 212), (116, 152)], S[0])
    s.line([(114, 150), (131, 212)], S[4])
    s.line([(151, 152), (135, 212)], S[2])
    # The arms: sleeves in folds, the bracers strapped.
    s.plate([(56, 185), (80, 196), (78, 262), (34, 256), (30, 230)], S, 0, 2, axis=(-0.4, 1), bevel=False)
    s.plate([(216, 190), (268, 172), (276, 300), (246, 330), (240, 288), (214, 288)], S, 0, 2, bevel=False)
    for fold in (((222, 220), (240, 230), (262, 224)), ((220, 258), (242, 266), (264, 256))):
        s.line([(x, y + 6) for x, y in fold], S[0])
        s.line(fold, S[3])
    s.plate([(14, 245), (44, 240), (100, 305), (98, 340), (62, 344), (14, 275)], S, 1, 3, axis=(0.7, 0.75))
    bracer = [(158, 296), (236, 281), (248, 320), (168, 352), (156, 332)]
    ringed(s, (bracer,))
    s.plate(bracer, S, 2, 4, axis=(1, -0.25), shine=(0.25, 0.75))
    s.line([(176, 292), (184, 348)], GOLD[1])
    s.line([(222, 283), (232, 328)], GOLD[1])
    # The shoulders, three lames each, one lapping the next.
    for lames in ((((108, 114), (120, 134), (92, 152), (76, 146), (78, 124)), ((78, 134), (94, 152), (80, 172), (62, 168), (62, 150)), ((60, 158), (80, 172), (74, 200), (54, 194), (52, 172))),
                  (((186, 116), (226, 111), (244, 124), (238, 150), (192, 150)), ((236, 118), (262, 126), (268, 158), (238, 166), (198, 172), (192, 150), (234, 146)), ((264, 136), (288, 166), (252, 182), (206, 200), (198, 174), (244, 166), (268, 156)))):
        for q in reversed(lames):
            ringed(s, (q,))
            s.plate(q, S, 2, 4, axis=(1, 0.3), fall=0)
    # The belt, three turns of leather.
    s.plate([(98, 345), (246, 338), (246, 380), (96, 392)], GOLD, 0, 2, axis=(1, -0.06), bevel=False, fall=0)
    for y in (353, 367, 381):
        s.line([(98, y + 5), (246, y - 5)], GOLD[0])
    # The greaves, wound in bands; the wraps at the ankle; the boots and their soles.
    for q, bands in (([(32, 645), (90, 648), (87, 778), (36, 778)], [((34, y), (90, y)) for y in (668, 694, 720, 746)]),
                     ([(184, 678), (242, 664), (264, 690), (276, 772), (224, 782)], [((186, y + 10), (276, y - 6)) for y in (694, 720, 746)])):
        s.plate(q, S, 1, 3, shine=(0.06, 0.9), axis=(0.1 if q[0][0] > 100 else 0, 1))
        for (x0, y0), (x1, y1) in bands:
            s.line([(x0, y0), (x1, y1)], S[0])
            s.line([(x0, y0 + 6), (x0 + (x1 - x0) * 0.6, y0 + 6 + (y1 - y0) * 0.6)], S[4])
    for q in ([(38, 784), (100, 784), (102, 812), (40, 812)], [(222, 790), (280, 780), (290, 800), (228, 814)]):
        s.plate(q, S, 1, 3, axis=(1, 0), fall=0)
    s.plate([(-6, 862), (2, 842), (44, 814), (106, 814), (108, 870), (-6, 870)], S, 1, 3, axis=(1, -0.2), fall=0)
    s.plate([(210, 858), (228, 816), (278, 802), (300, 822), (296, 866), (210, 866)], S, 1, 3, axis=(1, -0.3), fall=0)
    s.flat([(-6, 860), (108, 856), (108, 876), (-6, 876)], S[0])
    s.flat([(206, 854), (300, 846), (300, 876), (206, 876)], S[0])


def scales(s, m):
    """Mail over the plate m: the dark under each scale, in staggered rows."""
    y, x = np.nonzero(m)
    low = (y % 3 == 0) & ((x + (y // 3 % 2) * 2) % 4 == 0)
    s.im[y[low], x[low]] = hexf(STEEL[1])


def hunter(im, m):
    """His hide under a net, the steel on his shoulder, arm and shins, the leather straps of his kilt."""
    s = Suit(im, m, 158.5, 68, 0.156, 68)
    S, D = STEEL, HIDE
    s.fill(D[0])
    # The body and the arms.
    skin = s.plate([(108, 205), (225, 205), (330, 215), (345, 330), (340, 428), (150, 428), (152, 350), (108, 300)], D, 1, 3, fall=0.2, bevel=False)
    s.plate([(-6, 246), (78, 246), (84, 262), (104, 235), (122, 250), (122, 354), (60, 356), (-6, 326)], D, 1, 3, axis=(1, 0.35), bevel=False)
    s.plate([(338, 262), (404, 262), (420, 320), (408, 372), (352, 408), (342, 330)], D, 1, 3, bevel=False)
    s.plate([(28, 180), (88, 188), (80, 250), (6, 252), (6, 236)], S, 2, 4, axis=(-0.3, 1), shine=(0.15, 0.7))
    # The breast's plate over one side; the shoulder's, in two lames.
    lap(s, [(222, 206), (334, 214), (338, 296), (296, 348), (252, 342), (214, 286)], S, 1, 3)
    for q in ([(318, 226), (412, 226), (416, 252), (402, 276), (330, 272), (312, 248)], [(306, 196), (372, 196), (406, 212), (414, 236), (320, 246), (300, 220)]):
        ringed(s, (q,))
        s.plate(q, S, 2, 4, axis=(1, 0.15), shine=(0.2, 0.6), fall=0)
    # The thighs, the net over the hide.
    skin = skin | s.plate([(84, 618), (170, 618), (190, 668), (228, 628), (152, 738), (126, 722), (70, 706)], D, 1, 3, bevel=False)
    skin = skin | s.plate([(240, 626), (364, 622), (368, 752), (276, 774), (256, 700)], D, 1, 3, bevel=False)
    skin &= ~s.inside([(214, 200), (345, 200), (345, 300), (296, 352), (250, 346), (208, 288)])
    y, x = np.nonzero(skin)
    net = ((x + y) % 8 == 0) | ((x - y) % 8 == 0)
    s.im[y[net], x[net]] = hexf(D[0])
    # The kilt: leather straps with their own light, the dark between them; the bladed plates.
    for q in ([(104, 458), (134, 458), (128, 616), (104, 624), (74, 612), (86, 540)], [(137, 458), (162, 458), (166, 618), (150, 626), (132, 618)],
              [(234, 458), (262, 458), (264, 628), (242, 634), (222, 614), (228, 580)], [(268, 458), (306, 458), (316, 620), (294, 630), (268, 626)],
              [(311, 458), (340, 458), (364, 620), (346, 632), (322, 622)]):
        ringed(s, (q,))
        s.plate(q, D, 0, 2, shine=(0.1, 0.55), fall=0.3)
    for q, cx in (([(163, 456), (232, 456), (224, 596), (188, 674), (170, 616)], 192), ([(343, 456), (376, 464), (384, 660), (364, 610)], 362)):
        ringed(s, (q,))
        s.plate(q, S, 2, 4, axis=(0.05, 1), fall=0.1)
        for y0 in (496, 536, 576, 616):
            s.line([(q[0][0] - 4, y0 - 14), (cx, y0 + 8), (q[1][0] + 8, y0 - 14)], S[1])
    s.plate([(120, 424), (350, 420), (354, 458), (120, 462)], S, 1, 2, axis=(1, 0), fall=0)
    for x0, x1, ramp in ((130, 160, D), (172, 226, S), (262, 298, D)):
        q = [(x0, 428), (x1, 428), (x1, 466), (x0, 466)]
        ringed(s, (q,))
        s.plate(q, ramp, 2, 4, axis=(1, 0), fall=0)
    # The greaves: lames that lap downwards, each a barrel with its glint; the knee's strap; the boots.
    for left, right in ((((34, 706), (46, 796), (50, 838), (56, 880), (58, 920), (46, 1012)), ((138, 706), (132, 784), (126, 812), (124, 852), (122, 892), (122, 1012))),
                        (((250, 752), (272, 836), (288, 874), (306, 912), (322, 952), (334, 1016)), ((346, 742), (374, 800), (384, 832), (386, 872), (394, 912), (410, 1016)))):
        for k in range(4, -1, -1):
            s.plate([left[k], right[k], right[k + 1], left[k + 1]], S, 1, 4, axis=(0.12 if left[0][0] > 200 else 0, 1), fall=0.3)
            s.line([left[k + 1], right[k + 1]], S[0])
    s.line([(76, 700), (140, 712), (152, 736)], D[0])
    s.line([(268, 730), (352, 724)], D[0])
    s.plate([(-6, 1048), (44, 1010), (128, 1012), (134, 1070), (-6, 1070)], D, 1, 4, axis=(1, -0.2), fall=0)
    s.plate([(312, 1056), (332, 1014), (412, 1012), (418, 1070), (312, 1070)], D, 1, 4, axis=(1, -0.2), fall=0)
    s.flat([(-6, 1052), (134, 1046), (134, 1072), (-6, 1072)], D[0])
    s.flat([(312, 1050), (420, 1040), (420, 1072), (312, 1072)], D[0])
    # The gauntlet before his chest.
    q = [(214, 360), (352, 340), (362, 394), (346, 408), (214, 412)]
    ringed(s, (q,))
    s.plate(q, S, 2, 4, axis=(1, -0.1), shine=(0.1, 0.8), fall=0)
    s.line([(236, 358), (238, 410)], S[1])
    s.line([(334, 344), (338, 406)], S[1])
    # The crest of the mask, steel like its face, its ridge in the light.
    s.plate([(168, 78), (188, 28), (250, -6), (318, 4), (340, 20), (306, 88), (230, 112), (186, 100)], S, 2, 4, axis=(1, -0.32), fall=0)
    s.line([(196, 52), (246, 30), (300, 16)], S[5])
    s.line([(180, 92), (232, 104), (300, 82)], S[2])  # the brow's overhang
