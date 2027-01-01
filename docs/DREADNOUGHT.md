# The Dreadnought: the boss of the Terran capital (the user, 2026-12-25)

The user asked for "a dreadnought, a big robot" in two phases, agreed to the design below, and left the
first draft to the main session. The numbers are proposals, tuned by bot matches then by the
user's play. What every capital's boss shares (the team, the knee, BROKEN, the execution, RISE, the rules
of fair blows, defeat and surrender) is in [JARL.md](JARL.md) and [BOSS.md](BOSS.md).

- **The attack on Cinder Roof is this fight** (`Rules.boss: 'dreadnought'`), in place of capture the flag and
  its gold champion. The defence of that capital does not change.
  A save made with that capture the flag pending loads as the fight; a win makes the Terrans surrender.
  The briefing's words are `BOSS_BRIEFS` and `DREADNOUGHT_ADVICE` (`demo/conquest/story.ts`), read by the
  Krigare and the Hyoko advisors (`dreadnought-krigare`, `dreadnought-hyoko`).
- **The place** is a closed part of Highline, the roofs, with solid covers that stop bullets.

## The body

4 m tall, a walking siege machine, not a man in armour: a hull on two thick legs, a rotary gun for one arm, a crushing
fist for the other, missile racks on the shoulders, the reactor glowing in its back. Its hit body is 1.1 m
round and 4 m high. It turns slowly (1.2 rad/s) and walks at 2.5 m/s, 4 in phase 2. It climbs nothing.

**Its front is armour.** A hit from the front takes a quarter, from the side a half, from behind (the reactor, 50
degrees either side) all of it. Overheated or down, it takes everything from everywhere. The sparks and the sound of a
hit tell which. Three allies draw its aim, so that someone always has its back.

## FORTRESS, 540

- **Rotary gun**: spins up 1 s, its line on the floor, then sweeps an arc for 3 s, slower than a run; 1 health a hit,
  one each 0.6 s at most on the same red. Covers stop it.
- **Missiles**: 6 marks on the floor told 1.2 s, radius 1.8 m, 3 health: two at its mark, one at each other red, the
  rest between them. Half of the floor stays clear.
- **Stomp**: for who stays within 3.5 m over 1.5 s, told 0.8 s: 2 health and a push. It keeps its back from being free.
- **Overheat**: after three attacks it vents 4 s, still, taking everything: the opening, as GATHER is the Dictator's.

BROKEN, the execution tears its front plates off: half of its armour goes with them.

## CORE, 480

The reactor is bare, in its chest and its back: damage is whole from both, a half from the sides.

- **Charge**: told 0.9 s, 12 m/s straight, 4 health and a stumble; against a wall or a cover it is stunned, KNEEL at once.
- **Ground slam**: told 0.8 s, a ring 0.5 m high that runs out at 8 m/s to 16 m, 2 health: jump it. Two under half the bar.
- **Turning laser**: told 1.2 s, a beam at chest height that turns once in 5 s, 3 health: crouch under it, stay behind a cover, or
  run with it. Two beams, slower, under half the bar.
- **Overheat** again after the laser, 3.5 s.

Its death: the last execution, then the reactor blows (light and wave, harmless).

## Before the fight (the user, 2027-01-01)

