"""The home worlds' presentations at the conquest's faction pick (the user, 2026-12-21), read by one
narrator, Kokoro-82M's bf_emma (Apache-2.0; the announcer keeps af_heart), one file a faction.

Writes demo/conquest/origins/voice/: <faction>-opus.ts and <faction>-mp3.ts (the reading as base64:
Ogg Opus first, MP3 for the browsers that cannot decode it) and cues.ts (when each phrase is said, for
the text typed in step). The words are those of demo/conquest/origins/data.ts, checked here: change
both, then run it again.

    ~/.venvs/kokoro/bin/python scripts/origins.py ~/models/kokoro [directory for .wav copies]
"""
import base64, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE, SPEED = "bf_emma", 0.86
# Seconds of silence after a phrase: inside a sentence, between sentences, between paragraphs.
BREATH, STOP, PARAGRAPH = 0.3, 0.6, 0.65
# Each world's paragraphs as phrases, (written, phonemes): misaki's British notation, which the model
# learnt (A as in day, I my, Q go, W now), the names by hand.
WORLDS = {
    "terran": [
        [
            ("Terra Nova, the second home of mankind.", "tˈɛɹə nˈQvə, ðə sˈɛkənd hˈQm ɒv mankˈInd."),
            (
                "Its cities never go dark, and its orbital yards built the largest fleet in the sector.",
                "ɪts sˈɪtiz nˈɛvə ɡˌQ dˈɑːk, and ɪts ˈɔːbɪtᵊl jˈɑːdz bˈɪlt ðə lˈɑːʤɪst flˈiːt ɪn ðə sˈɛktə.",
            ),
        ],
        [
            ("Every Terran serves before they vote.", "ˈɛvɹi tˈɛɹən sˈɜːvz bɪfˈɔː ðA vˈQt."),
            (
                "The best of them were aboard when the distress call came.",
                "ðə bˈɛst ɒv ðəm wɜːɹ əbˈɔːd wˌɛn ðə dɪstɹˈɛs kˈɔːl kˈAm.",
            ),
        ],
    ],
    "hyoko": [
        [
            (
                "Shirayuki, where the sea has been frozen for ten thousand years.",
                "ʃˌiːɹɑːjˈuːkiː, wˌɛː ðə sˈiː haz bɪn fɹˈQzᵊn fɔː tˈɛn θˈWzᵊnd jˈɪəz.",
            ),
            (
                "The Hyōkō carve their temples in the ice and train by the light of the aurora.",
                "ðə hjˈoːkˌɔː kˈɑːv ðɛː tˈɛmpᵊlz ɪn ði ˈIs, and tɹˈAn bI ðə lˈIt ɒv ði ɔːɹˈɔːɹə.",
            ),
        ],
        [
            ("Nothing there makes a sound,", "nˈʌθɪŋ ðˌɛː mˌAks ə sˈWnd,"),
            ("and neither do they.", "and nˈIðə dˈuː ðˌA."),
        ],
    ],
    "krigare": [
        [
            ("Jaktmark, the hunting ground.", "jˈɑːktmɑːɹk, ðə hˈʌntɪŋ ɡɹˈWnd."),
            (
                "Its forests are red, its beasts are taller than houses, and a moon broken long ago still rains on it.",
                "ɪts fˈɒɹɪsts ɑː ɹˈɛd, ɪts bˈiːsts ɑː tˈɔːlə ðan hˈWzɪz, and ə mˈuːn bɹˈQkən lˈɒŋ əɡˈQ stˈɪl ɹˈAnz ɒn ɪt.",
            ),
        ],
        [
            (
                "A Krigare earns a name there by bringing back a skull.",
                "ə kɹˈiːɡɑːɹɛ ˈɜːnz ə nˈAm ðɛː bI bɹˈɪŋɪŋ bˈak ə skˈʌl.",
            ),
            ("Those without a name do not come back.", "ðˌQz wɪðˌWt ə nˈAm dˌuː nˈɒt kˌʌm bˈak."),
        ],
    ],
}
RATE = 24000
# The readings' loudness (LUFS, ITU-R BS.1770), the same for the three.
LOUDNESS = -20
# Kept round a phrase's sound, seconds.
HEAD, TAIL = 0.01, 0.05
HERE = os.path.dirname(os.path.abspath(__file__))
ORIGINS = os.path.join(HERE, "..", "demo", "conquest", "origins")
OUT = os.path.join(ORIGINS, "voice")


def written():
    """The paragraphs of each world in data.ts, in WORLDS' order there."""
    code = open(os.path.join(ORIGINS, "data.ts"), encoding="utf8").read()
    return [re.findall(r"'([^']*)'", block) for block in re.findall(r"^    lines: \[(.*?)^    \]", code, re.S | re.M)]


