"""The three leaders on the round's first barge (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31): each faction's own
sends its troops off, in the voice he has in the briefings (scripts/advisors.py, scripts/narrator.py), raised to carry over the deck. The
words were approved by the user the same day.

A first take was shouted, its weight moved to 1 to 4 kHz and pressed: "the voice sounds filtered as in a radio message; keep the same
timbre as the mentor" (the user, 2026-12-31). Of three takes made again in the mentors' own voices, he chose the firm one over the two
shouted. So the voice is made as the briefings are, whole band, and all the rest is in how it is said: scripts/drive.py gives Kokoro's
decoder a higher pitch, thrown up on the words that carry and falling, their vowels held, a breath snatched between the phrases. After it,
a touch of growl and a tilt of 1 dB on those vowels. No low cut, no press, no slap.

Writes src/client/voice/leader/<faction>-leader-opus.ts and -mp3.ts, and words.ts: how long each lasts, and when each phrase starts
and ends (what the figure's mouth and gestures are timed on).

    ~/.venvs/kokoro/bin/python scripts/leaders.py ~/models/kokoro [directory for .wav copies]

A clip whose MP3 comes out as it was keeps its files (opusenc numbers each stream at random).
"""
import base64, os, sys
import numpy as np
import soundfile as sf
import advisors
import narrator
from drive import Driven
from throat import RATE, breath, compress, deepen, eq, growl, whisper

# (written, phonemes, semitones over his own pitch, silence after it in seconds, the row of Kokoro's style it is read
# with: its takes, the best kept by what a recogniser hears and by the numbers[, its pace]). In the phonemes, * comes before a vowel said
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
        ("Fear!", "f*ˈɪə!", 1.5, 0.2, 110),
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
# Each leader is his mentor of the briefings (scripts/advisors.py VOICES, or narrator.py's advisor for the Hyoko): the same timbre, the
# same throat, the same growl, the same equaliser. What is his own here is how he raises it:
# speed   of what is not held;
# calm    his pitch in the briefings, Hz, and `up` the semitones his melody's middle sits over it;
# wide    how many times his own melody's swing; `throw` the semitones a stressed vowel goes up by, `top` the highest, Hz;
# hold    how many times its length a stressed vowel is held;
# rough   the growl a stressed vowel gains over the mentor's;
# lift    dB over 1.5 kHz that a stressed vowel gains, as folds that shut harder give: a tilt, never a band;
# stand   the dB a stressed vowel stands over the words between, `even` how far those are brought up to it, 0 to 1;
# seed    the take of all that is left to chance.
VOICES = {
    "terran": dict(speed=1, calm=110, up=2, wide=1.2, throw=3.5, top=360, hold=1.4, rough=0.05, lift=1, stand=2, even=0.5, seed=7),
    "krigare": dict(speed=1.2, calm=70, up=6, wide=1.1, throw=2.5, top=250, hold=1.2, rough=0.05, lift=1, stand=2, even=0.5, seed=3),
    "hyoko": dict(speed=1.2, calm=187, up=-0.5, wide=1.2, throw=2, top=430, hold=1.25, rough=0, lift=0, stand=2, even=0.5, seed=7),
}  # fmt: skip
# Semitones the end of an order falls by, and a question's goes up by; how far a word leant on goes, of a stressed one.
FALL, RISE, LEANT = 7, 3, 0.5
# The snatched breath: seconds, level against the voice, seconds shut before the word.
BREATH = (0.11, 0.1, 0.05)
HEAD = 0.05
OUT = os.path.join(narrator.HERE, "..", "src", "client", "voice", "leader")
# The peak and the level of a clip once decoded, LUFS: 3 dB under the caves' calls (scripts/evac.py), for no wave to be
# bent; chief.ts LEADER_DB gives them back.
PEAK, HEARD = 0.8, -18
LONGEST = 9


def smooth(x, n):
    w = np.hanning(n + 2)[1:-1]
    return np.convolve(np.pad(x, n, "edge"), w / w.sum(), "same")[n:-n]


def marked(tokenizer, text):
    """The phonemes as tokens, and how hard each is stressed, 0 to 1: a mark's is its vowel's, to the end of its length mark."""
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


def mentor(kokoro, faction):
    """The voice of his briefings: Kokoro's style, and what advisors.py does to it (nothing to the Hyoko's)."""
    own = advisors.VOICES.get(faction)
    if not own:
        return narrator.advisor(kokoro), dict(deep=1, growl=0, jitter=0, whisper=0, bright=None)
    return sum(kokoro.get_voice_style(k) * w for k, w in own["blend"].items()), own


def held(a, top):
    """Its peaks under `top` by a gain that sees them come, 5 ms ahead and slow to let go: no wave is bent."""
    n = RATE // 200
    e = np.abs(np.pad(a, n))
    e = np.lib.stride_tricks.sliding_window_view(e, 2 * n + 1).max(1)
    return a * smooth(np.minimum(1, top / np.maximum(e, 1e-9)), n - 2)


