"""The Terran advisor's shoulder plates, painted whole over the trace (the user, 2026-12-21: not
cropped where the arm comes out; not two round discs; then not stacked pancakes): each one shell
wrapping the round of the shoulder, a piece of a sphere about a head wide shaded as one, its top on
the shoulder's line, short of the neck, its lower edge curving down across the arm; one lame under
it following the same curve. Not mirrored: the left one bigger and lower, turned more to us. Moved
out of adv_terran_arm.py when the arms were modelled again (the user, 2026-12-23), pixel for pixel:
their scuffs and scratches, once drawn at random with the arms', are kept as a list."""
import numpy as np

from .advisor_hd import H, W, noise
from .dictator_hd import ramp
from .realism import blur, grid, hexf

LIGHT = np.array([388.0, 240.0, 140.0])  # the hologram's centre, in front of the table
PLATE = ('#03061c', '#0c1a66', '#1c32a8', '#3a5ad8', '#6a88ff', '#b8c8ff')
SUIT = ('#030408', '#0a0c14', '#171a26', '#262a3a', '#3a4054')
HOLO_LIGHT = np.array([0.45, 0.75, 1.0])
DAWN = np.array([1.0, 0.66, 0.38])
SCREEN = np.array([0.30, 0.42, 0.85])
# Each shell: its sphere (centre, radius); its middle, the neck's side and which side the neck is on;
# its lower edge, how far it sags, half its width; its top.
SHELLS = (((582, 210, 44), (570, 622, 1), (238, 7, 40), (586, 174)),
          ((797, 213, 47), (812, 752, -1), (244, 7, 42), (792, 176)))
# The scuffs: a start, then the drop of each pixel to its right.
SCUFFS = ((563, 245, '11'), (792, 201, '11'), (771, 218, '1'), (781, 253, '0'), (606, 210, '1'), (612, 207, '10'),
          (566, 251, '01'), (782, 225, '01'), (825, 209, '0'), (567, 212, '1'), (573, 206, '0'),
          (589, 223, '000'), (772, 188, '001'), (798, 255, '100'), (561, 229, '001'), (584, 190, '11'),
          (597, 233, '100'), (607, 214, '1'), (771, 182, '001'), (564, 245, '01'), (756, 203, '01'),
          (795, 204, '011'), (540, 208, '11'), (616, 199, '011'), (830, 200, '000'), (547, 234, '00'),
          (773, 192, '11'), (794, 179, '01'), (835, 231, '001'), (787, 225, '1'), (820, 218, '10'),
          (797, 182, '10'), (797, 240, '0'), (815, 191, '1'), (792, 199, '01'), (782, 205, '00'),
          (613, 184, '1'), (797, 233, '00'), (583, 178, '111'), (774, 198, '100'), (806, 194, '0'),
          (587, 251, '00'), (549, 235, '011'), (779, 186, '10'), (604, 183, '1'), (763, 237, '00'),
          (805, 195, '1'), (551, 199, '10'), (560, 218, '101'), (797, 223, '001'), (614, 200, '011'),
          (598, 251, '110'), (567, 219, '10'), (807, 182, '00'), (839, 220, '0'), (837, 233, '100'),
          (818, 258, '101'), (772, 201, '1'), (770, 216, '011'), (591, 197, '1'), (611, 194, '111'),
          (593, 189, '1'), (772, 231, '0'), (780, 248, '00'), (593, 202, '010'), (582, 239, '00'),
          (758, 214, '1'), (595, 239, '000'), (801, 215, '1'), (578, 212, '11'), (584, 180, '1'),
          (799, 235, '10'), (568, 188, '00'), (800, 196, '0'), (768, 213, '1'), (822, 232, '001'),
          (600, 250, '1'), (772, 187, '10'), (801, 192, '0'), (795, 235, '11'), (592, 239, '011'),
          (806, 225, '000'), (606, 187, '111'), (571, 249, '11'), (565, 205, '100'), (567, 188, '01'),
          (821, 188, '00'), (608, 182, '011'), (815, 224, '01'), (793, 198, '01'), (824, 239, '1'),
          (785, 194, '01'), (783, 214, '01'), (795, 210, '0'), (837, 230, '10'), (815, 213, '0'),
          (771, 230, '100'), (818, 190, '10'), (767, 207, '101'), (809, 190, '1'), (785, 251, '10'))
