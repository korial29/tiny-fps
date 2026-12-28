"""The Terran and Krigare advisors read their words in the briefings (the user, 2026-12-21, on samples:
"Terran : C, Krigare : B"); the Hyoko's is the narrator, livelier (scripts/narrator.py). Kokoro-82M's men
(Apache-2.0), worked on here: a veteran marine officer, a little hoarse; the old chief of an alien
band, his growl an octave under the voice, a whisper along with it, a rasp drawn in between phrases.

Writes demo/conquest/narrator/voice/<faction>/ as narrator.py does: each line as <line>-<faction>. The
words are those of demo/conquest/story.ts, and of prologue/words.ts for the welcome, checked as narrator.py's; since 2026-12-23 each faction has
its own, in its own temper (the user), the Krigare's the fiercest.

    ~/.venvs/kokoro/bin/python scripts/advisors.py terran|krigare ~/models/kokoro \
        [directory for .wav copies] [--only line,line]
"""
import numpy as np
import narrator
from narrator import RATE, TAIL, eq, room

# Each advisor's words by file name, a paragraph each, as narrator.py's: the Terran's in American, the
# Krigare's in British, with the stresses and stops his growl needs to stay clear and his temper asks for.
WORDS = {
    "terran": {
        # Colonel Mercer's welcome, after the arena (prologue/words.ts; the user, 2026-12-28).
        "welcome-terran": [
            [
                ("Colonel Mercer, Terran fleet.", "kˈɜɹnᵊl mˈɜɹsəɹ, tˈɛɹən flˈit."),
                ("Good to see you standing, commander.", "ɡˈʊd tə sˈi jˌu stˈændɪŋ, kəmˈændəɹ."),
                (
                    "His teleporter swallows every ship we send down,",
                    "hɪz tˈɛləpˌɔɹTəɹ swˈɑlOz ˈɛvɹi ʃˈɪp wi sˈɛnd dˈWn,",
                ),
                ("so the marines he took are all we have.", "sˌO ðə məɹˈinz hi tˈʊk ɑɹ ˈɔl wi hˈæv."),
                ("They are yours.", "ðA ɑɹ jˈʊɹz."),
            ],
            [
                ("The situation:", "ðə sˌɪʧuˈAʃᵊn:"),
                ("twelve territories, three factions.", "twˈɛlv tˈɛɹətˌɔɹiz, θɹˈi fˈækʃᵊnz."),
                (
                    "The Hyōkō and the Krigare were taken like us, but they will not step aside, and the crowd wants blood.",
                    "ðə hjˈOkˌO ænd ðə kɹˈiɡɑɹɛ wɜɹ tˈAkᵊn lˌIk ˈʌs, bˌʌt ðA wɪl nˈɑt stˈɛp əsˈId, ænd ðə kɹˈWd wˈɑnts blˈʌd.",
                ),
            ],
            [
                ("What I expect:", "wˌʌt ˈI ɪkspˈɛkt:"),
                (
                    "take ground every turn, and never lose Cinder Roof, our capital.",
                    "tˈAk ɡɹˈWnd ˈɛvɹi tˈɜɹn, ænd nˈɛvəɹ lˈuz sˈɪndəɹ ɹˈuf, ˌWəɹ kˈæpəTᵊl.",
                ),
                ("If it falls, we are finished.", "ˌɪf ɪt fˈɔlz, wi ɑɹ fˈɪnɪʃt."),
                ("Hold all twelve, and his palace opens.", "hˈOld ˈɔl twˈɛlv, ænd hɪz pˈæləs ˈOpᵊnz."),
                ("Then we end this and go home.", "ðˈɛn wi ˈɛnd ðˈɪs ænd ɡˌO hˈOm."),
            ],
        ],
        "attack-terran": [
            [
                ("Our scouts say this ground can be taken.", "ˌWəɹ skˈWts sˈA ðɪs ɡɹˈWnd kæn bi tˈAkᵊn."),
                ("Strike while the rivals look elsewhere.", "stɹˈIk wˌIl ðə ɹˈIvᵊlz lˌʊk ˈɛlswˌɛɹ."),
            ]
        ],
        "neutral-terran": [
            [
                (
                    "Mercenaries hold this ground and sell it to whoever beats them.",
                    "mˈɜɹsᵊnˌɛɹiz hˈOld ðɪs ɡɹˈWnd ænd sˈɛl ɪt tə huˈɛvəɹ bˈits ðəm.",
                ),
                ("Beat them.", "bˈit ðˌɛm."),
            ]
        ],
        "counter-terran": [
            [
                ("The enemy has struck back and wants it back.", "ði ˈɛnəmi hæz stɹˈʌk bˈæk ænd wˈɑnts ɪt bˈæk."),
                ("Hold the line, commander!", "hˈOld ðə lˈIn, kəmˈændəɹ!"),
            ]
        ],
        "raid-terran": [
            [
                (
                    "Xenos are crawling out of the rift and heading for our land.",
                    "zˈinOz ɑɹ kɹˈɔlɪŋ ˈWt ʌv ðə ɹˈɪft ænd hˈɛdɪŋ fɔɹ ˌWəɹ lˈænd.",
                ),
                ("Hold them off!", "hˈOld ðəm ˈɔf!"),
            ]
        ],
        "uprising-terran": [
            [
                ("The people we conquered have risen against us.", "ðə pˈipᵊl wi kˈɑŋkəɹd hæv ɹˈɪzᵊn əɡˈɛnst ˌʌs."),
                ("Put the rebellion down.", "pˌʊt ðə ɹəbˈɛljən dˈWn."),
            ]
        ],
        "assassination-terran": [
            [
                ("Their officer is the prize.", "ðɛɹ ˈɔfəsəɹ ɪz ðə pɹˈIz."),
                (
                    "Find the one in gold, break through his guards and bring him down twice.",
                    "fˈInd ðə wˌʌn ɪn ɡˈOld, bɹˈAk θɹu hɪz ɡˈɑɹdz ænd bɹˈɪŋ hɪm dˌWn twˈIs.",
                ),
            ]
        ],
        "escort-terran": [
            [
                ("The rebels hold the road to their base.", "ðə ɹˈɛbᵊlz hˈOld ðə ɹˈOd tə ðɛɹ bˈAs."),
                (
                    "Bring our man through: stay at his side, he will not walk alone.",
                    "bɹˈɪŋ ˌWəɹ mˈæn θɹˈu: stˈA æt hɪz sˈId, hi wɪl nˌɑt wˈɔk əlˈOn.",
                ),
            ]
        ],
        "zone-terran": [
            [
                ("The fight is for one patch of ground.", "ðə fˈIt ɪz fɔɹ wˈʌn pˈæʧ ʌv ɡɹˈWnd."),
                (
                    "Take the zone, keep the enemy out of it, and watch the clock.",
                    "tˈAk ðə zˈOn, kˈip ði ˈɛnəmi ˈWt ʌv ɪt, ænd wˈɑʧ ðə klˈɑk.",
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
        "streak-two-terran": [
            [
                ("Two wins in a row.", "tˈu wˈɪnz ɪn ə ɹˈO."),
                ("Three would shake them.", "θɹˈi wʊd ʃˈAk ðəm."),
            ]
        ],
        "streak-three-terran": [
            [
                ("Three in a row!", "θɹˈi ɪn ə ɹˈO!"),
                ("The troops believe in you, and the XP flows.", "ðə tɹˈups bəlˈiv ɪn jˌu, ænd ði ˌɛkspˈi flˈOz."),
            ]
        ],
        "streak-five-terran": [
            [
                (
                    "Five wins and counting: the whole planet knows your name.",
                    "fˈIv wˈɪnz ænd kˈWntɪŋ: ðə hˈOl plˈænət nˈOz jʊɹ nˈAm.",
                ),
                ("Do not stumble now.", "dˌu nˈɑt stˈʌmbᵊl nˈW."),
            ]
        ],
        "streak-broke-terran": [
            [
                ("The streak is broken.", "ðə stɹˈik ɪz bɹˈOkən."),
                ("Shake it off: the next win starts a new one.", "ʃˈAk ɪt ˈɔf: ðə nˈɛkst wˈɪn stˈɑɹts ə nˈu wˌʌn."),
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
        # Before the Jarl's fight (JARL_ADVICE); the Krigare never attack their own capital: none of theirs.
        "jarl-terran": [
            [
                (
                    "Their chief, the Jarl, waits in his den on the beach.",
                    "ðɛɹ ʧˈif, ðə jˈɑɹl, wˈAts ɪn hɪz dˈɛn ˌɔn ðə bˈiʧ.",
                ),
                (
                    "Two fights in one, commander: the axe first, then the claws.",
                    "tˈu fˈIts ɪn wˈʌn, kəmˈændəɹ: ði ˈæks fˈɜɹst, ðˌɛn ðə klˈɔz.",
                ),
                ("Watch him, step clear, then hit back.", "wˈɑʧ hɪm, stˈɛp klˈɪɹ, ðˌɛn hˈɪt bˈæk."),
            ]
        ],
        # Before Kazehime's fight (KAZEHIME_ADVICE).
        "kazehime-terran": [
            [
                (
                    "Their wind goddess waits in the chapel, commander.",
                    "ðɛɹ wˈɪnd ɡˈɑdəs wˈAts ɪn ðə ʧˈæpᵊl, kəmˈændəɹ.",
                ),
                (
                    "Down her priests and break the three shrines first.",
                    "dˈWn hɜɹ pɹˈists ænd bɹˈAk ðə θɹˈi ʃɹˈInz fˈɜɹst.",
                ),
                (
                    "Then, in the storm, ride the wind up to her and strike.",
                    "ðˌɛn, ɪn ðə stˈɔɹm, ɹˈId ðə wˈɪnd ˈʌp tə hˌɜɹ ænd stɹˈIk.",
                ),
            ]
        ],
    },
    "krigare": {
        # Torgrim's welcome, after the arena (prologue/words.ts; the user, 2026-12-28).
        "welcome-krigare": [
            [
                ("You stand.", "jˈuː stˈand."),
                ("Good!", "ɡˈʊd!"),
                ("I am Torgrim, and I have buried four chiefs.", "ˈI am tˈɔːɡɹɪm, and ˈI hav bˈɛɹɪd fˈɔː ʧˈiːfs."),
                ("Do not be the fifth.", "dˈuː nˈɒt biː ðə fˈɪfθ."),
                (
                    "The old man baited us like beasts, and he will choke on it.",
                    "ði ˈQld mˈan bˈAtɪd ˌʌs lˌIk bˈiːsts, and hiː wɪl ʧˈQk ˈɒn ɪt!",
                ),
            ],
            [
                (
                    "Twelve hunting grounds, and two other packs on them:",
                    "twˈɛlv hˈʌntɪŋ ɡɹˈWndz, and tˈuː ˈʌðə pˈaks ˈɒn ðˌɛm:",
                ),
                (
                    "the Terran in their iron, the Hyōkō in their shadows.",
                    "ðə tˈɛɹən ɪn ðɛːɹ ˈIən, ðə hjˈoːkˌɔː ɪn ðɛː ʃˈadQz.",
                ),
                ("The crowd came to see us bleed.", "ðə kɹˈWd kˈAm tə sˈiː ˌʌs blˈiːd."),
                ("Show them whose blood it is!", "ʃˈQ ðˌɛm hˈuːz blˈʌd ɪt ˈɪz!"),
            ],
            [
                ("Hear what the band wants from you, chief.", "hˈɪə wˌɒt ðə bˈand wˈɒnts fɹɒm jˈuː, ʧˈiːf."),
                ("Take a territory, then another!", "tˈAk ə tˈɛɹɪtɹi, ðˈɛn ənˈʌðə!"),
                ("Guard Driftwood Cove, our den:", "ɡˈɑːd dɹˈɪftwʊd kˈQv, ˈWə dˈɛn:"),
                ("lose it, and the hunt is over.", "lˈuːz ɪt, and ðə hˈʌnt ɪz ˈQvə."),
                (
                    "Bring me all twelve, and we go and take his skull!",
                    "bɹˈɪŋ mˌiː ˈɔːl twˈɛlv, and wiː ɡˈQ and tˈAk hɪz skˈʌl!",
                ),
            ],
        ],
        "attack-krigare": [
            [
                ("Their walls are thin and their guards are soft.", "ðɛː wˈɔːlz ɑː θˈɪn, and ðɛː ɡˈɑːdz ɑː sˈɒft."),
                ("Tear them open and take this ground!", "tˈɛː ðˌɛm ˈQpᵊn, and tˈAk ðɪs ɡɹˈWnd!"),
            ]
        ],
        "neutral-krigare": [
            [
                ("Sellswords squat on our hunting ground.", "sˈɛlsˌɔːdz skwˈɒt ɒn ˈWə hˈʌntɪŋ ɡɹˈWnd."),
                ("Break them, and leave none to be paid.", "bɹˈAk ðˈɛm, and lˈiːv nˈʌn tə biː pˈAd!"),
            ]
        ],
        "counter-krigare": [
            [
                ("They dare come back for what we took.", "ðA dˈɛː kˈʌm bˈak fɔː wˌɒt wiː tˈʊk."),
                ("Let them come, and bury them here!", "lˈɛt ðˌɛm kˈʌm, and bˈɛɹi ðˌɛm hˈɪə!"),
            ]
        ],
        "raid-krigare": [
            [
                (
                    "Xenos pour out of the rift, and they smell meat.",
                    "zˈiːnQz pˈɔːɹ ˈWt ɒv ðə ɹˈɪft, and ðA smˈɛl mˈiːt.",
                ),
                ("Show them who does the eating!", "ʃˈQ ðˌɛm hˈuː dˈʌz ði ˈiːtɪŋ!"),
            ]
        ],
        "uprising-krigare": [
            [
                (
                    "The prey has picked up stones against the hunter.",
                    "ðə pɹˈA haz pˈɪkt ˈʌp stˈQnz, əɡˈɛnst ðə hˈʌntə.",
                ),
                ("Crush them, chief!", "kɹˈʌʃ ðˈɛm, ʧˈiːf!"),
            ]
        ],
        "assassination-krigare": [
            [
                ("I smell gold on their officer.", "ˈI smˈɛl ɡˈQld ɒn ðɛːɹ ˈɒfɪsə."),
                ("Rip through his guards and bring him down.", "ɹˈɪp θɹˈuː hɪz ɡˈɑːdz, and bɹˈɪŋ hɪm dˈWn!"),
                ("Then do it again.", "ðˈɛn dˈuː ɪt əɡˈɛn!"),
            ]
        ],
        "escort-krigare": [
            [
                ("Rebels hold the road to their base.", "ɹˈɛbᵊlz hˈQld ðə ɹˈQd tə ðɛː bˈAs."),
                (
                    "Stay close to our man, he stops without you, and kill all that moves.",
                    "stˈA klˈQs tʊ ˈWə mˈan, hiː stˈɒps wɪðˈWt juː, and kˈɪl ˈɔːl ðˌat mˈuːvz!",
                ),
            ]
        ],
        "zone-krigare": [
            [
                ("One patch of ground, and two packs want it.", "wˈʌn pˈaʧ ɒv ɡɹˈWnd, and tˈuː pˈaks wˈɒnt ɪt."),
                ("Sink your claws in, and throw them all out!", "sˈɪŋk jɔː klˈɔːz ˈɪn, and θɹˈQ ðˌɛm ˈɔːl ˈWt!"),
            ]
        ],
        "offensive-krigare": [
            [
                ("A war band hunts as one.", "ə wˈɔː bˈand, hˈʌnts ˈaz wˈʌn."),
                (
                    "Pick your squads, drive them onto the points, and take the kill in your own hands when the prey is close.",
                    "pˈɪk jɔː skwˈɒdz, dɹˈIv ðˈɛm, ˈɒntə ðə pˈYnts, and tˈAk ðə kˈɪl ɪn jɔːɹ ˈQn hˈandz, wˌɛn ðə pɹˈA, ɪz klˈQs.",
                ),
            ]
        ],
        "streak-two-krigare": [
            [
                ("Two wins, still warm.", "tˈuː wˈɪnz, stˈɪl wˈɔːm."),
                ("One more, and they will run from our scent.", "wˈʌn mˈɔː, and ðA wɪl ɹˈʌn fɹɒm ˈWə sˈɛnt!"),
            ]
        ],
        "streak-three-krigare": [
            [
                ("Three in a row!", "θɹˈiː ɪn ə ɹˈQ!"),
                (
                    "The band howls your name, and the XP runs like blood.",
                    "ðə bˈand hˈWlz jɔː nˈAm, and ði ˌɛkspˈiː ɹˈʌnz lˌIk blˈʌd!",
                ),
            ]
        ],
        "streak-five-krigare": [
            [
                ("Five wins, five skulls on the wall.", "fˈIv wˈɪnz, fˈIv skˈʌlz ɒn ðə wˈɔːl."),
                (
                    "Stay hungry, chief: a full hunter is a dead one.",
                    "stˈA hˈʌŋɡɹi, ʧˈiːf: ə fˈʊl hˈʌntəɹ ɪz ə dˈɛd wˌʌn!",
                ),
            ]
        ],
        "streak-broke-krigare": [
            [
                ("They made us bleed.", "ðA mˈAd ˌʌs blˈiːd."),
                ("Good.", "ɡˈʊd."),
                ("Now make them pay for every drop!", "nˈW mˈAk ðˌɛm pˈA fɔːɹ ˈɛvɹi dɹˈɒp!"),
            ]
        ],
        "palace-krigare": [
            [
                ("The last trophy sits on that throne.", "ðə lˈɑːst tɹˈQfi sˈɪts ɒn ðˌat θɹˈQn."),
                ("His guards first, then him.", "hɪz ɡˈɑːdz fˈɜːst, ðˈɛn, hˈɪm."),
                ("Hunt well, chief.", "hˈʌnt, wˈɛl, ʧˈiːf."),
            ]
        ],
        # Before the Dreadnought's fight (DREADNOUGHT_ADVICE), the Terrans' own capital: none of theirs.
        "dreadnought-krigare": [
            [
                ("Their iron giant stands in its yard!", "ðɛːɹ ˈIən ʤˈIənt, stˈandz ɪn ɪts jˈɑːd!"),
                ("Its front laughs at your fire.", "ɪts fɹˈʌnt lˈɑːfs at jɔː fˈIə."),
                (
                    "Get round it, break its back, and tear out that burning heart!",
                    "ɡˈɛt ɹˈWnd ɪt, bɹˈAk ɪts bˈak, and tˈɛːɹ ˈWt ðˌat bˈɜːnɪŋ hˈɑːt!",
                ),
            ]
        ],
        # Before Kazehime's fight (KAZEHIME_ADVICE).
        "kazehime-krigare": [
            [
                ("A goddess made of wind!", "ə ɡˈɒdɛs mˈAd ɒv wˈɪnd!"),
                (
                    "Gut her priests and smash her shrines first!",
                    "ɡˈʌt hɜː pɹˈiːsts, and smˈaʃ hɜː ʃɹˈInz fˈɜːst!",
                ),
                (
                    "Then throw yourself on the rising wind and rip her out of her own sky!",
                    "ðˈɛn θɹˈQ jɔːsˈɛlf ɒn ðə ɹˈIzɪŋ wˈɪnd, and ɹˈɪp hɜːɹ ˈWt ɒv hɜːɹ ˈQn skˈI!",
                ),
            ]
        ],
    },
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
# A silence between two paragraphs (the welcome's), times the voice's `pause`.
PARAGRAPH = 1.4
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


def settle(a):
    """Its gain by what is heard once decoded, no peak past PEAK in either format."""
    for top in (0.8, 0.75, 0.7, 0.65, 0.6):
        b = narrator.level(a, top)
        b = b * 10 ** ((HEARD - narrator.loudness(narrator.decode(narrator.encode(b)["opus"], "opus"))) / 20)
        if all(np.abs(narrator.decode(d, ext)).max() < PEAK for ext, d in narrator.encode(b).items()):
            return b
    raise AssertionError("clips")


def read(kokoro, v, paragraphs):
    """The reading, and its cues, as narrator.py's."""
    phrases = [(*phrase, i == len(p) - 1) for p in paragraphs for i, phrase in enumerate(p)]
    rng = np.random.default_rng(SEED)
    voice = sum(kokoro.get_voice_style(name) * w for name, w in v["blend"].items()).astype(np.float32)
    b, r = v["bright"], v["deep"]
    parts, cues, t, chars = [], [], 0, 0
    for i, (text, phonemes, ends) in enumerate(phrases):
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
            pause = np.zeros(int(RATE * v["pause"] * (PARAGRAPH if ends else 1)))
            if v["breath"]:
                n = len(pause) - int(0.12 * RATE)
                pause[int(0.06 * RATE) :][:n] = breath(n, rng) * v["breath"] * 0.5
            parts.append(pause)
            t += len(pause)
    a = np.concatenate(parts)
    return settle(room(a, rng, v["room"]) if v["room"] else a), cues


if __name__ == "__main__":
    args = narrator.arguments(WORDS)
    lines = WORDS[args.kind]
    narrator.check(lines, narrator.briefings_written(args.kind))
    kokoro = narrator.load(args.models)
    voice = VOICES[args.kind]
    narrator.record("advisors.py", args.kind, lines, lambda line: read(kokoro, voice, line), args.copies, args.only)