def loudness(a):
    """Integrated loudness, LUFS: K-weighted, 400 ms blocks, gated."""
    f = np.fft.rfftfreq(len(a), 1 / RATE)
    z = 1j * f
    f1, q1, g = 1681.97, 0.7072, 10 ** (4 / 20)
    f2, q2 = 38.135, 0.5003
    shelf = (g * z**2 + g**0.4997 * f1 / q1 * z + f1**2) / (z**2 + f1 / q1 * z + f1**2)
    b = np.fft.irfft(np.fft.rfft(a) * shelf * z**2 / (z**2 + f2 / q2 * z + f2**2), len(a))
    n = int(0.4 * RATE)
    e = np.array([(b[i : i + n] ** 2).mean() for i in range(0, len(b) - n, n // 4)])
    level = lambda e: -0.691 + 10 * np.log10(e + 1e-12)
    e = e[level(e) > -70]
    return level(e[level(e) > level(e.mean()) - 10].mean())


def say(kokoro, phonemes):
    unknown = [c for c in phonemes if c not in kokoro.tokenizer.vocab]
    assert not unknown, f"not in Kokoro's alphabet: {unknown}"
    a, sr = kokoro.create(phonemes, voice=VOICE, speed=SPEED, lang="en-gb", is_phonemes=True, trim=False)
    assert sr == RATE
    loud = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
    a = a[max(loud[0] - int(HEAD * RATE), 0) : loud[-1] + int(TAIL * RATE)].copy()
    ramp = RATE // 200
    a[:ramp] *= np.linspace(0, 1, ramp)
    a[-ramp:] *= np.linspace(1, 0, ramp)
    return a


def read(kokoro, paragraphs):
    """The reading, and its cues: characters written by the phrase's end, its start and its end."""
    parts, cues, t, chars = [], [], 0, 0
    for p, phrases in enumerate(paragraphs):
        for i, (text, phonemes) in enumerate(phrases):
            # The space or the line break before it.
            chars += len(text) + (1 if cues else 0)
            a = say(kokoro, phonemes)
            cues.append((chars, round(t / RATE + HEAD, 2), round((t + len(a)) / RATE - TAIL, 2)))
            last = i == len(phrases) - 1
            rest = PARAGRAPH if last else STOP if text[-1] == "." else BREATH
            pause = np.zeros(0 if last and p == len(paragraphs) - 1 else int(RATE * rest), np.float32)
            parts += [a, pause]
            t += len(a) + len(pause)
    a = np.concatenate(parts)
    a *= 10 ** ((LOUDNESS - loudness(a)) / 20)
    assert np.abs(a).max() < 0.95, "clips"
    return a, cues


if __name__ == "__main__":
    models = sys.argv[1] if len(sys.argv) > 1 else "."
    copies = sys.argv[2] if len(sys.argv) > 2 else None
    said = [[" ".join(text for text, _ in p) for p in world] for world in WORLDS.values()]
    assert said == written(), "the words differ from data.ts"
    kokoro = Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))
    head = "// Generated by scripts/origins.py: do not edit.\n"
    table = ""
    os.makedirs(OUT, exist_ok=True)
    for name, paragraphs in WORLDS.items():
        a, cues = read(kokoro, paragraphs)
        sizes = {}
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, "voice.wav")
            sf.write(wav, a, RATE)
            for ext, cmd in [
                ("opus", ["opusenc", "--quiet", "--speech", "--bitrate", "12", wav]),
                ("mp3", ["lame", "--quiet", "-m", "m", "-b", "32", wav]),
            ]:
                dst = os.path.join(tmp, f"voice.{ext}")
                subprocess.run(cmd + [dst], check=True)
                data = open(dst, "rb").read()
                sizes[ext] = len(data)
                with open(os.path.join(OUT, f"{name}-{ext}.ts"), "w") as f:
                    f.write(head + f"/** The {name} world's reading, {ext.upper()} as base64 ({len(data)} B). */\n")
                    f.write(f"export default '{base64.b64encode(data).decode()}';\n")
            if copies:
                opus, copy = os.path.join(tmp, "voice.opus"), os.path.join(copies, f"final-{name}.wav")
                subprocess.run(["opusdec", "--quiet", opus, copy], check=True)
        table += f"  {name}: [\n" + "".join(f"    [{n}, {s!r}, {e!r}],\n" for n, s, e in cues) + "  ],\n"
        print(name, f"{len(a) / RATE:.2f} s, peak {np.abs(a).max():.2f}, {loudness(a):.1f} LUFS", sizes, cues)
    with open(os.path.join(OUT, "cues.ts"), "w") as f:
        f.write(head)
        f.write("/** Characters of the text (its paragraphs joined by a line break) out by a phrase's end, its start and its end, seconds. */\n")
        f.write("export type Cue = readonly [number, number, number];\n\n")
        f.write("/** When each phrase of a world's reading is said, by faction. */\n")
        f.write("export const CUES = {\n" + table + "} satisfies Record<string, readonly Cue[]>;\n")
