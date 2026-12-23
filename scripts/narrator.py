"""The conquest's narrator (the user, 2026-12-21): one woman, Kokoro-82M's bf_emma (Apache-2.0; the
announcer keeps af_heart), reads the home worlds at the faction pick (origins) and the Dictator's laugh.
She is the Hyoko advisor too (briefings, one file a line), there with a livelier melody and a pace of
her own (ADVISOR_MELODY; the user, 2026-12-23). The Terran and Krigare advisors speak for themselves,
each his own words: scripts/advisors.py, with this file's code.

Writes demo/conquest/narrator/voice/<set>/: <line>-opus.ts and <line>-mp3.ts (the reading as base64:
Ogg Opus first, MP3 for the browsers that cannot decode it) and cues.ts (when each phrase is said, for
the text typed in step). The words are those of demo/conquest/origins/data.ts and story.ts, checked
here: change both, then make that set again, or only the lines whose words changed (--only).

    ~/.venvs/kokoro/bin/python scripts/narrator.py origins|briefings ~/models/kokoro \
        [directory for .wav copies] [--only line,line]
"""
import argparse, base64, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE, SPEED = "bf_emma", 0.86
# Seconds of silence after a phrase: inside a sentence, between sentences, between paragraphs.
BREATH, STOP, PARAGRAPH = 0.3, 0.6, 0.65
# Each line's paragraphs as phrases, (written, phonemes): misaki's British notation, which the model
# learnt (A as in day, I my, Q go, W now), the names by hand.
ORIGINS = {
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
# The Hyoko advisor's own voice (the user, 2026-12-23: more involved, less neutral; picked from
# samples, "la B est superbe"): the narrator's timbre with most of its melody from bf_lily, whose pitch
# ranges wider, each phrase at its own pace.
ADVISOR_MELODY = {VOICE: 0.2, "bf_lily": 0.8}
# Her tempo, times each phrase's.
ADVISOR_TEMPO = 1.07
# Her words by file name, each a paragraph; a phrase is (written, phonemes, speed, silence after it).
ADVICE = {
    "attack": [
        [
            (
                "A wall guards only where its watchman looks.",
                "ə wˈɔːl, ɡˈɑːdz ˈQnli wˌɛːɹ ɪts wˈɒʧmən lˈʊks.",
                0.82,
                0.8,
            ),
            ("Their eyes are elsewhere: let us enter there.", "ðɛːɹ ˈIz ɑːɹ ˈɛlswˈɛː: lˈɛt ˈʌs ˈɛntə ðˈɛː!", 0.95, 0),
        ]
    ],
    "neutral": [
        [
            ("These men fight for coin,", "ðiːz mˈɛn fˈIt fɔː kˈYn,", 0.9, 0.3),
            ("and coin has no roots.", "and kˈYn haz nˈQ ɹˈuːts.", 0.84, 0.8),
            ("Be the wind,", "bˈiː ðə wˈɪnd,", 0.84, 0.35),
            ("and they will scatter.", "and ðA wɪl skˈatə!", 0.93, 0),
        ]
    ],
    "counter": [
        [
            ("They want back what they lost.", "ðA wˈɒnt bˈak wˌɒt ðA lˈɒst.", 0.9, 0.8),
            ("Be the rock,", "bˈiː ðə ɹˈɒk,", 0.82, 0.35),
            ("and let the wave break on you.", "and lˈɛt ðə wˈAv bɹˈAk ˌɒn juː!", 0.9, 0),
        ]
    ],
    "raid": [
        [
            ("The rift opens,", "ðə ɹˈɪft ˈQpᵊnz,", 0.88, 0.35),
            ("and hunger climbs out of it.", "and hˈʌŋɡə klˈImz ˈWt ɒv ɪt!", 0.94, 0.75),
            ("Hunger has no patience.", "hˈʌŋɡə haz nˈQ pˈAʃᵊns.", 0.82, 0.95),
            ("We have.", "wˈiː hˈav.", 0.72, 0),
        ]
    ],
    "uprising": [
        [
            ("Those we conquered still remember the sky.", "ðˌQz wiː kˈɒŋkəd stˈɪl ɹɪmˈɛmbə ðə skˈI.", 0.84, 0.85),
            ("Calm the storm,", "kˈɑːm ðə stˈɔːm,", 0.86, 0.35),
            ("and do not hate the rain.", "and dˌuː nˈɒt hˈAt ðə ɹˈAn.", 0.82, 0),
        ]
    ],
    "assassination": [
        [
            ("Cut the right thread,", "kˈʌt ðə ɹˈIt θɹˈɛd,", 0.9, 0.35),
            ("and the whole cloth falls.", "and ðə hˈQl klˈɒθ fˈɔːlz.", 0.86, 0.8),
            (
                "Their officer wears gold: he must fall twice.",
                "ðɛːɹ ˈɒfɪsə wˈɛːz ɡˈQld: hiː mˌʌst fˈɔːl twˈIs!",
                0.9,
                0,
            ),
        ]
    ],
    "escort": [
        [
            ("A lone lantern goes out in the wind.", "ə lˈQn lˈantən ɡˌQz ˈWt ɪn ðə wˈɪnd.", 0.82, 0.85),
            ("Walk beside our man,", "wˈɔːk bɪsˈId ˌWə mˈan,", 0.92, 0.3),
            ("for he moves only in company.", "fɔː hiː mˈuːvz ˈQnli ɪn kˈʌmpəni.", 0.88, 0),
        ]
    ],
    "zone": [
        [
            ("An empty circle,", "ˌan ˈɛmpti sˈɜːkᵊl,", 0.84, 0.35),
            ("and everyone wants to fill it.", "and ˈɛvɹiwˌʌn wˈɒnts tə fˈɪl ɪt.", 0.93, 0.8),
            ("Stand in it alone,", "stˈand ɪn ɪt əlˈQn,", 0.84, 0.35),
            ("and time will be yours.", "and tˈIm wɪl bi jˈɔːz.", 0.82, 0),
        ]
    ],
    "offensive-hyoko": [
        [
            ("The clan wins this one together,", "ðə klˈan wˈɪnz ðɪs wˌʌn təɡˈɛðə,", 0.88, 0.35),
            ("not one blade alone.", "nˌɒt wˈʌn blˈAd əlˈQn.", 0.82, 0.8),
            ("Choose your squads, take the points,", "ʧˈuːz jɔː skwˈɒdz, tˈAk ðə pˈYnts,", 0.94, 0.3),
            (
                "and walk among your warriors when they need you.",
                "and wˈɔːk əmˌʌŋ jɔː wˈɒɹɪəz wˌɛn ðA nˈiːd juː!",
                0.88,
                0,
            ),
        ]
    ],
    "streak-two": [
        [
            ("Two wins,", "tˈuː wˈɪnz,", 0.88, 0.3),
            ("like two steps in fresh snow.", "lˌIk tˈuː stˈɛps ɪn fɹˈɛʃ snˈQ.", 0.84, 0.8),
            ("The third will show the path.", "ðə θˈɜːd wɪl ʃˈQ ðə pˈɑːθ!", 0.84, 0),
        ]
    ],
    "streak-three": [
        [
            ("Three in a row.", "θɹˈiː ɪn ə ɹˈQ.", 0.86, 0.7),
            ("The blade is warm,", "ðə blˈAd ɪz wˈɔːm,", 0.86, 0.3),
            ("and the XP flows like meltwater.", "and ði ˌɛkspˈiː flˈQz lˌIk mˈɛltwˌɔːtə!", 0.9, 0),
        ]
    ],
    "streak-five": [
        [
            ("Five wins,", "fˈIv wˈɪnz,", 0.86, 0.3),
            ("and the planet whispers your name.", "and ðə plˈanɪt wˈɪspəz jɔː nˈAm!", 0.9, 0.85),
            (
                "The highest branch is the first to feel the wind.",
                "ðə hˈIɪst bɹˈɑːnʧ, ɪz ðə fˈɜːst tə fˈiːl ðə wˈɪnd.",
                0.8,
                0,
            ),
        ]
    ],
    "streak-broke": [
        [
            ("The streak is broken,", "ðə stɹˈiːk ɪz bɹˈQkən,", 0.84, 0.35),
            ("as every thread must be.", "az ˈɛvɹi θɹˈɛd mˌʌst bˈiː.", 0.82, 0.85),
            ("The next win ties a new one.", "ðə nˈɛkst wˈɪn tˈIz ə njˈuː wˌʌn!", 0.92, 0),
        ]
    ],
    "palace-hyoko": [
        [
            (
                "The old man has hidden behind his guards long enough.",
                "ði ˈQld mˈan haz hˈɪdᵊn bɪhˈInd hɪz ɡˈɑːdz lˈɒŋ ɪnˈʌf.",
                0.86,
                0.85,
            ),
            ("Cut through them,", "kˈʌt θɹˈuː ðˌɛm,", 0.94, 0.3),
            ("and he must face you himself.", "and hiː mˌʌst fˈAs juː hɪmsˈɛlf!", 0.84, 0),
        ]
    ],
}
# The Dictator's laugh, told by the narrator.
LAUGH = {
    "laugh": [
        [
            (
                "The Dictator laughs from his throne, and the crowd laughs with him.",
                "ðə dɪktˈAtə lˈɑːfs fɹɒm hɪz θɹˈQn, and ðə kɹˈWd lˈɑːfs wɪð hˌɪm.",
            ),
            ("“Again!” he calls.", "əɡˈɛn! hiː kˈɔːlz."),
            ("“Come again!”", "kˈʌm əɡˈɛn!"),
        ]
    ],
}
BRIEFINGS = ADVICE | LAUGH
RATE = 24000
# The readings' loudness (LUFS, ITU-R BS.1770), the same for every line.
LOUDNESS = -20
# Kept round a phrase's sound, seconds.
HEAD, TAIL = 0.01, 0.05
HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = os.path.join(HERE, "..", "demo", "conquest")


def origins_written():
    """The paragraphs of each world in origins/data.ts, by name."""
    code = open(os.path.join(DEMO, "origins", "data.ts"), encoding="utf8").read()
    blocks = re.findall(r"^    lines: \[(.*?)^    \]", code, re.S | re.M)
    return dict(zip(ORIGINS, (re.findall(r"'([^']*)'", block) for block in blocks), strict=True))


def briefings_written(faction):
    """The words of a faction's advisor in story.ts, a paragraph each, by file name; the narrator, who
    speaks for the Hyoko, has the shared lines' plain names and the laugh."""
    code = open(os.path.join(DEMO, "story.ts"), encoding="utf8").read()
    const = lambda name: re.search(rf"^export const {name}\b[^=]*=(.*?);$", code, re.S | re.M)[1]
    own = lambda name: re.search(rf"^  {faction}: \{{\n(.*?)^  \}},$", const(name), re.S | re.M)[1]
    texts = lambda block: re.findall(r"^    (\w+):\s*'([^']*)',$", block, re.M)
    role = {"terran": "MARINE", "hyoko": "NINJA", "krigare": "HUNTER"}[faction]
    by_role = lambda name: re.search(rf"^  \[ROLE\.{role}\]:\s*'([^']*)',$", const(name), re.M)[1]
    end = "" if faction == "hyoko" else f"-{faction}"
    written = {key + end: text for key, text in texts(own("ADVICE"))}
    written |= {f"streak-{key}{end}": text for key, text in texts(own("STREAK_ADVICE"))}
    written |= {f"offensive-{faction}": by_role("OFFENSIVE_ADVICE"), f"palace-{faction}": by_role("PALACE_ADVICE")}
    if faction == "hyoko":
        written["laugh"] = re.search(r"'([^']*)'", const("LAUGH_TEXT"))[1]
    return {name: [text] for name, text in written.items()}


# Each set's lines, and their words as the game writes them.
SETS = {"origins": (ORIGINS, origins_written), "briefings": (BRIEFINGS, lambda: briefings_written("hyoko"))}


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


def level(a, top):
    """At the readings' loudness, its peaks bent under about `top`."""
    for _ in range(4):
        a = a * 10 ** ((LOUDNESS - loudness(a)) / 20)
        if np.abs(a).max() > top:
            over = np.maximum(np.abs(a) - (top - 0.3), 0)
            a = np.sign(a) * (np.minimum(np.abs(a), top - 0.3) + 0.3 * np.tanh(over / 0.3))
    return a


def say(kokoro, phonemes, voice=VOICE, speed=SPEED, head=HEAD):
    unknown = [c for c in phonemes if c not in kokoro.tokenizer.vocab]
    assert not unknown, f"not in Kokoro's alphabet: {unknown}"
    a, sr = kokoro.create(phonemes, voice=voice, speed=speed, lang="en-gb", is_phonemes=True, trim=False)
    assert sr == RATE
    loud = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
    a = a[max(loud[0] - int(head * RATE), 0) : loud[-1] + int(TAIL * RATE)].copy()
    ramp = RATE // 200
    a[:ramp] *= np.linspace(0, 1, ramp)
    a[-ramp:] *= np.linspace(1, 0, ramp)
    return a


def advisor(kokoro):
    """Her voice: Kokoro's style is 128 numbers of timbre, then 128 of prosody (pitch, length, energy)."""
    melody = sum(kokoro.get_voice_style(name) * share for name, share in ADVISOR_MELODY.items())
    return np.concatenate([kokoro.get_voice_style(VOICE)[..., :128], melody[..., 128:]], -1).astype(np.float32)


def read(kokoro, paragraphs):
    """The reading, and its cues: characters written by the phrase's end, its start and its end. A
    phrase with its own pace is the advisor's, the others the narrator's."""
    parts, cues, t, chars = [], [], 0, 0
    for p, phrases in enumerate(paragraphs):
        for i, (text, phonemes, *pace) in enumerate(phrases):
            # The space or the line break before it.
            chars += len(text) + (1 if cues else 0)
            a = say(kokoro, phonemes, advisor(kokoro), pace[0] * ADVISOR_TEMPO) if pace else say(kokoro, phonemes)
            cues.append((chars, round(t / RATE + HEAD, 2), round((t + len(a)) / RATE - TAIL, 2)))
            last = i == len(phrases) - 1
            rest = pace[1] if pace else PARAGRAPH if last else BREATH if text[-1] == "," else STOP
            pause = np.zeros(0 if last and p == len(paragraphs) - 1 else int(RATE * rest), np.float32)
            parts += [a, pause]
            t += len(a) + len(pause)
    a = np.concatenate(parts)
    a *= 10 ** ((LOUDNESS - loudness(a)) / 20)
    if pace and np.abs(a).max() > 0.85:
        a = level(a, 0.8)
    assert np.abs(a).max() < 0.95, "clips"
    return a, cues


def encode(a):
    """The two files' bytes, by format."""
    files = {}
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "voice.wav")
        sf.write(wav, a, RATE)
        for ext, cmd in [
            ("opus", ["opusenc", "--quiet", "--speech", "--bitrate", "12", wav]),
            ("mp3", ["lame", "--quiet", "-m", "m", "-b", "32", wav]),
        ]:
            dst = os.path.join(tmp, f"voice.{ext}")
            subprocess.run(cmd + [dst], check=True)
            files[ext] = open(dst, "rb").read()
    return files


