"""The Hyoko advisor: the clan's weapon-master, a masked woman kneeling in the old chapel at night,
her katana across her knees, the clan's map brushed in ink on a scroll unrolled before her. A
candle lights her from the side, the moon through the paper screens behind her."""
import math

import numpy as np

from scene import Scene, box, ell, poly, stroke

from .advisor import SKIN7, brows, eyes, hair, head, model, reduce
from .kit import GOLD, ICE, INK, IVORY, LIGHT, NIGHT, SLATE
from .relief import Material, Relief

IW, IH = 480, 180
CX, CY, HW, HH = 322, 41, 31, 39  # her head
TURN = 0.18
CANDLE = (252, 120)
WOOD = ['#0c0606', '#1e1010', '#341c16', '#4e2c1e', '#6e4228']
MOON = ['#0a1a2a', '#16344a', '#2a5a74', '#5a96aa', '#a8dce6']
LACQUER = ['#04141c', '#0a3644', '#126478', '#2a9cb4', '#6cd8ec', '#d4f8ff']
CLOTH = ['#06080e', '#0c121c', '#16202e', '#223044', '#304460']


def chapel(p):
    """The room: paper screens glowing with the moon between dark posts, a beam over them, the
    tatami floor, the candle's warm pool."""
    p.fill(box(0, 0, IW - 1, IH - 1), NIGHT[1])
    for k, x0 in enumerate(range(-20, IW, 92)):  # the screens: a lattice over moonlit paper
        paper = box(x0 + 8, 14, x0 + 84, 112)
        p.tone(paper, MOON, lambda x, y, x0=x0: 0.75 - abs(x - x0 - 46) / 140 - (y - 14) / 260 - (x > 360) * 0.25, 0.6)
        for gx in range(x0 + 8, x0 + 85, 19):
            p.line([(gx, 14), (gx, 112)], WOOD[1])
        for gy in range(14, 113, 16):
            p.line([(x0 + 8, gy), (x0 + 84, gy)], WOOD[1])
        post = box(x0, 6, x0 + 7, 120)
        p.tone(post, WOOD, lambda x, y, x0=x0: 0.3 + (x - x0) / 30, 0.2)
        p.line([(x0 + 7, 6), (x0 + 7, 120)], WOOD[0])
    beam = box(0, 0, IW - 1, 10)
    p.tone(beam, WOOD, lambda x, y: 0.5 - y / 30, 0.3)
    p.line([(0, 10), (IW - 1, 10)], WOOD[0])
    # Bamboo's shadow on the screens, from the moon outside.
    for k in range(5):
        x = 30 + k * 23 + (k % 2) * 9
        p.pxs([(x + round(math.sin(y * 0.05 + k) * 3), y) for y in range(16, 110) if y % 17], MOON[1])
        for y in range(24 + k * 7, 110, 21):
            p.line([(x, y), (x + 9 - (k % 2) * 18, y - 5)], MOON[1])
    floor = box(0, 120, IW - 1, IH - 1)
    p.tone(floor, ['#0e0a08', '#1e1610', '#30241a', '#463424', '#5e4830'],
           lambda x, y: 0.75 - math.hypot((x - CANDLE[0]) / 1.6, (y - CANDLE[1]) * 2) / 190, 0.5)
    for y in (132, 150, 172):  # the mats' seams
        p.line([(0, y), (IW - 1, y)], '#140e0a')
    p.line([(0, 120), (IW - 1, 120)], WOOD[0])


