"""python -m conquest --export writes the intros, advisors, briefings and endings into demo/conquest/story-*.ts.
python -m conquest <folder> [names]: the pictures named (all without names) as PNG in the folder,
at 1x and enlarged (the Dictator 3x, the intros 2x, so both are about 360 px tall); then sheet.png
(the Dictator beside the Terran intro), intros.png, advisors.png, briefings.png and endings.png (each set at 2x,
stacked), victories.png from what is there.
Prints each picture's colours and the gzip size of its palette and one character a pixel, as
modes.py would write it."""
import gzip
import os
import subprocess
import sys

from PIL import Image

from scene import KEYS, coded

from .actors import cels
from .assault_fighters import HYOKO as ASSAULT_HYOKO, KRIGARE as ASSAULT_KRIGARE
from .assault_fighters import briefing_assault_hyoko, briefing_assault_krigare
from .assault_moves import ACTORS as ASSAULT_ACTORS
from .assault_moves import briefing_assault
from .defence_fighters import HYOKO as DEFENCE_HYOKO, KRIGARE as DEFENCE_KRIGARE
from .defence_fighters import briefing_defence_hyoko, briefing_defence_krigare
from .defence_moves import ACTORS as DEFENCE_ACTORS, briefing_defence
from .dictator import dictator
from .frontier_fighters import HYOKO as FRONTIER_HYOKO, KRIGARE as FRONTIER_KRIGARE
from .frontier_fighters import briefing_frontier_hyoko, briefing_frontier_krigare
from .frontier_moves import ACTORS as FRONTIER_ACTORS, briefing_frontier
from .given import (exile_hyoko, exile_krigare, exile_terran, advisor_hyoko, advisor_krigare, advisor_terran, conquest_lost, dictator_game, home_hyoko,
                    home_krigare, home_terran, intro_hyoko, intro_krigare, intro_terran, landing_hyoko, landing_krigare,
                    landing_terran, the_palace, welcome_hyoko,
                    welcome_krigare, welcome_terran)
from .night_moves import briefing_infiltration, briefing_infiltration_hyoko, briefing_infiltration_krigare, night
from .raid_fighters import HYOKO as RAID_HYOKO, KRIGARE as RAID_KRIGARE
from .raid_fighters import briefing_raid_hyoko, briefing_raid_krigare
from .raid_moves import ACTORS as RAID_ACTORS, briefing_raid
from .uprising_moves import ACTORS as UPRISING_ACTORS, briefing_uprising
from .victory_hyoko import ACTORS as HYOKO_ACTORS, victory_hyoko
from .victory_krigare import ACTORS as KRIGARE_ACTORS, victory_krigare
from .victory_terran import ACTORS as TERRAN_ACTORS, victory_terran

PICTURES = (('dictator', dictator), ('home-terran', home_terran), ('home-hyoko', home_hyoko), ('home-krigare', home_krigare),
            ('intro-terran', intro_terran), ('intro-hyoko', intro_hyoko), ('intro-krigare', intro_krigare),
            ('exile-terran', exile_terran), ('exile-hyoko', exile_hyoko), ('exile-krigare', exile_krigare),
            ('dictator-game', dictator_game), ('welcome-terran', welcome_terran),
            ('welcome-hyoko', welcome_hyoko), ('welcome-krigare', welcome_krigare),
            ('advisor-terran', advisor_terran), ('advisor-hyoko', advisor_hyoko), ('advisor-krigare', advisor_krigare),
            ('briefing-assault', briefing_assault), ('briefing-frontier', briefing_frontier), ('briefing-defence', briefing_defence),
            ('briefing-uprising', briefing_uprising), ('briefing-raid', briefing_raid),
            ('briefing-infiltration', briefing_infiltration), ('briefing-infiltration-krigare', briefing_infiltration_krigare),
            ('briefing-infiltration-hyoko', briefing_infiltration_hyoko),
            ('briefing-assault-krigare', briefing_assault_krigare), ('briefing-assault-hyoko', briefing_assault_hyoko),
            ('briefing-defence-krigare', briefing_defence_krigare), ('briefing-defence-hyoko', briefing_defence_hyoko),
            ('briefing-frontier-krigare', briefing_frontier_krigare), ('briefing-frontier-hyoko', briefing_frontier_hyoko),
            ('briefing-raid-krigare', briefing_raid_krigare), ('briefing-raid-hyoko', briefing_raid_hyoko),
            ('briefing-landing', landing_terran), ('briefing-landing-krigare', landing_krigare), ('briefing-landing-hyoko', landing_hyoko),
            ('conquest-lost', conquest_lost), ('the-palace', the_palace),
            ('victory-terran', victory_terran), ('victory-hyoko', victory_hyoko), ('victory-krigare', victory_krigare))

