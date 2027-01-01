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
untouchable) and fights. A bar a phase, **HUNT** 440 then **RAGE** 410 (320 and 300 at first); 4 to 5 minutes, clock 480 s.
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
- His skin is muscles melted into one surface (`data/body.ts`, `field.ts`); the plates are fitted by
  meeting it (`wrap.ts`). A triangle on one bone is kept on the GPU, one across a bend is posed each frame (`skin.ts`).
- His armour (the user, 2027-01-01: "more technological, armour in metal", "no horns on the helmet") is bevelled dark steel
  worn bright at its edges, with red lamps sunk in it: numbers in `data/wear.ts`, `steel()` and `lamp()` in `wrap.ts`, pieces
  in `plates.ts`. The trunk's plates are fitted over `hull.ts`, his breast and back filled out. A lame hangs between two
  bones (`skin.ts` `Hold`), so the belly, the shoulders and the belt's plates bend. `pack.ts` is the power unit on his
  back; two skulls are left (`trophies.ts`). `Steel.work` cuts seams, studs, vents and scars into a plate (`WORK` in
  `data/wear.ts`, `marks.ts`): by the edges, the middles left calm, the finest drawn close only.
- His helmet (the user, 2027-01-01: "strengthen the impression of a metal skull, improve the white teeth") is a skull forged of
  steel, never horned: `mask.ts`, numbers in `data/mask.ts`. Bones stand out of a calm cranium and are worn light; the sockets,
  the nose, the cheeks' hollows are near black, painted by the same distances that cut them; the steel turns from polished to
  matt across a few cells, or the line between the two shows their steps. Its rim, where the executions' hands hold his
  dreadlocks, stays where it is.
- Teeth are whole rows round the jaws' arc (`teeth.ts`, `data/teeth.ts`), ivory, matt, never glowing: the mask's, rooted in dark
  steel, and his own in RAGE. The face under the mask is otherwise the Krigare's without the crown's spikes. The dreadlocks on his left are swept behind his shoulder,
  off the axe he carries there (`clear.test.ts`: 2 cm at least on the knee and stunned).
- His axe is a `Pole` of the Dictator's guards' forge (`guards/forge.ts`, numbers in `data/axe.ts`), edge towards -z.
  Its energy and his claws' are blended by the guards' laser pass: `light.ts` keeps where they are this frame, `blades.ts`
  draws them, and the den's chunk brings it (`Decor.lasers`). On another map they have no red blade. Broken, the axe is dark.
- `jarlKit.steps()` builds every piece, to run behind the loading screen: it takes 0.8 s in all.
  A fight shows his three levels of detail within seconds, and one piece alone takes up to 0.15 s: none waits for the match.
  `jarlKit.axe(lod)` is the axe round the middle it spins about, `jarlKit.mask(lod)` the mask that breaks off.
- Cameras: `npm run shots -- --target jarl --cams axeq,bareq,rageq --pixel`; his head close: `helmfront,helmq,helmside,helmtop,helmbust`,
  the same as `bald…` without the mask, `helm6`, `bald6` and `helm14` at the near and far levels.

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
- **Howl**: every 20 s at least, told 0.8 s: whoever is within 6 m and sees him is slowed for 2 s; no damage. No rest follows it: it opens his string, on reds still slowed. A
  wall between them saves.

## His acts in motion

`src/client/jarl/acts/`: a scene for each act, posed on his own bones from the act and its ticks left, which
`tellJarl()` takes from each snapshot (`play/net.ts`).

- `scenes.ts` lists them: `fight.ts` (guard, roar, rest), `hunt.ts`, `rage.ts`, `beaten.ts` (knee, stun, execution,
  rise, death); their stances in `*-stances.ts`, their times in `data.ts`. `gait.ts` walks him at the host's speed.
- `body.ts` poses a stance: feet kept on the floor, shoulders, elbows and wrists within a man's range, fists on the haft.
- `follow.ts` lets the arms go on as they went from one act into the next: a solver's flip never shows. `Stance.grip`
  slides his right fist down the haft (its third number), so that the sweep reaches 3.5 m and more.
- `data/pace.ts` has his stride, the times the haft and the mask break, which his sounds read too, and `RELEASED`, where
  his hand and the axe are on the tick it leaves.
- `deed.ts` runs it, from one act into the next; `held.ts` is the red in his fist, on `holderOf(id)`; `shed.ts` the
  broken axe and the mask that fly off him.
- The axe in flight is `src/client/jarl/flight.ts`; what marks the floor is not drawn here (next section).
- The red he holds sees his face, the fist and the forearm: `play/held/` (the eye at the end of the arm, a slow sway, the
  look eased into a cone round him), `body/clutch.ts` (his own hands on the wrist). Camera `heldeyes`.
