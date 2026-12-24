"""The demo's opening screen: one full-screen key art, 480 x 270 (the user, 2026-12-21: "un menu
d'intro du jeu qui donne envie quand on le lance, mettre une image pixel art qui résume le jeu").

One idea: the five heroes stand together on a broken rooftop against the Dictator, whose bust looms
over the planet in the red dusk. The page draws the logo and the prompt, so there is no text here:
the top quarter stays calm for the logo, the last 12 % dark for "press any key"; it crops the
picture to its window, down to a phone, so the marine and the Dictator stay in the middle 150 px.

- The heroes are traced from the game's captures (cameras posterl and posterr of
  scripts/shots/cameras/model.mjs), each pose rendered four times under a sun turned round it
  (~/dev/tiny-fps-refs/title-art/: all.sh, cut4.py). `hero` adds those renders as lights: the warm
  dusk behind them is the key, a dim cool sky fills their fronts. So the shading is the models' own.
- The marine wears the blue team's plates, not the capture's red: he has to stand out from the red
  dusk behind him.
- The Dictator is dictator_hd.py's design drawn at nearly five times its size, sunk into the haze: he is
  atmosphere, never sharper than the heroes.
- Far off, faint: Highline's towers on the left, Landfall's crashed ship and its smoke on the right,
  the moon.

The first version (875249f9) was approved, the marine's blue with it (the user, 2026-12-21: "wow
parfait ton image !!!"). The second pass on its defects (the Dictator under the logo, lit from below,
the marine forward, the depth staggered, a broken roof, the Hunter's blades turned, no chain) is the
one the user chose the same day ("parfait !"), with the Dictator's collar given its folds (title-v3.png).

The third pass (the user, 2026-12-23: "j'aimerais que l'écran d'intro soit plus pixelisé en mode pixel
art mais respecter les détails") halves the grid, 480 x 270 for 960 x 540, and changes nothing else: the
composition, the poses, the light and the colours stay. It is not a reduction of title-v3.png:

- opening/grid.py: the one grid. The places are still written in the composition's 960 x 540 units.
- opening/place.py, opening/dictator.py: the scenery and the Dictator, computed once a pixel.
- opening/heroes.py: the heroes, a short ramp a material, flat steps, a rim and an outline a pixel wide.
- opening/touches.py: what that grid loses, placed by hand: faces, hands, weapons, teeth, seams.

The fourth pass (the user, 2026-12-23: "essaie d'améliorer cette image en gardant l'esprit pixel art")
keeps the grid, the places, the poses and the light, and redraws what read badly: opening/plates.py, the
armour of the marine and of the trooper plate by plate, their boots and the xeno's limbs; in touches.py
their hands, the marine's face, the Dictator's hair and beard, the rubble in facets, the blade's light on
the ninja. opening/bust.py keeps the Dictator's first model, which the conquest no longer has.

The fifth pass (the user, the same day: "bien ! encore une passe alors") joins the xeno's near arm and
gives the marine his combat-ready idle, legs apart, on the lookout, his right leg bent forward and his
left one straight (plates.brace; camera posterlow, --speed 0 --frames 1 --fps 3 --warmup 120
--set rifled:1,rifle:90,clip:30; cutready.py). The Hunter and the ninja stay as the fourth pass drew
them. One eye for all, on the horizon: the camera is as low as it, the marine's feet are the lowest, on
a slab in front of the roof's edge, and each hero has his contact shadow.

Since 2026-12-24 the key art is a picture the user made and gave ("remplace par cette image"): the heroes in
the Dictator's arena, on the same 480 x 270 grid. `given` reads it; it stays outside the repo (REFS). The
drawing below still makes the menus' background, whose heroes only hide its embers.

Only the sky is dithered, a checker where two of its bands meet. Do not change its composition, its poses
or its colours without asking.

Usage: python title.py [out.png] draws it, python title.py --export writes demo/title/art.ts and
backdrop.ts (the venv of ~/dev/tiny-fps-refs).
"""
import gzip
import os
import random
import sys

import numpy as np
from PIL import Image

