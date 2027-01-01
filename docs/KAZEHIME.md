# Kazehime: the boss of the Hyōkō capital (the user, 2026-12-25)

The user asked for "their goddess of the wind, summoned" in two phases, agreed to the design below, and left the first
draft to the main session. The numbers are proposals. What every capital's boss shares is in [JARL.md](JARL.md) and
[BOSS.md](BOSS.md).

- **The attack on Ash Chapel is this fight** (`Rules.boss: 'kazehime'`), in place of capture the flag and its gold
  champion. The defence of that capital does not change.
  A save made with that capture the flag pending loads as the fight; a win makes the Hyōkō surrender.
  The briefing's words are `BOSS_BRIEFS` and `KAZEHIME_ADVICE` (`demo/conquest/story.ts`), read by the
  Terran's and the Krigare's advisors, each in his own voice (`scripts/advisors.py`).
  See it: `demo/?conquest=kazehime&fight=1` (the Terran; `&faction=krigare`).
- **The place** is a closed part of Seraphfall, its ruined nave, open to the sky, with an edge over the void on some sides.

## The body

A goddess 3 m tall, floating, never walking: a calm porcelain face, long hair and long torn sleeves carried by the wind, a
great circle of paper charms and wind turning behind her, a war fan in each hand. Dressed, dignified, frightening; original. Her hit
body is 0.55 m round and 3 m high.

## SUMMONING, 300

She hangs 4 m over the altar, half transparent, untouchable while a shrine stands.

- **Three shrines** stand round the nave, each held by a ninja priest (a bot, rank of the player). A priest down, his shrine can be
  broken (30 damage). The last one broken, she falls to the floor, whole and touchable, for 9 s; then the shrines and the priests
  come back, at most twice: after that she stays touchable, so that the phase always ends.
- **Wind blades**: crescents, slow (9 m/s) and wide, thrown in threes, flat (jump) or upright (side-step), told 0.7 s; 2 health.
- **Gust**: told 1 s by the leaves and her fans: everybody is pushed one way for 1.5 s; behind a cover, nobody is. It never
  carries over the edge a red who runs against it.

## EYE OF THE CYCLONE, 380

The storm closes in: outside a safe circle, 9 m then 7 m under half her bar, a red loses 1 health a second. The circle glides at
2 m/s, drawn on the floor, and never leaves solid ground. She flies 5 m up; the guns reach her throughout.

- **Updrafts**: two columns of wind in the circle carry whoever enters 5 m up, slowly down after: blades and claws reach her there. A hit
  from the air counts 1.5 times and fills her posture; full, she falls and KNEELs 3 s.
- **Feathers**: a fan of five blades at two reds in turn; **the wheel**: a ring of blades with three doors.
- **Dive**: told 0.9 s by a mark, she crosses the circle at 14 m/s, 3 health; missed, she stays low 2 s, spent.

A fall into the void costs what it does today in this mode; she is never carried there.

## Before the fight (the user, 2027-01-01)

