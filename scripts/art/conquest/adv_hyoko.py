"""The Hyoko advisor: the clan's weapon-master in the old chapel at night, traced from a capture of
the ninja turned three quarters: her black hair in a topknot, a lacquered half-mask, her bare fist
round the near roller of the clan's map brushed in ink on a scroll. A candle lights the scroll, the
moon the paper screens behind her."""
import math

from scene import Scene, box, ell, poly, rgb, stroke

from .advisor import SKIN7, reduce
from .kit import ANY, GOLD, ICE, INK, IVORY, LIGHT, NIGHT

IW, IH = 480, 180
CANDLE = (204, 118)
X0 = 226  # the capture's left edge
SUIT = ['#05050a', '#0c0c16', '#161a28', '#222a3e', '#323c56']
PLATE = ['#06101a', '#0e2030', '#16344a', '#22506a', '#3a7892', '#6cb4c8']
WOOD = ['#0c0606', '#1e1010', '#341c16', '#4e2c1e', '#6e4228']
MOON = ['#0a1a2a', '#16344a', '#2a5a74', '#5a96aa', '#a8dce6']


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


def master_kinds():
    """How the ninja's capture is inked as the master: her eyes' skin warm, the crest gold, the
    plates and the mask ice lacquer, the suit slate, light enough for her forms to read."""
    return [
        (lambda r, g, b, u, v: v < 0.3 and r > 90 and r > g * 1.1 and r > b * 1.25, SKIN7[1:], 0.15, 0.7),
        (lambda r, g, b, u, v: r > 60 and r > b * 1.4 and g > b * 1.2, GOLD[1:4], 0.15, 0.45),
        (lambda r, g, b, u, v: max(r, g, b) > 75, PLATE, 0.06, 0.42),
        (ANY, SUIT, 0.0, 0.28),
    ]


ARM = poly((345, 58), (322, 130), (322, 179), (200, 179), (200, 140), (330, 58))  # her right arm, shoulder to fist


def master(p):
    """The ninja's capture as the master, turned three quarters to the commander. Her right arm is a
    second capture of the same bust, the arm pinned (demo/shots-pins.ts, hyoko): reaching down to
    the scroll, the fist closed round its near roller (the user, 2026-12-16). That capture's frame
    reaches 69 px further left than the first's, 20 px here, for the fist."""
    bg = p.im.copy().load()
    body = p.figure('conquest-art/ninja_bust_lift', X0, 13, 167, master_kinds(), o=INK, stable=True, rim=MOON[3], side=(1, 0))
    for q in ARM:
        p.a[q] = bg[q]
    arm = p.figure('conquest-art/ninja_advisor_lift', X0 - 20, 13, 167, master_kinds(), o=INK, stable=True, rim=MOON[3],
                   side=(1, 0), clip=ARM)
    fist = {(x, y) for x, y in arm if x < 248 and y > 138}
    p.figure('conquest-art/ninja_advisor', X0 - 20, 13, 167, [(ANY, SKIN7[1:6], 0.02, 0.09)], o=INK, stable=True, clip=fist)
    fist = shrink(p, bg, fist, arm, (248, 153), 0.66)
    knuckles(p, fist)
    cuff = [(x, y) for x, y in arm if x >= 248 and 134 <= y <= 166 and (x - 1, y) not in arm or (x - 1, y) in fist]
    p.pxs([(x, y) for x, y in cuff if x >= 248 and (x, y) not in fist], ICE[3])  # the guard's ice rim at the wrist
    return (body - ARM) | arm


def shrink(p, bg, fist, arm, at, k):
    """The traced fist brought to her size, k times its own about the wrist `at`: the capture's hand,
    near the camera and the game's hand oversized, came out as big as her head (the user,
    2026-12-16). What it uncovers is the picture behind; the smaller fist gets its own ink line."""
    old = {q: p.a[q] for q in fist}
    for x, y in fist:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                q = (x + dx, y + dy)
                if q not in arm or q in fist:
                    p.a[q] = bg[q]
    new = {}
    for x in range(at[0] - 40, at[0]):
        for y in range(at[1] - 30, at[1] + 30):
            src = (round(at[0] + (x - at[0]) / k), round(at[1] + (y - at[1]) / k))
            if src in old and 0 <= y < IH:
                new[(x, y)] = old[src]
    for q, c in new.items():
        p.a[q] = c
    for x, y in new:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in new and (q not in arm or q in fist) and q[0] < at[0]:
                p.a[q] = rgb(INK)
    return set(new)