def scroll(p):
    """The clan's map: a scroll unrolled on the floor, coasts and borders brushed in ink, the
    clan's land washed in ice and a red seal; its two rollers; a brush and the ink stone."""
    sheet = poly((34, 136), (232, 133), (246, 170), (22, 174))
    p.tone(sheet, IVORY, lambda x, y: 0.95 - math.hypot(x - CANDLE[0], (y - CANDLE[1]) * 1.5) / 420, 0.5)
    ink = IVORY[0]
    coast = [(52, 150), (70, 142), (96, 146), (118, 140), (146, 145), (170, 141), (198, 148), (214, 160), (190, 166),
             (160, 163), (132, 168), (100, 164), (72, 168), (50, 162), (52, 150)]
    p.line(coast, ink)
    p.pxs([(x, y + 1) for x, y in stroke(coast) if (x // 3) % 2], ink)  # the brush's weight
    land = poly(*coast)
    for a, b in (((96, 146), (104, 165)), ((146, 145), (136, 167)), ((170, 141), (178, 164))):  # borders
        p.pxs([q for k, q in enumerate(sorted(stroke([a, b]))) if k % 3 != 2], IVORY[1])
    for k in range(14):  # mountains, brushed as small peaks
        mx, my = 64 + (k * 37) % 130, 147 + (k * 11) % 14
        if (mx, my) in land and (mx + 4, my) in land:
            p.pxs([(mx, my), (mx + 1, my - 1), (mx + 2, my - 2), (mx + 3, my - 1), (mx + 4, my)], ink)
            p.px(mx + 2, my - 1, IVORY[2])
    for k, (ix, iy) in enumerate(((222, 146), (36, 158), (228, 156))):  # islands
        isle = ell(ix - 4 + k, iy - 2, ix + 4, iy + 2)
        p.pxs([q for q in isle if q in sheet and any((q[0] + dx, q[1] + dy) not in isle for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))], ink)
    river = stroke([(150, 141), (156, 150), (152, 158), (160, 166)])
    p.pxs([q for k, q in enumerate(sorted(river, key=lambda q: q[1])) if k % 3 != 1], ICE[2])
    clan = {(x, y) for x, y in land if 104 < x < 140 and (x + y) % 2 == 0}
    p.pxs(clan, ICE[3])
    p.pxs([(x, y) for x, y in clan if (x + 3 * y) % 7 == 0], ICE[2])
    p.fill(box(186, 136, 193, 142), '#a01c20')  # the seal
    p.pxs([(188, 138), (191, 138), (189, 140), (190, 140), (188, 141)], '#e8484a')
    rose = (212, 140)  # a compass mark: north is up the scroll
    p.pxs([(rose[0], rose[1] - 3), (rose[0], rose[1] - 2), (rose[0], rose[1] + 2), (rose[0] - 2, rose[1]), (rose[0] + 2, rose[1])], ink)
    p.px(rose[0], rose[1] - 4, '#a01c20')
    for k in range(6):  # columns of writing
        x = 60 + k * 4
        p.pxs([(x + (k % 2), y) for y in range(171 - k, 173 - k)], IVORY[1])
    for (x0, y0), (x1, y1) in (((34, 136), (22, 174)), ((232, 133), (246, 170))):  # the rollers
        p.line([(x0, y0 - 2), (x1, y1 + 2)], INK, 6)
        p.line([(x0, y0 - 2), (x1, y1 + 2)], WOOD[2], 4)
        p.line([(x0 - 1, y0 - 2), (x1 - 1, y1 + 2)], WOOD[4])
        for x, y in ((x0, y0 - 4), (x1, y1 + 4)):
            p.fill(ell(x - 3, y - 2, x + 3, y + 2), GOLD[2])
            p.px(x - 1, y - 1, GOLD[3])
    stone = ell(262, 150, 290, 162)  # the ink stone, wet, and the brush across it
    p.fill(stone, '#16141c')
    p.fill(ell(267, 152, 285, 159), '#06050a')
    p.pxs([(270, 153), (271, 153), (279, 154)], '#5a96aa')
    outline_ = {(x, y) for x, y in stone if (x, y - 1) not in stone}
    p.pxs(outline_, '#3a3640')
    p.line([(258, 147), (292, 154)], INK, 3)
    p.line([(258, 146), (286, 152)], '#a07840')
    p.line([(286, 152), (294, 155)], INK, 3)


def candle(p):
    x, y = CANDLE
    p.glow(x, y - 6, 60, '#3a2416', 0.35)
    p.glow(x, y - 6, 26, '#6e4228', 0.4)
    wax = box(x - 3, y - 2, x + 3, y + 12)
    p.tone(wax, IVORY, lambda xx, yy: 0.95 - (xx - x + 3) / 9, 0.2)
    p.pxs([(x - 3, y + 12), (x + 3, y + 12)], IVORY[1])
    p.pxs([(x - 2, y - 2), (x - 1, y - 1)], IVORY[5])
    holder = ell(x - 7, y + 10, x + 7, y + 15)
    p.tone(holder, GOLD, lambda xx, yy: 0.9 - (yy - y - 10) / 6, 0.3)
    p.px(x, y - 3, INK)
    flame = ell(x - 2, y - 11, x + 2, y - 3)
    p.fill(flame, LIGHT[3])
    p.fill(ell(x - 1, y - 8, x + 1, y - 4), LIGHT[5])
    p.pxs([(x, y - 12), (x, y - 13)], LIGHT[2])


def master(p):
    r = Relief(IW, IH)
    skin = Material(SKIN7, gloss=0.15, shine=10, amb=0.22, rough=0.01)
    lac = Material(LACQUER, gloss=0.6, shine=26, amb=0.1, glow=MOON[1:], deep=LACQUER[0])
    cloth = Material(CLOTH, amb=0.2, rough=0.02, grain=lambda x, y: 0.22 * math.sin((x - CX) * 0.42 + abs(x - CX) * 0.1) - 0.05, glow=MOON[:3])
    dark = Material(['#040408', '#0c0c14', '#181822', '#282836', '#3c3c4e'], gloss=0.55, shine=22, amb=0.12, glow=MOON[1:])
    cx = CX
    # Her knees and the hakama's folds, wide on the mat; the hips behind them.
    knees = r.arr(poly((cx - 70, 164), (cx - 54, 136), (cx - 28, 126), (cx + 28, 126), (cx + 56, 136), (cx + 72, 164),
                       (cx + 60, 176), (cx - 60, 176)))
    r.lay(knees, 10 + 4 * np.sin((r.X - cx) * 0.18) * (r.Y > 140) + (r.Y - 126) * 0.3, cloth)
    for side in (-1, 1):
        r.bump(cx + side * 38, 158, 20, 12, 8, knees)  # the knees under the cloth
    # The arms (sleeves under shoulder plates), the forearms in bracers, the hands on the sword.
    for side, wr in ((-1, (cx - 26, 146)), (1, (cx + 30, 144))):
        sh, el = (cx + side * 32, 80), (cx + side * 44, 118)
        r.limb([sh, el], [11, 10], cloth)
        r.limb([el, wr], [9, 7], dark)  # the kote, black lacquer
        r.limb([(el[0] - side * 1, el[1] + 6), (wr[0] + side * 4, wr[1] - 6)], [4, 3.5], lac, flat=0.6)  # its ice plate
    r.limb([(cx, 52), (cx, 72)], [8, 9.5], skin)  # the neck
    # The do: six lacquered lames, curved round her, laced at their seams.
    widths = (25, 26, 25, 22, 20, 20, 22, 25, 28)  # the bust, the waist, the flare over the hips
    for k in range(8):
        y0 = 76 + k * 7
        r.slab(poly((cx - widths[k], y0), (cx + widths[k], y0), (cx + widths[k + 1], y0 + 7), (cx - widths[k + 1], y0 + 7)),
               lac, hgt=12 + k * 0.6, bevel=1, bulge=7)
    for k, x0 in enumerate((cx - 30, cx - 10, cx + 10)):  # the kusazuri: three panels of lames over her lap
        for j in range(3):
            y0 = 130 + j * 6
            r.slab(poly((x0 - j, y0), (x0 + 20 + j, y0), (x0 + 21 + j, y0 + 6), (x0 - 1 - j, y0 + 6)), lac, hgt=14 + j, bevel=1, bulge=2)
    r.slab(poly((cx - 16, 66), (cx + 16, 66), (cx + 20, 80), (cx - 20, 80)), dark, hgt=16, bevel=2, bulge=4)  # the collar
    for side in (-1, 1):  # the sode: four lames hanging from each shoulder, flaring out
        for k in range(4):
            y0 = 74 + k * 9
            a, b = cx + side * (22 + k * 2.2), cx + side * (44 + k * 3)
            r.slab(poly((min(a, b), y0 + (side < 0) * k * 0.0), (max(a, b), y0), (max(a, b) + side * 1, y0 + 10), (min(a, b) + side * 1, y0 + 10)),
                   lac, hgt=20 + k, bevel=2, bulge=4)
    # The katana across her knees: its black scabbard, the tsuba, the hilt wrapped in ice-blue.
    saya = r.limb([(cx - 86, 152), (cx + 14, 148)], [3.2, 3.6], dark)
    r.limb([(cx + 14, 148), (cx + 16, 148)], [6, 6], Material(GOLD, gloss=0.7, shine=20, amb=0.2))
    r.limb([(cx + 16, 148), (cx + 52, 146)], [3.2, 3], Material(['#06141c', '#0e3442', '#1a6a80', '#4fbcd6', '#b0eef8'], amb=0.2,
                                                                   grain=lambda x, y: 0.4 * ((x + y) % 4 < 2) - 0.2))
    for side, wr in ((-1, (cx - 26, 146)), (1, (cx + 30, 144))):  # her hands round the scabbard and the hilt
        r.limb([wr, (wr[0] - side * 4, wr[1] + 5)], [5.5, 5], skin, flat=0.8)
        for k in range(3):
            r.limb([(wr[0] - side * 2 + k * 3 - 3, wr[1] + 3), (wr[0] - side * 2 + k * 3 - 3, wr[1] + 8)], [1.8, 1.6], skin, flat=0.8)
    head(r, cx, CY, HW, HH, skin, turn=TURN, jaw=0.8, nose=0.8, relief=1.1)
    r.draw(p, key=(-0.8, -0.3, 0.45), expo=0.8,
           second=((0.75, -0.55, 0.25), lambda x, y: 0.9))
    return saya


def mask_and_hair(p):
    """Her face over the mask's rim: the eyes and the brows; the menpo over the nose and the mouth,
    black lacquer with ice trim and a cord; her black hair tied high, strands loose."""
    cx, cy, u, v = CX, CY, HW / 30, HH / 38
    f = round(cx + TURN * HW / 2 * 0.25)
    ey, by = round(cy - 0.6 * v), round(cy - 5 * v)
    gap = round(13.2 * u)
    model(p, f, cy, HW, HH, SKIN7)
    menpo = poly((cx - HW / 2 + 1, cy + 6 * v), (f - 3, cy + 4 * v), (f, cy + 3 * v), (f + 3, cy + 4 * v), (cx + HW / 2 - 1, cy + 6 * v),
                 (cx + HW / 2 - 2, cy + 13 * v), (f + 6, cy + 19 * v), (f - 6, cy + 19 * v), (cx - HW / 2 + 2, cy + 13 * v))
    p.tone(menpo, ['#040408', '#0c0c14', '#181822', '#282836'], lambda x, y: 0.75 - (x - cx + HW / 2) / HW * 0.6 - (y - cy) / 60, 0.3)
    p.pxs([(x, y) for x, y in menpo if (x, y - 1) not in menpo], LACQUER[4])  # its ice rim
    for k in range(3):  # its ventilation slits, its lips' ridge
        p.line([(f - 4, round(cy + (11 + k * 2) * v)), (f + 4, round(cy + (11 + k * 2) * v))], INK)
        p.pxs([(f - 3, round(cy + (11 + k * 2) * v) - 1), (f - 2, round(cy + (11 + k * 2) * v) - 1)], '#3c3c4e')
    p.pxs([(f - 1, round(cy + 4 * v) + k) for k in range(4)], '#3c3c4e')  # the nose's ridge
    eyes(p, f, ey, gap, '#4a7c8c', w=5, look=-1, white='#d8ccc4')
    brows(p, f, by + 1, gap, '#140c10', frown=1)
    # The hair: drawn back hard from the forehead to a knot high behind, a tail falling to the shoulder.
    top = ell(cx - HW // 2 - 1, cy - HH // 2 - 2, cx + HW // 2 + 1, cy + HH // 2)
    cap = {(x, y) for x, y in top if y < by - 5 + abs(x - f) * 0.5 or (abs(x - cx) > HW / 2 - 2 and y < cy + 4)}
    hair(p, cap, ['#05040a', '#100c16', '#1e1828', '#34304a', '#5a5a7a'], 0.3, gain=0.8)
    knot = ell(cx - 6 + 4, cy - HH // 2 - 9, cx + 6 + 4, cy - HH // 2 + 1)
    p.tone(knot, ['#05040a', '#100c16', '#1e1828', '#34304a'], lambda x, y: 0.8 - (x - cx) / 16 - (y - cy + HH / 2 + 9) / 14, 0.4)
    p.line([(cx - 2, cy - HH // 2 - 3), (cx + 10, cy - HH // 2 - 4)], ICE[3])  # the cord
    tail = stroke([(cx + 10, cy - HH // 2 - 6), (cx + 20, cy - HH // 2 + 2), (cx + 22, cy + 10), (cx + 20, cy + 26)], 5)
    p.tone(tail, ['#05040a', '#100c16', '#1e1828', '#34304a'], lambda x, y: 0.55 + 0.4 * math.sin(x * 1.3 + y * 0.2) - (y - cy) / 80, 0.3)
    for x, y in [(cx + 22, cy + 26), (cx + 19, cy + 28), (cx + 23, cy + 28)]:
        p.px(x, y, '#100c16')
    p.pxs([(x + 1, y) for x, y in tail if (x + 1, y) not in tail and (x + 3, y) not in tail], MOON[3])  # the moon on its edge
    for k, x in enumerate((f - 7, f + 8)):  # two loose strands over the brow
        p.pxs([(x + (j // 3) * (1 if k else -1), by - 4 + j) for j in range(10)], '#100c16')


def mon(p):
    """The clan's crest in gold on the do's top lame: a six-armed ice crystal."""
    x, y = CX - 1, 83
    for a in range(6):
        dx, dy = math.cos(a * math.pi / 3), math.sin(a * math.pi / 3)
        arm = [(round(x + dx * k), round(y + dy * k * 0.8)) for k in range(1, 5)]
        p.pxs(arm, GOLD[2])
        p.px(*arm[-1], GOLD[3])
    p.px(x, y, GOLD[3])
    p.px(x - 1, y - 1, LIGHT[5])


def lacing(p):
    """The do's lacing: pairs of dark cords down its lames, a knot of ice cord where they cross a seam."""
    for x in range(CX - 18, CX + 19, 9):
        for k in range(8):
            y = 77 + k * 7
            p.pxs([(x, y + 1), (x, y + 2), (x + 2, y + 1), (x + 2, y + 2)], LACQUER[0])
            p.pxs([(x + 1, y), (x + 1, y + 3)], ICE[2])
    for side in (-1, 1):
        for k in range(4):
            y = 74 + k * 9
            for j in range(3):
                x = CX + side * (30 + k * 2 + j * 7)
                p.pxs([(x, y + 2), (x, y + 3), (x + 1, y + 6)], LACQUER[0])


def advisor_hyoko():
    p = Scene(IW, IH)
    chapel(p)
    scroll(p)
    candle(p)
    master(p)
    lacing(p)
    mon(p)
    mask_and_hair(p)
    return reduce(p)
