"""The first coat of a portrait, traced from a capture of the class's model (the user, 2026-12-13).

The captures are the cut-out renders of the harness's `tiler` cameras, kept outside the repo in
~/dev/tiny-fps-refs/cast-art/ (or $CAST_ART_REFS). Each of the tile's pixels takes a step of a
ramp chosen by hand, from the capture's light there; the portrait's own file then draws the rest.
"""
import os

from PIL import Image

from art import BAYER, N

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


def chrome(pic, cap, region, centre, radii, sky, horizon, ground, spec, key=(-0.5, -0.6, 0.62), lo=0.05, hi=0.9, wear=0.35, band=(-0.5, 0.1), dither=0.0):
    """Polished metal over the capture (the user, 2026-12-19: realistic tiles, as the conquest's
    redraw): the shell as an ellipsoid round `centre` that mirrors its surroundings, the bright
    `sky` on the faces turned up, a dark band of the `horizon` across the middle, the `ground`
    under, a hard `spec` spot of the key light; the capture's own scratches and dents ride on it
    (`wear`, in ramp steps of each ramp's 0..1)."""
    (cx, cy), (rx, ry) = centre, radii
    lx, ly, lz = key
    hx, hy, hz = lx, ly, lz + 1
    hn = (hx * hx + hy * hy + hz * hz) ** 0.5
    hx, hy, hz = hx / hn, hy / hn, hz / hn
    for x, y in region:
        nx, ny = (x - cx) / rx, (y - cy) / ry
        q = nx * nx + ny * ny
        if q > 0.97:
            nx, ny, q = nx / q ** 0.5 * 0.985, ny / q ** 0.5 * 0.985, 0.97
        nz = (1 - q) ** 0.5
        # The reflected view ray's height picks what the shell mirrors there.
        ry_ = 2 * nz * ny
        s = max(0.0, nx * hx + ny * hy + nz * hz) ** 40
        c = (light(cap[(x, y)]) - lo) / (hi - lo) - 0.5 if (x, y) in cap else 0.0
        if dither:
            c += (BAYER[y & 3][x & 3] / 16 - 0.47) * dither
        if s > 0.55:
            ramp, v = spec, 0.6 + s
        elif ry_ < band[0]:
            ramp, v = sky, (band[0] - ry_) * 1.1 + max(0, nx * lx + ny * ly + nz * lz) * 0.45 - 0.1
        elif ry_ < band[1]:
            ramp, v = horizon, 0.85 - (ry_ - band[0]) / (band[1] - band[0]) * 0.7
        else:
            ramp, v = ground, 0.25 + max(0, nx * lx + ny * ly + nz * lz) * 0.7 - (q - 0.5) * 0.4
        steps = ramp.split()
        v = max(0.0, min(0.9999, v + c * wear))
        pic.px(x, y, steps[int(v * len(steps))])


def model(pic, cap, region, ramp, centre, radii, lo=0.0, hi=1.0, mix=0.5, key=(-0.5, -0.6, 0.62), amb=0.12, gamma=1.0, dither=0.0):
    """The capture's light blended with a rounded form lit by the key (the user, 2026-12-19):
    the capture keeps the features, the form gives the volume a flat capture lacks."""
    (cx, cy), (rx, ry) = centre, radii
    lx, ly, lz = key
    steps = ramp.split()
    for x, y in region:
        nx, ny = (x - cx) / rx, (y - cy) / ry
        q = min(1.0, nx * nx + ny * ny)
        nz = (1 - q) ** 0.5
        f = amb + (1 - amb) * max(0.0, nx * lx + ny * ly + nz * lz)
        c = max(0.0, min(1.0, (light(cap[(x, y)]) - lo) / (hi - lo))) ** gamma if (x, y) in cap else f
        v = mix * f + (1 - mix) * c
        if dither:
            v += (BAYER[y & 3][x & 3] / 16 - 0.47) * dither / len(steps)
        pic.px(x, y, steps[max(0, min(len(steps) - 1, int(v * len(steps))))])
