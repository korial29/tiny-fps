"""The tactics demo's acknowledgements: what a squad says when the commander selects it or gives it
an order (demo/rts/voices.ts), spoken by Kokoro-82M (Apache-2.0) and encoded into one sprite apart
from the cast's. Terran (the marine): an English man, am_fenrir. Hyoko (the ninja): Japanese, jm_kumo.
Krigare (the hunter): am_onyx, slowed, pitched down and roughened in numpy.

Writes src/client/voice/orders.ts (the factions, the kinds and where each clip lies in the sprite),
orders-opus.ts and orders-mp3.ts (the sprite as base64: Ogg Opus first, MP3 for the browsers that
cannot decode it). The kana table and phonemes() are cast.py's (a script, not a module to import).

    ~/.venvs/kokoro/bin/python scripts/orders.py ~/models/kokoro
"""
import base64, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import EspeakConfig, Kokoro

KINDS = ["SELECT", "MOVE", "ATTACK"]
# (faction, voice, speed, kana?, {kind: [(said, shown)]}): the order is the sprite's.
FACTIONS = [
    ("TERRAN", "am_fenrir", 1.0, False, {
        "SELECT": [("Squad ready.", "Squad ready."), ("Awaiting orders.", "Awaiting orders."), ("Sir?", "Sir?")],
        "MOVE": [("Moving out.", "Moving out."), ("On our way.", "On our way."), ("Roger that.", "Roger that.")],
        "ATTACK": [("Engaging!", "Engaging!"), ("Target acquired.", "Target acquired."), ("Weapons free!", "Weapons free!")],
    }),
    ("HYOKO", "jm_kumo", 1.0, True, {
        "SELECT": [("はい。", "Hai. (Yes.)"), ("めいれいを。", "Meirei o. (Your orders.)")],
        "MOVE": [("りょうかい！", "Ryokai! (Understood!)"), ("いくぞ！", "Ikuzo! (Let's go!)")],
        "ATTACK": [("こうげき！", "Kogeki! (Attack!)"), ("てきだ！", "Teki da! (Enemy!)")],
    }),
    ("KRIGARE", "am_onyx", 0.85, False, {
        "SELECT": [("Speak.", "Speak."), ("We hunt.", "We hunt.")],
        "MOVE": [("We go.", "We go."), ("Tracking.", "Tracking.")],
        "ATTACK": [("Blood!", "Blood!"), ("Prey sighted.", "Prey sighted.")],
    }),
]

# Kana to Kokoro's Japanese phonemes (misaki's): Kokoro's espeak path drops the vowels it cannot read.
MORA = dict(
    zip(
        "あいうえおかきくけこがぎぐげごさしすせそざじずぜぞたちつてとだぢづでどなにぬねの"
        "はひふへほばびぶべぼぱぴぷぺぽまみむめもやゆよらりるれろわをん",
        "a i ɯ e o ka ki kɯ ke ko ga gi gɯ ge go sa ɕi sɯ se so za ʥi zɯ ze zo ta ʨi ʦɯ te to "
        "da ʥi zɯ de do na ɲi nɯ ne no ha çi ɸɯ he ho ba bi bɯ be bo pa pi pɯ pe po "
        "ma mi mɯ me mo ja jɯ jo ɾa ɾi ɾɯ ɾe ɾo wa o ɴ".split(),
    )
)
# A small ya, yu or yo after an i-row mora: the consonant softened, the i gone.
GLIDE = {"ゃ": "a", "ゅ": "ɯ", "ょ": "o"}
SOFT = {"ɕ": "ɕ", "ʨ": "ʨ", "ʥ": "ʥ", "ɲ": "ɲ", "ç": "ç"}
MARKS = {"！": "!", "。": ".", "、": ",", "？": "?", "…": "…", " ": " "}


def phonemes(kana):
    """Kokoro's phonemes for `kana`: っ a glottal stop, ー and an o or u held long."""
    out = []
    for c in kana:
        if "ァ" <= c <= "ヶ":
            c = chr(ord(c) - 0x60)
        if c in GLIDE:
            stem = out.pop()[:-1]
            out.append((stem if stem in SOFT else stem + "ʲ") + GLIDE[c])
        elif c == "っ":
            out.append("ʔ")
        elif c == "ー" or (c == "う" and out and out[-1][-1] in "oɯ"):
            out.append("ː")
        elif c in MORA:
            out.append(MORA[c])
        else:
            out.append(MARKS[c])
    return "".join(out)

