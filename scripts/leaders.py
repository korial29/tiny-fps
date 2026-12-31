"""The three leaders on the round's first barge (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31): each faction's own
sends its troops off, in the voice he has in the briefings (scripts/advisors.py, scripts/narrator.py), but shouted: "for the
voices, make them shout instead" (the user, 2026-12-31). The words were approved by the user the same day.

No style of Kokoro's shouts, so scripts/drive.py gives its decoder a shout's pitch, lengths and energy: 5 semitones over the calm
voice and up to a dozen on the words that carry, thrown up and falling, their vowels held, the throat's size hardly moved. What a
decoder of calm speech cannot give comes after: the weight moved from the chest to 1 to 4 kHz, the folds' roughness and the press of
the throat on the shouted vowels alone, a breath snatched between the phrases, a faint slap off the hull.

Writes src/client/voice/leader/<faction>-leader-opus.ts and -mp3.ts, and words.ts: how long each lasts, and when each phrase starts
and ends (what the figure's mouth and gestures are timed on).

    ~/.venvs/kokoro/bin/python scripts/leaders.py ~/models/kokoro [directory for .wav copies]

A clip whose MP3 comes out as it was keeps its files (opusenc numbers each stream at random).
"""
import base64, os, sys
import numpy as np
import soundfile as sf
import narrator
from drive import FRAME, Driven
from throat import RATE, breath, deepen, eq, growl, whisper

# (written, phonemes, semitones over the shout's own pitch, silence after it in seconds, the row of Kokoro's style it is read
# with: its takes, the best kept by what a recogniser hears and by the numbers[, its pace]). In the phonemes, * comes before a vowel shouted
# with all he has, + before one leant on. A question goes on up at its end, the rest falls.
WORDS = {
    "terran": [
        ("See that light on the hill?", "s*ˈi ðˈæt l+ˈIt ˌɔn ðə h*ˈɪl?", 0, 0.28, 30),
        ("That's where we're going.", "ð*ˈæts wˌɛɹ wɪɹ ɡ+ˈOɪŋ!", 0, 0.26, 30),
        ("Ramp drops, you run, and you don't stop.", "ɹ+ˈæmp dɹ*ˈɑps, jˌu ɹ*ˈʌn, ænd jˌu d+ˈOnt st*ˈɑp!", 1, 0.28, 45),
        ("Good luck, marines!", "ɡ+ˈʊd lˈʌk, məɹ*ˈinz!", 1.5, 0, 30),
    ],
    "krigare": [
        ("You smell it?", "jˈuː sm*ˈɛl ɪt?", 0, 0.17, 12),
        ("Fear!", "f*ˈɪə!", 1.5, 0.2, 45),
        ("It rolls down from that hill!", "ˈɪt ɹ*ˈQlz d+ˈWn fɹɒm ðˈat h*ˈɪl!", 0, 0.17, 30),
        ("When the jaws open, run and howl!", "wˈɛn ðə ʤ*ˈɔːz ˈQpᵊn, ɹ+ˈʌn ænd h*ˈWəl!", 0, 0.17, 70, 0.915),
        ("Tonight we feast in their bunkers!", "tʊn+ˈIt wiː f*ˈiːst ɪn ðˈɛː b*ˈʌŋkəz!", 1, 0, 70),
    ],
    "hyoko": [
        ("The storm does not choose whom it strikes.", "ðə st*ˈɔːm dˈʌz n+ˈɒt ʧˈuːz hˈuːm ɪt stɹ*ˈIks!", 0, 0.3, 70),
        ("We do.", "w+ˈiː d*ˈuː!", 1, 0.36, 70),
        ("When the door falls, be the wind.", "wˈɛn ðə dˈɔː f*ˈɔːlz, b+ˈiː ðə w*ˈɪnd!", 0.5, 0.32, 70),
        ("Follow the light upon the hill.", "f*ˈɒlQ ðə l+ˈIt əpˌɒn ðə h*ˈɪl!", 1, 0, 45),
    ],
}
# Each voice: Kokoro's timbre and its share, and:
# speed   of what is not held;
# calm    his pitch in the briefings, Hz, and `up` the semitones the shout sits over it;
# wide    how many times his own melody's swing; `throw` the semitones a shouted vowel goes up by, `top` the highest, Hz;
# hold    how many times its length a shouted vowel is held;
# deep    the throat's size: 0.88, 0.82 and 1 in the briefings, a mouth opened wide is a little shorter;
# rough, press   the folds' roughness and the throat's press on the shouted vowels; `always` their share on the rest;
# whisper the breath under it; `bright` how much of SHOUT and MORE he takes; `seed` the take
#         of all that is left to chance;
# stand   the dB a shouted vowel stands over the words between, `even` how far those are brought up to it, 0 to 1.
VOICES = {
    "terran": dict(
        blend={"am_michael": 0.6, "am_fenrir": 0.4}, speed=1.3, calm=110, up=4, wide=1.2, throw=6, top=300, hold=1.6,
        deep=0.93, rough=0.35, press=2.2, always=0.25, whisper=0, bright=1, stand=3.5, even=0.5, seed=7,
    ),
    "krigare": dict(
        blend={"bm_lewis": 1}, speed=1.42, calm=82, up=5, wide=1.1, throw=6, top=235, hold=1.45,
        deep=0.87, rough=0.42, press=2.3, always=0.15, whisper=0.06, bright=1, stand=3.5, even=0.5, seed=3,
    ),
    "hyoko": dict(
        blend=None, speed=1.36, calm=183, up=3, wide=1.2, throw=5.5, top=440, hold=1.5,
        deep=1.02, rough=0.14, press=1.7, always=0.2, whisper=0, bright=0.65, stand=3.5, even=0.5, seed=7,
    ),
}  # fmt: skip
# A shout's weight over the voice as made, dB at (Hz): out of the chest, where the engine is, into 1 to 4 kHz; the second is what a
# shouted vowel gains more.
SHOUT = [(60, -26), (150, -14), (300, -6), (600, 0), (1200, 8), (2500, 10), (4000, 8), (7000, 1), (11000, -5)]
MORE = [(60, -6), (300, -3), (700, 0), (1300, 4), (3000, 5), (4500, 3), (8000, 0)]
# Semitones the end of an order falls by, and a question's goes up by; how far a word leant on goes, of a shouted one.
FALL, RISE, LEANT = 7, 3, 0.5
# The hull's slap: seconds, gain. The snatched breath: seconds, level against the voice, seconds shut before the word.
SLAP, BREATH = (0.043, 0.1), (0.11, 0.16, 0.05)
HEAD = 0.05
OUT = os.path.join(narrator.HERE, "..", "src", "client", "voice", "leader")
# The peak and the level of a clip once decoded, LUFS: as the caves' calls (scripts/evac.py).
PEAK, HEARD = 0.85, -15
LONGEST = 9


