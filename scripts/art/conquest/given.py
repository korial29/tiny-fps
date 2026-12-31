"""A story picture the user gives finished, brought to the game's format: 960 x 360 or its own size, at most scene.KEYS'
90 colours. The picture itself stays outside the repo (REFS), as the captures do.

quantise()'s median cut shares the palette by area: on a mostly dark arena it left the throne's plum brown
and the beam's cyan plain blue. Here the colours are clustered in Oklab, where a distance is what the eye
sees, and a colour weighs the square root of its area, so the small vivid parts keep theirs."""
import os

import numpy as np
from PIL import Image

from scene import KEYS, REFS

from .realism import B4, Picture

SIZE = (960, 360)
ROUNDS = 40  # of k-means: the palette no longer moves after about 30
DITHER = 0.012  # the ordered dither's reach, in Oklab lightness: gradients stay soft, faces clean
TO_LMS = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566],
                   [0.0883024619, 0.2817188376, 0.6299787005]])
TO_LAB = np.array([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.808675766]])


def oklab(rgb8, hue=1.0):
    """sRGB bytes (... x 3) in Oklab, its two colour axes `hue` times as long."""
    c = rgb8.astype(float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.cbrt(c @ TO_LMS.T) @ TO_LAB.T * [1, hue, hue]


def srgb(lab):
    """oklab() undone, for a hue of 1: bytes."""
    c = np.clip((lab @ np.linalg.inv(TO_LAB).T) ** 3 @ np.linalg.inv(TO_LMS).T, 0, 1)
    return np.round(np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255).astype(np.uint8)


def nearest(points, pal):
    """For each point the place of its nearest colour of `pal`, and the squared distance to it."""
    best, bd = np.zeros(len(points), int), np.full(len(points), np.inf)
    for k, c in enumerate(pal):
        d = ((points - c) ** 2).sum(-1)
        closer = d < bd
        best[closer], bd[closer] = k, d[closer]
    return best, bd


def fitted(rgb8, n, area=0.5, hue=1.0):
    """The n colours (bytes) that fit the pixels best, the same at each run, a colour weighing its
    area to the power `area`: k-means over the picture's
    colours, started from the farthest, weighted ones."""
    bins, back, count = np.unique(rgb8.reshape(-1, 3) >> 2, axis=0, return_inverse=True, return_counts=True)
    mean = np.stack([np.bincount(back.ravel(), rgb8[..., k].ravel()) for k in range(3)], -1) / count[:, None]
    lab, weight = oklab(mean, hue), count ** area
    pal = [lab[np.argmax(count)]]
    far = ((lab - pal[0]) ** 2).sum(-1)
    while len(pal) < n:
        pal.append(lab[np.argmax(far * weight)])
        far = np.minimum(far, ((lab - pal[-1]) ** 2).sum(-1))
    pal = np.array(pal)
    for _ in range(ROUNDS):
        own, _d = nearest(lab, pal)
        for k in range(n):
            if (own == k).any():
                pal[k] = np.average(lab[own == k], axis=0, weights=weight[own == k])
    own, _d = nearest(lab, pal)
    out = [np.average(mean[own == k], axis=0, weights=weight[own == k]) for k in range(n) if (own == k).any()]
    return np.unique(np.round(out).astype(np.uint8), axis=0)


def given(ref, whole=False, hue=1.0, area=None, retouch=None):
    """The picture REFS/<ref>.png, 8:3 at any size, as the game shows it. `whole`: at its own size, for a
    source whose drawn blocks do not sit on the pixels of SIZE. Averaged down, each edge took a half tone and
    the picture looked blurred (the user, 2026-12-24); kept whole, without dither, it is as sharp as given. `hue`: how much more a
    shift of hue counts than one of lightness, for a picture of many hues. `area`: fitted()'s, lower for small
    parts to keep their colour. `retouch`: a change to its pixels before the palette is cut."""
    src = Image.open(os.path.join(REFS, ref + '.png')).convert('RGB')
    assert src.width * SIZE[1] == src.height * SIZE[0], '%s is not 8:3' % ref
    a = np.asarray(src) if whole else np.asarray(src.resize(SIZE, Image.LANCZOS))
    a = retouch(a) if retouch else a
    pal = fitted(a, len(KEYS), area or (0.4 if whole else 0.5), hue)
    lab = oklab(a, hue)
    if not whole:
        y, x = np.mgrid[0:SIZE[1], 0:SIZE[0]]
        lab[..., 0] += B4[y & 3, x & 3] * DITHER
    own, _d = nearest(lab.reshape(-1, 3), oklab(pal, hue))
    return Picture(Image.fromarray(pal[own].reshape(a.shape)))


def intro_terran():
    """The Terran intro, the user's own; redone on 2026-12-28 after the prologue's pictures: the uniforms and
    rifles of home_terran(), the first marine still forming in the light. Its blocks on SIZE."""
    return given('conquest-art/intro-terran-given-2026-12-28/intro', hue=1.8, area=0.35)


def intro_hyoko():
    """The Hyoko intro, the user's own too; redone on 2026-12-28 to match intro_terran(): same arena, the same
    bare-headed Dictator, the archer forming on a piece of his chapel."""
    return given('conquest-art/intro-hyoko-given-2026-12-28/intro', hue=1.8, area=0.35)


def intro_krigare():
    """The Krigare intro, the user's own too; redone on 2026-12-28 to match intro_terran(), the camp's skull
    totems torn away with the hunters."""
    return given('conquest-art/intro-krigare-given-2026-12-28/intro', hue=1.8, area=0.35)


def advisor_terran():
    """The Terran advisor, the user's own too (2026-12-24): its blocks sit on SIZE. By the hue, and the small
    parts more, or his green eyes and grey hair turn blue."""
    return given('conquest-art/advisor-terran-2026-12-24/advisor', hue=2.5, area=0.35)


def advisor_hyoko():
    """The Hyoko advisor, the user's own too (2026-12-24), its blocks on SIZE: by the hue, or her lips and the
    candle's glow turn brown."""
    return given('conquest-art/advisor-hyoko-2026-12-24/advisor', hue=1.8, area=0.35)


def advisor_krigare():
    """The Krigare advisor, the user's own too (2026-12-24), its blocks on SIZE."""
    return given('conquest-art/advisor-krigare-2026-12-24/advisor')


def the_palace():
    """The gates open on the Dictator on his throne, the user's own too (2026-12-24), its blocks on SIZE."""
    return given('conquest-art/palace-2026-12-24/palace')


def conquest_lost():
    """The conquest lost, the user's own too (2026-12-24), its blocks on SIZE: by the hue, or his face and
    his fist turn olive."""
    return given('conquest-art/lost-2026-12-24/lost', hue=1.8, area=0.35)


def home_terran():
    """Terra Nova before the light, the user's own (2026-12-28), its blocks on SIZE: by the hue, or the
    marines' skin turns grey."""
    return given('conquest-art/home-terran-given-2026-12-28/home', hue=1.8, area=0.35)


def dictator_game():
    """The Dictator with the planet between his hands, the user's own too (2026-12-28), its blocks on SIZE: by
    the hue, and the small parts more, or his face turns olive and his blue eyes grey."""
    return given('conquest-art/dictator-game-given-2026-12-28/game', hue=2.5, area=0.25)


def welcome_terran():
    """Colonel Mercer's welcome, the user's own too (2026-12-28), its blocks on SIZE."""
    return given('conquest-art/welcome-terran-given-2026-12-28/welcome', hue=1.8, area=0.35)


def home_hyoko():
    """Shirayuki before the light, the user's own too (2026-12-28), kept at its own size."""
    return given('conquest-art/home-hyoko-given-2026-12-28/home', whole=True, hue=1.8, area=0.3)


def home_krigare():
    """Jaktmark and the golden tracks, the user's own too (2026-12-28), kept at its own size."""
    return given('conquest-art/home-krigare-given-2026-12-28/home', whole=True, hue=1.8, area=0.3)


def welcome_hyoko():
    """Tsurara's welcome, the user's own too (2026-12-28). It came smooth, on no grid of pixels: brought down to
    SIZE it gets the other welcomes' grain."""
    return given('conquest-art/welcome-hyoko-given-2026-12-28/welcome', hue=1.8, area=0.35)


def welcome_krigare():
    """Torgrim's welcome, the user's own too (2026-12-28), smooth as Tsurara's and brought down like it."""
    return given('conquest-art/welcome-krigare-given-2026-12-28/welcome', hue=1.8, area=0.35)

def exile_terran():
    """The exile before the caves: the Dictator's guards push the prisoner into the chasm (the user's Gemini,
    2026-12-29). Smooth as welcome_hyoko() and brought down like it; the three share one scenery."""
    return given('conquest-art/exile-terran-given-2026-12-29/exile', hue=1.8, area=0.35)


def exile_hyoko():
    """The exile, a Hyoko archer falling (2026-12-29)."""
    return given('conquest-art/exile-hyoko-given-2026-12-29/exile', hue=1.8, area=0.35)


def exile_krigare():
    """The exile, a Krigare hunter falling (2026-12-29)."""
    return given('conquest-art/exile-krigare-given-2026-12-29/exile', hue=1.8, area=0.35)


def landing(faction):
    """The mentor of `faction` on the frigate's deck, watching the first barges go (the user's Gemini,
    2026-12-31): one scenery for the three, its blocks on SIZE."""
    return given('conquest-art/landing-%s-given-2026-12-31/landing' % faction, hue=1.8, area=0.35)


def landing_terran():
    return landing('terran')


def landing_hyoko():
    return landing('hyoko')


def landing_krigare():
    return landing('krigare')