ZOOM = {'dictator': 3, 'home-terran': 1, 'home-hyoko': 1, 'home-krigare': 1, 'intro-terran': 1, 'intro-hyoko': 1, 'intro-krigare': 1, 'exile-terran': 1, 'exile-hyoko': 1, 'exile-krigare': 1, 'dictator-game': 1, 'welcome-terran': 1,
        'welcome-hyoko': 1, 'welcome-krigare': 1,
        'advisor-terran': 1, 'advisor-hyoko': 1,
        'advisor-krigare': 1, 'briefing-assault': 1, 'briefing-frontier': 1, 'briefing-defence': 1, 'briefing-uprising': 1,
        'briefing-raid': 1, 'briefing-infiltration': 1, 'briefing-infiltration-krigare': 1, 'briefing-infiltration-hyoko': 1, 'briefing-assault-krigare': 1, 'briefing-assault-hyoko': 1,
        'briefing-defence-krigare': 1, 'briefing-defence-hyoko': 1,
        'briefing-frontier-krigare': 1, 'briefing-frontier-hyoko': 1,
        'briefing-raid-krigare': 1, 'briefing-raid-hyoko': 1,
        'briefing-landing': 1, 'briefing-landing-krigare': 1, 'briefing-landing-hyoko': 1,
        'conquest-lost': 1, 'the-palace': 1,
        'victory-terran': 1, 'victory-hyoko': 1, 'victory-krigare': 1}

# The pictures the game shows, one data file each so a screen loads only its own picture (the
# user, 2026-12-16; one file a picture since the 960 x 360 redraw, 2026-12-20, when the three
# intros in one file came to 392 KB gzip): the intros, the advisors, the briefings' scenes (one a
# kind of match, the user, 2026-12-16) and the endings (lost, done), each in demo/conquest/story/
# under its name, loaded by story/load.ts. The Dictator's sheet stays here until a screen shows it.
# A briefing's picture with a faction's own fighters is named after it (the user, 2026-12-25).
# The victories (the Dictator beaten in his palace, one a faction, 2026-12-20) are shown once the
# boss match is hooked to the conquest's flow (a later lot), each previewed by ?conquest=victory.
# The infiltration's night (the user approved it, 2026-12-28) is one scenery with a fighter a faction, in files of its
# own (export_night()), exported by its name alone: `--export briefing-infiltration`, or with all the others.
# The homes: each faction on its own world just before its intro (the user, 2026-12-28).
# The advisors: the briefings' portrait, and full screen at the big moments (the user, 2026-12-21).
SHIPPED = ('home-terran', 'home-hyoko', 'home-krigare', 'intro-terran', 'intro-hyoko', 'intro-krigare',
           'exile-terran', 'exile-hyoko', 'exile-krigare', 'dictator-game', 'welcome-terran',
           'welcome-hyoko', 'welcome-krigare', 'advisor-terran', 'advisor-hyoko', 'advisor-krigare',
           'briefing-assault', 'briefing-frontier', 'briefing-defence', 'briefing-uprising', 'briefing-raid',
           'briefing-assault-krigare', 'briefing-assault-hyoko', 'briefing-defence-krigare', 'briefing-defence-hyoko',
           'briefing-frontier-krigare', 'briefing-frontier-hyoko', 'briefing-raid-krigare', 'briefing-raid-hyoko',
           'briefing-landing', 'briefing-landing-krigare', 'briefing-landing-hyoko', 'conquest-lost', 'the-palace', 'victory-terran', 'victory-hyoko', 'victory-krigare')
# The pictures whose figures move (the user, 2026-12-21; actors.py), each with its figures: exported beside
# the picture as <name>-actors.ts.
ACTING = {'briefing-assault': ASSAULT_ACTORS, 'briefing-assault-krigare': ASSAULT_KRIGARE,
          'briefing-assault-hyoko': ASSAULT_HYOKO, 'briefing-defence': DEFENCE_ACTORS,
          'briefing-defence-krigare': DEFENCE_KRIGARE, 'briefing-defence-hyoko': DEFENCE_HYOKO,
          'briefing-uprising': UPRISING_ACTORS, 'briefing-raid': RAID_ACTORS, 'briefing-frontier': FRONTIER_ACTORS,
          'briefing-frontier-krigare': FRONTIER_KRIGARE, 'briefing-frontier-hyoko': FRONTIER_HYOKO,
          'briefing-raid-krigare': RAID_KRIGARE, 'briefing-raid-hyoko': RAID_HYOKO,
          'victory-krigare': KRIGARE_ACTORS, 'victory-terran': TERRAN_ACTORS,
          'victory-hyoko': HYOKO_ACTORS}