def decode(data, ext):
    """What a player hears of a file, at RATE (lame writes 22.05 kHz)."""
    with tempfile.TemporaryDirectory() as tmp:
        src, wav = os.path.join(tmp, f"voice.{ext}"), os.path.join(tmp, "voice.wav")
        open(src, "wb").write(data)
        cmd = ["opusdec", "--quiet", "--rate", str(RATE)] if ext == "opus" else ["lame", "--quiet", "--decode"]
        subprocess.run(cmd + [src, wav], check=True)
        a, sr = sf.read(wav)
    if sr == RATE:
        return a
    n = round(len(a) * RATE / sr)
    return np.fft.irfft(np.fft.rfft(a), n) * n / len(a)


def cues_kept(path):
    """The rows of a set's cues.ts, by line."""
    code = open(path, encoding="utf8").read()
    return {name: rows for name, rows in re.findall(r"^  '?([\w-]+)'?: \[\n(.*?)^  \],$", code, re.S | re.M)}


def record(script, kind, lines, read, copies=None, only=None):
    """Writes a set's files and cues; `read` gives a line's sound and cues, `copies` keeps the decoded
    Opus, `only` names the lines to read again: the others keep their files and cues."""
    out = os.path.join(DEMO, "narrator", "voice", kind)
    head = f"// Generated by scripts/{script}: do not edit.\n"
    os.makedirs(out, exist_ok=True)
    rows = cues_kept(os.path.join(out, "cues.ts")) if only else {}
    for name in only or lines:
        paragraphs = lines[name]
        a, cues = read(paragraphs)
        files = encode(a)
        for ext, data in files.items():
            with open(os.path.join(out, f"{name}-{ext}.ts"), "w") as f:
                f.write(head + f"/** The reading of {name}, {ext.upper()} as base64 ({len(data)} B). */\n")
                f.write(f"export default '{base64.b64encode(data).decode()}';\n")
        heard = {ext: decode(data, ext) for ext, data in files.items()}
        if copies:
            sf.write(os.path.join(copies, f"{name}.wav"), heard["opus"], RATE)
        rows[name] = "".join(f"    [{n}, {s!r}, {e!r}],\n" for n, s, e in cues)
        levels = [f"{ext} {len(files[ext])} B, {loudness(b):.1f} LUFS, peak {np.abs(b).max():.2f}" for ext, b in heard.items()]
        print(name, f"{len(a) / RATE:.2f} s;", "; ".join(levels), cues)
    key = lambda name: f"'{name}'" if "-" in name else name
    table = "".join(f"  {key(name)}: [\n{rows[name]}  ],\n" for name in lines)
    with open(os.path.join(out, "cues.ts"), "w") as f:
        f.write(head)
        f.write("/** Characters of the text (its paragraphs joined by a line break) out by a phrase's end, its start and its end, seconds. */\n")
        f.write(f"export const {kind.upper()} = {{\n{table}}} as const;\n")


def check(lines, written):
    """The words read must be the game's, line for line."""
    said = {name: [" ".join(phrase[0] for phrase in p) for p in line] for name, line in lines.items()}
    wrong = [name for name in said.keys() | written.keys() if said.get(name) != written.get(name)]
    assert not wrong, f"the words differ from the game's: {sorted(wrong)}"


def arguments(kinds):
    """The command line of narrator.py and advisors.py."""
    p = argparse.ArgumentParser()
    p.add_argument("kind", choices=kinds)
    p.add_argument("models", nargs="?", default=".")
    p.add_argument("copies", nargs="?")
    p.add_argument("--only", type=lambda names: names.split(","))
    return p.parse_args()


def load(models):
    return Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))


if __name__ == "__main__":
    args = arguments(SETS)
    lines, written = SETS[args.kind]
    check(lines, written())
    kokoro = load(args.models)
    record("narrator.py", args.kind, lines, lambda line: read(kokoro, line), args.copies, args.only)
