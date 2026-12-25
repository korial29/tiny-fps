# The Jarl: the boss of the Krigare capital (the user, 2026-12-25)

The user: "instead of a normal match for the taking of the capital, have a boss in 2 phases", the
phases left to the main session: Terran a dreadnought (a big robot), Krigare "a very tall and
murderous chief", ninja their goddess of the wind, summoned. The user agreed to the three designs, to
the Jarl first, to the order Jarl, Dreadnought, goddess (one PR each, played by the user before the
next), and to the two choices below. Every number here is the main session's proposal, tuned by
bot matches then by the user's play.

- **The attack on Driftwood Cove is this fight**, in place of the landing (`capitalMode()`). The landing
  stays for the defence of that capital (`landFirst`) and outside the conquest. The gold champion
  (`Rules.champion`) goes from this attack. The other two capitals do not change in this PR.
- **The place** is a closed part of Landfall, not a new arena: the capital keeps its identity.

## One kind of boss among several

The fight is `mode: 'boss'` with `Rules.boss`, `'dictator'` (absent: him) or `'jarl'`; two more will
come. What the Dictator's fight already does is shared, not copied: the bars, the posture and the
knee, BROKEN and the glory kill that executes, RISE and its shock wave, `SPARE`, the hunt and its
mark, the HUD's bar, red's bots. What differs (phases, bars, acts, arms, places, body) is data and
handlers by kind. The Dictator's fight must not change: its tests pass untouched, but for imports.

## The shape

Red is the player and three bots; no guards, no throne. The Jarl stands in the arena, roars (2 s,
untouchable) and fights. A bar a phase, **HUNT** 320 then **RAGE** 300; 4 to 5 minutes, clock 480 s.
Empty, a bar leaves him BROKEN (7 s, 12 s on the last), executed or not as the Dictator is:
executed before the last bar, the next starts at 85 %; the last execution is the win, the person's alone.

He is 2.6 m tall: his hit body is 0.58 m round and 2.6 m high (`girthOf()`, `tallOf()`,
`src/shared/survival/crawler/body.ts`), his head's volume at his head; his body against walls stays a
man's, so the arena leaves him room. He walks slower than a sprint, never falls into water or out of the arena.

Rules kept from the Dictator's: no blow takes a full-health marine or ninja down, no two land within 0.6 s,
every attack is told 0.6 s ahead at least, every string ends with a rest, a hunt lasts 6 s at most
and never twice running on the person while another red is up.

## His model

`src/client/jarl/`, a chunk of its own (`kit.ts` `loadJarl()`, which a match against him loads behind its loading screen, `play/entry.ts`), drawn by
`soldier/draw.ts` in place of the runner that `setJarl(id, look)` names (`state.ts`). `LOOKS` has the three states:
the mask on and the axe in hand, the mask on and bare hands, no mask and two claws.

- His bones (`data/rest.ts`) are longer than a man's and take the runner's turns, so a pose of the game moves him.
- His skin is muscles melted into one surface (`data/body.ts`, `field.ts`); plates, straps and fur are fitted by
  meeting it (`wrap.ts`). A triangle on one bone is kept on the GPU, one across a bend is posed each frame (`skin.ts`).
- `jarlKit.steps()` builds every piece, to run behind the loading screen: it takes over a second in all.
  `jarlKit.axe(lod)` is the axe round the middle it spins about, `jarlKit.mask(lod)` the mask that breaks off.
- Cameras: `npm run shots -- --target jarl --cams axeq,bareq,rageq --pixel`.

## HUNT: the great axe

- **Sweep**: a wide arc, 3.6 m, 3 health, told 0.7 s; ducked by distance or by going behind him.
- **Throw**: from 8 to 22 m, told 0.8 s: the axe flies straight at 16 m/s to 22 m, then comes back to his
  hand, 3 health each way; walls stop it and send it back. While it is out he is bare-handed: he
  neither sweeps nor grabs with it, and takes 1.25 times the damage.
- **Leap**: from 7 to 15 m, told 0.8 s with a mark on the floor where he lands (fixed at the start), radius
  2.5 m, 3 health and a stumble; missed, REST 2 s.
- **Grab**: within 2.2 m, told 0.7 s with an open hand, dodged by a dash or a step back; he lifts the
  red 2.5 s, 1 health each 0.6 s, never the last one. 20 damage from the others frees him at once and puts the Jarl
  on his knee; else he throws him 8 m, into no water nor void. Never the same red twice running, 12 s
  at least between two. Alone, the player is freed after 1.2 s.

Under half the bar: a sweep may chain a second, the other way.

## RAGE: two claws

The axe breaks and his mask with it, in the RISE.

- **Flurry**: four cuts moving forward, 2 health each, 0.6 s apart, each told by the arm that goes up.
  Every cut dodged, he is out of breath: REST 3 s and 12 posture. A cut that lands gives him 6 of his
  bar back, 30 at most for the whole phase, shown on the bar.
- **Pounce**: the leap, quicker (told 0.6 s), two in a row under half the bar.
- **Howl**: every 20 s at least, told 0.8 s: whoever is within 6 m and sees him is slowed for 2 s; no damage. A
  wall between them saves.

## His acts in motion

`src/client/jarl/acts/`: a scene for each act, posed on his own bones from the act and its ticks left, which
`tellJarl()` takes from each snapshot (`play/net.ts`).

- `scenes.ts` lists them: `fight.ts` (guard, roar, rest), `hunt.ts`, `rage.ts`, `beaten.ts` (knee, stun, execution,
  rise, death); their stances in `*-stances.ts`, their times in `data.ts`. `gait.ts` walks him at the host's speed.
- `body.ts` poses a stance: feet kept on the floor, shoulders, elbows and wrists within a man's range, fists on the haft.
- `deed.ts` runs it, from one act into the next; `held.ts` is the red in his fist, on `holderOf(id)`; `shed.ts` the
  broken axe and the mask that fly off him.
- The axe in flight and the mark on the floor are not drawn here: `JarlState.axe` and `mark`, with `jarlKit.axe(lod)`.
- Moves `jarl*` of `pose-report`, `motion-report` and the shots (`pose/report/jarl.ts`), cameras `fight*`.

## Telling the player

The bar shows two segments and the name "THE JARL". One line by act, as the Dictator's: "THE AXE IS
OUT · STRIKE", "HE HOLDS <name> · FREE THEM", "OUT OF BREATH · STRIKE", and so on.

## Lots

1. Rules, wire, bots, HUD (`builder`). 2. Model and axe (`sculptor`). 3. Arena (`level-designer`). 4. Poses
   (`animator`). 5. Axe in flight, marks (`render-engineer`). 6. Sounds, music (`sound-designer`). 7. Conquest wiring and briefing
   (`builder`). Then a real match watched, the bots' bench, the monkey on Landfall, the user's play, the PR.
