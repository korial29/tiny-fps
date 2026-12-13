"""The first coat of a portrait, traced from a capture of the class's model (the user, 2026-12-13).

The captures are the cut-out renders of the harness's `tiler` cameras, kept outside the repo in
~/dev/tiny-fps-refs/cast-art/ (or $CAST_ART_REFS). Each of the tile's pixels takes a step of a
ramp chosen by hand, from the capture's light there; the portrait's own file then draws the rest.
"""
import os

from PIL import Image

from art import N

REFS = os.environ.get('CAST_ART_REFS', os.path.expanduser('~/dev/tiny-fps-refs/cast-art'))


def capture(name, x, y, side):
    """The square of the capture at (x, y), `side` wide, as {(x, y): (r, g, b)} in tile pixels."""
    im = Image.open(os.path.join(REFS, 'cut_%s.png' % name)).crop((x, y, x + side, y + side))
    # Premultiplied by PIL's own RGBa, so the sky behind does not bleed into the edges.
    im = im.convert('RGBa').resize((N, N), Image.BOX).convert('RGBA')
    px = im.load()
    return {(i, j): px[i, j][:3] for j in range(N) for i in range(N) if px[i, j][3] > 127}


def light(c):
    return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255


def trace(pic, cap, region, ramp, lo=0.0, hi=1.0, gamma=1.0):
    """Paint the capture's pixels inside `region` along `ramp`, light `lo` its start and `hi` its end."""
    steps = ramp.split()
    for p in region:
        if p in cap:
            v = max(0.0, min(1.0, (light(cap[p]) - lo) / (hi - lo))) ** gamma
            pic.px(*p, steps[min(len(steps) - 1, int(v * len(steps)))])


def clean(pic, region, passes=1):
    """Single stray pixels take the colour most of their neighbours have: flat clusters, no noise."""
    for _ in range(passes):
        was = dict(pic.g)
        for x, y in region:
            near = [was.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if was.get((x, y)) not in near:
                best = max(set(near), key=near.count)
                if best and near.count(best) > 1:
                    pic.g[(x, y)] = best


def where(cap, test, region=None):
    """The capture's pixels whose colour passes test(r, g, b), as a mask (inside `region`)."""
    return {p for p, c in cap.items() if test(*c) and (region is None or p in region)}


def halo(pic, body, dark, lit=None, side=((1, 0), (0, -1))):
    """The figure cut from its backdrop: a line of `dark` outside it, and `lit` along its own edge
    on the side(s) the backdrop's light comes from."""
    if lit:
        pic.rim(body, lit, side)
    pic.edge(body, dark)
