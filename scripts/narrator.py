"""The conquest's narrator (the user, 2026-12-21): one woman, Kokoro-82M's bf_emma (Apache-2.0; the
announcer keeps af_heart), reads the home worlds at the faction pick (origins) and, in the briefings,
the Hyoko advisor's words and the Dictator's laugh (briefings), one file a line. The Terran and Krigare
advisors speak for themselves: scripts/advisors.py, with the words of BRIEFINGS and this file's code.

Writes demo/conquest/narrator/voice/<set>/: <line>-opus.ts and <line>-mp3.ts (the reading as base64:
Ogg Opus first, MP3 for the browsers that cannot decode it) and cues.ts (when each phrase is said, for
the text typed in step). The words are those of demo/conquest/origins/data.ts and story.ts, checked
here: change both, then make that set again.

    ~/.venvs/kokoro/bin/python scripts/narrator.py origins|briefings ~/models/kokoro [directory for .wav copies]
"""
import base64, os, re, subprocess, sys, tempfile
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
# The advisors' words, each a paragraph; a line of one faction's own in the sounds of who says it.
BRIEFINGS = {
    "attack": [
        [
            ("Our scouts say this ground can be taken.", "ˌWə skˈWts sˈA ðɪs ɡɹˈWnd kan bi tˈAkᵊn."),
            ("Strike while the rivals look elsewhere.", "stɹˈIk wˌIl ðə ɹˈIvᵊlz lˌʊk ɛlswˈɛː."),
        ]
    ],
    "neutral": [
        [
            (
                "Mercenaries hold this ground and sell it to whoever beats them.",
                "mˈɜːsənəɹiz hˈQld ðɪs ɡɹˈWnd and sˈɛl ɪt tə huːˈɛvə bˈiːts ðəm.",
            ),
            ("Beat them.", "bˈiːt ðˌɛm."),
        ]
    ],
    "counter": [
        [
            ("The enemy has struck back and wants it back.", "ði ˈɛnəmi haz stɹˈʌk bˈak and wˈɒnts ɪt bˈak."),
            ("Hold the line, commander!", "hˈQld ðə lˈIn, kəmˈɑːndə!"),
        ]
    ],
    "raid": [
        [
            (
                "Xenomorphs are crawling out of the rift and heading for our land.",
                "zˈiːnəmˌɔːfs ɑː kɹˈɔːlɪŋ ˈWt ɒv ðə ɹˈɪft and hˈɛdɪŋ fɔːɹ ˌWə lˈand.",
            ),
            ("Hold them off!", "hˈQld ðəm ˈɒf!"),
        ]
    ],
    "uprising": [
        [
            (
                "The people we conquered have risen against us.",
                "ðə pˈiːpᵊl wiː kˈɒŋkəd hav ɹˈɪzᵊn əɡˈɛnst ˌʌs.",
            ),
            ("Put the rebellion down.", "pˌʊt ðə ɹɪbˈɛljən dˈWn."),
        ]
    ],
    "assassination": [
        [
            ("Their officer is the prize.", "ðɛːɹ ˈɒfɪsəɹ ɪz ðə pɹˈIz."),
            (
                "Find the one in gold, break through his guards and bring him down twice.",
                "fˈInd ðə wˌʌn ɪn ɡˈQld, bɹˈAk θɹuː hɪz ɡˈɑːdz and bɹˈɪŋ hɪm dˌWn twˈIs.",
            ),
        ]
    ],
    "escort": [
        [
            ("The rebels hold the road to their base.", "ðə ɹˈɛbᵊlz hˈQld ðə ɹˈQd tə ðɛː bˈAs."),
            (
                "Bring our man through: stay at his side, he will not walk alone.",
                "bɹˈɪŋ ˌWə mˈan θɹˈuː: stˈA at hɪz sˈId, hiː wɪl nˌɒt wˈɔːk əlˈQn.",
            ),
        ]
    ],
    "zone": [
        [
            ("The fight is for one patch of ground.", "ðə fˈIt ɪz fɔː wˈʌn pˈaʧ ɒv ɡɹˈWnd."),
            (
                "Take the zone, keep the enemy out of it, and watch the clock.",
                "tˈAk ðə zˈQn, kˈiːp ði ˈɛnəmi ˈWt ɒv ɪt, and wˈɒʧ ðə klˈɒk.",
            ),
        ]
    ],
    "offensive-terran": [
        [
            (
                "This one is a battle, commander, not a skirmish.",
                "ðˈɪs wˌʌn ɪz ə bˈæTᵊl, kəmˈændəɹ, nˌɑt ə skˈɜɹmɪʃ.",
            ),
            (
                "Requisition your squads, send them onto the points, and drop in beside them when it counts.",
                "ɹˌɛkwəzˈɪʃᵊn jʊɹ skwˈɑdz, sˈɛnd ðəm ˌɔntu ðə pˈYnts, ænd dɹˈɑp ˌɪn bəsˈId ðəm wˌɛn ɪt kˈWnts.",
            ),
        ]
    ],
    "offensive-hyoko": [
        [
            (
                "The clan wins this one together, not one blade alone.",
                "ðə klˈan wˈɪnz ðɪs wˌʌn təɡˈɛðə, nˌɒt wˈʌn blˈAd əlˈQn.",
            ),
            (
                "Choose your squads, take the points, and walk among your warriors when they need you.",
                "ʧˈuːz jɔː skwˈɒdz, tˈAk ðə pˈYnts, and wˈɔːk əmˌʌŋ jɔː wˈɒɹɪəz wˌɛn ðA nˈiːd juː.",
            ),
        ]
    ],
    "offensive-krigare": [
        [
            ("A war band hunts as one.", "ə wˈɔː bˌand hˈʌnts az wˈʌn."),
            (
                "Pick your squads, drive them onto the points, and take the kill in your own hands when the prey is close.",
                "pˈɪk jɔː skwˈɒdz, dɹˈIv ðəm ˌɒntə ðə pˈYnts, and tˈAk ðə kˈɪl ɪn jɔːɹ ˈQn hˈandz wˌɛn ðə pɹˈA ɪz klˈQs.",
            ),
        ]
    ],
    "streak-two": [
        [
            ("Two wins in a row.", "tˈuː wˈɪnz ɪn ə ɹˈQ."),
            ("Three would shake them.", "θɹˈiː wʊd ʃˈAk ðəm."),
        ]
    ],
    "streak-three": [
        [
            ("Three in a row!", "θɹˈiː ɪn ə ɹˈQ!"),
            (
                "The troops believe in you, and the XP flows.",
                "ðə tɹˈuːps bɪlˈiːv ɪn jˌuː, and ði ˌɛkspˈiː flˈQz.",
            ),
        ]
    ],
    "streak-five": [
        [
            (
                "Five wins and counting: the whole planet knows your name.",
                "fˈIv wˈɪnz and kˈWntɪŋ: ðə hˈQl plˈanɪt nˈQz jɔː nˈAm.",
            ),
            ("Do not stumble now.", "dˌuː nˈɒt stˈʌmbᵊl nˈW."),
        ]
    ],
    "streak-broke": [
        [
            ("The streak is broken.", "ðə stɹˈiːk ɪz bɹˈQkən."),
            (
                "Shake it off: the next win starts a new one.",
                "ʃˈAk ɪt ˈɒf: ðə nˈɛkst wˈɪn stˈɑːts ə njˈuː wˌʌn.",
            ),
        ]
    ],
    "palace-terran": [
        [
            ("This is it, commander.", "ðˈɪs ɪz ˈɪt, kəmˈændəɹ."),
            (
                "Three waves of his guards, then the man himself.",
                "θɹˈi wˈAvz ʌv hɪz ɡˈɑɹdz, ðˌɛn ðə mˈæn hɪmsˈɛlf.",
            ),
            ("Take your squad in and end his show.", "tˈAk jʊɹ skwˈɑd ˈɪn ænd ˈɛnd hɪz ʃˈO."),
        ]
    ],
    "palace-hyoko": [
        [
            (
                "The old man has hidden behind his guards long enough.",
                "ði ˈQld mˈan haz hˈɪdᵊn bɪhˈInd hɪz ɡˈɑːdz lˈɒŋ ɪnˈʌf.",
            ),
            (
                "Cut through them, and he must face you himself.",
                "kˈʌt θɹˈuː ðəm, and hiː mˌʌst fˈAs juː hɪmsˈɛlf.",
            ),
        ]
    ],
    "palace-krigare": [
        [
            ("The last trophy sits on that throne.", "ðə lˈɑːst tɹˈQfi sˈɪts ɒn ðˌat θɹˈQn."),
            ("His guards first, then him.", "hɪz ɡˈɑːdz fˈɜːst, ðˌɛn hˈɪm."),
            ("Hunt well, chief.", "hˈʌnt wˈɛl, ʧˈiːf."),
        ]
    ],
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
RATE = 24000
# The readings' loudness (LUFS, ITU-R BS.1770), the same for every line.
LOUDNESS = -20
# Kept round a phrase's sound, seconds.
HEAD, TAIL = 0.01, 0.05
HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = os.path.join(HERE, "..", "demo", "conquest")


def origins_written():
    """The paragraphs of each world in origins/data.ts, in ORIGINS' order there."""
    code = open(os.path.join(DEMO, "origins", "data.ts"), encoding="utf8").read()
    return [re.findall(r"'([^']*)'", block) for block in re.findall(r"^    lines: \[(.*?)^    \]", code, re.S | re.M)]


def briefings_written():
    """The advisor's words in story.ts, a paragraph each, in BRIEFINGS' order there."""
    code = open(os.path.join(DEMO, "story.ts"), encoding="utf8").read()
    consts = ["ADVICE", "OFFENSIVE_ADVICE", "STREAK_ADVICE", "PALACE_ADVICE", "LAUGH_TEXT"]
    blocks = [re.search(rf"^export const {c}\b[^=]*=(.*?);$", code, re.S | re.M)[1] for c in consts]
    return [[text] for block in blocks for text in re.findall(r"'([^']*)'", block)]


# Each set's lines, and their words as the game writes them.
SETS = {"origins": (ORIGINS, origins_written), "briefings": (BRIEFINGS, briefings_written)}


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
            rest = PARAGRAPH if last else BREATH if text[-1] == "," else STOP
            pause = np.zeros(0 if last and p == len(paragraphs) - 1 else int(RATE * rest), np.float32)
            parts += [a, pause]
            t += len(a) + len(pause)
    a = np.concatenate(parts)
    a *= 10 ** ((LOUDNESS - loudness(a)) / 20)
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


def record(script, kind, lines, read, copies=None):
    """Writes a set's files and cues; `read` gives a line's sound and cues, `copies` keeps the decoded Opus."""
    out = os.path.join(DEMO, "narrator", "voice", kind)
    head = f"// Generated by scripts/{script}: do not edit.\n"
    table = ""
    os.makedirs(out, exist_ok=True)
    for name, paragraphs in lines.items():
        a, cues = read(paragraphs)
        files = encode(a)
        for ext, data in files.items():
            with open(os.path.join(out, f"{name}-{ext}.ts"), "w") as f:
                f.write(head + f"/** The reading of {name}, {ext.upper()} as base64 ({len(data)} B). */\n")
                f.write(f"export default '{base64.b64encode(data).decode()}';\n")
        heard = {ext: decode(data, ext) for ext, data in files.items()}
        if copies:
            sf.write(os.path.join(copies, f"{name}.wav"), heard["opus"], RATE)
        key = f"'{name}'" if "-" in name else name
        table += f"  {key}: [\n" + "".join(f"    [{n}, {s!r}, {e!r}],\n" for n, s, e in cues) + "  ],\n"
        levels = [f"{ext} {len(files[ext])} B, {loudness(b):.1f} LUFS, peak {np.abs(b).max():.2f}" for ext, b in heard.items()]
        print(name, f"{len(a) / RATE:.2f} s;", "; ".join(levels), cues)
    with open(os.path.join(out, "cues.ts"), "w") as f:
        f.write(head)
        f.write("/** Characters of the text (its paragraphs joined by a line break) out by a phrase's end, its start and its end, seconds. */\n")
        f.write(f"export const {kind.upper()} = {{\n{table}}} as const;\n")


def words(line):
    return [" ".join(text for text, _ in p) for p in line]


def load(models):
    return Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))


if __name__ == "__main__":
    kind = sys.argv[1]
    lines, written = SETS[kind]
    assert [words(line) for line in lines.values()] == written(), "the words differ from the game's"
    kokoro = load(sys.argv[2] if len(sys.argv) > 2 else ".")
    hers = {name: line for name, line in lines.items() if kind == "origins" or not name.endswith(("-terran", "-krigare"))}
    record("narrator.py", kind, hers, lambda line: read(kokoro, line), sys.argv[3] if len(sys.argv) > 3 else None)