She sends four ninjas first (`ORDER`, then `WATCH`, out of reach), then summons: the three capital bosses' wave, in
[JARL.md](JARL.md#the-start-and-the-end-2026-12-25). Her priests and shrines come with the summoning, as before; the ninjas are
none of them. Bar: "SHE SENDS HER GUARD · BEAT THEM".

In motion (`src/client/kaze/acts/command.ts`): one sweep of her right arm from her other shoulder, its fan opening as it goes; then
her dance, her face on the fight. Moves `kazeorder`, `kazewatch`.

## Telling the player

Bar of two segments, "KAZEHIME". A line by act: "BREAK THE SHRINES · 2 LEFT", "SHE HAS FALLEN · STRIKE", "STAY IN THE EYE",
"RIDE THE WIND TO HER".

Prediction: the gust, the storm and the updrafts move the player, so they are pure functions of the snapshot's state,
run alike by the room and the predictor.

## Settled with the rules (2026-12-25)

Where this section and the proposals above differ, this one is what is played. The numbers are in `src/shared/boss/kaze/data.ts`
and `BARS`, tuned by [bot matches](BOTS.md) for 4 to 5 minutes and 3 to 5 downs a phase.

- **Bars 230 and 320**, for 300 and 380: bots won one fight in six with the first figures.
- **A shrine is a body of the room**, 0.6 m round and 2.2 m high, that never moves: every weapon, blade and claw hurts it by its own
  rules, with no case of its own. 24 health, none lost while its priest is up; an arrow or a harpoon that kills any man takes 8.
- **Three raises in all**: the first and two more. The third time she gets up she circles the altar, 0.4 m up, touchable by all.
- **When a blade or a claw reaches her**: fallen (9 s, damage as on a knee), after her last shrines, on her knee, spent, and from an
  updraft. The guns reach her in the eye throughout.
- **A hit from the air** counts twice, not 1.5 times: a blade gets there for a few seconds only. It fills three times the
  posture, and in the eye nothing else fills it, so that the ride is what brings her down.
- **Blades run on the floor.** They come down from her hands over the first 3 m: who stands right under her is safe. A cover
  stops them. A feather takes 1 health, not 2: five of them are the hardest to leave.
- **The gust** is 4.5 m/s, under a run (6), the same everywhere, toward the red she marks; a box within 4 m upwind shelters. It moves
  nobody through a box nor off the floor of the arena. None in the eye, where it would carry reds into the storm.
- **The eye** closes from 30 m at 4 m/s, rests 9 s, glides. **The updrafts stand still**, told 1 s as it comes to rest, 3.2 m
  either side of its middle, 7.5 s: a fixed column is easier to read, and exact in the prediction. The storm stuns nobody and
  leaves 5 s to a red who has just come back.
- **One attack at a time**, a pause after each (2.4 s, then 2 s), another red each time. Her dive's lane is fixed as it is told; a cover
  ends it. 0.6 s at least between two blows on one red.
- **Her end**: 3 s of farewell. The fight waits for the first input of a person, as the others'.

| Act                         | Tell                    | Dodge                                   | Damage                         |
| --------------------------- | ----------------------- | --------------------------------------- | ------------------------------ |
| CRESCENTS, 3                | 0.7 s each              | flat: jump; upright: side-step; a cover | 2                              |
| GUST                        | 1 s                     | a cover, or run against it              | none, pushes 4.5 m/s for 1.5 s |
| FEATHERS, 2 fans of 5       | 0.7 s each              | stand between two; a cover              | 1                              |
| WHEEL, 2 under half her bar | 1 s                     | one of its three doors; a cover         | 2                              |
| DIVE                        | 0.9 s                   | leave the lane (1.1 m each side)        | 3, a stumble of 0.5 s          |
| The storm                   | the circle on the floor | stay in it                              | 1 a second                     |

### What the arena, the model and the animator hold to

- **Arena.** `src/shared/altar/` ("The nave" below). It keeps one flat floor at one height under the whole fight (the blades run at
  `Lair.arena`'s height), `Lair.bounds`, three places in `Lair.shrines`, covers over 2.2 m, room for a circle of 9 m to glide, nothing over
  the fight below 7 m, and red's racks near its spawns: who comes back crosses the storm.
- **Model.** Her feet are at the body's place, her hands 1.6 m over them, her hit body 0.55 by 3 m. A player with `shrine` set is
  drawn as a shrine, not as a soldier.
- **Animator.** Each act's ticks left are in `BossState.t`; the blades, the gust, the eye, the updrafts and the lane carry their own
  exact clocks in `BossState.kaze`. Draw the blades with `reachOf`, `waysOf` and `footOf` (`boss/kaze/gales.ts`), the rule's own.

## Heard (2026-12-26)

In a lazy chunk of its own (`src/client/sfx/boss/kaze-fight.ts`), loaded by `sfx/boss/cue.ts` on the fight's first snapshot, its
sounds then its music rendered behind the loading bar. Air, small bells, wood and skin. She has a breath and a sung tone, synthesised
(`scream()`), never a word.

- **Music** (`kaze/songs.ts`), 8-bit, in a Japanese scale on B with two half steps (B C E F sharp G): a flute, plucked strings, temple bells, one
  low drum. SUMMONING at 73.5 bpm, a rite with silences in it; the eye at 165.375, the same theme torn, then whole for four bars as the wind drops.
- **Her order** to her guards (`KAZE_ORDER`, 2027-01-01): a breath of wind let go as her fan sweeps, one far charm after it.
- **Her blades** (`kaze/fight.ts`, sounds in `kaze/data.ts`), each at its tell and its throw, from her hands: a flat one is a low drum and a
  sweep that sinks (jump), an upright one two clacks of wood and a thin ring that climbs (sidestep), the feathers a fan that opens rib by rib, the
  wheel a gong that spins up. The gust is leaves, then a wind that rises, 6 m from the ear on the side it comes from. Her dive is a hawk's cry.
- **The shrines**: a bell let free as a priest falls (it may be broken), a note a blow, the same note let ring as it breaks; the note goes up
  with each one broken (first, fourth, fifth), so the ear counts what is left. Her fall, then twice three bells that climb: strike.
- **The storm**, a loop: a breath in the middle of the eye, over 20 dB under every tell, louder at the edge, a roar outside (`stormAt()`).
- **The updrafts**: a flute that climbs at the foot of each, a fourth apart, as they are told; the last note held as they lift.
- **A hit on her** knocks from the floor, rings from the air. No snapshot says by whose hand: in the eye, it rings when the player is up
  in the air as her bar drops, or a mate within 3.5 m of her.
- `foley.ts` leaves her fall and her shrines to it. Shared with the other bosses (`blows/common.ts`, `hearing.ts`): the toll, the shock wave, the two notes
  of the player she hunts, a tell cut short by a knee.

## The nave (2026-12-25)

A closed part of Seraphfall (`src/shared/altar/`, drawn by `src/client/altar/`): the ruined nave across the seraph's back, between
the wings, open to the sky, kept by the Hyōkō. The plain map and the generated ones do not change: the capital's brushes come first in the
same order, the nave's after them, and `WorldDef.altar` marks the map.

- **Floor.** x 12 to 54, z 79.5 to 120.5 (42 by 41 m) at y 25, one height. Red comes in by the west arch at x 14, facing +x, 26 m
  from the altar at (40, 100), over which she hangs. All that is inlaid in it is flush.
- **Shrines.** (35, 86.5), (35, 113.5) and (49, 100), each its priest's place, a gilt ring on the floor.
- **Covers.** Six piers' stumps 2.6 m wide (3.6 to 5.6 m high) and two lengths of wall 3.6 by 1.6 m (2.6 m high): each stops a
  blade and a gust.
- **Edges.** Broken walls, walls with a lancet, and between them balustrades under ropes of paper charms on red poles. Each is a
  sheer box to a body, up to the sky: nobody leaves by a jump, a dash, a wall, the grapple, the gust or an updraft
  (`src/shared/altar/altar.test.ts`).
- **Racks.** Red's along the west wall, off the storm's worst.
- **Drawn round it.** The great gate behind her, maples on spurs of rock, pieces of the sanctuary adrift. Three of the plain map's
  chains to Heaven would come up through the floor: her map leaves them out and hangs the nave by its own. The broken tip of the seraph's crest
  leans over the east rail 5.7 m up (x 52 and past, z 97 to 101): drawn only, nothing stops there.
- **Look at it:** `npm run shots -- --target kaze-nave --pixel`.

## Her model (2026-12-25)

`src/client/kaze/`, a chunk of its own (`kit.ts` `loadKaze()`), drawn by `soldier/draw.ts` in place of the runner that
`setKaze(id, look, pose?)` names (`state.ts`). `play/entry.ts` loads it behind the loading screen; `play/net.ts` hands each
snapshot to `tellKaze()`, which sets her look and her shrines'. Shapes and joints only: her motion is the animator's.

- **71 joints of her own** (`data/joints.ts`: places, parents, ranges in degrees). Every turn the identity is her neutral hang.
  A pose (`pose.ts` `KazePose`) is each joint's turn (`rot`), how far the pelvis is moved (`lift`) and each fan's opening
  (`fan`, 0 shut to 1 open, right then left).
- **Joints**: pelvis, chest, neck, head; each arm's shoulder, elbow, wrist, fingers, finger tips and fan; circle, gusts
  (two rings that turn apart, about z). `hinged(joint, degrees)` turns the fingers: positive opens the hand.
- **Chains** (`CHAINS`): the under-robe (3), six robe panels (3 each: ahead, side, behind, right then left), two sleeves (3), three
  falls of hair (4), two locks by the face (3), two ribbons (4). Cloth and hair bend without a seam: each piece between two
  joints is bent by the vertex shader's armour mode (`armor/bell/bend.ts`), its ends rigid with their bones.
- **Named points** (`POINTS`, in the world by `pointOf()`; as last drawn in `drawn.at`): fanR/L, handR/L (1.6 m up), chest, eyes,
  circle, hem.
- **Looks** (`LOOKS`): spirit, whole, torn, dead. The spirit is her own mesh in the smoke's layer (`ghost.ts`), pale and with no
  shadow; no shader was added. `fallen()` is a held pose of her on the floor, to start her fall from.
- **Feet**: her origin is the body's place on the floor; her hem hangs just over it. Trunk and robe stay in the 0.55 m cylinder at rest.
- **Shrine** (`shrine.ts`): whole, struck, broken, with `setShrine(id, look)`. **Blades** (`blade.ts`): flat, edge and feather, placed by
  `placeBlade()`; the wheel's ring is left to an effect.
- **Vertices** at most: 15,000 far, 50,000 near, 120,000 close; a shrine 9,100 close (`kaze.test.ts`, which with `KAZE_BENCH=1` prints
  the counts and the build's longest slices).
- Cameras: `npm run shots -- --target kaze --cams wholeq,spiritq,eyeq,eyeface,fallenq,triedq,shrine --pixel`; beside a marine,
  `--target kaze-scale`.

## Her acts in motion (2026-12-26)

`src/client/kaze/acts/`, played on her runner (`goddessOn()` in `deed.ts`) from what the snapshot tells (`tellKaze()` in
`state.ts`). `play/entry.ts` loads the chunk and runs `kazeKit.steps()` behind the loading screen, the torn robes included.

- **How she moves**: an act (`dance.ts`, `scenes.ts`, `beaten.ts`) wants a stance (`stance.ts`), each channel a spring that runs after
  it. The body leads; the head, the hands and the left arm are read later (`trailing()`). An attack (`casts.ts`) is laid over the
  act from the blade's own clock, so that it leaves her as the gesture ends. A blow (`blows.ts`) is a push on the springs' speed.
- **Cloth and hair** (`drape.ts`): one weight a joint, carried by its root, which takes the wind (the gust's when it blows, else her
  own speed) and stays out of her body, the circle and the floor. On the floor it falls by its weight.
- **Circle** (`ring.ts`): it gives way behind her arms, falls and rises with her, topples at her death.
- **Tells**: a flat crescent has her arms wide and the circle level over her head (jump); an upright one, her arm straight up and
  the circle edge on behind her (sidestep). In the gust both fans and all her cloth go its way. The dive hangs her back, wings
  up, then throws her flat behind her right fan. `acts.test.ts` holds hands, blades and floor to the rules.
- **In the eye**: `twitching` adds quick uneven starts, her stance is lopsided, the circle turns broken.
- **A red in an updraft** (`src/client/gait/borne.ts`): he hangs and kicks for his balance where a jump's pose froze for seconds.
  It takes hold only within a column that blows; every other flight is as before.
- **Reports**: moves `kaze*`, and `updraft` for a red, in `pose-report` and `motion-report`. She has her own settings (`DIVINED` in
  `pose/report/goddess.ts`): cycles count from the third, and the circle and the fingers are left out; her cloth may come 12.5 cm
  into the lines her body is judged by, which are fuller than she is.
- **Cameras**: `npm run shots -- --target kaze-acts --cams kazegust --frames 60 --fps 10 --warmup 1 --pixel`; `<move>front`, `<move>20`
  (a red's eyes at 20 m), `<move>side`, `<move>back`, `<move>close`. One camera a run.

## What she throws and blows (2026-12-26)

`src/client/boss/kaze/`, in the nave's lazy chunk (`Decor.storm`), drawn each frame from the snapshot at the rules' own places
and sizes (`reachOf()`, `footOf()`, `waysOf()`, `doorOff()`; `battle.test.ts` holds them to it). Four colours, one meaning each:

| Colour | Says          | Where                                                                                    |
| ------ | ------------- | ---------------------------------------------------------------------------------------- |
| ice    | jump          | a flat crescent, and hurdles on the floor as wide as it is                               |
| rose   | step aside    | an upright crescent (chevrons part to both sides), the feathers, the wheel, the dive     |
| jade   | go there      | the eye's line and the arrows back to it, the updrafts, the wheel's doors, a cover's lee |
| gold   | strike it now | a shrine without its priest, her on the floor or spent                                   |

- `track.ts` reads the snapshot; `blades.ts`, `wheel.ts`, `eye.ts`, `drafts.ts`, `gust.ts`, `dive.ts`, `shrines.ts`, `her.ts` draw.
  A cover cuts out of a blade what the rule's ray stops (`clear()` in `place.ts`); nothing blows where it shelters.
- The storm's wall is some 150 streaks with room between them, not a surface: she and the reds are seen through it from both
  sides, and few pixels are drawn. What comes near the eye thins, so that nothing covers the view.
- While a shrine stands she is a spirit: her folds are half a screen door, her outline, face and hands whole
  (`SPIRIT_DOOR` in `render/pixel/bands.ts`, compiled for her map alone).
- `boss/storm/` holds what the bosses share: motes, leaves, strips, halos, stars, waves.
- **Cameras**: `npm run shots -- --target kaze-fight --cams kazecrescents20 --frames 30 --fps 10 --warmup 1 --pixel`, one a run.
  In a match, on the dev page: `?conquest=kazehime&fight=1`.