def knuckles(p, fist):
    """Her bare fist round the roller, seen from the thumb's side with the candle ahead of it: the
    four curled fingers stacked index to little, each knuckle lit, a crease under each; the thumb
    wrapped over the index and the roller; the back of the hand in shade towards the wrist."""
    for x, y in fist:
        if x >= 240:
            p.px(x, y, SKIN7[3] if x < 244 else SKIN7[2])
    for y0 in (148, 151, 154, 157):  # index to little finger, three rows each
        for x in range(229, 240):
            for y, c in ((y0, SKIN7[5] if x < 234 else SKIN7[4]), (y0 + 1, SKIN7[4] if x < 234 else SKIN7[3]),
                         (y0 + 2, SKIN7[1] if y0 < 157 else SKIN7[2])):
                if (x, y) in fist:
                    p.px(x, y, c)
    for x in range(232, 246):  # the thumb over the index, lit on top, its shadow under it
        for y, c in ((145, SKIN7[5]), (146, SKIN7[4]), (147, SKIN7[2])):
            if (x, y) in fist:
                p.px(x, y, c)
    p.pxs([(x, y) for x, y in ((244, 145), (245, 146)) if (x, y) in fist], SKIN7[6])  # the thumbnail


HAIR = ['#04030a', '#0c0a16', '#181628', '#2a2a44', '#465070', '#7890b0']


def mon(p):
    """The clan's crest in gold on the breast: a six-armed ice crystal."""
    x, y = 336, 100
    for a in range(6):
        dx, dy = math.cos(a * math.pi / 3), math.sin(a * math.pi / 3)
        arm = [(round(x + dx * k), round(y + dy * k * 0.8)) for k in range(1, 5)]
        p.pxs(arm, GOLD[2])
        p.px(*arm[-1], GOLD[3])
    p.px(x, y, GOLD[3])
    p.px(x - 1, y - 1, LIGHT[5])


