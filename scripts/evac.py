"""The call at the mouth of the caves (docs/CAVES.md "The way out"; the user, 2026-12-29): his faction's own
calls him to the ship. The Krigare's and the Hyoko's mentors, in the voices of the briefings (scripts/advisors.py,
scripts/narrator.py), quicker: they have been found. The Terrans' is the pilot of the ship that comes down for him,
a woman, panicked, who begs him to hurry out of there (the user, 2026-12-29): panicked() below. The game's radio bands and clips them as they play (Audio.radio()): kept clean here.

Writes src/client/voice/evac/<faction>-opus.ts and -mp3.ts, and secs.ts, how long each lasts. The words
are the screen's (demo/conquest, the caves' call): change both together.

    ~/.venvs/kokoro/bin/python scripts/evac.py ~/models/kokoro [directory for .wav copies]

Kokoro reads the same words the same way: a clip whose MP3 comes out as it was keeps its files (opusenc numbers each stream at random).
"""
import base64, os, sys
import numpy as np
import soundfile as sf
import advisors
import narrator
from throat import RATE, compress, deepen, eq

# (written, phonemes, pace, silence after it in seconds, whisper): the advisors', then the Hyoko's without the last.
# The pilot's: (written, phonemes, pace, pitch, silence after it, the gasp in it: how loud, 0 for none).
WORDS = {
    "terran": [
        ("Marine!", "məɹˈin!", 1.08, 1.12, 0.05, 0),
        ("They've got, they've got your position!", "ðAv ɡˈɑt, ðAv ɡˈɑt jʊɹ pəzˈɪʃən!", 1.26, 1.07, 0.27, 1),
        ("I'm coming down, now!", "ˌIm kˈʌmɪŋ dˈWn, nˈW!", 1.16, 1.1, 0.06, 0),
        ("Run! Hurry, please!", "ɹˈʌn! hˈɜɹi, plˈiz!", 1.14, 1.15, 0.25, 0.8),
        ("We have to get out of here!", "wi hˈæv tə ɡɛt ˈWt əv hˈɪɹ!", 1.24, 1.13, 0, 0),
    ],
    "krigare": [
        ("Ha!", "hˈɑː!", 1, 0.22, 0.3),
        ("Alive!", "əlˈIv!", 1.05, 0.4, 0.3),
        ("They have found you too.", "ðA hav fˈWnd juː tˈuː.", 1.14, 0.36, 0.3),
        ("Run to the ship!", "ɹˈʌn tə ðə ʃˈɪp!", 1.12, 0, 0.3),
    ],
    "hyoko": [
        ("We see you.", "wiː sˈiː juː.", 0.96, 0.38),
        ("So does the enemy.", "sˈQ dˈʌz ði ˈɛnəmi.", 0.98, 0.42),
        ("Board the ship.", "bˈɔːd ðə ʃˈɪp.", 1, 0.3),
        ("Quickly.", "kwˈɪkli!", 1, 0),
    ],
}
OUT = os.path.join(narrator.HERE, "..", "src", "client", "voice", "evac")
# The peak of a clip, as the squads' orders' (scripts/orders.py), and its level: the radio's clip takes the rest.
PEAK, HEARD = 0.85, -17
SEED = 7
# How loud the pilot's gasp is beside her words: little, as the radio's clip lifts what is soft.
GASP = 0.07
# The pilot: an American, neither an advisor's voice nor the narrator's nor the announcer's nor a player's. Her melody
# goes this much further than read calmly; her voice shakes, so many times a second, by this share of the pitch.
PILOT, WILD, SHAKE = "af_sarah", 1.25, (7.3, 0.022)


def gasp(secs, rng):
    """Air drawn in through an open mouth, quick, cut off by the next word."""
    n = int(secs * RATE)
    a = eq(rng.standard_normal(n), [(200, -30), (700, -6), (1300, 0), (1900, -7), (2600, 1), (4200, -10), (9000, -26)])
    u = np.linspace(0, 1, n)
    return a * u**0.8 * np.minimum(1, (1 - u) / 0.12) / np.abs(a).max()


