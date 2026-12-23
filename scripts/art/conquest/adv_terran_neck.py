"""The foot of the Terran advisor's neck, cleaned on the finished picture (the user, 2026-12-23: "an
outline round the neck on the left that is not logical"): the trace's grey rim down the neck's lit
edge and under the jaw. (The modelled collar, adv_terran_body.py, has no thread nor seam to clean.)

Then the collar's ring round it (the user, 2026-12-23: "round the black collar where it meets the
neck, it is cropped on the left"; the trace ended in a square corner there): one ellipse in the
table's view, wider than the neck, so the skin goes down into it, lowest at the front, its ends
rising past the neck's edges and behind it."""
import numpy as np

from .dictator_hd import ramp

JAW, FOOT = 147, 175  # from under the jaw to the collar
RING = (682.5, 160.0, 37.6, 13.6)  # the opening's middle and half axes
TILT = -0.05  # its left end a little lower: he leans to the globe
LIP = 5.5  # the ring's thickness at the front
NECK = (647, 719)  # the neck's edges
CLOTH = ('#030408', '#0a0c14', '#121a2a', '#1b2840', '#22324c', '#2a3c58')


def neck(c):
    for y in range(JAW, FOOT):
        row = c[y]
        skin = [x for x in range(636, 664) if row[x, 0] > 0.6 and row[x, 0] > row[x, 2] + 0.12]
        if not skin:
            continue
        x = skin[0]
        lit = row[x:x + 3].mean(0)
        for k in (1, 2):  # the rim is skin in the globe's light; one dark pixel past it, no line
            if row[x - k].max() > 0.22:
                row[x - k] = lit * (0.96 if row[x - k].max() > 0.5 else 0.45)


def oval(x, y, grow):
    """Px outside the ring's ellipse, `grow` px larger (negative inside)."""
    X, Y, a, b = RING
    a, b = a + grow, b + grow * 0.9
    u, v = (x - X) / a, (y - Y - TILT * (x - X)) / b
    k = np.hypot(u, v)
    return (k - 1) * k / np.maximum(np.hypot(u / a, v / b), 1e-6)


def collar(c):
    x0, y0, x1, y1 = 634, 148, 734, 186
    y, x = np.mgrid[y0:y1, x0:x1].astype(float)
    p = c[y0:y1, x0:x1]
    inner, outer = oval(x, y, 0), oval(x, y, LIP)
    front = y > RING[1] + TILT * (x - RING[0])
    neck = (x >= NECK[0]) & (x < NECK[1])
    chin = y < 151 + 0.75 * (x - 638)  # his jaw's line, before the ring on our left
    free = ~neck & ~((x < NECK[0]) & chin)  # where the ring's back shows, past the neck
    left = np.clip((RING[0] + 20 - x) / 60, 0, 1)  # towards the hologram
    # The skin in the collar's shade, then under it: no corner left below the ring.
    skin = neck & front & (inner < 0)
    p[skin] *= 1 - np.clip(1 + inner / 3.5, 0, 1)[skin][:, None] * np.array([0.34, 0.5, 0.6])  # warm: never grey
    under = front & (inner >= 0) & (outer < 6) & (p[..., 0] > p[..., 2] + 0.03) & (x < NECK[1] + 2)
    p[under] = ramp(0.2 + 0.12 * left, CLOTH)[under]
    # The opening past the neck's edges, dark; the lip, its top edge catching the light.
    hole = free & (inner < 0)
    p[hole] = ramp(np.full(x.shape, 0.03), CLOTH)[hole]
    up = np.clip(inner / 1.2, 0, 1) * np.clip((LIP - 0.5 - inner) / 3.2, 0, 1)  # a soft roll, not a line
    s = 0.18 + 0.12 * left + up * (0.22 + 0.08 * left)
    lip = (inner >= 0) & (outer < 0) & (front | free)
    p[lip] = ramp(s, CLOTH)[lip]