DEMO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'demo', 'conquest', 'story')
HEAD = """// Generated by scripts/art/conquest (python -m conquest --export; the user, 2026-12-16): %s
"""


def size(im):
    """The gzip size of the picture as the game's data writes it: its palette, then a character a pixel."""
    return len(gzip.compress(''.join(coded(im)).encode(), 9))


def export(folder=DEMO, names=SHIPPED):
    """The shipped pictures as TypeScript, coded as demo/mode-art.ts is (scene.coded): the keys in
    keys.ts, then each picture in its own file, its size beside it."""
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, 'keys.ts'), 'w') as f:
        f.write(HEAD % "the keys of every\n// story picture: a pixel's character's place here is its colour's place in the picture's palette.\n" +
                "export const STORY_KEYS =\n  '%s';\n" % KEYS)
    for name, paint in PICTURES:
        if name not in names:
            continue
        im = paint().im
        # Past KEYS' length coded() merges the rarest colours, which could swallow a banner colour
        # the game recolours (brief_kit.OURS, THEIRS).
        assert len(im.getcolors(1 << 16)) <= len(KEYS), name
        palette, pixels = coded(im)
        ts = HEAD % ("a conquest story\n// picture, SIZE pixels: a palette of #rrggbb colours, then one character a pixel, row by row\n"
                     "// from the top, the palette's colour at the character's place in STORY_KEYS (keys.ts).\n")
        ts += "import type { ModePicture } from '../../mode-art';\n\n"
        ts += "export const SIZE = [%d, %d] as const;\n" % im.size
        ts += "export const PICTURE: ModePicture = [\n  '%s',\n  '%s',\n];\n" % (palette, pixels)
        with open(os.path.join(folder, name + '.ts'), 'w') as f:
            f.write(ts)
        print(name, 'gzip', len(gzip.compress(ts.encode(), 9)))
        if name in ACTING:
            export_actors(folder, name, paint, palette)


