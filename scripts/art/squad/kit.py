"""What the nine squad tiles share: the captures, the coats traced over them, the types' backdrops.

The captures are cut-outs of the game's models holding the squad's own weapon, 500 x 500, kept with
the class tiles' in ~/dev/tiny-fps-refs/cast-art/ (cut_sq_<m|n|h><0|1|2>.png; squad/ there has the
capture jobs, the two poses pinned for the tiles and the cutter).
"""
import os

from PIL import Image

from art import ALL, N, Pic, box, depth, ell, poly, stroke  # noqa: F401
from trace import REFS, light, trace, where  # noqa: F401


def shot(name, x, y, side, lean=0):
    """The square of the cut-out at (x, y), `side` wide, leant `lean` degrees (> 0 to the left)
    about its middle, whole: {(x, y): (r, g, b)} in tile pixels."""
    im = Image.open(os.path.join(REFS, 'cut_sq_%s.png' % name)).convert('RGBa')
    if lean:
        im = im.rotate(lean, Image.BICUBIC, center=(x + side / 2, y + side / 2))
    px = im.crop((x, y, x + side, y + side)).resize((N, N), Image.BOX).convert('RGBA').load()
    return mend({(i, j): px[i, j][:3] for j in range(N) for i in range(N) if px[i, j][3] > 127})


def mend(cap, most=6):
    """The pinholes of a cut-out (dirt on a plate, a seam) filled with a neighbour's colour."""
    out, seen = dict(cap), set()
    for s in sorted(ALL - set(cap)):
        if s in seen:
            continue
        seen.add(s)
        part, todo = [], [s]
        while todo:
            x, y = todo.pop()
            part.append((x, y))
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in ALL and q not in cap and q not in seen:
                    seen.add(q)
                    todo.append(q)
        if len(part) <= most and not any(x in (0, N - 1) or y in (0, N - 1) for x, y in part):
            for x, y in sorted(part):
                out[(x, y)] = next(out[q] for q in ((x - 1, y), (x, y - 1), (x + 1, y), (x, y + 1)) if q in out)
    return out


def clean(p, region, passes=1):
    """trace.py's clean(), its ties settled in one order: a set's own changes from run to run."""
    for _ in range(passes):
        was = dict(p.g)
        for x, y in region:
            near = [was.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if was.get((x, y)) not in near:
                best = max(near, key=near.count)
                if best and near.count(best) > 1:
                    p.g[(x, y)] = best


def coat(p, cap, region, ramp, lo=0.0, hi=1.0, gamma=1.0, passes=1):
    """One material: traced along its ramp, then cleaned to flat clusters."""
    trace(p, cap, region, ramp, lo, hi, gamma)
    clean(p, region & set(cap), passes)


def seam(p, a, b, k):
    """A line of k on mask a where it meets mask b: touching shapes of one value told apart."""
    for x, y in a:
        if any((x + dx, y + dy) in b for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            p.px(x, y, k)


def wind(p, k, lines):
    """The Scouts' backdrop: streaks of the wind of his run, each (x, y, length), falling to the left."""
    for x, y, n in lines:
        p.line([(x, y), (x + n, y - n // 4)], k)


def blast(p, ramp, cx, cy, r, embers=()):
    """The Heavy's backdrop: the fire of a blast behind him, banded, its embers."""
    p.ball({q for q in ALL if ((q[0] - cx) ** 2 + ((q[1] - cy) * 1.15) ** 2) < r * r}, cx, cy, r, r / 1.15, ramp, (0, 0, 1), 0.0, dither=0.9)
    for x, y, k in embers:
        p.px(x, y, k)


def glare(p, m, steps):
    """A blown highlight of the capture brought back to a form: `steps` from its edge inwards."""
    d = depth(m)
    for q, k in d.items():
        p.px(*q, steps[min(len(steps), k) - 1])


def bleed(cap, most=0.36):
    """The body without the sky's light bled into its edge: a dark suit's bright outer pixels go."""
    body = set(cap)
    for _ in range(2):
        body -= {q for q in body if light(cap[q]) > most and any((q[0] + dx, q[1] + dy) not in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    return body


def outline(p, body, k='o'):
    """The line round the figure, with the lone backdrop pixels its steps leave closed."""
    p.edge(body, k)
    line = {(x + dx, y + dy) for x, y in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))} | set(body)
    for _ in range(2):
        gaps = {(x, y) for x, y in ALL - line if sum((x + dx, y + dy) in line for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) > 2}
        p.fill(gaps, k)
        line |= gaps
