"""The light of the conquest's realistic pictures (the user, 2026-12-19: "un rendu encore plus
réaliste", piloted on the Krigare intro at 960 x 360): the picture is lit in floating point, then
brought back to a pixel-art palette.

- A float canvas (numpy, H x W x 3, 0..1) takes the scene's light: one key light, its falloff, a
  rim on the figures, soft cast shadows, haze in the distance.
- What is still drawn at 480 x 180 (the stands, the rail, the poles) is enlarged with Scale2x, which
  rounds its diagonals instead of doubling its pixels into blocks, before the light goes over it.
- Figures are traced at the full size from the game's captures: the capture's own shading gives
  their volume, each material (lacquer, steel, hide, cloth) its colour and its shine.
- The end: at most PALETTE colours (the game codes a pixel as one of scene.KEYS' 90 characters),
  picked by median cut and laid with an ordered dither, so gradients stay pixel art."""
import math
import os

import numpy as np
from PIL import Image

from scene import BAYER, REFS, rgb

# The data's 90 characters (scene.KEYS) cap a picture's colours; two are left for safety.
PALETTE = 88
B4 = np.array(BAYER, dtype=float) / 16 - 0.47


def hexf(c):
    return np.array(rgb(c), dtype=float) / 255


def scale2x(im):
    """Scale2x (EPX) of a PIL RGB picture: each pixel becomes four, its corners taking a neighbour's
    colour where two neighbours agree, so slopes stay slopes."""
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    c = (a[..., 0] << 16) | (a[..., 1] << 8) | a[..., 2]
    p = np.pad(c, 1, mode='edge')
    B, D, E, F, H = p[:-2, 1:-1], p[1:-1, :-2], p[1:-1, 1:-1], p[1:-1, 2:], p[2:, 1:-1]
    e0 = np.where((D == B) & (B != F) & (D != H), D, E)
    e1 = np.where((B == F) & (B != D) & (F != H), F, E)
    e2 = np.where((D == H) & (D != B) & (H != F), D, E)
    e3 = np.where((H == F) & (D != H) & (B != F), F, E)
    h, w = c.shape
    out = np.zeros((h * 2, w * 2), dtype=np.int32)
    out[0::2, 0::2], out[0::2, 1::2], out[1::2, 0::2], out[1::2, 1::2] = e0, e1, e2, e3
    return np.stack([(out >> 16) & 255, (out >> 8) & 255, out & 255], -1).astype(float) / 255


def blur(m, r):
    """A box blur of radius r, three times (about a Gaussian), of a 2D array."""
    for _ in range(3):
        for axis in (0, 1):
            c = np.cumsum(np.pad(m, [(r + 1, r) if k == axis else (0, 0) for k in (0, 1)], mode='edge'), axis=axis)
            m = (np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis) - np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)) / (2 * r + 1)
    return m


def grid(h, w):
    return np.mgrid[0:h, 0:w].astype(float)


def beam_field(h, w, top, foot, w0, w1):
    """For a beam from `top` (w0 wide) to `foot` (w1 wide): each pixel's distance from its axis in
    half widths, and its place along it (0 at the top, 1 at the foot; outside 0..1 off the beam)."""
    y, x = grid(h, w)
    (tx, ty), (fx, fy) = top, foot
    t = (y - ty) / (fy - ty)
    cx = tx + (fx - tx) * t
    hw = (w0 + (w1 - w0) * np.clip(t, 0, 1)) / 2
    # The axis leans: measure across it, not along the row.
    lean = np.hypot(fx - tx, fy - ty) / (fy - ty)
    return np.abs(x - cx) / hw / lean, t


GROW = 160  # figure()'s room round a pose's capture, in its pixels (conquest-art/run/cut.py's PAD)


