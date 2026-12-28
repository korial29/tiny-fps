"""The mentors before the assassination, a night infiltration (the user, 2026-12-28: their officer, found
by the intelligence services, is a chance to seize; new words and a new voice). Three takes of each
faction's line for the user to choose from:

    A  the voice of the other briefings (scripts/advisors.py, scripts/narrator.py)
    B  the same mentor low, close and hushed, slower
    C  the same, further: he leans in phrase after phrase, and the last one is nearly breathed

PICK holds the take shipped. To ship another, change its letter, then read the line again:

    scripts/advisors.py terran ~/models/kokoro --only assassination-terran
    scripts/advisors.py krigare ~/models/kokoro --only assassination-krigare
    scripts/narrator.py briefings ~/models/kokoro --only assassination
"""

PICK = {"terran": "A", "hyoko": "A", "krigare": "A"}
# Kept before the Hyoko's phrases' first loud sound, seconds.
HEAD = 0.06
# Each line's phrases, (written, phonemes). Shorter than take A's: a hushed voice stops more often. The
# Krigare's shouts (!) become stops: he keeps his voice down.
WORDS = {
    "terran": [
        ("Intelligence has located one of their officers.", "ɪntˈɛləʤəns hæz lˈOkˌATᵻd wˈʌn ʌv ðɛɹ ˈɔfəsəɹz."),
        ("This chance will not come twice.", "ðˈɪs ʧˈæns wɪl nˌɑt kˌʌm twˈIs."),
        ("Go in by night,", "ɡˌO ˈɪn bI nˈIt,"),
        ("find a way into his base,", "fˈInd ə wˈA ˌɪntu hɪz bˈAs,"),
        ("and take him down.", "ænd tˈAk hɪm dˈWn."),
    ],
    "hyoko": [
        (
            "Our eyes in the dark have found one of their officers.",
            "ˌWəɹ ˈIz ɪn ðə dˈɑːk, hav fˈWnd wˈʌn ɒv ðɛːɹ ˈɒfɪsəz.",
        ),
        ("Such a door opens only once.", "sˈʌʧ ə dˈɔːɹ ˈQpᵊnz ˈQnli wˈʌns."),
        ("Enter with the night,", "ˈɛntə wɪð ðə nˈIt,"),
        ("pass his guards like a shadow,", "pˈɑːs hɪz ɡˈɑːdz lˌIk ə ʃˈadQ,"),
        ("and cut the thread.", "and kˈʌt ðə θɹˈɛd."),
    ],
    "krigare": [
        ("Our spies have sniffed out one of their officers!", "ˈWə spˈIz hav snˈɪft ˈWt wˈʌn ɒv ðɛːɹ ˈɒfɪsəz."),
        (
            "He sleeps behind his walls and thinks himself safe.",
            "hiː slˈiːps bəhˈInd hɪz wˈɔːlz, and θˈɪŋks hɪmsˈɛlf sˈAf.",
        ),
        ("Slip in,", "slˈɪp ˈɪn,"),
        ("get past his guards,", "ɡˈɛt pˈɑːst hɪz ɡˈɑːdz,"),
        ("and kill him before he can howl!", "and kˈɪl hɪm bəfˈɔː hiː kan hˈWl."),
    ],
}
# Each take: `hush` (throat.py) and `soft`, dB under the other briefings; for the advisors, what changes in
# VOICES (advisors.py); and by phrase its pace (times the voice's tempo; the Hyoko's as narrator.py's),
# the silence after it in seconds, and the share of whisper.
TAKES = {
    "terran": {
        "B": dict(
            deep=0.83, growl=0.24, bright=1, hush=0.35, soft=1.5,
            pace=(0.92, 0.9, 0.9, 0.92, 0.88), rest=(0.8, 0.95, 0.4, 0.4, 0), whisper=(0.5,) * 5,
        ),
        "C": dict(
            deep=0.81, growl=0.3, bright=1, hush=0.65, soft=2.5, breath=0.12,
            pace=(0.92, 0.84, 0.86, 0.86, 0.76), rest=(1, 1.25, 0.6, 0.7, 0), whisper=(0.7, 0.9, 1.1, 1.3, 1.8),
        ),
    },
    "hyoko": {
        "B": dict(
            deep=0.93, hush=0.35, soft=1.5,
            pace=(0.8, 0.78, 0.82, 0.82, 0.76), rest=(0.95, 1, 0.45, 0.45, 0), whisper=(0.5,) * 5,
        ),
        "C": dict(
            deep=0.91, hush=0.65, soft=2.5,
            pace=(0.78, 0.74, 0.76, 0.72, 0.66), rest=(1.15, 1.3, 0.7, 0.85, 0), whisper=(0.7, 0.9, 1.1, 1.3, 1.8),
        ),
    },
    "krigare": {
        "B": dict(
            deep=0.77, growl=0.5, bright=3, hush=0.3, soft=1.5, breath=0.22, room=0,
            pace=(0.94, 0.92, 0.92, 0.92, 0.9), rest=(0.95, 1.05, 0.45, 0.5, 0), whisper=(0.6,) * 5,
        ),
        "C": dict(
            deep=0.75, growl=0.7, bright=3, hush=0.55, soft=2.5, breath=0.35, room=0,
            pace=(0.92, 0.86, 0.84, 0.84, 0.8), rest=(1.15, 1.35, 0.6, 0.75, 0), whisper=(0.8, 1, 1.2, 1.4, 1.8),
        ),
    },
}  # fmt: skip


def take(faction, letter):
    """A take ready to read, its phrases as (written, phonemes, pace, rest, whisper); None for A."""
    if letter == "A":
        return None
    v = TAKES[faction][letter]
    rows = zip(WORDS[faction], v["pace"], v["rest"], v["whisper"], strict=True)
    return v | {"words": [[(*words, *own) for words, *own in rows]]}


def picked(faction):
    """The take the game ships."""
    return take(faction, PICK[faction])