from conquest.given import fitted, nearest as closest, oklab
from conquest.realism import hexf
from opening import plates, touches
from opening.dictator import TONES, dictator
from opening.grid import COLS, H, ROWS, U, W, at, nearest, tidy
from opening.heroes import COOL, WARM, blue, dull, hero, put, reach
from opening.place import cast, ground, ledge, moon, ruins, sky, towers, wreck
from scene import KEYS, REFS, coded

# The scenery's colours, the key art's and the menus' alike: one fades into the other.
PLACE = '''
#07050c #0f0b1d #1d1226 #2d172f #3d1c32 #4d2136 #5e273c #6f2636 #723041 #833440 #933843 #a14146
#b34746 #c54f4a #b66045 #d8574b #b97151 #ef624c #d58a5f #fe714e #ff8651 #ff9f5b #ffbe6a #171024
#4a3348 #6f4f5e #92716f #b8958a #dcbfae
'''.split()
EMBER = '#ffb060'


def mix(**k):
    return {s: col * w for s, (col, w) in k.items()}


# Each hero's middle, soles and scale, then his lights, back to front.
HEROES = (
    ('hunter', (382, 468, 0.312), dict(lights=mix(right=(WARM, 0.75), back=(WARM, 0.35), front=(COOL, 0.16)))),
    ('astro', (628, 470, 0.330), dict(lights=mix(left=(WARM + 0.1, 0.75), back=(WARM + 0.1, 0.6), front=(COOL, 0.17)),
                                      glow=lambda f: (f[..., 0] > 0.75) & (f[..., 0] > f[..., 1] * 1.3))),
    ('ninja', (256, 485, 0.350), dict(lights=mix(right=(WARM, 1.4), back=(WARM, 0.8), front=(COOL, 0.8), left=(COOL, 0.35)), lift=1.3)),
    ('xeno', (754, 495, 0.440), dict(lights=mix(left=(WARM, 0.7), back=(WARM, 0.7), right=(COOL, 0.35), front=(COOL, 0.3)), dye=dull)),
    ('marineready', (530, 512, 0.400), dict(lights=mix(left=(WARM, 0.35), right=(WARM, 0.45), back=(WARM + 0.2, 0.4), front=(COOL + 0.25, 0.42)), dye=blue)),
)


def cut(c, air, keep):
    """The canvas in PLACE's flat colours; in the `air` alone, a checker where two bands meet; the pixels
    of `keep` stay alone."""
    y, x = np.mgrid[0:ROWS, 0:COLS]
    a, b, t = nearest(c, PLACE)
    whole = tidy(a, np.ones((ROWS, COLS), bool), 1)
    ix = np.where(air, np.where((t > 0.42) & ((x + y) % 2 == 0), b, a), np.where(keep, a, whole))
    return np.array([hexf(p) for p in PLACE])[ix]