# The scratches: a start, an angle, a length.
SCRATCHES = ((813, 230, 0.325, 4), (811, 233, 0.487, 5), (785, 208, 1.743, 5), (796, 228, -0.324, 6),
          (618, 225, 1.345, 4), (589, 226, 1.332, 6), (812, 218, 1.129, 3), (590, 187, 1.594, 6),
          (563, 196, -0.482, 4), (770, 189, -0.538, 5), (575, 212, 1.381, 3), (778, 233, 1.871, 4),
          (823, 198, 1.31, 5), (557, 206, -0.437, 4), (796, 220, 0.157, 6), (588, 231, -0.241, 4),
          (780, 188, -0.591, 4), (580, 204, 2.066, 4), (544, 201, 0.022, 3), (780, 203, -0.151, 3),
          (789, 240, 1.574, 4), (608, 183, 1.593, 4), (805, 249, 0.568, 3), (816, 194, 0.366, 4),
          (784, 205, 1.652, 4))


def shells():
    """Both shells and their lames: the mask, the height, the normal, which piece, and each shell's
    lower edge with its side of the neck."""
    y, x = grid(H, W)
    z, n, piece, edges = np.full((H, W), -1e9), np.zeros((H, W, 3)), np.full((H, W), -1), []

    def dome(cx, cy, R, keep, z0, k):
        X, Y = (x - cx) / R, (y - cy) / R
        zz = np.sqrt(np.clip(1 - X * X - Y * Y, 0, None))
        nn = np.stack([X, Y, zz + 1e-3], -1)
        nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        win = keep & (X * X + Y * Y < 1) & (z0 + zz * R > z)
        z[win], n[win], piece[win] = (z0 + zz * R)[win], nn[win], k

    for i, ((cx, cy, R), (ax, neck, side), (rim, sag, half), (tx, ty)) in enumerate(SHELLS):
        edge_ = rim + sag * (1 - np.clip((x - ax) / half, -1, 1) ** 2)  # the lower edge, sagging over the arm
        crown = ty + 26 * ((x - tx) / R) ** 2  # its top, the shoulder's gentle arch, not the sphere's
        bow = 14 * ((y - cy + 6) / R) ** 2  # the inner edge rounded towards the chest
        inner = (x < neck - bow) if side > 0 else (x > neck + bow)
        dome(cx, cy, R, inner & (y < edge_) & (y > crown), 34, 2 * i)
        dome(cx, cy + 3, R + 2, inner & (y >= edge_ - 1) & (y < edge_ + 10) & (np.abs(x - ax) < half * 0.85), 33.5, 2 * i + 1)
        edges.append((edge_, inner))
    return piece >= 0, z, n, piece, edges


def lit(m, z, n, piece):
    """Their colour: the hologram's point light (diffuse, a sheen), its fall-off with distance, the
    dawn on the tops, the screens' cool on the far side, the fold between a shell and its lame."""
    y, x = grid(H, W)
    Ld = LIGHT - np.stack([x, y, z], -1)
    dist = np.linalg.norm(Ld, axis=-1, keepdims=True)
    Ld = Ld / dist
    nl = (n * Ld).sum(-1)
    att = np.exp(-dist[..., 0] / 420)
    spec = np.clip(2 * nl * n[..., 2] - Ld[..., 2], 0, 1)
    top = np.clip(n @ np.array([0.1, -0.9, 0.1]), 0, 1)
    far = np.clip(n @ np.array([0.9, 0.0, 0.2]), 0, 1)
    ao = np.clip((blur(np.where(m, z, 0), 2) / np.maximum(blur(m.astype(float), 2), 1e-3) - z) / 7, 0, 1) * m
    c = ramp(0.1 + 0.78 * np.clip(nl, 0, 1) * (0.35 + 0.9 * att) - 0.25 * ao, PLATE)
    c += (0.18 * spec ** 14 * att * 1.6)[..., None] * HOLO_LIGHT + (0.18 * top ** 3)[..., None] * DAWN
    c += (0.10 * far ** 2)[..., None] * SCREEN
    crease = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        near, nz = (np.roll(np.roll(a, dy, 0), dx, 1) for a in (piece, z))
        crease |= m & (near >= 0) & (near != piece) & (nz > z + 1.0)
    c[crease] *= 0.35
    deep = np.zeros((H, W), bool)  # and a pixel deeper under a piece well in front
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        by, nz, nz2 = (np.roll(np.roll(a, k * dy, 0), k * dx, 1) for a, k in ((crease, 1), (np.where(crease, -1e9, z), 1), (z, 2)))
        deep |= m & ~crease & by & (nz < z + 0.5) & (z < nz2 - 3)
    c[deep] *= 0.6
    return c


