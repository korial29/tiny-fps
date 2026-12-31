"""The three leaders on the round's first barge (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31): each faction's own
sends its troops off, in the voice he has in the briefings (scripts/advisors.py, scripts/narrator.py), but shouted over a storm
and an engine: the pitch pushed up, the melody thrown wider, the throat pressed so that the voice's weight goes from the chest to
1 to 4 kHz, the breaths short. The words were approved by the user, 2026-12-31.

Writes src/client/voice/leader/<faction>-opus.ts and -mp3.ts, and words.ts: how long each lasts, and when each phrase starts and
ends (what the figure's mouth and gestures are timed on).

    ~/.venvs/kokoro/bin/python scripts/leaders.py ~/models/kokoro [directory for .wav copies]

A clip whose MP3 comes out as it was keeps its files (opusenc numbers each stream at random).
"""
import base64, os, sys
import numpy as np
import soundfile as sf
import advisors
import narrator
from narrator import TAIL
from throat import RATE, compress, deepen, eq, growl, phase, whisper

# (written, phonemes, pace, pitch over the phrase's own, silence after it in seconds).
WORDS = {
    "terran": [
        ("See that light on the hill?", "sˈi ðˈæt lˈIt ˌɔn ðə hˈɪl?", 1, 1, 0.22),
        ("That's where we're going.", "ðˈæts wˌɛɹ wɪɹ ɡˈOɪŋ!", 1, 0.98, 0.34),
        ("Ramp drops, you run, and you don't stop.", "ɹˈæmp dɹˈɑps, jˌu ɹˈʌn, ænd jˌu dˈOnt stˈɑp!", 0.98, 1.04, 0.36),
        ("Good luck, marines!", "ɡˈʊd lˈʌk, məɹˈinz!", 0.95, 1.08, 0),
    ],
    "krigare": [
        ("You smell it?", "jˈuː smˈɛl ɪt?", 1, 0.98, 0.25),
        ("Fear!", "fˈɪə!", 0.9, 1.06, 0.3),
        ("It rolls down from that hill!", "ɪt ɹˈQlz dˈWn fɹɒm ðˈat hˈɪl!", 1, 1, 0.3),
        ("When the jaws open, run and howl!", "wˌɛn ðə ʤˈɔːz ˈQpᵊn, ɹˈʌn and hˈWl!", 1, 1.05, 0.3),
        ("Tonight we feast in their bunkers!", "tənˈIt wiː fˈiːst ɪn ðɛː bˈʌŋkəz!", 0.98, 1.09, 0),
    ],
    "hyoko": [
        ("The storm does not choose whom it strikes.", "ðə stˈɔːm dˈʌz nˌɒt ʧˈuːz hˌuːm ɪt stɹˈIks!", 1.02, 1, 0.24),
        ("We do.", "wˈiː dˈuː!", 0.92, 1.04, 0.38),
        ("When the door falls, be the wind.", "wˌɛn ðə dˈɔː fˈɔːlz, bˈiː ðə wˈɪnd!", 1, 1.03, 0.32),
        ("Follow the light upon the hill.", "fˈɒlQ ðə lˈIt əpˌɒn ðə hˈɪl!", 0.98, 1.05, 0),
    ],
}
# Each voice: Kokoro's timbre and its share, those it is measured against, how many times further than their mean its melody
# goes, the tempo heard, the pitch and the size of the throat (advisors.py `deep`: 0.88 and 0.82 in the briefings; a shout is
# higher), the growl, the whisper under it, the rasp of a pressed throat.
VOICES = {
    "terran": dict(
        blend={"am_michael": 0.6, "am_fenrir": 0.4}, among=("am_michael", "am_fenrir", "am_adam", "am_puck"),
        wild=1.35, speed=1.06, deep=1, growl=0.28, jitter=0.02, whisper=0, press=1.9,
    ),
    "krigare": dict(
        blend={"bm_lewis": 1}, among=("bm_lewis", "bm_george", "bm_daniel", "bm_fable"),
        wild=1.3, speed=1.12, deep=0.95, growl=0.55, jitter=0.03, whisper=0.3, press=2.1,
    ),
    "hyoko": dict(
        blend=None, among=("bf_emma", "bf_lily", "bf_alice", "bf_isabella"),
        wild=1.35, speed=1.06, deep=1.03, growl=0.08, jitter=0.012, whisper=0, press=1.6,
    ),
}  # fmt: skip
# dB over the voice as made, at (Hz) points: a shout's weight, out of the chest, where the engine is, and into 1 to 4 kHz.
SHOUT = [(60, -24), (150, -10), (300, -4), (600, 0), (1200, 5), (2500, 7), (4000, 5), (7000, 1), (11000, -4)]
HEAD = 0.05
OUT = os.path.join(narrator.HERE, "..", "src", "client", "voice", "leader")
# The peak and the level of a clip once decoded, LUFS: as the caves' calls (scripts/evac.py).
PEAK, HEARD = 0.85, -15
LONGEST = 9
SEED = 7


