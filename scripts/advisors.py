"""The Terran and Krigare advisors read their words in the briefings (the user, 2026-12-21, on samples:
"Terran : C, Krigare : B"); the Hyoko's stay with the narrator (scripts/narrator.py). Kokoro-82M's men
(Apache-2.0), worked on here: a veteran marine officer, a little hoarse; the old chief of an alien
band, his growl an octave under the voice, a whisper along with it, a rasp drawn in between phrases.

Writes demo/conquest/narrator/voice/<faction>/ as narrator.py does: the shared lines as <line>-<faction>,
and the faction's own. The words are those of BRIEFINGS in narrator.py.

    ~/.venvs/kokoro/bin/python scripts/advisors.py terran|krigare ~/models/kokoro [directory for .wav copies]
"""
import re, sys
import numpy as np
import narrator
from narrator import BRIEFINGS, RATE, TAIL

# The shared lines in American, a phrase each: the Terran's.
AMERICAN = {
    "attack": ["ˌWəɹ skˈWts sˈA ðɪs ɡɹˈWnd kæn bi tˈAkᵊn.", "stɹˈIk wˌIl ðə ɹˈIvᵊlz lˌʊk ˈɛlswˌɛɹ."],
    "neutral": ["mˈɜɹsᵊnˌɛɹiz hˈOld ðɪs ɡɹˈWnd ænd sˈɛl ɪt tə huˈɛvəɹ bˈits ðəm.", "bˈit ðˌɛm."],
    "counter": ["ði ˈɛnəmi hæz stɹˈʌk bˈæk ænd wˈɑnts ɪt bˈæk.", "hˈOld ðə lˈIn, kəmˈændəɹ!"],
    "raid": ["zˈinəmˌɔɹfs ɑɹ kɹˈɔlɪŋ ˈWt ʌv ðə ɹˈɪft ænd hˈɛdɪŋ fɔɹ ˌWəɹ lˈænd.", "hˈOld ðəm ˈɔf!"],
    "uprising": ["ðə pˈipᵊl wi kˈɑŋkəɹd hæv ɹˈɪzᵊn əɡˈɛnst ˌʌs.", "pˌʊt ðə ɹəbˈɛljən dˈWn."],
    "assassination": [
        "ðɛɹ ˈɔfəsəɹ ɪz ðə pɹˈIz.",
        "fˈInd ðə wˌʌn ɪn ɡˈOld, bɹˈAk θɹu hɪz ɡˈɑɹdz ænd bɹˈɪŋ hɪm dˌWn twˈIs.",
    ],
    "escort": [
        "ðə ɹˈɛbᵊlz hˈOld ðə ɹˈOd tə ðɛɹ bˈAs.",
        "bɹˈɪŋ ˌWəɹ mˈæn θɹˈu: stˈA æt hɪz sˈId, hi wɪl nˌɑt wˈɔk əlˈOn.",
    ],
    "zone": [
        "ðə fˈIt ɪz fɔɹ wˈʌn pˈæʧ ʌv ɡɹˈWnd.",
        "tˈAk ðə zˈOn, kˈip ði ˈɛnəmi ˈWt ʌv ɪt, ænd wˈɑʧ ðə klˈɑk.",
    ],
    "streak-two": ["tˈu wˈɪnz ɪn ə ɹˈO.", "θɹˈi wʊd ʃˈAk ðəm."],
    "streak-three": ["θɹˈi ɪn ə ɹˈO!", "ðə tɹˈups bəlˈiv ɪn jˌu, ænd ði ˌɛkspˈi flˈOz."],
    "streak-five": ["fˈIv wˈɪnz ænd kˈWntɪŋ: ðə hˈOl plˈænət nˈOz jʊɹ nˈAm.", "dˌu nˈɑt stˈʌmbᵊl nˈW."],
    "streak-broke": ["ðə stɹˈik ɪz bɹˈOkən.", "ʃˈAk ɪt ˈɔf: ðə nˈɛkst wˈɪn stˈɑɹts ə nˈu wˌʌn."],
}
# The words a first hearing loses in the growl, said in full.
CLEAR = {
    "ˌWə s": "ˈWə s",
    "ðˌɛn hˈɪm": "ðˈɛn, hˈɪm",
    "hˈʌnt wˈɛl": "hˈʌnt, wˈɛl",
    "stˈA at": "stˈA, ˈat",
    "bˌand hˈʌnts az": "bˈand, hˈʌnts ˈaz",
    "dɹˈIv ðəm ˌɒntə": "dɹˈIv ðˈɛm, ˈɒntə",
    "hˈandz wˌɛn ðə pɹˈA ": "hˈandz, wˌɛn ðə pɹˈA, ",
}
# Each advisor: Kokoro's voices and their share, the tempo heard, and
#   deep     pitch and formants, times this (a bigger throat)
#   growl    how far every second pitch period is damped, 0..1
#   jitter   the growl's wander, share of the pitch
#   whisper  the same words breathed, times this
#   bright   dB given back above 3 kHz
#   pause    seconds between two phrases; `breath` the rasp's level in it; `room` the dark room's
VOICES = {
    "terran": dict(
        blend={"am_michael": 0.6, "am_fenrir": 0.4}, speed=0.96, deep=0.88, growl=0.2, jitter=0.015,
        whisper=0, bright=2, pause=0.6, breath=0, room=0,
    ),
    "krigare": dict(
        blend={"bm_lewis": 1}, speed=0.82, deep=0.82, growl=0.55, jitter=0.03,
        whisper=0.4, bright=5, pause=0.85, breath=0.3, room=0.2,
    ),
}  # fmt: skip
# Kept before a phrase's first loud sound, seconds: a soft s or h.
HEAD = 0.06
# The narrator's own lines once decoded, LUFS: the codec takes up to 1 dB.
HEARD = -21
# The highest peak a decoded file may reach.
PEAK = 0.9
SEED = 7


