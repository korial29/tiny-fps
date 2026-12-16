"""The Terran intro: the soldiers, snatched from their fleet, set down in the arena by the Dictator's
light. Approved at 320 x 120 (the user, 2026-12-16): the same composition, figures and colours here."""
import random

from scene import SIDES, Scene, box, ell, poly, stroke

from .arena import CX, FOOT, HALO, IH, IW, SANDY, arena, landing
from .kit import ANY, COBALT, INK, LIGHT, SILVER, SKIN, STONE, Z, cast, mirror, outline, plates

ARMOUR_TRIM = (INK, STONE[2], STONE[1], COBALT[5])


def terran():
    """How a marine's capture is inked here, his plates cobalt: modes.marine on this picture's ramps."""
    return [
        (lambda r, g, b, u, v: v < 0.135 and r > b * 1.2 and not (r > 200 and g < 130), SKIN, 0.12, 0.62),
        (lambda r, g, b, u, v: r > 200 and g > b * 1.35 and r > g * 1.15, LIGHT[2:], 0.4, 0.85),
        (lambda r, g, b, u, v: r > 70 and r > g * 1.3 or min(r, g, b) > 170, COBALT, 0.16, 0.85),
        (lambda r, g, b, u, v: max(r, g, b) > 90, SILVER[:4], 0.2, 0.8),
        (ANY, STONE, 0.02, 0.36),
    ]


def pauldron(p, lames, light, spec=None):
    """A marine's shoulder plate: angled lames, the top one bevelled, dark seams, a bright rivet, the
    polish's highlight on the side of the light."""
    return plates(p, [poly(*m) for m in lames], lambda x: light, ridge=None, ramp=COBALT[1:], trim=ARMOUR_TRIM, spec=spec)


def looking_up(p, cx, foot):
    """A marine seen from behind, just set down, his head tipped back to the throne, a glove shading
    his eyes: drawn, as no capture shows a back. Plates cobalt, undersuit black, the rifle hanging
    from his right hand. Laid out at half this size and scaled by 2."""
    z = 2
    q = lambda dx, dy: (cx + round(dx * z), top + round(dy * z))
    top = foot - 47 * z
    f = foot - top
    legs = poly(q(-6, 24), q(-1, 24), q(-2, 36), q(-7, 36))
    boots = poly(q(-7, 36), q(-2, 36), q(-2, 47), q(-9, 47))
    legs, boots = legs | mirror(legs, cx - 1), boots | mirror(boots, cx - 1)
    hips = box(*q(-6, 21), *q(5, 24))
    back = poly(q(-7, 10), q(-4, 9), q(3, 9), q(6, 10), q(5, 21), q(-6, 21))
    arm = mirror(poly(q(-11, 13), q(-7, 12), q(-7, 27), q(-10, 27)), cx - 1)
    raised = stroke([q(-10, 14), q(-13, 6)], 7) | stroke([q(-12, 6), q(-6, 2)], 7)
    arms = arm | raised
    gloves = ell(*q(-7, -1), *q(-3, 3)) | ell(*q(6, 27), *q(9, 31))
    neck = box(*q(-1, 6), *q(0, 10))
    head = ell(*q(-4, -1), *q(3, 7))
    rifle = stroke([q(7, 20), q(13, 43)], 5)
    every = legs | boots | hips | back | arms | gloves | neck | head | rifle
    t = lambda y: (y - top) / f
    p.tone(boots | hips | gloves, STONE, lambda x, y: 0.75 - t(y) * 0.4, 0.3)
    p.tone(rifle, SILVER[:4], lambda x, y: 0.9 - t(y) * 0.5, 0.2)
    p.line([q(8, 22), q(13, 41)], LIGHT[3])
    p.line([q(9, 25), q(10, 29)], SILVER[4])
    p.tone(legs | back | arms, COBALT, lambda x, y: 1.0 - t(y) * 0.75 - abs(x - cx + 3) / 70, 0.35)
    p.line([q(-1, 12), q(-1, 20)], COBALT[5])  # the spine's ridge
    p.line([(cx, q(0, 12)[1]), (cx, q(0, 20)[1])], COBALT[1])
    p.pxs([(x, y) for x, y in back if y in (q(0, 15)[1], q(0, 18)[1]) and abs(x - cx) > 2], COBALT[2])  # the back plate's lames
    p.pxs([(x, y) for x, y in back if y in (q(0, 15)[1] - 1, q(0, 18)[1] - 1) and abs(x - cx) > 2], COBALT[4])
    for kx in (-5, 3):  # the knee cops
        knee = ell(*q(kx - 1, 30), *q(kx + 2, 33))
        p.tone(knee, COBALT, lambda x, y: 0.8 - t(y), 0.3)
        p.pxs([(x, y) for x, y in knee if (x, y - 1) not in knee], COBALT[5])
    p.pxs([(x, y) for x, y in boots if y == q(0, 41)[1]], STONE[3])  # the boots' straps
    p.tone(head | neck, SKIN, lambda x, y: 0.95 - (y - top) / 22 - abs(x - cx + 2) / 30, 0.3)
    ears = ell(*q(-5, 3), *q(-4, 5)) | ell(*q(3, 3), *q(4, 5))
    p.tone(ears, SKIN, lambda x, y: 0.5, 0)
    p.pxs([(x, q(0, 6)[1] + 1) for x in range(q(-2, 0)[0], q(2, 0)[0])], SKIN[1])  # the skull's crease over the neck
    p.pxs([(x, y) for x, y in head if (x * 3 + y * 5) % 7 == 0 and y < q(0, 4)[1]], SKIN[2])  # his cropped hair
    outline(p, every | ears)
    for m in (arm, raised):  # the arms apart from the back
        p.pxs([(x, y) for x, y in m if (x + 1, y) in back or (x - 1, y) in back], INK)
    for x, y in every:  # the light of the column on his top edges
        if (x, y - 1) not in every:
            p.px(x, y, LIGHT[4] if y < foot - 22 else LIGHT[3])
    l0 = (q(-2, 10), q(-8, 10), q(-11, 12), q(-12, 15), q(-7, 14), q(-2, 13))
    l1 = (q(-7, 15), q(-12, 16), q(-11, 19), q(-7, 18))
    pauldron(p, [l0, l1], 0.7, spec=-1)
    pauldron(p, [tuple((2 * cx - 1 - x, y) for x, y in l) for l in (l0, l1)], 0.5)
    return every