def head_(p, body):
    """Her own head over the capture's hood: black hair drawn back hard from the brow to a knot high
    on the crown, its tail down her back, the moon's sheen along the strands; her eyes and brows
    in the band of skin; the lacquered half-mask over nose and mouth, rimmed in ice."""
    brow = lambda x: 32 + ((x - 352) / 9) ** 2 * 0.9 if x < 368 else 38 + (x - 368) * 0.9
    face = ell(339, 26, 372, 74)
    cap = {(x, y) for x, y in body if 336 <= x <= 394 and y < brow(x) and y < 66}
    back = {(x, y) for x, y in body if 372 <= x <= 394 and y < 66 and x > 372 + (y - 30) * 0.15}
    hairs = cap | back
    knot = ell(372, 3, 386, 14)
    tail = stroke([(384, 8), (392, 16), (395, 34), (393, 56)], 4)
    for x, y in hairs | knot | tail:  # strands that sweep from the brow to the knot
        d = math.hypot(x - 379, y - 9)
        sweep = math.sin(math.atan2(y - 9, x - 379) * 14 + d * 0.15)
        sheen = 0.55 - abs(d - 18) / 30 + 0.18 * sweep - (x - 360) / 90
        if (x, y) in tail:
            sheen = 0.45 + 0.25 * math.sin(y * 0.7 + x) - (y - 10) / 90 + (x - 391) / 10
        p.px(x, y, HAIR[max(0, min(5, int(sheen * 6)))])
    for x, y in (knot | tail) - hairs:  # their outline where they leave the head
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in knot and q not in tail and q not in hairs:
                p.px(*q, INK)
    p.line([(373, 13), (385, 11)], ICE[3])  # the cord round the knot
    p.pxs([(379, 12), (380, 12)], LIGHT[5])
    for x0 in (346, 352):  # loose strands over the brow
        p.pxs([(x0 - j // 3, 30 + j) for j in range(7)], HAIR[1])
    # The eyes' band: skin lit from the left, the brows level and severe, the eyes narrowed.
    band = {(x, y) for x, y in body if (x, y) in face and brow(x) <= y <= 50}
    p.tone(band, SKIN7[1:6], lambda x, y: 0.9 - (x - 340) / 30 - (y - 36) / 40 - (0.25 if x > 365 else 0), 0.25)
    p.pxs([(x, y) for x, y in band if (x, y - 1) not in band], SKIN7[1])  # the hairline's shade
    # Her head turns three quarters to the scroll on her right (our left): the face's middle line at
    # x 350, the far half (left of it) foreshortened, the eyes on one line that dips a little toward
    # the far side, both looking down and left at the map.
    mid = 350
    eye = lambda x: 41 + (mid - x) // 8  # the eyes' line, following the turn
    for x0, x1 in ((343, 347), (354, 364)):  # the brows: the far one short, the near one long
        p.pxs([(x, eye(x) - 4 + (x in (x0, x1))) for x in range(x0, x1 + 1)], HAIR[1])
    p.pxs([(367, 41), (367, 42), (368, 43), (367, 44)], SKIN7[2])  # the near cheekbone's turn
    for x0, w in ((344, 3), (355, 6)):  # the far eye narrow by the bridge, the near one full
        y = eye(x0)
        p.pxs([(x0 + i, y - 1) for i in range(w)], INK)  # the upper lid
        p.px(x0 + w, y if x0 > mid else y - 1, INK)  # the outer corner
        p.pxs([(x0 + i, y) for i in range(w)], '#d8ccc4')
        iris = [(x0, y), (x0 + 1, y)] if w > 3 else [(x0, y)]  # the gaze: down and toward the scroll
        p.pxs(iris, '#3a6c7c')
        p.px(*iris[0], INK)
    p.pxs([(mid, 39), (mid, 40), (mid - 1, 42), (mid - 1, 43)], SKIN7[2])  # the bridge into the mask
    # The menpo wraps the face in the same turn: its ridge on the middle line, the far cheek a narrow
    # plane, the near one broad and following the jaw back toward the ear.
    hood = {(x, y) for x, y in body if 336 <= x <= 376 and 51 <= y <= 76}
    p.tone(hood, SUIT, lambda x, y: 0.55 - (x - 340) / 50 - (y - 46) / 60, 0.2)  # the collar under the mask
    menpo = poly((341, 48), (mid, 45), (360, 47), (371, 50), (372, 55), (368, 62), (361, 70), (352, 73), (346, 70), (342, 62), (340, 54))
    p.tone(menpo, PLATE[1:6], lambda x, y: (0.78 if x < mid else 0.55 - (x - mid) / 45) - (y - 47) / 50
           + (0.12 if x > mid and 49 <= y <= 56 and x < 362 else 0), 0.2)  # the far plane lit, the near one turning away
    edge = {(x, y) for x, y in menpo if any(q not in menpo for q in ((x - 1, y), (x + 1, y), (x, y + 1)))}
    p.pxs(edge, INK)
    p.pxs([(x, y) for x, y in menpo if (x, y - 1) not in menpo], ICE[3])  # its rim
    p.pxs([(mid - 1 + (y - 46) // 9, y) for y in range(46, 60)], PLATE[5])  # the nose's ridge, lit
    p.pxs([(mid + (y - 46) // 9, y) for y in range(46, 61)], PLATE[1])
    for k in range(3):  # the slits over the mouth, shorter on the far side
        y = 62 + k * 2
        p.line([(mid - 3 + k, y), (mid + 8 - k, y)], INK)
    p.line([(368, 58), (372, 70)], ICE[2])  # the cord that ties it


def advisor_hyoko():
    p = Scene(IW, IH)
    chapel(p)
    scroll(p)
    candle(p)
    body = master(p)
    for x in range(320, 352):  # the capture's crest: plain lacquer, the gold one over it
        for y in range(88, 112):
            if (x, y) in body and p.a[x, y] == rgb(PLATE[5]):
                p.px(x, y, PLATE[3])
    mon(p)
    head_(p, body)
    return reduce(p)