def title(scenery=False):
    """The key art; `scenery`: its place alone, no hero, no Dictator, no shadow of theirs, everything
    else where the key art has it, so the opening screen fades into the menus' background (the user,
    2026-12-21: "un léger fond sur ce thème dans les écrans de menu")."""
    rnd = random.Random(21)
    c = sky(rnd)
    moon(c, 806, 118, 40, rnd)
    open_ = c.copy()
    panes = towers(c, rnd)
    wreck(c, rnd)
    air = np.abs(c - open_).sum(-1) < 1e-6
    before = c.copy()
    tyrant = dictator(c)
    if scenery:
        c = before
    before = c.copy()
    ground(c, rnd)
    ruins(c, rnd)
    land = np.abs(c - before).sum(-1) > 0.02
    air &= ~land
    # The figures are drawn for the scenery too: they hide its embers.
    figures = [(name, *hero(name, *place, **kw)) for name, place, kw in HEROES]
    reach(*figures[1][1:], 322, 346, 205, 230, 3)
    plates.brace(*figures[-1][1:])
    if not scenery:
        air &= ~tyrant
        cast(c, [(m, place[1]) for (_, _, m), (_, place, _) in zip(figures, HEROES)])
    front = c.copy()
    lip = ledge(front, rnd)
    edge = lip | (np.abs(front - c).sum(-1) > 1e-6)
    im = cut(np.clip(c, 0, 1), air, panes)
    touches.moon(im)
    touches.wreck(im)
    cover = np.zeros((ROWS, COLS), bool)
    if not scenery:
        his = tyrant & ~land
        a, _, _ = nearest(np.clip(c, 0, 1), TONES)
        im[his] = np.array([hexf(p) for p in TONES])[tidy(a, his)][his]
        touches.dictator(im)
        touches.feet(im)
    bare = im.copy()
    for name, out, m in figures[:-1]:
        if not scenery:
            put(im, out, m)
            getattr(touches, name)(im, m)
        cover |= m
    drawn = (im != bare).any(-1)  # their outlines and what they hold, where no ember shows either
    y, _ = at()
    front *= (1 - 0.6 * np.clip((y - 500) / 26, 0, 1))[..., None]
    im[edge] = cut(np.clip(front, 0, 1), np.zeros_like(air), np.zeros_like(air))[edge]
    touches.rubble(im)
    # The marine stands in front of the roof's broken edge, not behind it.
    touches.step(im)
    _, out, m = figures[-1]
    cover |= m
    if not scenery:
        touches.rest(im, 230, 253, 14)
        touches.rest(im, 306, 255, 17)
        put(im, out, m)
        touches.marine(im, m)
    for _ in range(70):
        ex, ey = rnd.randrange(W) // U, rnd.randrange(200, 470) // U
        if not cover[ey, ex] and rnd.uniform(0.3, 0.9) > 0.5:
            if not drawn[ey, ex]:
                im[ey, ex] = hexf(EMBER)
    return Image.fromarray((im * 255).round().astype(np.uint8))


def given():
    """The key art the user gave (2026-12-24): its drawn blocks sit on this very grid, 5 2/3 pixels each, so
    each is read at its heart (the median of 3 x 3 pixels, clear of the JPEG's soft edges), never averaged
    down, then takes the nearest of KEYS' 90 colours."""
    a = np.asarray(Image.open(os.path.join(REFS, 'title-art/title-2026-12-24/title.png')).convert('RGB'))
    y, x = (((np.arange(n) + 0.5) * size / n).astype(int) for n, size in ((ROWS, a.shape[0]), (COLS, a.shape[1])))
    near = [a[np.ix_(y + i, x + j)] for i in (-1, 0, 1) for j in (-1, 0, 1)]
    cells = np.median(near, axis=0).astype(np.uint8)
    pal = fitted(cells, len(KEYS), 0.4)
    own, _ = closest(oklab(cells).reshape(-1, 3), oklab(pal))
    return Image.fromarray(pal[own].reshape(cells.shape))


def write(path, head, name, im):
    palette, pixels = coded(im)
    ts = head + "export const %s: ModePicture = [\n  '%s',\n  '%s',\n];\n" % (name, palette, pixels)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(ts)
    print(path, len(palette) // 6, 'colours', len(gzip.compress(ts.encode(), 9)), 'B gzip')


def export(folder):
    write(os.path.join(folder, 'art.ts'), """// Generated by scripts/art/title.py --export: the opening screen's key art, a picture the user
// gave on 2026-12-24, TITLE_W x TITLE_H pixels. A palette of #rrggbb colours, then one character a pixel, row
// by row from the top: the palette's colour at the character's place in MODE_KEYS (../mode-art).
import type { ModePicture } from '../mode-art';

export const TITLE_W = %d;
export const TITLE_H = %d;
""" % (COLS, ROWS), 'TITLE', given())
    write(os.path.join(folder, 'backdrop.ts'), """// Generated by scripts/art/title.py --export: the key art's scenery alone, behind the menus (the user,
// 2026-12-21), TITLE_W x TITLE_H pixels, coded as TITLE (art.ts).
import type { ModePicture } from '../mode-art';

""", 'BACKDROP', title(scenery=True))


if __name__ == '__main__':
    if sys.argv[1:] == ['--export']:
        export(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'demo', 'title')))
    elif len(sys.argv) > 1:
        given().save(sys.argv[1])
    else:
        for name, im in (('title-v8', given()), ('backdrop-v7', title(scenery=True))):
            out = os.path.join(REFS, 'title-art', name + '.png')
            im.save(out)
            print(out)