RATE = 24000
GAP = int(RATE * 0.2)
# Clips are padded to whole centiseconds, so that their lengths alone place them in the sprite.
TICK = RATE // 100
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "client", "voice")
# The Krigare's voice: a third lower and slower (resampled), then driven into a soft clip with a
# little noise under it, so that it growls.
PITCH = 0.79
GRIT = 3.0

models = sys.argv[1] if len(sys.argv) > 1 else "."
brew = subprocess.run(["brew", "--prefix"], capture_output=True, text=True).stdout.strip()
kokoro = Kokoro(
    os.path.join(models, "kokoro-v1.0.onnx"),
    os.path.join(models, "voices-v1.0.bin"),
    espeak_config=EspeakConfig(
        lib_path=f"{brew}/lib/libespeak-ng.dylib", data_path=f"{brew}/share/espeak-ng-data"
    ),
)


def trim(a):
    loud = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
    return a[max(loud[0] - RATE // 100, 0) : loud[-1] + RATE // 20]


def growl(a):
    """Pitch `a` down by resampling, then roughen it."""
    n = int(len(a) / PITCH)
    a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
    rng = np.random.default_rng(7)
    a = a / np.abs(a).max()
    a = a + 0.03 * rng.standard_normal(len(a)).astype(np.float32) * np.abs(a)
    return (np.tanh(GRIT * a) / np.tanh(GRIT)).astype(np.float32)


parts, clips, t = [np.zeros(GAP, np.float32)], [], GAP
for name, voice, speed, kana, kinds in FACTIONS:
    for kind in KINDS:
        for text, _ in kinds[kind]:
            a, sr = kokoro.create(
                phonemes(text) if kana else text, voice=voice, speed=speed, lang="en-us", is_phonemes=kana
            )
            assert sr == RATE
            a = trim(a)
            if name == "KRIGARE":
                a = growl(a)
            a = (a / np.abs(a).max() * 0.9).astype(np.float32)
            a = np.concatenate([a, np.zeros(-len(a) % TICK, np.float32)])
            clips.append((t, len(a)))
            parts += [a, np.zeros(GAP, np.float32)]
            t += len(a) + GAP
sprite = np.concatenate(parts)

with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, "orders.wav")
    sf.write(wav, sprite, RATE)
    encoded = {}
    for ext, cmd in [
        ("opus", ["opusenc", "--quiet", "--speech", "--bitrate", "12", wav]),
        ("mp3", ["lame", "--quiet", "-m", "m", "-b", "32", wav]),
    ]:
        dst = os.path.join(tmp, f"orders.{ext}")
        subprocess.run(cmd + [dst], check=True)
        encoded[ext] = open(dst, "rb").read()

head = "// Generated by scripts/orders.py: do not edit.\n"
for ext, data in encoded.items():
    with open(os.path.join(OUT, f"orders-{ext}.ts"), "w") as f:
        f.write(head + f"/** The squads' acknowledgements, {ext.upper()} as base64 ({len(data)} B). */\n")
        f.write(f"export default '{base64.b64encode(data).decode()}';\n")
with open(os.path.join(OUT, "orders.ts"), "w") as f:
    f.write(head)
    f.write("/** The factions, in the order of ORDERS. */\n")
    f.write("export const FACTION = {" + ", ".join(f"{n}: {i}" for i, (n, *_) in enumerate(FACTIONS)) + "} as const;\n")
    f.write("/** The kinds of order each faction acknowledges, in the order of each faction's clips. */\n")
    f.write("export const KIND = {" + ", ".join(f"{k}: {i}" for i, k in enumerate(KINDS)) + "} as const;\n\n")
    f.write("/** Where each clip lies in the sprite: its start and its length, seconds. */\n")
    f.write("type Clip = readonly [number, number];\n")
    f.write("/** The clips by faction, then by kind. */\n")
    f.write("export const ORDERS: readonly (readonly (readonly Clip[])[])[] = [\n")
    i = 0
    for name, _, _, _, kinds in FACTIONS:
        f.write(f"  // {name}\n  [\n")
        for kind in KINDS:
            f.write(f"    // {kind}: " + " ".join(f'"{s}"' for _, s in kinds[kind]) + "\n")
            row = []
            for _ in kinds[kind]:
                s, n = clips[i]
                row.append(f"[{s / RATE:.2f}, {n / RATE:.2f}]")
                i += 1
            f.write("    [" + ", ".join(row) + "],\n")
        f.write("  ],\n")
    f.write("];\n")
print({k: len(v) for k, v in encoded.items()}, f"{len(sprite) / RATE:.1f} s", len(clips), "clips")