- Moves `jarl*` of `pose-report`, `motion-report` and the shots (`pose/report/jarl.ts`), cameras `fight*`.

## What flies and what marks the floor (lot 5, 2026-12-25)

In the den's chunk, `src/client/boss/jarl/`, brought as the Dictator's storm is (`Decor.storm`); no shader of its own.

- **The axe** (`src/client/jarl/flight.ts`, numbers in `data/flight.ts`): it leaves his fist where his arm has it, read
  from his bones as drawn, runs on between the snapshots, and ends its spin as his hand holds it. His model holds none
  meanwhile: in his hand or in the air at every frame, never both (`flight.test.ts`). Behind it a short trail,
  thinned near the eye (`TRAIL.near`), under it
  a red spot on the sand, before it the dashes of the way left (`lane.ts`), which his wind-up already lays out.
- **The mark** (`mark.ts`): a disc of `LEAP_R` that fills till he lands, fangs on its rim; then flat puffs of sand and a
  short wave. It lands once, as his drawn feet touch down, and never when his act was broken off (`track.ts`).
  The den draws no base pad (`play/ctf.ts`): a red disc there is always a warning.
- **The howl**: rings out to `HOWL.r`; who it slowed has the edges of his screen closed in, dull (`hud/boss/view.ts`).
- **The feed** (`streak.ts`): a red streak to his chest from each red the cut wounded.
- **The rise** uses the storm's wave (`boss/storm/wave.ts`, its `Look`) in his colours.
- Everything lies on the den's relief, read once as a shape is told (`patch.ts`).
- Cameras: `npm run shots -- --target jarl-raid --pixel`; films `--cams throwfilm --frames 112 --fps 25 --warmup 1` and
  `leapfilm` (75 frames).

## Settled in lot 1 (2026-12-25)

- **Killing shots**: what kills any man outright (a full-drawn arrow, a harpoon) takes 8 from him
  (`BRUNT`), a proposal of this lot. Unlimited, such a hit was read as a fall: it took nothing and put him back at
  his place, and it left his count of half points broken, so that later gun and blade hits took nothing.
- **A sweep or a grab** that catches no one is followed by REST 2 s and 10 posture, also proposals of this lot.
- He walks at 5.4 m/s (`JARL_PACE`).
- **The arena** is his den (below): `JARL_LAIRS` and `mapOf(key, mode, seed, 'jarl')`.
- Numbers: `src/shared/boss/jarl/data.ts`. Acts: `src/shared/room/boss/jarl/`. The grip, shared by the host and
  the prediction: `src/shared/boss/jarl/grasp.ts`. Bots: `src/shared/bot/boss/jarl.ts`. Bench: docs/BOTS.md.

## The den (lot 3, 2026-12-25)

Blue's camp on Landfall's beach, fenced in: `src/shared/den/` (`data.ts` the numbers, `level.ts` the map, `DENS` in
`maps.ts`), drawn by `src/client/den/`, a chunk his fight alone loads. The plain map's boxes and pieces whose middle is
in `CLEARED` go, the den's come after them; the plain map, the landing and the generated ones are untouched.

- **Why there**: level sand 42 m across, the Krigare's own camp, the sea on one side, the volcano on the other, the
  wreck behind red. The forest's glade is 34 m with the bunker's hatch in its middle, dark, with no view; the wreck's
  foot has the furrow's banks and debris that hold a body.
- **Floor**: x 40 to 82, z 15 to 57. Red's four spawns by the south gate, him 27.5 m in front, the way between clear.
- **Fence**: walls north, east and south, granite across the four corners (no square corner), a low barrier
  on the sea's side so that the sea is seen. All `sheer` and `slick`: nobody goes over, holds on, or hooks one.
- **Six covers**, 8 m or more off the middle, one within 13 m of anywhere: two pylons, two boulders, two pieces of the
  wreck made bulwarks. `sheer` too: from the top of one a red would be out of his reach.
- **Look** (the user, 2027-01-01: "more technological", as his armour is; before, a palisade of logs, carved totems, skulls,
  hides and a bonfire, in the same boxes): dark bevelled steel worn pale at its edges, thin red lamps sunk in it.
  - The wall (`fence.ts`): bays of armour plates between spear-headed posts, five kinds by turns (ribbed, lapped, slatted,
    beaten in and burnt, painted with claw marks); five bays are niches with a generator, axes or crates (`stores.ts`),
    behind the wall's face, where nobody walks. Its plating (`data.ts` `WALL.light`) stays paler than the Jarl's steel:
    he stands out against it from the gate and in his cinematic.
  - The sea's barrier: segments of steel, three beams of red energy across each gap.
  - Behind him a reactor (`reactor.ts`): a basin of plates, six claws over a white-hot core, the brightest thing there.
  - The gate (`gate.ts`): a portal, its doors shut, a bowl of fire either side. Over it, and on both faces of the pylons
    (`pylon.ts`), a war mask: a steel skull with red eyes and pale teeth, never a horn (`mask.ts`, its own numbers
    `SKULL`, on `jarl/field.ts`'s net).
  - The duel's ring: steel segments flush in the sand, a broken thread of dim light in one of two: a red disc on the
    ground always means an attack on its way, so never brighter.
  - Kept: the Krigare's banners (always theirs, whoever holds the match's other base), the horned helm on its rock, two
    skulls, mounted on steel. The plates come from one kit (`steel.ts`). Flat repeated pieces, so no Blender blockout.