def smooth(x, n):
    w = np.hanning(n + 2)[1:-1]
    return np.convolve(np.pad(x, n, "edge"), w / w.sum(), "same")[n:-n]


def marked(tokenizer, text):
    """The phonemes as tokens, and how hard each is shouted, 0 to 1: a mark's is its vowel's, to the end of its length mark."""
    plain, hard, now = "", [0], 0
    for c in text:
        if c in "*+":
            now = 1 if c == "*" else LEANT
            continue
        vowel = c not in "ˈˌ"
        if now and hard[-1] and c != "ː" and vowel and plain[-1] not in "ˈˌ":
            now = 0
        plain += c
        hard.append(now)
    tokens = tokenizer.tokenize(plain)
    assert len(tokens) == len(plain), f"not all in Kokoro's alphabet: {plain}"
    return plain, [0, *tokens, 0], np.array([*hard, 0.0])


def phrase(kokoro, model, v, timbre, words, rng):
    """One phrase shouted."""
    text, marks, high, _, row, *pace = words
    plain, tokens, hard = marked(kokoro.tokenizer, marks)
    style = timbre[row]
    r = v["deep"]
    # The lengths: the shouted vowels held, the rest hurried.
    own = model.lengths(tokens, style, v["speed"] * (pace[0] if pace else 1) / r)
    lengths = np.maximum(1, np.round(own * (1 + (v["hold"] - 1) * hard) + 1e-6)).astype(int)
    lengths = np.where((hard > 0) & (np.array([*" ", *plain, " "]) != "ˈ"), np.maximum(lengths, own + 1), lengths)
    f, energy = model.melody(tokens, style, lengths)
    f, n = f[0], 2 * lengths.sum()
    edge = 2 * np.concatenate([[0], np.cumsum(lengths)])
    voiced = f > 45
    i = np.arange(n)
    st = 12 * np.log2(np.interp(i, i[voiced], f[voiced]))
    st = (smooth(st, 5) - np.median(st[voiced])) * v["wide"]
    st = np.clip(st, -5, 6)
    # Each shouted vowel is thrown up at once and comes down as its breath goes.
    strain, throw = np.zeros(n), np.zeros(n)
    last = 0
    for k in np.nonzero(hard)[0]:
        a, b = edge[k], edge[k + 1]
        strain[a:b] = hard[k]
        if not hard[k - 1]:
            e = next((j for j in range(k, len(hard)) if not hard[j]), len(hard))
            a, b, last = edge[k], edge[e], edge[k]
            u = (i - a) / max(1, b - a)
            throw = np.maximum(throw, hard[k] * np.where(u < 0.35, np.exp(-(((u - 0.35) / 0.55) ** 2) * 2), np.exp(-(((u - 0.35) / 0.9) ** 2))))
    after = np.clip((i - last) / max(1, edge[-2] - last), 0, 1)
    st = st + v["throw"] * smooth(throw, 5) + (RISE * after if text[-1] == "?" else -FALL * after**1.6)
    # Never held still: a drift, and the tremble of folds pushed hard.
    st = st + 0.5 * smooth(rng.standard_normal(n), 9) * 2 + 0.35 * rng.standard_normal(n) * smooth(strain, 5)
    hz = v["calm"] * 2 ** ((v["up"] + high + st) / 12)
    hz = v["top"] * np.tanh((hz / v["top"]) ** 3) ** (1 / 3)
    energy = energy[0] + 1.5 * smooth(strain, 5) * (energy[0] > 0)
    a = model.say(tokens, style, lengths, [np.where(voiced, hz / r, f)], [energy])
    # What the decoder of calm speech has not.
    at = np.arange(len(a)) * n / len(a)
    s = np.interp(at, i, smooth(strain, 7))
    turns = np.cumsum(np.interp(at, i, hz / r)) / RATE
    push = v["always"] + (1 - v["always"]) * s
    tilted = lambda x, points: eq(x, [(hz, db * v["bright"]) for hz, db in points])
    b = tilted(a, SHOUT)
    b = b + (tilted(b, MORE) - b) * s
    if v["whisper"]:
        b = b + v["whisper"] * whisper(b, rng)
    # Rough as folds are: two turns in one, never as deep twice.
    uneven = np.clip(1 + 0.5 * np.interp(at, i, smooth(rng.standard_normal(n), 3)), 0, 1.6)
    b = growl(b, turns, np.clip(v["rough"] * push * uneven, 0, 0.9))
    # One level to press from, a slow hand on the words: they stay uneven.
    e = np.sqrt(np.convolve(b**2, np.hanning(4800) / 2400, "same") + 1e-9)
    b = b * (e / e.max() + 0.05) ** -v["even"]
    b = b * 10 ** (v["stand"] * (s - 0.5) / 20)
    b = b / np.percentile(np.abs(b), 97)
    drive = 1 + (v["press"] - 1) * push
    b = np.tanh(drive * b) / np.tanh(drive) ** 0.5
    b = narrator.unhissed(deepen(b, r), plain)
    loud = np.where(np.abs(b) > 0.03 * np.abs(b).max())[0]
    b = b[max(loud[0] - int(HEAD * RATE), 0) : loud[-1] + int(narrator.TAIL * RATE)].copy()
    ramp = RATE // 200
    b[:ramp] *= np.linspace(0, 1, ramp)
    b[-ramp:] *= np.linspace(1, 0, ramp)
    return b