def export_actors(folder, name, paint, palette):
    """The figures' cels in the picture's own keys and palette, so the game's recolour reaches them."""
    code = {tuple(bytes.fromhex(palette[i:i + 6])): KEYS[i // 6] for i in range(0, len(palette), 6)}
    drawn = cels(paint, ACTING[name], code)

    def row(lead, c):
        """A cel after `lead`, as oxfmt lays it out: on one line, or a line a part where that is over 100 wide."""
        parts = [str(v) for v in c[:4]] + ["'%s'" % c[4]]
        line = '%s[%s],' % (lead, ', '.join(parts))
        if len(line) <= 100:
            return line + '\n'
        pad = ' ' * (len(lead) - len(lead.lstrip()))
        return lead + '[\n' + ''.join('%s  %s,\n' % (pad, v) for v in parts) + pad + '],\n'

    ts = HEAD % ("the figures that move\n// on the story picture beside this file (cinema/actors.ts): each cel a rectangle [x, y, w, h, pixels], a\n"
                 "// character a pixel in the picture's palette, a space where the pixel stays.\n")
    ts += "import type { ActorCels } from '../cinema/actors';\n\nexport const ACTORS: ActorCels = {\n"
    ts += row('  quiet: ', drawn['quiet']) + '  figures: {\n'
    for a in ACTING[name]:
        poses, tracer, shots = drawn[a.name]
        ts += '    %s: {\n' % a.name
        for key, frames in (('poses', poses), ('shots', shots)):
            cells = ''.join(row(' ' * 8, c) for c in frames)
            if len(frames) == 1 and cells.count('\n') == 1 and len(cells) <= 88:  # a list of one stays on its line
                cells = cells.strip()[:-1]
            elif frames:
                cells = '\n' + cells + '      '
            ts += '      %s: [%s],\n' % (key, cells)
        ts += row('      tracer: ', tracer) + '    },\n'
    ts += '  },\n};\n'
    with open(os.path.join(folder, name + '-actors.ts'), 'w') as f:
        f.write(ts)
    print(name + '-actors', 'gzip', len(gzip.compress(ts.encode(), 9)))


def export_night(folder):
    """The infiltration's five files (night_moves.night()): the plate, what moves on it, and a fighter a faction."""
    im = briefing_infiltration().im
    palette, _ = coded(im)
    code = {tuple(bytes.fromhex(palette[i:i + 6])): KEYS[i // 6] for i in range(0, len(palette), 6)}
    plate, quiet, poses, fighters = night(code)

    def write(name, about, body):
        ts = HEAD % ("%s\n// in the infiltration's night, laid together by infiltration.ts (scripts/art/conquest/night_moves.py): a\n"
                     "// character a pixel in the plate's palette, a space where the pixel stays.\n" % about) + body
        with open(os.path.join(folder, 'briefing-infiltration-%s.ts' % name), 'w') as f:
            f.write(ts)
        print('briefing-infiltration-' + name, 'gzip', len(gzip.compress(ts.encode(), 9)))

    def row(c):
        return '[%d, %d, %d, %d, %s]' % (*c[:4], "'%s'" % c[4])
    pixels = ''.join(code[tuple(p)] for p in plate.reshape(-1, 3))
    write('plate', 'the scenery, no one behind the rock,',
          "import type { ModePicture } from '../../mode-art';\n\nexport const SIZE = [%d, %d] as const;\n" % im.size
          + "export const PICTURE: ModePicture = [\n  '%s',\n  '%s',\n];\n" % (palette, pixels))
    none = "[0, 0, 0, 0, '']"
    write('moves', 'what moves',
          "import type { ActorCels } from '../cinema/actors';\n\nexport const ACTORS: ActorCels = {\n  quiet: %s,\n  figures: {\n" % row(quiet)
          + ''.join('%s: { shots: [], tracer: %s, poses: [\n%s] },\n' % (n, none, ''.join(row(c) + ',\n' for c in p)) for n, p in poses.items())
          + '  },\n};\n')
    for who, (still, breath) in fighters.items():
        write(who, 'the fighter alone', "import type { Cel } from '../cinema/actors';\n\nexport const STILL: Cel = %s;\n\n"
              "/** Breathing in, over himself. */\nexport const BREATH: Cel = %s;\n" % (row(still), row(breath)))
    root = os.path.join(folder, '..', '..', '..')
    subprocess.run(['npx', 'oxfmt', *(os.path.relpath(os.path.join(folder, f), root) for f in os.listdir(folder)
                                      if f.startswith('briefing-infiltration-'))], cwd=root, check=True)


def save(folder, names=()):
    os.makedirs(folder, exist_ok=True)
    for name, paint in PICTURES:
        if names and name not in names:
            continue
        im = paint().im
        print(name, im.size, len(im.getcolors(1 << 16)), 'colours', size(im), 'B gzip')
        im.save(os.path.join(folder, name + '.png'))
        k = ZOOM[name]
        im.resize((im.width * k, im.height * k), Image.NEAREST).save(os.path.join(folder, f'{name}@{k}.png'))
    pad = 16
    for out, row, parts in (('sheet.png', True, ('dictator', 'intro-terran')), ('intros.png', False, ('intro-terran', 'intro-hyoko', 'intro-krigare')),
                             ('advisors.png', False, ('advisor-terran', 'advisor-hyoko', 'advisor-krigare')),
                             ('briefings.png', False, ('briefing-assault', 'briefing-frontier', 'briefing-defence', 'briefing-uprising',
                                                       'briefing-raid')),
                             ('endings.png', False, ('conquest-lost', 'the-palace')),
                             ('victories.png', False, ('victory-terran', 'victory-hyoko', 'victory-krigare'))):
        paths = [os.path.join(folder, f'{n}@{ZOOM[n]}.png') for n in parts]
        if not all(os.path.exists(q) for q in paths):
            continue
        big = [Image.open(q) for q in paths]
        if row:
            dims = (sum(b.width for b in big) + pad * (len(big) + 1), max(b.height for b in big) + 2 * pad)
        else:
            dims = (max(b.width for b in big) + 2 * pad, sum(b.height for b in big) + pad * (len(big) + 1))
        sheet = Image.new('RGB', dims, (14, 12, 20))
        at = pad
        for b in big:
            sheet.paste(b, (at, pad) if row else (pad, at))
            at += (b.width if row else b.height) + pad
        sheet.save(os.path.join(folder, out))


if sys.argv[1:2] == ['--export']:  # --export [names]: all the shipped pictures, or those named
    export(names=[n for n in sys.argv[2:] or SHIPPED if n != 'briefing-infiltration'])
    if not sys.argv[2:] or 'briefing-infiltration' in sys.argv[2:]:
        export_night(DEMO)
else:
    save(sys.argv[1] if len(sys.argv) > 1 else '.', sys.argv[2:])