- **Checks**: `src/shared/den/den.test.ts` (closed to four classes, covers, ways run by the real physics and by bots),
  the count of vertices `landfall:boss:jarl`, `npm run shots -- --target jarl-den --pixel`.

## Conquest (lot 7, 2026-12-25)

- `capitalMode()` gives `'boss'` for the attack while the Krigare hold the cove; `landsAt()` keeps the landing for its
  defence and keeps the offensive off it. Another faction or nobody holding it: an ordinary attack from the pools.
- A save with the landing pending as that attack loads as the Jarl (`store.ts`).
- His stars: the win, under half his clock (240 s), two falls at most. His XP is a won match's, with no new rule.
- He is never the player's nemesis. The Terran and the Hyoko advisors read their words about him
  (`jarl-terran`, `jarl-hyoko`); the Krigare never attack their own capital: no line of theirs.
- Dev URLs: `?conquest=jarl` (the briefing, `&faction=hyoko`), `?conquest=jarl&fight=1` (the fight, nothing saved).

## Heard

In a lazy chunk of his own (`src/client/sfx/boss/jarl-fight.ts`), loaded on the fight's first snapshot by the same
`cue.ts` as the Dictator's. No line, no crowd.

- **Music** (`jarl/songs.ts`): a war horn's call (a fifth, then the tritone) over tuned toms and bones, 8-bit. HUNT
  stalks at 94.5 bpm; RAGE runs at twice that, three half steps up, through a one-bar fill.
- **Shared with the Dictator** (`blows/common.ts`, `blows/hearing.ts`): the knee, the empty bar's toll, the shock wave,
  the two notes of the player he hunts, and a tell cut short by his knee or his stun.
- **His acts** (`jarl/fight.ts`, sounds in `jarl/data.ts`), once each, where he stands. The tells are each another kind
  of sound: steel dragged and spitting (sweep, higher coming back), four beats of air faster and faster (throw), a stamp and a
  growl (leap), the joints of his gauntlet then a breath (hand), a current drawn up three blades, higher each cut (flurry), a
  snarl (pounce), a moan that climbs (howl).
- **Red energy** (the user, 2027-01-01: "his axe in red laser like the Dictator's guards"): `jarl/arcs.ts` lays the currents of
  the guards' halberd (`sfx/halberd/data.ts`, `current.ts`) over his voices, slower for the axe, quicker for the claws; no copy of
  them. Nothing of his rings long, and nothing hums while he only stands.
- **The axe** is a loop where it flies, a beat of air and arc each half turn, higher on its way back. A short clang and the arc on
  the stone when it turns short of its range; a gauntlet shut on steel when it comes back to his hand; the burn of it in whoever
  it wounds (`JARL_HIT`: his life drops as the axe goes by). Broken in the RISE, its energy runs down, catches twice and goes out.
- **The cinematic** (`jarl/film.data.ts`, `jarl/film.ts`), by its own beats (`boss/intro/beats.ts`), on the page's clock of it
  (`boss/intro/ear.ts`), heard from its camera: the great fire, a loop; his breath in the mask, held as he hears them; his plates
  as he looks, turns, winds and throws; his five treads; the axe's current, which swells as it comes to hand and dies at once; his
  bark at 7.95 and the four answers of his guards. No music but one bar (`HUNT_IN`), its fifth struck as his arm is out, into the
  hunt on its bar line (`player.ts` `lead()`).
  - A skip stops all of it, the sting too, and the hunt starts. His bark then comes with the gesture his model gives in the watch
    (`BEATS.alone`), unless it was heard: never twice.
  - Levels (A-weighted, the loudest 93 ms, at the camera): the fire about -42 dB, his breath -42 to -30, the treads -34 to -32, the
    bark -24, his men -31 to -35; the hunt after it -42. The bark is as loud as his tells.
- **His steps**, steel on sand, follow his model's stride (`STRIDES`, to keep with `GAIT.strides`); `foley.ts` leaves them to him. The
  axe and the mask break in the RISE at his model's moments (`SNAP`, `RIP`).

## The start and the end (2026-12-25)

