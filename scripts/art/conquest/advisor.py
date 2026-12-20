"""What the 480 x 180 advisors shared (the advisors are realistic at 960 x 360 since 2026-12-20,
advisor_hd.py; lost.py still uses step()): a skin ramp, hair painted over a traced head, steps along a
ramp for painted lines, and the palette's cap."""

# Skin, from the crease to the lit forehead: seven steps, warm, for faces lit by a cold light too.
SKIN7 = ['#241216', '#4a2824', '#74422f', '#a06446', '#c68866', '#e4ae8a', '#f6d2b0']


def hair(p, region, ramp, rough=0.25, seed=0, gain=1.35):
    """Hair over what is drawn: each pixel keeps how lit it is, read off its colour, and takes the
    hair's ramp at that light, broken by strands."""
    from .relief import noise
    for x, y in region:
        r, g, b = p.a[x, y]
        lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
        v = lum * gain + rough * noise(x + seed, y * 3)
        p.px(x, y, ramp[max(0, min(len(ramp) - 1, int(v * len(ramp))))])


def step(p, pts, ramp, by=-1):
    """Move each pixel `by` steps along `ramp` (darker when negative), if its colour is on it."""
    from scene import rgb
    at = {rgb(c): i for i, c in enumerate(ramp)}
    for x, y in pts:
        if 0 <= x < p.w and 0 <= y < p.h and p.a[x, y] in at:
            p.a[x, y] = rgb(ramp[max(0, min(len(ramp) - 1, at[p.a[x, y]] + by))])


def reduce(p, n=64):
    """Keep the picture to n colours: the rarest are merged into the nearest kept one."""
    seen = sorted(p.im.getcolors(p.w * p.h), reverse=True)
    kept = [c for _, c in seen[:n]]
    near = {c: min(kept, key=lambda k: sum((a - b) ** 2 for a, b in zip(c, k))) for _, c in seen[n:]}
    if near:
        for y in range(p.h):
            for x in range(p.w):
                c = p.a[x, y]
                if c in near:
                    p.a[x, y] = near[c]
    return p
