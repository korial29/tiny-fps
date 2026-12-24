"""The figures of a story picture in motion (the user, 2026-12-21: the scenery frozen, only the
characters change between a few drawn poses). A scene that has some takes an Act (which pose each
figure is in, who fires) and lists its ACTORS; cels() renders it again for each pose and each shot
with the picture's own palette and random draws, and keeps only the pixels that changed, as small
rectangles. demo/conquest/cinema/actors.ts plays them, on the timing of cinema/data.ts."""
from collections import namedtuple
from concurrent.futures import ProcessPoolExecutor

import numpy as np

# A figure: its name, its poses (the first is the picture's), whether it fires, whether it carries a flame, and
# whether it stands apart: left out of the quiet picture and laid whole in every pose, the first too, over those
# before it. Figures that cross need it (the raid's swarm, 2026-12-24): a pose that is only what it changes
# would leave its neighbour's first pose behind. Its scene gives each render the figure's own pixels (`mask`).
Actor = namedtuple('Actor', 'name poses fires flame apart', defaults=(False, False))
KICK = 2  # a shot's recoil, in pixels
# A shot's light flips the palette's dither far round it: a change this small on every channel does not
# show in the tenth of a second it lasts, and would cost most of the data.
FAINT = 40


class Act:
    """A moment of a scene: `poses` {name: pose}, `firing` the names whose muzzle flashes (None: all
    of them and none thrown back, the picture as it is shown still). `look` keeps its palette; `gone`: the figures left out."""
    def __init__(self, poses=None, firing=None, look=None, gone=()):
        self.poses, self.firing, self.look, self.gone = poses or {}, firing, look, gone

    def pose(self, who):
        return self.poses.get(who, 0)

    def fires(self, who):
        return self.firing is None or who in self.firing

    def kick(self, who):
        return KICK if self.firing and who in self.firing else 0


STILL = Act()


def cut_first(scene, act, first):
    """The picture scene(act), its palette cut from the picture `first()` paints with the Act it is
    given: the scene as it was before a retouch, so the retouch moves no pixel but its own."""
    look = {} if act.look is None else act.look
    if not look:
        first(Act(look=look))
    return scene(Act(act.poses, act.firing, look))


def cel(diff, over, code):
    """The pixels `diff` of the picture `over`: (x, y, w, h, a character a pixel, a space where it stays)."""
    if not diff.any():
        return 0, 0, 0, 0, ''
    ys, xs = np.nonzero(diff)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    return x0, y0, x1 - x0, y1 - y0, ''.join(
        code[tuple(over[y, x])] if diff[y, x] else ' ' for y in range(y0, y1) for x in range(x0, x1))


def changed(under, over, faint=0):
    """The pixels that differ by more than `faint` on a channel."""
    return np.abs(under.astype(int) - over).max(-1) > faint


def whole_flame(diff, over):
    """`diff` with the rest of the flames it touches in `over`: the flicker (cinema/motion.ts) goes on
    where a pose changes nothing, and would leave specks of the still flame in the carried one."""
    r, g, b = np.moveaxis(over.astype(int), -1, 0)
    warm = (0.3 * r + 0.59 * g + 0.11 * b > 140) & (r > b + 50)  # motion.ts's own pick
    for _ in range(8):
        near = np.logical_or.reduce([np.roll(diff & warm, by, axis) for by in (1, -1) for axis in (0, 1)])
        diff = diff | near & warm
    return diff


def shown(job):
    """The pixels of the moment (paint, poses, firing, gone, look), and those of the figure that stands apart
    in it: a job of its own for the processes of cels()."""
    paint, poses, firing, gone, look = job
    pic = paint(Act(poses, firing, look, gone))
    return np.asarray(pic.im), getattr(pic, 'mask', None)


def cels(paint, actors, code):
    """The picture's cels: `quiet` (the picture with no one firing, over the still one), then each
    figure's poses over it, what a shot of his lights in every pose alike (its `tracer`) and the rest
    of the shot in each pose, over that pose. `code`: a colour's character, from the exported
    picture's palette (a colour out of it would be a KeyError)."""
    look = {}
    still = np.asarray(paint(Act(look=look)).im)
    # Every moment is a render of the whole scene, some seconds each: all of them side by side.
    apart = tuple(a.name for a in actors if a.apart)
    moments = [({}, (), apart)] + [({a.name: k}, (), tuple(n for n in apart if n != a.name))
                                   for a in actors for k in range(0 if a.apart else 1, a.poses)]
    moments += [({a.name: k}, (a.name,), apart) for a in actors if a.fires for k in range(a.poses)]
    with ProcessPoolExecutor() as pool:
        renders = list(pool.map(shown, [(paint, *m, look) for m in moments]))
    render = {(*poses.items(), firing): r for (poses, firing, _), r in zip(moments, renders)}
    drawn = render[((),)][0]
    dark = changed(still, drawn)  # on show all along: nothing of the still picture's flashes may linger
    quiet = np.where(dark[..., None], drawn, still)
    out = {'quiet': cel(dark, drawn, code)}
    for a in actors:
        if a.apart:
            out[a.name] = [cel(m, p, code) for p, m in (render[(a.name, k), ()] for k in range(a.poses))], cel(
                np.zeros(dark.shape, bool), still, code), []
            continue
        poses = [drawn if k == 0 else render[(a.name, k), ()][0] for k in range(a.poses)]
        # A pose is what it changes on the picture as drawn: laid on the quiet one, its own pixels whole.
        moved = [changed(drawn, p) for p in poses]
        if a.flame:
            moved = [whole_flame(d, p) if d.any() else d for d, p in zip(moved, poses)]
        after = [np.where(d[..., None], p, quiet) for d, p in zip(moved, poses)]
        tracer, shots = cel(np.zeros(dark.shape, bool), still, code), []
        if a.fires:
            fired = [render[(a.name, k), (a.name,)][0] for k in range(a.poses)]
            lit = [changed(p, f, FAINT) for p, f in zip(after, fired)]
            same = np.logical_and.reduce([l & (f == fired[0]).all(-1) for l, f in zip(lit, fired)])
            if a.poses > 1:
                tracer = cel(same, fired[0], code)
                lit = [l & ~same for l in lit]
            shots = [cel(l, f, code) for l, f in zip(lit, fired)]
        out[a.name] = [cel(d, p, code) for d, p in zip(moved, poses)], tracer, shots
    return out