def swayed(src, pitch, turn, rise):
    """A rifleman's capture (facing right, RGBa) with GROW of room round it and his upper body moved
    (the user, 2026-12-21: a watch that breathes): his head, arms and rifle turn as one round his
    shoulders, `pitch` degrees down, his reach drawn in to `turn` of itself as he looks aside, and rise by `rise` of
    his height; it fades out down his waist, so his hips and feet stay and nothing comes apart."""
    a = np.asarray(src).astype(float)
    bh, bw = a.shape[:2]
    a = np.pad(a, ((GROW + 1, GROW + 1), (GROW + 1, GROW + 1), (0, 0)))
    y, x = np.mgrid[0:bh + 2 * GROW, 0:bw + 2 * GROW].astype(float)
    x, y = x - GROW, y - GROW
    px, py, r = 0.14 * bh, 0.2 * bh, math.radians(pitch)
    k = np.clip((0.45 - y / bh) / 0.13, 0, 1)
    k = k * k * (3 - 2 * k)
    dx, dy = x - px, y + rise * bh - py  # where each pixel comes from
    fx, fy = (dx * math.cos(r) + dy * math.sin(r)), dy * math.cos(r) - dx * math.sin(r)
    fx = np.where(fx > 0, fx / turn, fx)
    sx, sy = x + k * (px + fx - x) + GROW + 1, y + k * (py + fy - y) + GROW + 1
    sx, sy = np.clip(sx, 0, a.shape[1] - 2), np.clip(sy, 0, a.shape[0] - 2)
    ix, iy = sx.astype(int), sy.astype(int)
    tx, ty = (sx - ix)[..., None], (sy - iy)[..., None]
    out = (a[iy, ix] * (1 - tx) + a[iy, ix + 1] * tx) * (1 - ty) + (a[iy + 1, ix] * (1 - tx) + a[iy + 1, ix + 1] * tx) * ty
    return Image.frombytes('RGBa', (out.shape[1], out.shape[0]), np.round(out).astype('uint8').tobytes())


def figure(ref, h, flip=False, grow=0, sway=None):
    """A capture scaled to h pixels high (premultiplied, so its edge does not bleed): its colours
    (0..1), its luma and its mask. `grow`: the capture has GROW of its own pixels of room on each side
    (a pose whose limbs leave the box of the picture's own, actors.py); h is still the box's height
    without it, and `grow` pixels of that room are kept round the figure, on the same pixel grid.
    `sway`: swayed()'s move, for a capture cut close; it makes the room."""
    src = Image.open(os.path.join(REFS, ref + '.png'))
    if sway:
        src = swayed(src.convert('RGBa'), *sway)
    if grow:
        bw, bh = src.width - 2 * GROW, src.height - 2 * GROW
        w = round(bw * h / bh)
        kx, ky = grow * bw / w, grow * bh / h
        s = src.convert('RGBa').resize((w + 2 * grow, h + 2 * grow), Image.BOX,
                                       box=(GROW - kx, GROW - ky, GROW + bw + kx, GROW + bh + ky))
    else:
        s = src.convert('RGBa').resize((round(src.width * h / src.height), h), Image.BOX)
    s = np.asarray(s.convert('RGBA')).astype(float) / 255
    if flip:
        s = s[:, ::-1]
    rgbf, alpha = s[..., :3], s[..., 3]
    luma = rgbf @ np.array([0.3, 0.59, 0.11])
    m = alpha > 0.5
    # Lone pixels off the body go.
    n = sum(np.roll(np.roll(m, dy, 0), dx, 1) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    return rgbf, luma, m & (n >= 2)


def paste(canvas, cover, colour, mask, x, y):
    """Put `colour` (h x w x 3) where `mask` is, its top left at (x, y), clipped to the canvas;
    `cover` (H x W) records it."""
    H, W = cover.shape
    h, w = mask.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    sub = mask[y0 - y:y1 - y, x0 - x:x1 - x]
    canvas[y0:y1, x0:x1][sub] = colour[y0 - y:y1 - y, x0 - x:x1 - x][sub]
    cover[y0:y1, x0:x1] |= sub


def place(mask, x, y, H, W):
    """`mask` put on a H x W canvas at (x, y)."""
    out = np.zeros((H, W), bool)
    h, w = mask.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    out[y0:y1, x0:x1] = mask[y0 - y:y1 - y, x0 - x:x1 - x]
    return out


def edge(m, dx, dy, reach=1):
    """The pixels of mask m with nothing of m within `reach` towards (dx, dy)."""
    out = m.copy()
    for k in range(1, reach + 1):
        out &= ~np.roll(np.roll(m, -dy * k, 0), -dx * k, 1)
    return out


def selout(canvas, m, dark=0.3):
    """An outline round mask m in a dark of the colour it borders, not a flat ink: the realistic
    pictures' line."""
    out = np.zeros_like(m)
    acc = np.zeros(canvas.shape)
    n = np.zeros(m.shape)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sm = np.roll(np.roll(m, dy, 0), dx, 1)
        sc = np.roll(np.roll(canvas, dy, 0), dx, 1)
        ring = sm & ~m
        out |= ring
        acc[ring] += sc[ring]
        n[ring] += 1
    canvas[out] = acc[out] / n[out][:, None] * dark + np.array([0.02, 0.01, 0.03]) * (1 - dark)
    return out


def shadow(canvas, body, foot, light, ground, strength=0.62, length=0.34, soft=3, cast=None):
    """The soft shadow a figure (mask `body`, its feet at row `foot`) throws on the ground (rows
    below `ground`) from a light at `light`, high behind it: towards us and away from the light.
    `cast`: the mask that throws it when it is not the body's own, whose feet alone then touch the
    ground (another pose of a figure: its long faint shadow would twinkle, actors.py)."""
    H, W = body.shape
    lx, ly = light
    ys, xs = np.nonzero(body if cast is None else cast)
    hgt = foot - ys
    keep = hgt >= 0
    xs, ys, hgt = xs[keep], ys[keep], hgt[keep]
    sx = np.round(xs + (xs - lx) * hgt / (foot - ly) * 0.8).astype(int)
    sy = np.round(foot + hgt * length).astype(int)
    ok = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H)
    s = np.zeros((H, W))
    tall = max(1, hgt.max())
    np.maximum.at(s, (sy[ok], sx[ok]), 1 - 0.55 * hgt[ok] / tall)
    s = np.clip(blur(s, soft) * 2.2, 0, 1)
    contact = np.zeros((H, W))  # the dark where the soles meet the ground
    feet = body & (np.arange(H)[:, None] >= foot - 4)
    contact[np.clip(np.nonzero(feet)[0] + 4, 0, H - 1), np.nonzero(feet)[1]] = 1
    s = np.maximum(s, np.clip(blur(contact, 2) * 3, 0, 1))
    s[:ground] = 0
    s[body] = 0
    canvas *= (1 - strength * s)[..., None]


