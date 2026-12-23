"""The foot of the Terran advisor's neck, cleaned on the finished picture (the user, 2026-12-23: "an
outline round the neck on the left that is not logical"): the trace's grey rim down the neck's lit
edge and under the jaw. (The modelled collar, adv_terran_body.py, has no thread nor seam to clean.)"""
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