def voice_of(kokoro, faction):
    blend = VOICES[faction]["blend"]
    return sum(kokoro.get_voice_style(k) * w for k, w in blend.items()) if blend else narrator.advisor(kokoro)


def read(kokoro, model, faction, seed=None):
    """The line, and each phrase's start and end, seconds."""
    v = VOICES[faction]
    rng = np.random.default_rng(seed or v["seed"])
    timbre = voice_of(kokoro, faction)
    parts, times, t = [], [], 0
    for words in WORDS[faction]:
        a = phrase(kokoro, model, v, timbre, words, rng)
        times.append((round(t / RATE + HEAD, 2), round((t + len(a)) / RATE - narrator.TAIL, 2)))
        rest = np.zeros(int(words[3] * RATE))
        if len(rest):
            m = int(BREATH[0] * RATE)
            # Shut before the word: run into it, it is heard as a consonant.
            end = len(rest) - int(BREATH[2] * RATE)
            rest[end - m : end] = breath(m, rng) * BREATH[1]
        parts += [a, rest]
        t += len(a) + len(rest)
    a = np.concatenate(parts)
    late = int(SLAP[0] * RATE)
    a[late:] += SLAP[1] * eq(a[:-late], [(200, -12), (600, 0), (2500, 0), (5000, -12)])
    a = a * 10 ** ((HEARD - narrator.loudness(a)) / 20)
    a = narrator.level(a, PEAK) if np.abs(a).max() > PEAK else a
    assert len(a) / RATE <= LONGEST, f"{faction}: {len(a) / RATE:.2f} s"
    return a, times


if __name__ == "__main__":
    models, copies = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
    kokoro, model = narrator.load(models), Driven(models)
    head = "// Generated by scripts/leaders.py: do not edit.\n"
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for faction, words in WORDS.items():
        a, times = read(kokoro, model, faction)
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
                sf.write(os.path.join(copies, f"leader-{faction}-shout.wav"), b, RATE)
        said = "".join(f"      [{s!r}, {e!r}], // {w[0]}\n" for w, (s, e) in zip(words, times))
        rows.append(f"  {faction}: {{\n    secs: {round(len(a) / RATE, 2)},\n    phrases: [\n{said}    ],\n  }},\n")
    with open(os.path.join(OUT, "words.ts"), "w") as f:
        f.write(head + "/** How long each leader's words last, and when each phrase starts and ends, seconds. */\n")
        f.write("export const WORDS = {\n" + "".join(rows) + "} as const;\n")