It sends four marines first (`ORDER`, then `WATCH`, out of reach), then wakes: the three capital bosses' wave, in
[JARL.md](JARL.md#the-start-and-the-end-2026-12-25). Bar: "IT SENDS ITS GUARD · BEAT THEM".

In motion (`src/client/dread/acts/command.ts`): dozing low on its legs, it hauls its left arm up in goes that catch and points a
claw at red, then sinks back and follows the fight with its head, its hull a little after. Moves `dreadorder`, `dreadwatch`.

## Telling the player

Bar of two segments, "THE DREADNOUGHT". A line by act: "ARMOURED · HIT ITS BACK", "CORE BARE · HIT CHEST OR BACK", "OVERHEATED · STRIKE", "JUMP THE WAVE",
"GET UNDER THE BEAM".

## Settled in lot 1 (2026-12-25)

- **Numbers changed**: the bars, 420 / 380 at first, are 540 / 480 (the bots beat it in 212 s on average); the gun hits a
  red once each 0.6 s, not 0.4: the rule of fair blows (`SPARE`) holds for every boss.
- **Killing shots** take 8 (`DREAD_BRUNT`), before the armour. A blast counts from where it burst, any other hit from who struck.
- **The snapshot** tells its heat, the line of what it does (`DreadState.line`, and `arc`, what it still turns by), its
  rings with their exact age, and the last hit with its plate (`hit`: `PLATE`, for the sparks and the sound). The missiles'
  marks are `BossState.strikes`.
- **Its body** pushes men and nobody pushes it (`physics/crowd.ts`, on both sides). It does not push a man it has just thrown
  off (`stun`), so that the prediction of a stumble stays exact. It has no head: no headshot.
- **Order**: gun and missiles in turn; charge and slam in turn, then the laser; a stomp keeps their turn and heats it too.
  1 s between two attacks.
- **The arena** was a placeholder on Highline's open plaza; it is the yard now (below), its bounds in `DREAD_LAIRS`.
- Numbers: `src/shared/boss/dread/data.ts`. Acts: `src/shared/room/boss/dread/`. Walls and floor: `boss/dread/ground.ts`.
  Bots: `src/shared/bot/boss/dread.ts`. Bench: docs/BOTS.md.

## Heard (2026-12-25)

In a lazy chunk of its own (`src/client/sfx/boss/dread-fight.ts`), loaded by `sfx/boss/cue.ts` on the fight's first snapshot, its
sounds then its music rendered in the page's idle time. A machine: iron, servos, pressure, a few tones. It never speaks.

- **Music** (`dread/songs.ts`): a brass march in C minor over a piston, an anvil and gears, 8-bit. FORTRESS at 105 bpm; CORE half as fast
  again, a tone up, with a klaxon of two tones that fall.
- **Its order** to its guards (`DREAD_ORDER`, 2027-01-01): two short blasts of its horn as its finger points; the charge's is one long note.
- **Its tells** (`dread/fight.ts`, sounds in `dread/data.ts`), each another kind of sound, once, at its hull: a whirr that climbs (gun),
  two doors and three pips (missiles), a breath of pressure (stomp), a ship's horn (charge), a ratchet (slam), a clean whine up two
  octaves (laser). Overheated: steam, and twice three bright tones that climb: strike.
- **The burst** is one sound of 3 s, cut by its knee. A mark whistles for its last 0.6 s, the nearest two at most.
- **The laser hums**, a loop: its pitch climbs as a beam comes round to the player and drops once it has gone by (`nearing()`).
- **Its hits** say the plate: a dead knock on the armour, a little higher on the sides, glass that rings on the reactor. One each
  0.07 s at most, the others' 7 dB under the player's own.
- **Its steps** follow its model's (`src/client/dread/data/pace.ts`, which its acts read too), one foot dragged in CORE; a little apart
  from the drawn feet, which step by themselves. `foley.ts` leaves them to it.
- **Shared** with the other bosses (`blows/common.ts`, `hearing.ts`, `steps.ts`): the empty bar's toll, the shock wave, the two notes of
  the player it hunts, a tell cut short by a knee.

## The yard (2026-12-25)

Highline's plaza, walled in by the Terrans: `src/shared/yard/` (`data.ts` the numbers, `level.ts` the map, `DENS` in `maps.ts`),
drawn by `src/client/yard/`, a chunk its fight alone loads. The plain map's boxes whose middle is in `CLEARED` go (the dais and
its canopy, crates, ledges, blue's Midtown roof), the yard's come after them; the plain map and the generated ones are untouched.

- **Why there**: the middle of the map, where the three routes meet, already 28 m deep and level at y 15. Midtown's roofs close it
  north and south, the Spine's towers stand at its west corners, and the viaduct, its beam and the city are seen over the open sides.
  The Spires' roofs are 28 m deep, the Lowline's 24 m wide.
- **Floor**: x 26.5 to 68, z 100 to 139.5, one height, no ceiling, no gap. Red's four spawns by Midtown's shut door, it 27 m in front
  of them before its hangar, the way between clear.
- **Walls**: the hangar (its bay shut by a blast barrier 2.3 m high, the gantry seen over it), an armoured wall at Midtown's face,
  parapets of 1.4 m under a fence on the east and west sides. The corners are cut aslant over 4 m, so that none holds a body. All
  `sheer` and `slick`: nobody goes over, holds on, or hooks one. The roofs round it are `slick` too, or a chain would hang a ninja
  over the fight.
- **Eight covers**, 2.9 to 3.2 m high and 2.7 m wide or more, over 4 m from each other and from the walls, 7.5 m or more off the
  middle, one within 12 m of anywhere: two blast walls, two containers, two stacks of ammunition crates, two of Highline's own
  air-conditioning units. `sheer` too: from the top of one a red would be out of its reach.
- **Look**: the emblem and cobalt banners on the hangar, floodlights over the corners, a tower crane with a container on its hook, a
  landing pad on the east terrace, a painted lane and ring, its three-toed tracks pressed in the slabs. All paint is flush. Small
  repeated pieces and plain volumes, so straight to code, no Blender blockout.
- **Colours**: seven slots of the shader's palette (`PAINTS`, `WorldDef.tints`). A vertex's light only scales the sky's share, so what
  must stay dark in the sun is a paint of its own (`print`, `worn`, `soot`).
- **Checks**: `src/shared/yard/yard.test.ts` (closed to four classes, covers, its hull's way everywhere, its charge stopped by all, ways
  run by the real physics and by bots), the count of vertices `highline:boss:dreadnought`, `npm run shots -- --target dread-yard --pixel`.
- `farewell` (its death seen 3 s) was missing from its entry in `BOSSES`: the match never ended.

## Its model (2026-12-25)

`src/client/dread/`, a chunk of its own (`kit.ts` `loadDread()`), drawn by `soldier/draw.ts` in place of the runner that
`setDread(id, look, pose?)` names (`state.ts`). Shapes and joints only: its motion is the animator's.

- **Rigid parts on 27 joints of its own** (`data/joints.ts`: places, parents, ranges in degrees). Every turn the identity is
  its neutral standing pose. A pose (`pose.ts` `DreadPose`) is each joint's turn, how far the pelvis is moved and the plates
  that are off it (`shed`). `hinged(joint, degrees)` turns a finger, a door or a vent; positive shuts a finger, opens the others.
- **Joints**: pelvis, hull (turns freely on its ring), head; hip, knee (bent behind, as a bird's), ankle; right shoulder, elbow,
  spin; left shoulder, elbow, wrist, three fingers of two pieces; two racks and their doors; two vents.
- **Named points** (`POINTS`, in the world by `pointOf()`; as last drawn in `drawn.at`): muzzle, lens, lensBack, reactor, chest, eye,
  stackR/L, rackR/L, palm, footR/L.
- **The laser's height**: the pelvis 0.7 m down (hips -50, knees 72, ankles -22) puts the lens at its 1.25 m; the hull then
  turns once with the beam.
- **Looks** (`LOOKS`): `open` (vents up, red-hot), `core` (front plates off, reactor bare in the chest, burnt), `dead` (dark).
  Without a pose, `open` lifts the vents by itself. `dreadKit.torn(i, level)` is a loose plate round its middle, `tornAt(i)` where it was.
- **How it is built**: `forge.ts` (lofts with hard edges, bevelled plates), `barrel.ts` (a plate drawn in degrees round a body and
  metres along it, so it keeps its curve), `paint.ts` (chipped edges, grime, burns, the reactor's light on what is near it).
  The rams between two parts slide by themselves (`RAMS`).
- **Vertices** at most: 15,000 far, 50,000 near, 120,000 close (`dread.test.ts`). `dreadKit.steps()` builds it all behind the loading screen.
- Cameras: `npm run shots -- --target dread --cams wholeq,openback,coreq,deadq,triedq,tornq --pixel`; beside a marine, `--target dread-scale`.

## Its acts in motion (2026-12-25)

`src/client/dread/acts/`, played on its runner (`machineOn()` in `deed.ts`) from what the snapshot tells
(`tellDread()` in `state.ts`, called by `play/net.ts`). `play/entry.ts` loads the chunk and runs `dreadKit.steps()`
behind the loading screen; the torn plates and the rams are built there too.

- **How it moves**: an act (`fortress.ts`, `core.ts`, `beaten.ts`) wants a stance of 45 channels; each is a servo
  (`servos.ts`) that runs after it, late and a little past it. A blow (`blows.ts`) is a kick on the servos' speed, so the
  hull sinks and rings by itself. The rules' clock leads: an act is posed from the ticks it has left.
- **Feet** (`gait.ts`): prints held in the world, a step at a time, uneven, limping in CORE. The hull turns on its ring apart
  from its legs. A planted foot goes up on its toes or its heel past its ankle's range; it never slides.
- **Never still**: the engine's tremor, a head that scans, claws that flex, a worn joint that catches.
- **Tells**: gun up and level (cover), racks open (move), foot up (stand back), fist over its head (jump the ring), shoulder down (sidestep),
  sunk with its arms out (crouch under the laser, or take cover). `acts.test.ts` holds the lens, the muzzle, the racks, the foot,
  the fist, the vents and the reactor to the rules.
- **Reports**: moves `dread*` in `pose-report` and `motion-report`. The machine has its own settings (`JUDGED` in
  `pose/report/machine.ts`): its legs are not judged as chains or sides (a flat foot shuts the loop), the barrels' spin is
  left out, and `periodic` counts from the third time round, since it does not breathe.
- **Cameras**: `npm run shots -- --target dread-acts --cams dreadgun --frames 100 --fps 20 --warmup 8 --pixel`; `<move>20` is
  from 20 m, `<move>side`, `<move>back` and `<move>close` go round it. One camera a run.

## What it fires, drawn (2026-12-25)

`src/client/boss/dread/`, in the yard's chunk (`Decor.storm`, `highline.ts`), from the snapshot at the rules' own places and
sizes: what one sees is what hits. The looks are in its `data.ts`, `battle.test.ts` holds it to `shared/boss/dread/data.ts`.

- `track.ts` reads the snapshots and runs the laser's and the gun's line on between two of them. Everything else is a function
  of the drawn clock: nothing is stepped, nothing is made in a frame.
- `beam.ts`: the laser at 1.25 m up to what stops it, its line on the floor, chevrons for the way it will turn, the burn it leaves.
- `gun.ts`: dashes and arc told, muzzle, tracers from the muzzle to the rule's line, impacts.
- `salvo.ts`: marks of 1.8 m that fill, a light over each that sinks, the missiles out of the racks and their bursts.
- `floor.ts`: the stomp's 3.5 m, the slam's ring at `ringR()` and stopped by covers, the charge's lane, the cracks.
- `heat.ts`: steam and rings that close on the reactor while it vents, the bare core's pulse, hits by plate, the front torn
  off, the end. `boss/storm/motes.ts`: the 420 sparks and puffs that all of it shares.
- **See it**: `demo/?conquest=dreadnought&fight=1` (the Hyoko against it; `&faction=krigare`), or the cameras above.
- **Room**: the yard's frame buffers start at `BOSS_TAIL`, as the den's.