def style(kokoro, faction, v):
    """Kokoro's style: 128 numbers of timbre, his own, then 128 of prosody, taken further from the mean of its kind's."""
    own = (
        sum(kokoro.get_voice_style(n) * w for n, w in v["blend"].items()) if v["blend"] else narrator.advisor(kokoro)
    )
    calm = np.mean([kokoro.get_voice_style(n) for n in v["among"]], 0)
    sung = calm + (own - calm) * v["wild"]
    return np.concatenate([own[..., :128], sung[..., 128:]], -1).astype(np.float32)


def pressed(a, by):
    """A throat pressed: the wave's tops rounded, which spreads it upward and leaves no quiet syllable."""
    a = a / np.sqrt((a**2).mean()) * 0.25 * by
    return np.tanh(a)


def read(kokoro, faction):
    """The line, and each phrase's start and end, seconds."""
    v, rng = VOICES[faction], np.random.default_rng(SEED)
    voice = style(kokoro, faction, v)
    parts, times, t = [], [], 0
    for _, phonemes, pace, high, rest in WORDS[faction]:
        r = v["deep"] * high
        a = compress(deepen(narrator.say(kokoro, phonemes, voice, v["speed"] * pace / r, HEAD).astype(float), r))
        dry = a
        a = growl(a, phase(a, rng, v["jitter"]), v["growl"])
        if v["whisper"]:
            a = a + v["whisper"] * whisper(dry, rng)
        a = pressed(eq(a, SHOUT), v["press"])
        a = a * 0.1 / np.sqrt((a**2).mean())
        end = round((t + len(a)) / RATE - TAIL / r, 2)
        times.append((round(t / RATE + HEAD / r, 2), end))
        parts += [a, np.zeros(int(rest * RATE))]
        t += len(a) + len(parts[-1])
    a = compress(np.concatenate(parts))
    a = a * 10 ** ((HEARD - narrator.loudness(a)) / 20)
    a = narrator.level(a, PEAK) if np.abs(a).max() > PEAK else a
    assert len(a) / RATE <= LONGEST, f"{faction}: {len(a) / RATE:.2f} s"
    return a, times


if __name__ == "__main__":
    models, copies = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
    kokoro = narrator.load(models)
    head = "// Generated by scripts/leaders.py: do not edit.\n"
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for faction, words in WORDS.items():
        a, times = read(kokoro, faction)
        files = narrator.encode(a)
        kept = os.path.join(OUT, f"{faction}-leader-mp3.ts")
        same = os.path.exists(kept) and base64.b64encode(files["mp3"]).decode() in open(kept).read()
        for ext, data in files.items():
            if not same:
                with open(os.path.join(OUT, f"{faction}-leader-{ext}.ts"), "w") as f:
                    f.write(head + f"/** The {faction} leader's words, {ext.upper()} as base64 ({len(data)} B). */\n")
                    f.write(f"export default '{base64.b64encode(data).decode()}';\n")
            b = narrator.decode(data, ext)
            print(faction, ext, len(data), "B", f"{len(a) / RATE:.2f} s {narrator.loudness(b):.1f} LUFS peak {np.abs(b).max():.2f}", times)
            if ext == "opus" and copies:
                sf.write(os.path.join(copies, f"leader-{faction}.wav"), b, RATE)
        said = "".join(f"      [{s!r}, {e!r}], // {w[0]}\n" for w, (s, e) in zip(words, times))
        rows.append(f"  {faction}: {{\n    secs: {round(len(a) / RATE, 2)},\n    phrases: [\n{said}    ],\n  }},\n")
    with open(os.path.join(OUT, "words.ts"), "w") as f:
        f.write(head + "/** How long each leader's words last, and when each phrase starts and ends, seconds. */\n")
        f.write("export const WORDS = {\n" + "".join(rows) + "} as const;\n")
