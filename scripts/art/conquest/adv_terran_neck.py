"""The foot of the Terran advisor's neck, cleaned on the finished picture (the user, 2026-12-23: "an
outline round the neck on the left that is not logical"): the trace's grey rim down the neck's lit
edge and under the jaw, a blue thread under the neck and a seam in the collar's black."""
import numpy as np

JAW, FOOT = 147, 175  # from under the jaw to the collar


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
    y, x = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    thread = (y >= 173) & (y < 180) & (x > 640) & (x < 704) & (c[..., 2] > c[..., 0] + 0.1) & (c[..., 2] > 0.2)
    c[thread] = c[182, 690]
    for yy in range(FOOT, 192):  # the black of the modelled shoulder led into the trace's
        dark = np.array([xx for xx in range(634, 672) if c[yy, xx].max() < 0.2])
        if len(dark) < 6:
            continue
        t = ((dark - dark[0]) / (dark[-1] - dark[0]))[:, None]
        c[yy, dark] = c[yy, dark[:3]].mean(0) * (1 - t) + c[yy, dark[-3:]].mean(0) * t
