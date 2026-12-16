"""python -m conquest <folder> [names]: the pictures named (all without names) as PNG in the folder,
at 1x and enlarged (the Dictator 3x, the intros 2x, so both are about 360 px tall); then sheet.png
(the Dictator beside the Terran intro) and intros.png (the intros at 2x, stacked) from what is there.
Prints each picture's colours and the gzip size of its palette and one character a pixel, as
modes.py would write it."""
import gzip
import os
import sys

from PIL import Image

from .dictator import dictator
from .hyoko import intro_hyoko
from .krigare import intro_krigare
from .terran import intro_terran

PICTURES = (('dictator', dictator), ('intro-terran', intro_terran), ('intro-hyoko', intro_hyoko), ('intro-krigare', intro_krigare))

ZOOM = {'dictator': 3, 'intro-terran': 2, 'intro-hyoko': 2, 'intro-krigare': 2}

# The characters modes.py codes a pixel with: printable, no quote, no backslash.
KEYS = [chr(c) for c in range(35, 127) if chr(c) not in '\'\\']


def coded(im):
    """The gzip size of the picture coded as modes.py codes it: its colours by frequency, then a
    character a pixel."""
    im = im.convert('RGB')
    a = im.load()
    pixels = [a[x, y] for y in range(im.height) for x in range(im.width)]
    order = [c for _, c in sorted(im.getcolors(1 << 16), reverse=True)]
    key = {c: KEYS[k] for k, c in enumerate(order)}
    text = ''.join('%02x%02x%02x' % c for c in order) + ''.join(key[c] for c in pixels)
    return len(gzip.compress(text.encode(), 9))


def save(folder, names=()):
    os.makedirs(folder, exist_ok=True)
    for name, paint in PICTURES:
        if names and name not in names:
            continue
        im = paint().im
        print(name, im.size, len(im.getcolors(1 << 16)), 'colours', coded(im), 'B gzip')
        im.save(os.path.join(folder, name + '.png'))
        k = ZOOM[name]
        im.resize((im.width * k, im.height * k), Image.NEAREST).save(os.path.join(folder, f'{name}@{k}.png'))
    pad = 16
    for out, row, parts in (('sheet.png', True, ('dictator', 'intro-terran')), ('intros.png', False, ('intro-terran', 'intro-hyoko', 'intro-krigare'))):
        paths = [os.path.join(folder, f'{n}@{ZOOM[n]}.png') for n in parts]
        if not all(os.path.exists(q) for q in paths):
            continue
        big = [Image.open(q) for q in paths]
        if row:
            size = (sum(b.width for b in big) + pad * (len(big) + 1), max(b.height for b in big) + 2 * pad)
        else:
            size = (max(b.width for b in big) + 2 * pad, sum(b.height for b in big) + pad * (len(big) + 1))
        sheet = Image.new('RGB', size, (14, 12, 20))
        at = pad
        for b in big:
            sheet.paste(b, (at, pad) if row else (pad, at))
            at += (b.width if row else b.height) + pad
        sheet.save(os.path.join(folder, out))


save(sys.argv[1] if len(sys.argv) > 1 else '.', sys.argv[2:])
