"""The Hunter's spoken taunts after a frag (the user, 2026-12-23: in the style of voice of the conquest's
mentor): the Krigare advisor's voice, scripts/advisors.py's own settings and chain, on lines of the
Hunter's. A first pass to be judged by ear: it writes listening copies only, nothing in src/.

Writes each line as <n>-<name>.wav and all of them in order as all.wav, as the player would hear them
(decoded from Ogg Opus), and prints the weight of the sprite they would make.

    ~/.venvs/kokoro/bin/python scripts/hunter.py ~/models/kokoro <directory>
"""
import base64, gzip, os, sys
import numpy as np
import soundfile as sf
import advisors, narrator
from narrator import RATE

# The lines, by file name: written, then their phonemes as advisors.py's (misaki's British notation).
LINES = {
    "prey": ("You were only prey.", "jˈuː wɜː ˈQnli pɹˈA."),
    "trophy": ("Another trophy!", "ənˈʌðə tɹˈQfi!"),
    "bones": ("Your bones are mine.", "jɔː bˈQnz ɑː mˈIn."),
    "fear": ("I followed your fear.", "ˈI fˈɒlQd jɔː fˈɪə."),
    "over": ("The hunt is over.", "ðə hˈʌnt ɪz ˈQvə."),
    "late": ("You ran too late.", "jˈuː ɹˈan tˈuː lˈAt."),
    "escapes": ("No prey escapes me!", "nˈQ pɹˈA ɪskˈAps mˌiː!"),
    "teeth": ("I will wear your teeth!", "ˈI wɪl wˈɛː jɔː tˈiːθ!"),
}
# Seconds between two lines: in all.wav, and in a sprite.
APART, GAP = 0.6, 0.2


def joined(clips, gap):
    pause = np.zeros(int(gap * RATE))
    return np.concatenate([x for a in clips for x in (a, pause)][:-1])


if __name__ == "__main__":
    models, out = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    kokoro = narrator.load(models)
    raw, heard = [], []
    for i, (name, line) in enumerate(LINES.items(), 1):
        a, _ = advisors.read(kokoro, advisors.VOICES["krigare"], [[line]])
        b = narrator.decode(narrator.encode(a)["opus"], "opus")
        raw.append(a)
        heard.append(b)
        sf.write(os.path.join(out, f"{i}-{name}.wav"), b, RATE)
        print(f"{i} {line[0]} {len(b) / RATE:.2f} s, {narrator.loudness(b):.1f} LUFS, peak {np.abs(b).max():.2f}")
    whole = joined(heard, APART)
    sf.write(os.path.join(out, "all.wav"), whole, RATE)
    print(f"all.wav {len(whole) / RATE:.2f} s")
    for ext, data in narrator.encode(joined(raw, GAP)).items():
        print(f"sprite {ext}: {len(data)} B, {len(gzip.compress(base64.b64encode(data)))} B gzip as base64")