- **He waits for a first person in play** (`awaits()`, `src/shared/room/boss.ts`): the room stands still, clock and bots too, until
  a person's first input, which a page sends once its scene runs; 15 s at most (`WAIT_MOST`). Then the cinematic. So for
  every boss who starts in his arena, not for the Dictator on his throne.
- **The cinematic** (`ACT.INTRO`, the user, 2027-01-01): 9 s (`INTRO`, `src/shared/boss/wave.ts`), once a match. The host owns
  its time, as the caves' scenes (`src/shared/room/boss/intro.ts`): the room stands still, nobody moves, shoots or is hurt, the
  clock holds, the predictor moves nobody (`filmed()`). A fresh key of any person ends it after half a second (`SKIP_AFTER`).
  On the page (`src/client/boss/intro/`, in his chunk): black bars, no HUD, the look held and given back, a camera on the keyed
  track of `data.ts` (three shots), no outline on a foe (`Effects.plain`); `now()` is its time in seconds. Shots:
  `npm run shots -- --target jarl-intro`, one camera a run; `watchnear` is his watch.
  - Its beats, seconds (`boss/intro/beats.ts`; the acting, the camera and the sounds read them): his back before the great fire, axe
    on his shoulder; 1.35 he hears them, his breath held; 1.7 to 2.2 a look over his left shoulder; 2.55 to 4.85 he comes round,
    his feet down at 3.05, 3.5, 3.95, 4.42, 4.82; 4.0 to 5.05 the axe comes down into both hands; 5.15 to 6.6 he looks red over;
    6.95 he winds his left arm; 7.95 he throws it out, full at 8.13; cuts at 3.3 and 6.55.
  - `jarl/acts/command.ts` plays it, his order and his watch. The order has one clock (`Moment.order`) over the acts: begun in the
    cinematic it ends in the watch; skipped before it, it is given at once in the watch, the picture being cut; met later, never.
  - His guards look at red, at their chief as he turns to them, at red at the order, each a little late (`jarl/guards.ts`).
  - In `ACT.WATCH` he changes his hold of the axe every 11 s or so, his weight and his heels with it, and follows one fighter,
    then another (`boss/gaze.ts`, which the other two bosses use too).
- **Then his guards** (the user, 2027-01-01: "the boss sends his guards"). The same wave for the three capital bosses
  (`src/shared/boss/wave.ts`, `src/shared/room/boss/guards.ts`), on the Dictator's waves' own counters:
  - Four bots of his faction's class (Hunters; the Dreadnought's marines; Kazehime's ninjas) beside him (`GUARDS_AT` of each
    arena), from the first tick. They hit for 0.15 of their class's damage and have 1.4 times the health of the Dictator's guards
    (28, a ninja 22 when the first person is one).
  - `ACT.ORDER`, 1.5 s, he sends them: they set off 0.6 s into it. The Jarl has none, the cinematic is his order: they set off
    as it ends or is skipped. Then `ACT.WATCH`: he stands at his place, out of reach, no bot's target. Both act ids are on the
    wire.
  - The last one down, they leave the room and his opening act comes (ROAR, WAKE, SUMMON), then his first phase, as before.
    Red's health is given back to whoever stands then (`refresh()`): he meets the boss whole.
  - The fight's clock holds from the first tick to the opening act, 180 s at most (`HELD_MOST`), so the time limit and the star
    for half the clock mean what they did.
  - Bench, 6 fights, before and after: the guards are down at 39, 37 and 26 s (the Jarl's with the 9 s of the cinematic); wins
    6/6 to 6/6, 6/6 to 5/6 and 6/6 to 6/6; mean end 295 to 320 s, 299 to 325 s, 321 to 348 s; red's downs 5.7 to 6.3, 11.2 to
    9.3, 8.2 to 8.7. The lost fight is the least skilled bots', whose fight runs near the 480 s of the clock without the guards
    too: 431 s on average over 8 such fights of the Dreadnought's with them, 433 s without, 480 s reached in 2 and in 1.
- **His death is seen** for 3 s, the clock still, before the end screen (`Boss.farewell`; the Dictator's is 0).

## Telling the player

The bar shows two segments and the name "THE JARL". Before the fight: "HE SENDS HIS GUARD · BEAT THEM". One line by act, as the Dictator's: "THE AXE IS
OUT · STRIKE", "HE HOLDS <name> · FREE THEM", "OUT OF BREATH · STRIKE", and so on.

## Lots

1. Rules, wire, bots, HUD (`builder`). 2. Model and axe (`sculptor`). 3. Arena (`level-designer`). 4. Poses
   (`animator`). 5. Axe in flight, marks (`render-engineer`). 6. Sounds, music (`sound-designer`). 7. Conquest wiring and briefing
   (`builder`). Then a real match watched, the bots' bench, the monkey on Landfall, the user's play, the PR.