def face_on(p, body, facing, h):
    """A brow, an eye and the set of the mouth on a marine's head, on the side he faces: the head is
    the top rows of skin."""
    a = p.a
    skin = {tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in SKIN}
    head = [q for q in body if a[q] in skin]
    top = min(y for x, y in head)
    brow = top + round(h * 0.05)
    row = [x for x, y in head if y == brow + 1]
    x = (max(row) - 3) if facing > 0 else (min(row) + 3)
    p.pxs([(x - 2, brow), (x - 1, brow), (x, brow), (x + 1, brow)], SKIN[0])
    p.px(x, brow + 1, '#ffffff')
    p.px(x - facing, brow + 1, SKIN[2])
    p.px(x + facing, brow + 1, SKIN[0])
    p.pxs([(x - facing, brow + 3), (x + facing, brow + 4)], SKIN[1])  # the cheekbone's shade
    p.pxs([(x - facing, brow + 6), (x, brow + 6), (x + facing, brow + 6)], SKIN[1])  # the set of his mouth


def forming(p, body, behind, top, cut, rnd):
    """A soldier still being set down: above `cut` he is bands of light, the arena still seen between them."""
    was = behind.load()
    for x, y in body | {(x + dx, y + dy) for x, y in body for dx, dy in SIDES}:
        if y < cut:
            t = (y - top) / (cut - top)
            band = (y - top) % 4
            if band == 0:
                p.px(x, y, LIGHT[5])
            elif band == 1 and rnd.random() < 0.3 + t:
                p.px(x, y, LIGHT[3])
            elif 0 <= x < p.w and 0 <= y < p.h:
                p.a[x, y] = was[x, y]
    for _ in range(60):  # motes still falling into him
        x, y = rnd.choice(sorted(body))
        if y < cut + 7:
            p.px(x + rnd.randint(-7, 7), y - rnd.randint(1, 13), LIGHT[5])


def intro_terran():
    p, rnd = Scene(IW, IH), random.Random(5)
    arena(p, rnd, ((77, 80), (CX, 60), (404, 80)))
    for fx in (77, CX, 404):
        landing(p, fx, 158, 32, rnd)
    # The soldiers: two set down, one still forming out of the light.
    rim = LIGHT[4]
    blue = terran()
    aim = p.figure('mode-art/aim_r', 48, 30, 132, blue, rim=rim, side=(0, -1), stable=True, o=INK)
    face_on(p, aim, 1, 132)
    pauldron(p, [Z((35, 32), (41, 28), (49, 29), (52, 35), (44, 36), (35, 37)),
                 Z((35, 37), (44, 36), (52, 35), (52, 40), (44, 41), (36, 43))], 0.5, spec=1)
    back = looking_up(p, CX, FOOT)
    behind = p.im.copy()
    chaser = p.figure('mode-art/chaser2', 344, 44, 120, blue, flip=True, rim=rim, side=(0, -1), stable=True, o=INK)
    face_on(p, chaser, -1, 120)
    pauldron(p, [Z((263, 41), (269, 37), (279, 39), (281, 44), (272, 45), (263, 47)),
                 Z((263, 47), (272, 45), (281, 44), (281, 49), (272, 51), (264, 52))], 0.4, spec=-1)
    forming(p, chaser, behind, 44, 72, rnd)
    bodies = aim | back | chaser
    for body in (aim, back, chaser):
        cast(p, body, max(y for x, y in body), *HALO, SANDY, skip=bodies)
    return p