def shaken(a, rng):
    """`a` with its pitch unsteady: a tremor, never even, and a slow drift under it."""
    t = np.arange(len(a)) / RATE
    hz, by = SHAKE
    wander = np.interp(t, np.arange(0, t[-1] + 0.4, 0.2), rng.standard_normal(len(np.arange(0, t[-1] + 0.4, 0.2))))
    speed = 1 + by * np.sin(2 * np.pi * hz * t + 1.5 * wander) + 0.012 * wander
    return np.interp(np.cumsum(speed) - 1, np.arange(len(a)), a, right=0)


def panicked(kokoro, words, timbre=PILOT, melody=PILOT, wild=WILD, among=("af_sarah", "af_river", "af_kore", "af_sky"), throat=None):
    """A pilot's reading: each phrase thrown at its own pace and pitch, breath caught between them. `melody` goes `wild` times
    as far as the mean of the voices `among`; `throat` works on each phrase last."""
    rng = np.random.default_rng(SEED)
    # Kokoro's style: 128 numbers of timbre, then 128 of prosody, taken away from the mean of its kind's.
    calm = np.mean([kokoro.get_voice_style(v) for v in among], 0)
    sung = calm + (kokoro.get_voice_style(melody) - calm) * wild
    style = np.concatenate([kokoro.get_voice_style(timbre)[..., :128], sung[..., 128:]], -1).astype(np.float32)
    parts = []
    for _, phonemes, pace, high, rest, air in words:
        a = narrator.say(kokoro, phonemes, style, pace / high, 0.03).astype(float)
        a = compress(shaken(deepen(a, high), rng))
        a = throat(a, rng) if throat else a
        a = a[: np.where(np.abs(a) > 0.02 * np.abs(a).max())[0][-1] + RATE // 50]
        a *= np.minimum(1, (len(a) - np.arange(len(a))) / (RATE // 100))
        pause = np.zeros(int(rest * RATE))
        if air:
            pause[int(0.03 * RATE) :] = gasp((len(pause) - int(0.03 * RATE)) / RATE, rng)[: len(pause) - int(0.03 * RATE)]
            pause *= GASP * air
        parts += [a * 0.1 / np.sqrt((a**2).mean()), pause]
    return np.concatenate(parts)


def read(kokoro, faction):
    words = WORDS[faction]
    if faction == "terran":
        a = panicked(kokoro, words)
    elif faction == "hyoko":
        a, _ = narrator.read(kokoro, [words])
    else:
        a, _ = advisors.read(kokoro, advisors.VOICES[faction] | {"room": 0}, [words])
    a = compress(a.astype(float))
    a = a * 10 ** ((HEARD - narrator.loudness(a)) / 20)
    return narrator.level(a, PEAK) if np.abs(a).max() > PEAK else a


if __name__ == "__main__":
    models, copies = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
    kokoro = narrator.load(models)
    head = "// Generated by scripts/evac.py: do not edit.\n"
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for faction, words in WORDS.items():
        a = read(kokoro, faction)
        files = narrator.encode(a)
        code = base64.b64encode(files["mp3"]).decode()
        kept = os.path.join(OUT, f"{faction}-mp3.ts")
        same = os.path.exists(kept) and code in open(kept).read()
        for ext, data in files.items():
            if same:
                continue
            with open(os.path.join(OUT, f"{faction}-{ext}.ts"), "w") as f:
                f.write(head + f"/** The {faction}s' call, {ext.upper()} as base64 ({len(data)} B). */\n")
                f.write(f"export default '{base64.b64encode(data).decode()}';\n")
            b = narrator.decode(data, ext)
            print(faction, ext, len(data), "B", f"{len(a) / RATE:.2f} s {narrator.loudness(b):.1f} LUFS peak {np.abs(b).max():.2f}")
            if ext == "opus" and copies:
                sf.write(os.path.join(copies, f"call-{faction}.wav"), b, RATE)
        said = " ".join(w[0] for w in words)
        rows.append(f"  /** {said} */\n  {faction}: {round(len(a) / RATE, 2)},\n")
    with open(os.path.join(OUT, "secs.ts"), "w") as f:
        f.write(head + "/** How long each faction's call lasts, seconds. */\n")
        f.write("export const SECS = {\n" + "".join(rows) + "} as const;\n")