def quantise(canvas, n=PALETTE, dither=0.7, keep=(), look=None, calm=None):
    """The float canvas as a PIL picture of at most n colours: a median cut palette (plus the
    `keep` colours, exact), each pixel the nearest after an ordered dither of `dither` of the
    palette's step. `look`: a dict that keeps the palette of the first picture cut with it for the
    ones after, so another pose of a scene changes only its own pixels (actors.py). `calm` (mask, share): a
    lighter dither there, so faces and cloth stay clean (the intros' figures, 2026-12-23)."""
    rgb8 = np.clip(canvas * 255 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(rgb8)
    q = im.quantize(colors=n - len(keep), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * (n - len(keep))], dtype=float).reshape(-1, 3)
    pal = np.unique(np.vstack([pal] + [np.array(rgb(c), dtype=float)[None] for c in keep]), axis=0)
    if look is not None:
        pal = look.setdefault('palette', pal)
    H, W, _ = canvas.shape
    y, x = grid(H, W)
    off = B4[y.astype(int) & 3, x.astype(int) & 3][..., None] * dither * 22
    if calm is not None:
        off[calm[0]] *= calm[1]
    src = canvas * 255 + off
    best = np.zeros((H, W), int)
    bd = np.full((H, W), np.inf)
    for k, c in enumerate(pal):
        d = ((src - c) ** 2 * np.array([0.3, 0.59, 0.11]) * 3).sum(-1)
        better = d < bd
        best[better], bd[better] = k, d[better]
    return Image.fromarray(pal[best].astype(np.uint8))


class Picture:
    """What the pictures' modules return: its PIL picture as `im`."""
    def __init__(self, im):
        self.im = im