def pitch(a):
    """The pitch each 10 ms, Hz (0 unvoiced), by normalised autocorrelation, 45 to 320 Hz."""
    hop, win, lo, hi = 240, 1440, RATE // 320, RATE // 45 + 2
    p = np.pad(a, win)
    f = np.stack([p[win + i * hop - win // 2 : win + i * hop + win // 2] for i in range(len(a) // hop)])
    f = f - f.mean(1, keepdims=True)
    w = np.hanning(win)
    same = lambda x: np.fft.irfft(np.abs(np.fft.rfft(x, 4096)) ** 2)[..., :hi]
    ac, wa = same(f * w), same(w)
    ac = ac / (ac[:, :1] + 1e-9) / (wa / wa[0])
    e = np.sqrt((f**2).mean(1))
    k = (ac[:, lo:] - 0.00025 * np.arange(hi - lo)).argmax(1) + lo
    voiced = (ac[np.arange(len(k)), k] > 0.5) & (e > 0.08 * np.percentile(e, 95))
    return np.where(voiced, RATE / k, 0)


def phase(a, rng, jitter):
    """The voice's running pitch phase, cycles: held through the unvoiced, wandering by `jitter`."""
    f = pitch(a)
    mid = np.median(f[f > 0])
    v = (f > 0.6 * mid) & (f < 1.6 * mid)
    i = np.arange(len(f))
    f = np.convolve(np.pad(np.interp(i, i[v], f[v]), 3, "edge"), np.ones(7) / 7, "valid")
    f = f * (1 + jitter * np.convolve(rng.standard_normal(len(f)), np.ones(3) / 3**0.5, "same"))
    return np.cumsum(np.interp(np.arange(len(a)), i * 240, f)) / RATE


def deepen(a, r):
    """Slowed by r: pitch and formants times r."""
    m = round(len(a) / r)
    f, g = np.fft.rfft(a), np.zeros(m // 2 + 1, complex)
    k = min(len(f), len(g))
    g[:k] = f[:k]
    return np.fft.irfft(g, m) * m / len(a)


def eq(a, points):
    """Gains in dB at (Hz) points."""
    n = len(a) + 4800
    x, y = zip(*points)
    db = np.interp(np.log(np.fft.rfftfreq(n, 1 / RATE) + 1), np.log(x), y)
    return np.fft.irfft(np.fft.rfft(a, n) * 10 ** (db / 20), n)[: len(a)]


def compress(a):
    """Slow levelling: a voice with few peaks."""
    e = np.sqrt(np.convolve(a**2, np.hanning(720) / 360, "same") + 1e-9)
    return a * np.minimum(1, (e / np.percentile(e[e > 0.02 * e.max()], 60)) ** (1 / 1.8 - 1))


def growl(a, turns, depth):
    """The false vocal folds: every second pitch period damped, less at the phrase's first consonant."""
    g = a * (1 - depth * (0.5 + 0.5 * np.cos(np.pi * turns)) ** 1.5)
    return a + (g - a) * np.clip((np.arange(len(a)) / RATE - 0.08) / 0.2, 0.3, 1)


def whisper(a, rng):
    """The same words breathed: noise under the voice's own spectrum."""
    win, hop = 720, 180
    w = np.hanning(win + 1)[:-1]
    p = np.pad(a, win)
    s = np.abs(np.fft.rfft(np.stack([p[i : i + win] for i in range(0, (len(p) - win) // hop * hop, hop)]) * w))
    k = np.hanning(9) / np.hanning(9).sum()
    env = np.apply_along_axis(lambda m: np.convolve(m, k, "same"), 1, s)
    out = np.zeros(len(s) * hop + win)
    for i, x in enumerate(np.fft.irfft(env * np.exp(2j * np.pi * rng.random(s.shape)), win)):
        out[i * hop : i * hop + win] += x * w
    return eq(out[win : win + len(a)] / 1.5, [(100, -20), (600, -3), (2000, 3), (5000, 3), (9000, -6)])


def breath(n, rng):
    """A rasp drawn in through a big throat."""
    a = eq(rng.standard_normal(n), [(100, -30), (350, 0), (700, -8), (1200, -2), (2200, -14), (5000, -34)])
    a *= np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * (1 + 0.6 * np.sin(2 * np.pi * 27 * np.arange(n) / RATE))
    return a / np.abs(a).max()


def room(a, rng, wet):
    """A short dark room, 0.25 s, let ring 0.35 s past the end."""
    n = int(0.75 * RATE)
    ir = rng.standard_normal(n) * 10 ** (-3 * np.arange(n) / RATE / 0.25)
    ir[: int(0.008 * RATE)] = 0
    for t, g in ((0.011, 6), (0.019, -5), (0.031, 4)):
        ir[int(t * RATE)] += g
    ir = eq(ir, [(60, -18), (180, 0), (2500, 0), (5000, -24), (12000, -40)])
    ir /= np.sqrt((ir**2).sum())
    size = len(a) + int(0.35 * RATE)
    out = np.pad(a, (0, size - len(a)))
    out += wet * np.fft.irfft(np.fft.rfft(a, size + n) * np.fft.rfft(ir, size + n), size + n)[:size]
    out[-RATE // 20 :] *= np.linspace(1, 0, RATE // 20)
    return out


def level(a, top):
    """At the readings' loudness, its peaks bent under about `top`."""
    for _ in range(4):
        a = a * 10 ** ((narrator.LOUDNESS - narrator.loudness(a)) / 20)
        if np.abs(a).max() > top:
            over = np.maximum(np.abs(a) - (top - 0.3), 0)
            a = np.sign(a) * (np.minimum(np.abs(a), top - 0.3) + 0.3 * np.tanh(over / 0.3))
    return a


def settle(a):
    """Its gain by what is heard once decoded, no peak past PEAK in either format."""
    for top in (0.8, 0.75, 0.7, 0.65, 0.6):
        b = level(a, top)
        b = b * 10 ** ((HEARD - narrator.loudness(narrator.decode(narrator.encode(b)["opus"], "opus"))) / 20)
        if all(np.abs(narrator.decode(d, ext)).max() < PEAK for ext, d in narrator.encode(b).items()):
            return b
    raise AssertionError("clips")


def read(kokoro, v, paragraphs):
    """The reading, and its cues, as narrator.py's."""
    [phrases] = paragraphs
    rng = np.random.default_rng(SEED)
    voice = sum(kokoro.get_voice_style(name) * w for name, w in v["blend"].items()).astype(np.float32)
    b, r = v["bright"], v["deep"]
    parts, cues, t, chars = [], [], 0, 0
    for i, (text, phonemes) in enumerate(phrases):
        a = deepen(narrator.say(kokoro, phonemes, voice, v["speed"] / r, HEAD).astype(float), r)
        a = compress(a)
        dry = a
        a = growl(a, phase(a, rng, v["jitter"]), v["growl"])
        if v["whisper"]:
            a = a + v["whisper"] * whisper(dry, rng)
        a = eq(a, [(60, -12), (90, 0), (300, 0), (450, -1.5), (1200, b * 0.4), (3000, b), (6000, b), (9000, 0)])
        parts.append(a * 0.1 / np.sqrt((a**2).mean()))
        chars += len(text) + (1 if cues else 0)
        cues.append((chars, round(t / RATE + HEAD / r, 2), round((t + len(a)) / RATE - TAIL / r, 2)))
        t += len(a)
        if i < len(phrases) - 1:
            pause = np.zeros(int(RATE * v["pause"]))
            if v["breath"]:
                n = len(pause) - int(0.12 * RATE)
                pause[int(0.06 * RATE) :][:n] = breath(n, rng) * v["breath"] * 0.5
            parts.append(pause)
            t += len(pause)
    a = np.concatenate(parts)
    return settle(room(a, rng, v["room"]) if v["room"] else a), cues


def lines_of(faction):
    """The faction's lines by name: the shared ones in its own sounds, then its own."""
    lines = {}
    for name, [phrases] in BRIEFINGS.items():
        if name == "laugh" or name.endswith(tuple(f"-{f}" for f in ("terran", "hyoko", "krigare") if f != faction)):
            continue
        own = name.endswith(f"-{faction}")
        if faction == "terran" and not own:
            phrases = [(text, p) for (text, _), p in zip(phrases, AMERICAN[name], strict=True)]
        if faction == "krigare":
            phrases = [(text, re.sub("|".join(CLEAR), lambda m: CLEAR[m[0]], p)) for text, p in phrases]
        lines[name if own else f"{name}-{faction}"] = [phrases]
    return lines


if __name__ == "__main__":
    faction = sys.argv[1]
    assert [narrator.words(line) for line in BRIEFINGS.values()] == narrator.briefings_written(), "the words differ from the game's"
    kokoro = narrator.load(sys.argv[2] if len(sys.argv) > 2 else ".")
    copies = sys.argv[3] if len(sys.argv) > 3 else None
    narrator.record("advisors.py", faction, lines_of(faction), lambda line: read(kokoro, VOICES[faction], line), copies)
