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
import night
from narrator import TAIL, room
from throat import RATE, breath, compress, deepen, eq, growl, hush, phase, whisper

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
        # The night infiltration (the user, 2026-12-28); its other takes: scripts/night.py.
        "assassination-terran": [
            [
                (
                    "Intelligence has located one of their officers.",
                    "ɪntˈɛləʤəns hæz lˈOkˌATᵻd wˈʌn ʌv ðɛɹ ˈɔfəsəɹz.",
                ),
                ("This chance will not come twice.", "ðˈɪs ʧˈæns wɪl nˌɑt kˌʌm twˈIs."),
                (
                    "Go in by night, find a way into his base, and take him down.",
                    "ɡˌO ˈɪn bI nˈIt, fˈInd ə wˈA ˌɪntu hɪz bˈAs, ænd tˈAk hɪm dˈWn.",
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
        # On the frigate's deck, the first boats under way (the user, 2026-12-31): weary and sincere, time between his words.
        "landing-terran": [
            [
                ("There they go, commander:", "ðˈɛɹ ðA ɡˈO, kəmˈændəɹ:", 0.94, 0.45, 0),
                ("the first wave is on the water.", "ðə fˈɜɹst wˈAv ɪz ˌɔn ðə wˈɔTəɹ.", 0.96, 0.95, 0),
                ("I have watched this from a deck four times,", "ˌI hæv wˈɑʧt ðɪs fɹʌm ə dˈɛk fˈɔɹ tˈImz,", 0.93, 0.45, 0),
                ("and I never found the right words.", "ænd ˌI nˈɛvəɹ fˈWnd ðə ɹˈIt wˈɜɹdz.", 0.91, 1.0, 0),
                ("So here is the job.", "sˌO hˈɪɹ ɪz ðə ʤˈɑb.", 0.95, 0.65, 0),
                ("Cross the sand, take the bunkers,", "kɹˈɔs ðə sˈænd, tˈAk ðə bˈʌŋkəɹz,", 1, 0.3, 0),
                ("reach the command post on that hill.", "ɹˈiʧ ðə kəmˈænd pˌOst ˌɔn ðæt hˈɪl.", 0.97, 0.95, 0),
                (
                    "Every marine in those boats is looking for someone to follow.",
                    "ˈɛvɹi məɹˈin ɪn ðOz bˈOts ɪz lˈʊkɪŋ fɔɹ sˈʌmwˌʌn tə fˈɑlO.",
                    0.94,
                    0.9,
                    0,
                ),
                ("Go and be that someone.", "ɡˈO ænd bˈi ðˈæt sˈʌmwˌʌn.", 0.9, 0, 0),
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
                (
                    "Our spies have sniffed out one of their officers!",
                    "ˈWə spˈIz hav snˈɪft ˈWt wˈʌn ɒv ðɛːɹ ˈɒfɪsəz!",
                ),
                (
                    "He sleeps behind his walls and thinks himself safe.",
                    "hiː slˈiːps bəhˈInd hɪz wˈɔːlz, and θˈɪŋks hɪmsˈɛlf sˈAf.",
                ),
                (
                    "Slip in, get past his guards, and kill him before he can howl!",
                    "slˈɪp ˈɪn, ɡˈɛt pˈɑːst hɪz ɡˈɑːdz, and kˈɪl hɪm bəfˈɔː hiː kan hˈWl!",
                ),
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
        # On the frigate's deck, the first boats under way (the user, 2026-12-31): fierce, but he speaks.
        "landing-krigare": [
            [
                ("Smell that, chief?", "smˈɛl ðˈat, ʧˈiːf?", 1, 0.7, 0.4),
                ("Salt, powder and fear!", "sˈɔːlt, pˈWdə, and fˈɪə!", 0.95, 1.0, 0.4),
                ("Our first boats are on the water,", "ˈWə fˈɜːst bˈQts, ɑːɹ ˈɒn ðə wˈɔːtə,", 1, 0.45, 0.4),
                ("and the band is singing.", "and ðə bˈand ɪz sˈɪŋɪŋ.", 0.97, 1.0, 0.4),
                (
                    "The prey hides up there in its holes of stone.",
                    "ðə pɹˈA, hˈIdz ˈʌp ðˈɛː, ɪn ɪts hˈQlz ɒv stˈQn.",
                    1,
                    0.95,
                    0.4,
                ),
                ("Run over the sand,", "ɹˈʌn ˈQvə ðə sˈand,", 1.03, 0.4, 0.4),
                ("rip open their bunkers,", "ɹˈɪp ˈQpᵊn ðɛː bˈʌŋkəz,", 1.03, 0.4, 0.4),
                (
                    "and plant your foot on top of that hill!",
                    "and plˈɑːnt jɔː fˈʊt ɒn tˈɒp ɒv ðˈat hˈɪl!",
                    0.98,
                    1.05,
                    0.4,
                ),
                ("The sea is at our backs.", "ðə sˈiː, ɪz at ˈWə bˈaks.", 0.95, 0.8, 0.4),
                ("The only way home is through them!", "ði ˈQnli wˈA hˈQm, ɪz θɹˈuː ðˈɛm!", 0.95, 0, 0.4),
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


def settle(a, soft=0):
    """Its gain by what is heard once decoded, `soft` dB under the other lines, no peak past PEAK in either format."""
    for top in (0.8, 0.75, 0.7, 0.65, 0.6):
        b = narrator.level(a, top)
        b = b * 10 ** ((HEARD - soft - narrator.loudness(narrator.decode(narrator.encode(b)["opus"], "opus"))) / 20)
        if all(np.abs(narrator.decode(d, ext)).max() < PEAK for ext, d in narrator.encode(b).items()):
            return b
    raise AssertionError("clips")


def read(kokoro, v, paragraphs):
    """The reading, and its cues, as narrator.py's. A night take's phrases (scripts/night.py) bring
    their own pace, the pause after them and how much of them is whispered."""
    phrases = [(phrase, i == len(p) - 1) for p in paragraphs for i, phrase in enumerate(p)]
    rng = np.random.default_rng(SEED)
    voice = sum(kokoro.get_voice_style(name) * w for name, w in v["blend"].items()).astype(np.float32)
    b, r = v["bright"], v["deep"]
    parts, cues, t, chars = [], [], 0, 0
    for i, ((text, phonemes, *own), ends) in enumerate(phrases):
        pace, rest, whispered = own or (1, v["pause"], v["whisper"])
        a = deepen(narrator.say(kokoro, phonemes, voice, v["speed"] * pace / r, HEAD).astype(float), r)
        a = compress(a)
        dry = a
        a = growl(a, phase(a, rng, v["jitter"]), v["growl"])
        if "hush" in v:
            a = hush(a, v["hush"])
        if whispered:
            a = a + whispered * whisper(dry, rng)
        a = eq(a, [(60, -12), (90, 0), (300, 0), (450, -1.5), (1200, b * 0.4), (3000, b), (6000, b), (9000, 0)])
        parts.append(a * 0.1 / np.sqrt((a**2).mean()))
        chars += len(text) + (1 if cues else 0)
        cues.append((chars, round(t / RATE + HEAD / r, 2), round((t + len(a)) / RATE - TAIL / r, 2)))
        t += len(a)
        if i < len(phrases) - 1:
            pause = np.zeros(int(RATE * rest * (PARAGRAPH if ends else 1)))
            if v["breath"]:
                n = len(pause) - int(0.12 * RATE)
                pause[int(0.06 * RATE) :][:n] = breath(n, rng) * v["breath"] * 0.5
            parts.append(pause)
            t += len(pause)
    a = np.concatenate(parts)
    return settle(room(a, rng, v["room"]) if v["room"] else a, v.get("soft", 0)), cues


if __name__ == "__main__":
    args = narrator.arguments(WORDS)
    lines = WORDS[args.kind]
    narrator.check(lines, narrator.briefings_written(args.kind))
    kokoro = narrator.load(args.models)
    voice, take = VOICES[args.kind], night.picked(args.kind)
    if take:
        lines = lines | {f"assassination-{args.kind}": take["words"]}
        narrator.check(lines, narrator.briefings_written(args.kind))
    of = lambda line: voice | take if take and line is take["words"] else voice
    narrator.record("advisors.py", args.kind, lines, lambda line: read(kokoro, of(line), line), args.copies, args.only)
