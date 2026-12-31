"""The conquest's narrator (the user, 2026-12-21): one woman, Kokoro-82M's bf_emma (Apache-2.0; the
announcer keeps af_heart), reads the home worlds at the faction pick (origins), the story's opening (intros),
the prologue's screens before it (prologue; the user, 2026-12-28) and the Dictator's laugh, in a long, quiet reverb, a voice come from space (space(); the user, 2026-12-24).
She is the Hyoko advisor too (briefings, one file a line), there with a livelier melody and a pace of
her own (ADVISOR_MELODY; the user, 2026-12-23). The Terran and Krigare advisors speak for themselves,
each his own words: scripts/advisors.py, with this file's code.

Writes demo/conquest/narrator/voice/<set>/: <line>-opus.ts and <line>-mp3.ts (the reading as base64:
Ogg Opus first, MP3 for the browsers that cannot decode it) and cues.ts (when each phrase is said, for
the text typed in step). The words are those of demo/conquest/origins/data.ts, story.ts and
prologue/words.ts, checked here: change both, then make that set again, or only the lines whose words changed (--only).

    ~/.venvs/kokoro/bin/python scripts/narrator.py origins|intros|prologue|briefings ~/models/kokoro \
        [directory for .wav copies] [--only line,line]
"""
import argparse, base64, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
import night
from throat import RATE, deepen, eq, hush, whisper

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
# The story's opening on the intro screen (the user, 2026-12-23), in place of its music.
INTROS = {
    "intro-terran": [
        [
            (
                "The Terran fleet answered a distress call and found a planet ruled by a madman.",
                "ðə tˈɛɹən flˈiːt ˈɑːnsəd ə dɪstɹˈɛs kˌɔːl, and fˈWnd ə plˈanɪt ɹˈuːld bI ə mˈadmən.",
            ),
            (
                "His quantum teleporter took the fleet’s best soldiers before they landed,",
                "hɪz kwˈɒntəm tˈɛlɪpˌɔːtə tˈʊk ðə flˈiːts bˈɛst sˈQlʤəz bɪfˈɔː ðA lˈandɪd,",
            ),
            ("and set them down in his arena.", "and sˈɛt ðəm dˈWn ɪn hɪz əɹˈiːnə."),
        ],
        [
            (
                "The Dictator offers a game: three factions, one planet, and his people watching every fight.",
                "ðə dɪktˈAtəɹ ˈɒfəz ə ɡˈAm: θɹˈiː fˈakʃᵊnz, wˈʌn plˈanɪt, and hɪz pˈiːpᵊl wˈɒʧɪŋ ˈɛvɹi fˈIt.",
            ),
            ("Whoever holds it all is welcome in his palace.", "huːˈɛvə hˈQldz ɪt ˈɔːl ɪz wˈɛlkəm ɪn hɪz pˈalɪs."),
        ],
        [
            ("The Terran do not take orders from tyrants.", "ðə tˈɛɹən dˌuː nˈɒt tˈAk ˈɔːdəz fɹɒm tˈIɹənts."),
            ("They take territory.", "ðA tˈAk tˈɛɹɪtɹi."),
        ],
    ],
    "intro-hyoko": [
        [
            (
                "The Hyōkō clan keeps to the ruins of an old chapel,",
                "ðə hjˈoːkˌɔː klˈan kˈiːps tə ðə ɹˈuːɪnz ɒv ən ˈQld ʧˈapᵊl,",
            ),
            (
                "and had never heard of the Dictator until his light took their warriors.",
                "and had nˈɛvə hˈɜːd ɒv ðə dɪktˈAtəɹ ʌntˈɪl hɪz lˈIt tˈʊk ðɛː wˈɒɹɪəz.",
            ),
            ("Now their blades are part of his show.", "nˈW ðɛː blˈAdz ɑː pˈɑːt ɒv hɪz ʃˈQ."),
        ],
        [
            (
                "He has divided his planet among three factions and told them to fight for it,",
                "hiː haz dɪvˈIdɪd hɪz plˈanɪt əmˌʌŋ θɹˈiː fˈakʃᵊnz, and tˈQld ðəm tə fˈIt fɔːɹ ɪt,",
            ),
            ("while his people cheer from the stands.", "wˌIl hɪz pˈiːpᵊl ʧˈɪə fɹɒm ðə stˈandz."),
        ],
        [
            ("The Hyōkō will play,", "ðə hjˈoːkˌɔː wɪl plˈA,"),
            ("and they will win.", "and ðA wɪl wˈɪn."),
            ("Then they will visit the palace.", "ðˈɛn ðA wɪl vˈɪzɪt ðə pˈalɪs."),
        ],
    ],
    "intro-krigare": [
        [
            (
                "The Krigare came for the hunt and were hunted instead: the Dictator’s teleporter snared the whole war band,",
                "ðə kɹˈiːɡɑːɹɛ kˈAm fɔː ðə hˈʌnt, and wɜː hˈʌntɪd ɪnstˈɛd: ðə dɪktˈAtəz tˈɛlɪpˌɔːtə snˈɛːd ðə hˈQl wˈɔː bˌand,",
            ),
            ("trophies and all, and gave them a coast to hold.", "tɹˈQfiz and ˈɔːl, and ɡˈAv ðˌɛm ə kˈQst tə hˈQld."),
        ],
        [
            ("Two other factions want the same planet.", "tˈuː ˈʌðə fˈakʃᵊnz wˈɒnt ðə sˈAm plˈanɪt."),
            (
                "The Dictator watches them all from his throne and calls it sport.",
                "ðə dɪktˈAtə wˈɒʧɪz ðəm ˈɔːl fɹɒm hɪz θɹˈQn, and kˈɔːlz ɪt spˈɔːt.",
            ),
        ],
        [
            ("Every territory is a trophy.", "ˈɛvɹi tˈɛɹɪtɹi ɪz ə tɹˈQfi."),
            ("The Krigare start collecting.", "ðə kɹˈiːɡɑːɹɛ stˈɑːt kəlˈɛktɪŋ."),
        ],
    ],
}
# The prologue's screens before the arena (the user, 2026-12-28: the narrator reads the intro screens,
# the mentor his own welcome): each faction at home, then the Dictator's game, whose last line is the
# faction's own. Ludus as in Latin, LOO-dus.
GAME = [
    [
        ("The light belongs to one man.", "ðə lˈIt bɪlˈɒŋz tə wˈʌn mˈan."),
        (
            "The Dictator ended every war on his world, and his people thanked him.",
            "ðə dɪktˈAtəɹ ˈɛndɪd ˈɛvɹi wˈɔːɹ ˈɒn hɪz wˈɜːld, and hɪz pˈiːpᵊl θˈaŋkt hˌɪm.",
        ),
        (
            "Then they grew bored, and he saw what his peace was missing.",
            "ðˈɛn ðA ɡɹˈuː bˈɔːd, and hiː sˈɔː wˌɒt hɪz pˈiːs wɒz mˈɪsɪŋ.",
        ),
    ],
    [
        ("So he made his planet a board and named it Ludus:", "sˌQ hiː mˈAd hɪz plˈanɪt ə bˈɔːd, and nˈAmd ɪt lˈuːdəs:"),
        (
            "in a dead tongue, the word means both game and school.",
            "ɪn ə dˈɛd tˈʌŋ, ðə wˈɜːd mˈiːnz bˈQθ ɡˈAm and skˈuːl.",
        ),
        (
            "His quantum teleporter fetches the players from the stars.",
            "hɪz kwˈɒntəm tˈɛlɪpˌɔːtə fˈɛʧɪz ðə plˈAəz fɹɒm ðə stˈɑːz.",
        ),
    ],
]
PROLOGUE = {
    "home-terran": [
        [
            ("Terra Nova, the last evening.", "tˈɛɹə nˈQvə, ðə lˈɑːst ˈiːvnɪŋ."),
            (
                "A distress call has come in from a planet on no chart,",
                "ə dɪstɹˈɛs kˌɔːl haz kˈʌm ˈɪn fɹɒm ə plˈanɪt ɒn nˈQ ʧˈɑːt,",
            ),
            (
                "and the last marines cross the quay to join the fleet.",
                "and ðə lˈɑːst məɹˈiːnz kɹˈɒs ðə kˈiː tə ʤˈYn ðə flˈiːt.",
            ),
        ],
        [
            ("They have answered a hundred calls like this one.", "ðA hav ˈɑːnsəd ə hˈʌndɹəd kˈɔːlz lˌIk ðˈɪs wˌʌn."),
            ("Nobody asks who sent it.", "nˈQbədi ˈɑːsks hˌuː sˈɛnt ɪt."),
        ],
        [
            (
                "A thin ring of gold draws itself around a soldier’s boots,",
                "ə θˈɪn ɹˈɪŋ ɒv ɡˈQld dɹˈɔːz ɪtsˈɛlf əɹˈWnd ə sˈQlʤəz bˈuːts,",
            ),
            ("then fades.", "ðˌɛn fˈAdz."),
            ("He blames the landing lights.", "hiː blˈAmz ðə lˈandɪŋ lˈIts."),
        ],
    ],
    "home-hyoko": [
        [
            ("Shirayuki, under the aurora.", "ʃˌiːɹɑːjˈuːkiː, ˌʌndə ði ɔːɹˈɔːɹə."),
            (
                "The Hyōkō guard an old chapel there, raised to the goddess of the wind,",
                "ðə hjˈoːkˌɔː ɡˈɑːd ən ˈQld ʧˈapᵊl ðˌɛː, ɹˈAzd tə ðə ɡˈɒdɛs ɒv ðə wˈɪnd,",
            ),
            ("and ask the stars for nothing but silence.", "and ˈɑːsk ðə stˈɑːz fɔː nˈʌθɪŋ bʌt sˈIləns."),
        ],
        [
            (
                "Tonight the wind drops, for the first time in ten thousand years.",
                "tənˈIt ðə wˈɪnd dɹˈɒps, fɔː ðə fˈɜːst tˈIm ɪn tˈɛn θˈWzᵊnd jˈɪəz.",
            ),
            ("The sentries look up.", "ðə sˈɛntɹɪz, lˈʊk ˈʌp."),
        ],
        [
            ("Snow should be falling.", "snˈQ ʃˌʊd biː fˈɔːlɪŋ."),
            ("It is light that falls,", "ɪt ɪz lˈIt ðat fˈɔːlz,"),
            ("and it is gold.", "and ɪt ɪz ɡˈQld."),
        ],
    ],
    "home-krigare": [
        [
            ("Jaktmark, under the broken moon.", "jˈɑːktmɑːɹk, ˌʌndə ðə bɹˈQkən mˈuːn."),
            ("The Jarl has called the hunt:", "ðə jˈɑːɹl haz kˈɔːld ðə hˈʌnt:"),
            (
                "a beast no one can name has left its tracks across the red forest.",
                "ə bˈiːst nˈQ wˌʌn kan nˈAm, haz lˈɛft ɪts tɹˈaks əkɹˌɒs ðə ɹˈɛd fˈɒɹɪst.",
            ),
        ],
        [
            (
                "The trail is fresh, and every print glows faintly gold.",
                "ðə tɹˈAl ɪz fɹˈɛʃ, and ˈɛvɹi pɹˈɪnt ɡlˈQz fˈAntli ɡˈQld.",
            ),
        ],
        [
            ("A wiser band would wonder why.", "ɐ wˈIzə bˈand wʊd wˈʌndə wˈI."),
            ("A hungry one runs.", "ɐ hˈʌŋɡɹi wˌʌn ɹˈʌnz."),
        ],
    ],
    "game-terran": GAME
    + [
        [
            ("The distress call was his.", "ðə dɪstɹˈɛs kˌɔːl wɒz hˈɪz."),
            ("He knew the Terran would come:", "hiː njˈuː ðə tˈɛɹən wʊd kˈʌm:"),
            ("they always do.", "ðA ˈɔːlwAz dˈuː."),
        ]
    ],
    "game-hyoko": GAME
    + [
        [
            ("He had heard of warriors whom nobody hears.", "hiː had hˈɜːd ɒv wˈɒɹɪəz hˌuːm nˈQbədi hˈɪəz."),
            ("He wished to hear them.", "hiː wˈɪʃt tə hˈɪə ðˌɛm."),
        ]
    ],
    "game-krigare": GAME
    + [
        [
            ("The golden tracks were his.", "ðə ɡˈQldən tɹˈaks wɜː hˈɪz."),
            ("To catch hunters, he only had to be prey.", "tə kˈaʧ hˈʌntəz, hiː ˈQnli hˈad tə biː pɹˈA."),
        ]
    ],
}
# The page before the caves (caves/words.ts EXILE_TEXT; the user, 2026-12-29): the exile, by faction.
EXILE = {
    "exile-terran": [
        [
            ("The Dictator watched you fight, and he did not like it:", "ðə dɪktˈAtə wˈɒʧt juː fˈIt, and hiː dˈɪd nˌɒt lˈIk ɪt:"),
            ("too dangerous, too powerful for his games.", "tˈuː dˈAnʤəɹəs, tˈuː pˈWəfᵊl fɔː hɪz ɡˈAmz."),
            ("He has you thrown, unarmed,", "hiː hˈaz juː θɹˈQn, ʌnˈɑːmd,"),
            ("into the caves at the far end of the planet.", "ˌɪntə ðə kˈAvz ət ðə fˈɑːɹ ˈɛnd ɒv ðə plˈanɪt."),
        ],
        [
            ("Nobody comes back from there: the xenomorphs nest in them.", "nˈQbədi kˈʌmz bˈak fɹɒm ðˈɛː: ðə zˈɛnəmˌɔːfs nˈɛst ɪn ðˌɛm."),
            ("A Terran squad went down before you.", "ə tˈɛɹən skwˈɒd wˌɛnt dˈWn bɪfˈɔː juː."),
            ("Find what is left of it, and climb.", "fˈInd wˌɒt ɪz lˈɛft ɒv ɪt, and klˈIm."),
        ],
    ],
    "exile-hyoko": [
        [
            ("The Dictator watched you fight and saw his own end:", "ðə dɪktˈAtə wˈɒʧt juː fˈIt, and sˈɔː hɪz ˈQn ˈɛnd:"),
            ("too dangerous, too powerful for his games.", "tˈuː dˈAnʤəɹəs, tˈuː pˈWəfᵊl fɔː hɪz ɡˈAmz."),
            ("He has you cast, without a blade,", "hiː hˈaz juː kˈɑːst, wɪðˌWt ə blˈAd,"),
            ("into the caves at the far end of the planet.", "ˌɪntə ðə kˈAvz ət ðə fˈɑːɹ ˈɛnd ɒv ðə plˈanɪt."),
        ],
        [
            ("The xenomorphs nest there in the dark.", "ðə zˈɛnəmˌɔːfs nˈɛst ðˌɛːɹ ɪn ðə dˈɑːk."),
            ("But where water runs, there is a way,", "bˌʌt wˌɛː wˈɔːtə ɹˈʌnz, ðɛːɹ ɪz ə wˈA,"),
            ("and a Hyōkō knows how to follow it up to the light.", "and ə hjˈoːkˌɔː nˈQz hˌW tə fˈɒlQ ɪt ˈʌp tə ðə lˈIt."),
        ],
    ],
    "exile-krigare": [
        [
            ("The Dictator watched you fight, and he was afraid:", "ðə dɪktˈAtə wˈɒʧt juː fˈIt, and hiː wɒz əfɹˈAd:"),
            ("too dangerous, too powerful for his games.", "tˈuː dˈAnʤəɹəs, tˈuː pˈWəfᵊl fɔː hɪz ɡˈAmz."),
            ("He has you thrown, with bare hands,", "hiː hˈaz juː θɹˈQn, wɪð bˈɛː hˈandz,"),
            ("into the caves at the far end of the planet.", "ˌɪntə ðə kˈAvz ət ðə fˈɑːɹ ˈɛnd ɒv ðə plˈanɪt."),
        ],
        [
            ("The xenomorphs nest there, and he believes they will hunt you.", "ðə zˈɛnəmˌɔːfs nˈɛst ðˌɛː, and hiː bɪlˈiːvz ðA wɪl hˈʌnt juː."),
            ("He knows nothing of the Krigare.", "hiː nˈQz nˈʌθɪŋ ɒv ðə kɹˈiːɡɑːɹɛ."),
        ],
    ],
}
PROLOGUE |= EXILE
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
    # The night infiltration (the user, 2026-12-28); its other takes: scripts/night.py.
    "assassination": [
        [
            (
                "Our eyes in the dark have found one of their officers.",
                "ˌWəɹ ˈIz ɪn ðə dˈɑːk, hav fˈWnd wˈʌn ɒv ðɛːɹ ˈɒfɪsəz.",
                0.88,
                0.8,
            ),
            ("Such a door opens only once.", "sˈʌʧ ə dˈɔːɹ ˈQpᵊnz ˈQnli wˈʌns.", 0.84, 0.8),
            ("Enter with the night,", "ˈɛntə wɪð ðə nˈIt,", 0.9, 0.35),
            ("pass his guards like a shadow,", "pˈɑːs hɪz ɡˈɑːdz lˌIk ə ʃˈadQ,", 0.9, 0.35),
            ("and cut the thread.", "and kˈʌt ðə θɹˈɛd!", 0.84, 0),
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
    # The mentor on the frigate's deck, the first boats under way (the user, 2026-12-31): slow, her silences long.
    "landing": [
        [
            ("Watch the rain on the sea.", "wˈɒʧ ðə ɹˈAn ɒn ðə sˈiː.", 0.82, 0.9),
            ("Each drop vanishes,", "ˈiːʧ dɹˈɒp vˈanɪʃɪz,", 0.84, 0.4),
            ("and still the tide rises.", "and stˈɪl ðə tˈId ɹˈIzɪz.", 0.82, 0.9),
            ("Our first boats are that rain.", "ˌWə fˈɜːst bˈQts ɑː ðˈat ɹˈAn.", 0.84, 1.0),
            ("The enemy trusts his walls of stone,", "ði ˈɛnəmi tɹˈʌsts hɪz wˈɔːlz ɒv stˈQn,", 0.88, 0.4),
            ("but no tide ever asked a wall for its leave.", "bˌʌt nˈQ tˈId ˈɛvəɹ ˈɑːskt ə wˈɔːl fɔːɹ ɪts lˈiːv.", 0.85, 1.0),
            ("Cross the sand without stopping,", "kɹˈɒs ðə sˈand wɪðˌWt stˈɒpɪŋ,", 0.92, 0.35),
            ("open the bunkers,", "ˈQpᵊn ðə bˈʌŋkəz,", 0.9, 0.35),
            ("then climb to the light.", "ðˈɛn klˈIm tə ðə lˈIt.", 0.84, 1.0),
            ("I will watch from here.", "ˈI wɪl wˈɒʧ fɹɒm hˈɪə.", 0.84, 0.8),
            ("Do not make me watch for long.", "dˈuː nˌɒt mˈAk mˌiː wˈɒʧ fɔː lˈɒŋ.", 0.84, 0),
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
    "jarl-hyoko": [
        [
            ("The tallest pine still falls to a patient blade.", "ðə tˈɔːlɪst pˈIn stˈɪl fˈɔːlz tʊ ə pˈAʃᵊnt blˈAd.", 0.84, 0.8),
            ("Their Jarl swings an axe,", "ðɛː jˈɑːɹl swˈɪŋz ən ˈaks,", 0.9, 0.3),
            ("then claws like a beast:", "ðˈɛn klˈɔːz lˌIk ə bˈiːst:", 0.92, 0.45),
            ("be where the blow is not,", "bˈiː wˌɛː ðə blˈQ ɪz nˈɒt,", 0.86, 0.35),
            ("and strike when he is empty.", "and stɹˈIk wˌɛn hiː ɪz ˈɛmpti!", 0.88, 0),
        ]
    ],
    "dreadnought-hyoko": [
        [
            (
                "Even a mountain of iron has a side it cannot watch.",
                "ˈiːvᵊn ə mˈWntɪn ɒv ˈIən, haz ə sˈId ɪt kˈanɒt wˈɒʧ.",
                0.85,
                0.8,
            ),
            ("Let it turn toward your allies,", "lˈɛt ɪt tˈɜːn təwˈɔːd jɔːɹ ˈalIz,", 0.9, 0.35),
            ("then strike the fire it carries on its back.", "ðˈɛn stɹˈIk ðə fˈIə ɪt kˈaɹiz ɒn ɪts bˈak!", 0.88, 0),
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
    # Tsurara's welcome to the clan's new chief, after the arena (the user, 2026-12-28).
    "welcome-hyoko": [
        [
            ("Sit, the tea is still warm.", "sˈɪt, ðə tˈiː ɪz stˈɪl wˈɔːm.", 0.88, 0.7),
            (
                "I am Tsurara, weapon-master of the clan.",
                "ˌI am tsuːɹˈɑːɹɑː, wˈɛpən mˌɑːstəɹ ɒv ðə klˈan.",
                0.88,
                0.8,
            ),
            (
                "The light carried our chapel here stone by stone.",
                "ðə lˈIt kˈaɹid ˌWə ʧˈapᵊl hˈɪə, stˈQn bI stˈQn.",
                0.9,
                0.7,
            ),
            ("So we are at home,", "sˌQ wiː ɑːɹ at hˈQm,", 0.86, 0.35),
            ("and we are in a cage.", "ˌand wiː ˈɑːɹ ɪn ə kˈAʤ.", 0.86, 1),
        ],
        [
            (
                "Twelve territories lie on this board, and three hands reach for them.",
                "twˈɛlv tˈɛɹɪtɹiz lˈI ɒn ðɪs bˈɔːd, and θɹˈiː hˈandz ɹˈiːʧ fɔː ðˌɛm.",
                0.9,
                0.7,
            ),
            ("The Terran march,", "ðə tˈɛɹən mˈɑːʧ,", 0.88, 0.3),
            ("the Krigare howl.", "ðə kɹˈiːɡɑːɹɛ hˈWl!", 0.9, 0.8),
            ("The old man watches,", "ði ˈQld mˈan wˈɒʧɪz,", 0.86, 0.35),
            ("and believes that he alone is playing.", "and bɪlˈiːvz ðat hˈiː əlˈQn ɪz plˈAɪŋ.", 0.86, 1),
        ],
        [
            ("Here is what I ask of you.", "hˈɪəɹ ɪz wˌɒt ˌI ˈɑːsk ɒv juː.", 0.9, 0.7),
            ("Take one stone, then the next.", "tˈAk wˈʌn stˈQn, ðˈɛn ðə nˈɛkst.", 0.88, 0.8),
            ("Keep Ash Chapel, our capital,", "kˈiːp ˈaʃ ʧˈapᵊl, ˌWə kˈapɪtᵊl,", 0.92, 0.3),
            (
                "for a tree without roots does not see spring.",
                "fɔːɹ ə tɹˈiː wɪðˌWt ɹˈuːts dʌz nˌɒt sˈiː spɹˈɪŋ.",
                0.84,
                0.85,
            ),
            ("When all twelve are ours,", "wˈɛn ˈɔːl twˈɛlv ˌɑːɹ ˈWəz,", 0.88, 0.35),
            ("his door will open by itself.", "hɪz dˈɔː wɪl ˈQpᵊn bI ɪtsˈɛlf.", 0.84, 0),
        ],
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
# The readings' loudness (LUFS, ITU-R BS.1770), the same for every line.
LOUDNESS = -20
# The space round the narrator, never round an advisor (the user, 2026-12-24: "comme une voix venant de
# l'espace", a reverb of 2 s, but quiet, picked from samples; it replaces the light room, "très légé", of
# 2026-12-23; at -16 dB first, then at -20, the same day). The reverb's loudness against her voice (dB),
# its decay (seconds to fall 60 dB, at 1 kHz), the silence before it, which keeps the words clear (s), and
# the seed of its noise, the same each time.
WET, DECAY, DELAY, SEED = -20, 2.0, 0.045, 7
# How long each band of it rings (Hz, times DECAY): the highs die first, as over a great distance.
BANDS = ((125, 1.1), (250, 1.15), (500, 1.1), (1000, 1), (2000, 0.8), (4000, 0.5), (8000, 0.3))
# Its swell after DELAY (s): no first echo to hear. The octave above her in it (dB under the rest), which
# swells more slowly: a faint shimmer.
SWELL, SHIMMER, SHIMMER_SWELL = 0.04, -16, 0.35
# Its last sound, dB under her voice: the file ends there, faded out over FADE seconds.
FLOOR, FADE = -60, 0.5
# Kept round a phrase's sound, seconds.
HEAD, TAIL = 0.01, 0.05
HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = os.path.join(HERE, "..", "demo", "conquest")


def origins_written():
    """The paragraphs of each world in origins/data.ts, by name."""
    code = open(os.path.join(DEMO, "origins", "data.ts"), encoding="utf8").read()
    blocks = re.findall(r"^    lines: \[(.*?)^    \]", code, re.S | re.M)
    return dict(zip(ORIGINS, (re.findall(r"'([^']*)'", block) for block in blocks), strict=True))


# Each faction's class, as the game's tables are keyed.
ROLES = {"terran": "MARINE", "hyoko": "NINJA", "krigare": "HUNTER"}


def paragraphs_written(path, const):
    """The paragraphs of `const`, a table by class in a file of the game, by faction."""
    code = open(os.path.join(DEMO, path), encoding="utf8").read()
    block = re.search(rf"^export const {const}\b[^=]*=(.*?);$", code, re.S | re.M)[1]
    roles = dict(re.findall(r"^  \[ROLE\.(\w+)\]: \[\n(.*?)^  \],$", block, re.S | re.M))
    return {faction: re.findall(r"'([^']*)'", roles[role]) for faction, role in ROLES.items()}


def intros_written():
    """The paragraphs of each faction's opening in story.ts, by file name."""
    return {f"intro-{faction}": lines for faction, lines in paragraphs_written("story.ts", "FACTION_INTRO").items()}


def prologue_written():
    """The paragraphs of the prologue's screens the narrator reads (prologue/words.ts) and of the exile's (caves/words.ts), by file name."""
    path = os.path.join("prologue", "words.ts")
    code = open(os.path.join(DEMO, path), encoding="utf8").read()
    block = lambda name: re.search(rf"^const {name}\b[^=]*=(.*?);$", code, re.S | re.M)[1]
    game = re.findall(r"'([^']*)'", block("GAME"))
    lure = dict(re.findall(r"\[ROLE\.(\w+)\]:\s*'([^']*)'", block("LURE")))
    written = {f"home-{faction}": lines for faction, lines in paragraphs_written(path, "HOME_TEXT").items()}
    exile = paragraphs_written(os.path.join("caves", "words.ts"), "EXILE_TEXT")
    written |= {f"game-{faction}": [*game, lure[role]] for faction, role in ROLES.items()}
    return written | {f"exile-{faction}": lines for faction, lines in exile.items()}


def briefings_written(faction):
    """The words of a faction's advisor in story.ts, a paragraph each, and his welcome in the prologue, by file
    name; the narrator, who speaks for the Hyoko, has the shared lines' plain names and the laugh."""
    code = open(os.path.join(DEMO, "story.ts"), encoding="utf8").read()
    const = lambda name: re.search(rf"^export const {name}\b[^=]*=(.*?);$", code, re.S | re.M)[1]
    own = lambda name: re.search(rf"^  {faction}: \{{\n(.*?)^  \}},$", const(name), re.S | re.M)[1]
    texts = lambda block: re.findall(r"^    (\w+):\s*'([^']*)',$", block, re.M)
    role = ROLES[faction]
    by_role = lambda name: re.search(rf"^  \[ROLE\.{role}\]:\s*'([^']*)',$", const(name), re.M)[1]
    end = "" if faction == "hyoko" else f"-{faction}"
    written = {key + end: text for key, text in texts(own("ADVICE"))}
    written |= {f"streak-{key}{end}": text for key, text in texts(own("STREAK_ADVICE"))}
    written |= {f"offensive-{faction}": by_role("OFFENSIVE_ADVICE"), f"palace-{faction}": by_role("PALACE_ADVICE")}
    # A capital's boss is its own faction's: no line of theirs before him.
    for boss, home in (("jarl", "krigare"), ("dreadnought", "terran"), ("kazehime", "hyoko")):
        if faction != home:
            written[f"{boss}-{faction}"] = by_role(f"{boss.upper()}_ADVICE")
    if faction == "hyoko":
        written["laugh"] = re.search(r"'([^']*)'", const("LAUGH_TEXT"))[1]
    welcome = paragraphs_written(os.path.join("prologue", "words.ts"), "WELCOME_TEXT")[faction]
    return {name: [text] for name, text in written.items()} | {f"welcome-{faction}": welcome}


# Each set's lines, and their words as the game writes them.
SETS = {
    "origins": (ORIGINS, origins_written),
    "intros": (INTROS, intros_written),
    "prologue": (PROLOGUE, prologue_written),
    "briefings": (BRIEFINGS, lambda: briefings_written("hyoko")),
}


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


def room(a, rng, wet, decay=0.25):
    """A short dark room: `decay` seconds to fall 60 dB, let ring 0.35 s past the end."""
    n = int(0.75 * RATE)
    ir = rng.standard_normal(n) * 10 ** (-3 * np.arange(n) / RATE / decay)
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


def expanse(rng, swell):
    """The response of a vast space: noise, so no echo nor ring stands out, each band with its own decay."""
    n = int((DELAY + 1.3 * DECAY) * RATE)
    t = np.maximum(np.arange(n) / RATE - DELAY, 0)
    freqs = np.log2(np.fft.rfftfreq(n, 1 / RATE) + 1)
    noise = np.fft.rfft(rng.standard_normal(n))
    centres = np.log2([hz for hz, _ in BANDS])
    ir = np.zeros(n)
    for i, (_, ring) in enumerate(BANDS):
        share = np.interp(freqs, centres, np.eye(len(BANDS))[i])
        ir += np.fft.irfft(noise * share, n) * 10 ** (-3 * t / (DECAY * ring))
    ir = eq(ir * (1 - np.exp(-t / swell)), [(60, -30), (150, -8), (300, 0), (2500, 0), (5000, -8), (12000, -24)])
    ir[: int(DELAY * RATE)] = 0
    return ir / np.sqrt((ir**2).sum())


def octave(a):
    """What is below 3 kHz, an octave higher: each partial's phase doubled, blurred, for the reverb only."""
    size, hop = 2048, 512
    window = np.hanning(size)
    out = np.zeros(len(a) + size)
    for i in range(0, len(a) - size, hop):
        x = np.fft.rfft(a[i : i + size] * window)[: size // 8]
        up = np.zeros(size // 2 + 1, complex)
        up[: 2 * len(x) : 2] = x**2 / (np.abs(x) + 1e-9)
        out[i : i + size] += np.fft.irfft(up, size) * window
    return out[: len(a)]


def space(a, rng):
    """Her voice as it is, and a vast reverb behind it, left to die after the last word."""
    size = len(a) + int((DELAY + 1.3 * DECAY) * RATE)
    send = lambda x, ir: np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)
    rms = lambda x: np.sqrt((x**2).mean())
    ring = send(a, expanse(rng, SWELL))
    above = send(octave(a), expanse(rng, SHIMMER_SWELL))
    ring += above * 10 ** (SHIMMER / 20) * rms(ring) / rms(above)
    voice = loudness(a)
    ring *= 10 ** ((voice + WET - loudness(ring[: len(a)])) / 20)
    # Its level over 50 ms, against the voice's.
    step = RATE // 20
    levels = np.array([rms(ring[i : i + step]) for i in range(0, size - step, step)])
    end = (np.where(levels > rms(a) * 10 ** (FLOOR / 20))[0][-1] + 1) * step
    out = (np.pad(a, (0, size - len(a))) + ring)[: max(end, len(a))]
    fade = int(FADE * RATE)
    out[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    return out


def unhissed(a, phonemes):
    """Without the hiss Kokoro may add after a last vowel, nasal or l, heard as an s that is not written
    ("the Krigare howls", 2026-12-28): cut where the voice ends. The readings made before keep theirs."""
    if re.sub(r"[^\w]|[ˈˌː]", "", phonemes)[-1] not in "AIOQWYaiuæɑɐɒɔəɛɜɪʊʌɹlmnŋ":
        return a
    hop = RATE // 100
    power = np.abs(np.fft.rfft(a[: len(a) // hop * hop].reshape(-1, hop) * np.hanning(hop))) ** 2
    split = 3500 * hop // RATE
    low, high = power[:, :split].sum(1), power[:, split:].sum(1)
    voiced = np.where((low > high) & (low > 0.01 * low.max()))[0][-1] + 1
    if high[voiced:].sum() < 0.05 * low.max():
        return a
    a = a[: voiced * hop].copy()
    a[-2 * hop :] *= np.linspace(1, 0, 2 * hop)
    return np.pad(a, (0, int(TAIL * RATE)))


def say(kokoro, phonemes, voice=VOICE, speed=SPEED, head=HEAD):
    unknown = [c for c in phonemes if c not in kokoro.tokenizer.vocab]
    assert not unknown, f"not in Kokoro's alphabet: {unknown}"
    a, sr = kokoro.create(phonemes, voice=voice, speed=speed, lang="en-gb", is_phonemes=True, trim=False)
    assert sr == RATE
    loud = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
    a = unhissed(a[max(loud[0] - int(head * RATE), 0) : loud[-1] + int(TAIL * RATE)].copy(), phonemes)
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
    phrase with its own pace is the advisor's, the others the narrator's, in her space: its tail
    comes after the last cue."""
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
    if not pace:
        a = space(a.astype(float), np.random.default_rng(SEED))
    a *= 10 ** ((LOUDNESS - loudness(a)) / 20)
    if pace and np.abs(a).max() > 0.85:
        a = level(a, 0.8)
    assert np.abs(a).max() < 0.95, "clips"
    return a, cues


def read_night(kokoro, v, paragraphs):
    """The advisor's reading of a night take (scripts/night.py), and its cues, as read()'s."""
    [phrases] = paragraphs
    rng, r = np.random.default_rng(SEED), v["deep"]
    parts, cues, t, chars = [], [], 0, 0
    for text, phonemes, pace, rest, whispered in phrases:
        chars += len(text) + (1 if cues else 0)
        # A soft first h or p kept: the hushed phrases start under say()'s threshold.
        a = deepen(say(kokoro, phonemes, advisor(kokoro), pace * ADVISOR_TEMPO / r, night.HEAD).astype(float), r)
        a = hush(a, v["hush"]) + whispered * whisper(a, rng)
        cues.append((chars, round(t / RATE + night.HEAD / r, 2), round((t + len(a)) / RATE - TAIL / r, 2)))
        parts += [a, np.zeros(int(RATE * rest))]
        t += len(a) + len(parts[-1])
    a = level(np.concatenate(parts), 0.8) * 10 ** (-v["soft"] / 20)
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
    take = night.picked("hyoko") if args.kind == "briefings" else None
    if take:
        lines = lines | {"assassination": take["words"]}
        check(lines, written())
    reading = lambda line: read_night(kokoro, take, line) if take and line is take["words"] else read(kokoro, line)
    record("narrator.py", args.kind, lines, reading, args.copies, args.only)