def phrase(kokoro, model, v, m, timbre, words, rng):
    """One phrase."""
    text, marks, high, _, row, *pace = words
    plain, tokens, hard = marked(kokoro.tokenizer, marks)
    style = timbre[row]
    r = m["deep"]
    # The lengths: the stressed vowels held, the rest hurried.
    own = model.lengths(tokens, style, v["speed"] * (pace[0] if pace else 1) / r)
    # Counted in steps of 25 ms, a short vowel would round back to a spoken one's: at least two steps more, one when leant on.
    vowel = (hard > 0) & (np.array([*" ", *plain, " "]) != "ˈ")
    lengths = np.maximum(np.round(own * (1 + (v["hold"] - 1) * hard)), own + np.ceil(2 * hard) * vowel).astype(int)
    f, energy = model.melody(tokens, style, lengths)
    f, n = f[0], 2 * lengths.sum()
    edge = 2 * np.concatenate([[0], np.cumsum(lengths)])
    voiced = f > 45
    i = np.arange(n)
    st = 12 * np.log2(np.interp(i, i[voiced], f[voiced]))
    st = (smooth(st, 5) - np.median(st[voiced])) * v["wide"]
    st = np.clip(st, -5, 6)
    # Each stressed vowel is thrown up at once and comes down as its breath goes.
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
    energy = energy[0]
    a = model.say(tokens, style, lengths, [np.where(voiced, hz / r, f)], [energy])
    # As his briefings are made from here (advisors.py read()), at the size of his throat.
    a = compress(narrator.unhissed(deepen(a, r), plain))
    at = np.arange(len(a)) * n / len(a)
    s = np.interp(at, i, smooth(strain, 7))
    # Rough as folds are: two turns in one, never as deep twice, and most on what is stressed.
    turns = np.cumsum(np.interp(at, i, hz)) / RATE
    uneven = np.clip(1 + 0.4 * np.interp(at, i, smooth(rng.standard_normal(n), 3)), 0, 1.6)
    b = growl(a, turns, np.clip((m["growl"] + v["rough"] * s) * uneven, 0, 0.9))
    if m["whisper"]:
        b = b + m["whisper"] * whisper(a, rng)
    g = m["bright"]
    if g is not None:
        b = eq(b, [(60, -12), (90, 0), (300, 0), (450, -1.5), (1200, g * 0.4), (3000, g), (6000, g), (9000, 0)])
    b = b + (eq(b, [(500, 0), (1500, v["lift"]), (9000, v["lift"])]) - b) * s
    # A slow hand on the words, no press: they stay uneven.
    e = np.sqrt(np.convolve(b**2, np.hanning(4800) / 2400, "same") + 1e-9)
    b = b * (e / e.max() + 0.05) ** -v["even"]
    b = b * 10 ** (v["stand"] * (s - 0.5) / 20)
    b = b / np.percentile(np.abs(b), 97)
    loud = np.where(np.abs(b) > 0.03 * np.abs(b).max())[0]
    b = b[max(loud[0] - int(HEAD * RATE), 0) : loud[-1] + int(narrator.TAIL * RATE)].copy()
    ramp = RATE // 200
    b[:ramp] *= np.linspace(0, 1, ramp)
    b[-ramp:] *= np.linspace(1, 0, ramp)
    return b


def read(kokoro, model, faction):
    """The line, and each phrase's start and end, seconds."""
    v = VOICES[faction]
    rng = np.random.default_rng(v["seed"])
    timbre, m = mentor(kokoro, faction)
    parts, times, t = [], [], 0
    for words in WORDS[faction]:
        a = phrase(kokoro, model, v, m, timbre, words, rng)
        times.append((round(t / RATE + HEAD, 2), round((t + len(a)) / RATE - narrator.TAIL, 2)))
        rest = np.zeros(int(words[3] * RATE))
        if len(rest):
            size = int(BREATH[0] * RATE)
            # Shut before the word: run into it, it is heard as a consonant.
            end = len(rest) - int(BREATH[2] * RATE)
            rest[end - size : end] = breath(size, rng) * BREATH[1]
        parts += [a, rest]
        t += len(a) + len(rest)
    a = np.concatenate(parts)
    for _ in range(4):
        a = held(a * 10 ** ((HEARD - narrator.loudness(a)) / 20), PEAK)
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
                sf.write(os.path.join(copies, f"leader-{faction}.wav"), b, RATE)
        said = "".join(f"      [{s!r}, {e!r}], // {w[0]}\n" for w, (s, e) in zip(words, times))
        rows.append(f"  {faction}: {{\n    secs: {round(len(a) / RATE, 2)},\n    phrases: [\n{said}    ],\n  }},\n")
    with open(os.path.join(OUT, "words.ts"), "w") as f:
        f.write(head + "/** How long each leader's words last, and when each phrase starts and ends, seconds. */\n")
        f.write("export const WORDS = {\n" + "".join(rows) + "} as const;\n")