def worn(c, m):
    """The plates' wear as on the traced armour round them (the user, 2026-12-21: not smooth
    plastic): a grain, scuffs, pale scratches."""
    c *= (1 + 0.1 * noise(H, W, 22, 1))[..., None]
    for x, y, drops in SCUFFS:
        for k, d in enumerate(drops):
            p = y + int(d), x + k
            if m[p]:
                c[p] = c[p] * 0.35 + hexf('#050a2a') * 0.4
    for x, y, ang, n in SCRATCHES:
        for k in range(n):
            p = int(round(y + np.sin(ang) * k)), int(round(x + np.cos(ang) * k))
            if m[p]:
                c[p] = c[p] * 0.45 + hexf('#9ab0ff') * 0.55


def traced(c, body):
    """The traced shoulder plates: the cobalt reached from a point on each, the holes of their shine
    filled."""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    cob = body & (b > r + 0.12) & (b > g + 0.03)
    out = np.zeros((H, W), bool)
    for seed, (x0, x1, y0, y1) in (((590, 195), (530, 630, 150, 300)), ((790, 200), (720, 850, 150, 300))):
        lim = np.zeros((H, W), bool)
        lim[y0:y1, x0:x1] = cob[y0:y1, x0:x1]
        m = np.zeros((H, W), bool)
        m[seed[1], seed[0]] = True
        while True:
            n = (m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & lim
            if (n == m).all():
                break
            m = n
        out |= m
    closed = blur(out.astype(float), 3) > 0.35
    return (closed & body) | out


def pauldrons(c, body, back):
    """What the shells leave of the traced plates turned to the undersuit's shoulder under them.
    Returns the body's mask, the shells' and their colours, to be laid over the arms."""
    y, x = grid(H, W)
    pads = traced(c, body)
    m, z, n, piece, edges = shells()
    lum = c @ np.array([0.3, 0.59, 0.11])
    grey = body & (np.abs(c[..., 0] - c[..., 2]) < 0.14) & (lum > 0.3) & (x > 560) & (x < 645) & (y > 165) & (y < 215)
    # Only on his right (our left): on his left the traced plate meets the collar (the user,
    # 2026-12-21: it had gone).
    rest = (pads | grey) & ~m & (x < 700)  # with the traced plate's grey shine
    c[rest] = ramp(np.clip(lum * 1.3, 0, 1), SUIT)[rest]
    # The traced pad's tip left above the shell on his right is the room again (the user,
    # 2026-12-21: a dark spike over the pauldron by the neck).
    above = rest & (x < 618) & (np.cumsum(m, axis=0) == 0)
    c[above] = back[above]
    col = lit(m, z, n, piece)
    # Each pauldron's rolled rim along its lower edge: the shell's single trim, a lit lip and a dark
    # groove, a little above its lower edge, and its edge's shade over the lame.
    for edge_, inner in edges:
        for off, k, colr in ((-6, 0.45, '#a8b8ff'), (-5, 0.5, '#050a2a')):
            t = m & inner & (np.abs(y - (edge_ + off)) < 0.5)
            col[t] = col[t] * (1 - k) + hexf(colr) * k
        for k, f in ((0, 0.45), (1, 0.65), (2, 0.85)):
            col[m & inner & (np.abs(y - (edge_ + 1 + k)) < 0.5)] *= f
    worn(col, m)
    top, under = m & ~np.roll(m, 1, 0), m & ~np.roll(m, -1, 0)
    col[top] = col[top] * 0.45 + hexf('#a8b8ff') * 0.55
    col[under] = col[under] * 0.4 + hexf('#050a2a') * 0.4
    return body & ~above, m, col
