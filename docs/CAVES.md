# The caves: the conquest's first level (the user, 2026-12-28)

The user, dropping the jails (docs/ESCAPE.md, kept on the branch feature/escape): "something more original:
the Dictator has exiled us to a lost corner of the planet, a cave, being judged too dangerous, too powerful.
It is full of xenomorphs, and we look for the surface."

## Settled by the user

- A **shoot'em up** against xenomorphs and spiders (the survival's crawlers), no longer a stealth level.
- The **pistol**, then the **assault rifle**, are found on a dead marine; **ammunition** on bodies along the way.
- **Xenomorph ambushes**, **spider invasions**, and **spider zombies** (men a crawler rides).
- **Scripted scenes**: a marine taken by a spider that climbs to his head, screaming; **cinematics** of
  xenomorphs climbing over the ceiling.
- Xenomorphs attack **on the walls and on the ceiling** too.
- Before the level, a **pixel art page of the exile**, read by the narrator (`demo/conquest/caves/`, `scripts/narrator.py prologue`);
  the prologue has **no "Skip the story"** button any more (the user, 2026-12-29).
- The prologue's pictures **follow one another by themselves** once each is read (the user, 2026-12-31;
  `demo/conquest/prologue/flow.ts`), this page too, straight into the caves: **a film with no button**, where a press skips
  the scene (the user, 2027-01-01). The browser gives the mouse to a page on a press alone, so the film holds it from
  the press that starts it (`demo/conquest/cinema/grip.ts`) and the game takes it over. Escape opens the pause menu,
  which has Start over. With reduced motion each picture waits for its press.
- The cave: stalactites, crystals of every colour, mushrooms, moss, an underground stream, blocks of stone.
- Kept from the jails: mandatory, all three factions, checkpoints without a limit of lives, rank 2 and the second
  weapon at the end.
- The Hunter's second weapon is his wrist laser, in the harpoon's place, in the caves and at rank 2 (the user, 2026-12-30;
  the harpoon comes at rank 6). It carries no rockets there: they come at rank 7.

Everything else is the main session's proposal, to tune by the user's play.

## The look (the user, 2026-12-28, after playing)

Reference: the caves of the game "Revenant" (1999), which the user loves: coloured, varied, with bright green grass
and mushrooms at times. Its spirit is taken, never its assets.

- **Full day outside**: sun, no night. The shafts at the start let real sunbeams in, and the ground under a shaft is
  lit as by the sun: a bright pool with a soft edge, dust in the beam.
- A **light limestone** for the rock, to try in place of the dark one; the coloured lights play on it.
- One even texture over the walls, and **no shadow or texture artefact** on them.
- More **recesses** in the rock, and shapes that recall a **flow**: draperies and tiers of flowstone. Today it looks
  like "a mushroom of rock".
- **Blocks of stone in the walls** everywhere, after the stalagmites of the reference.
- **Crystals in the walls**, blue, yellow, purple, green, red and white, that light the way on.
- A **lawn**: a stretch whose floor is bright green grass from wall to wall, edged with big blue and purple glowing
  mushrooms, pale tiers of flowstone round it (the user's second reference, part 10 of the same game at 24:18).
- **No black line on the rock** in pixel mode (`SceneryShader.bareRock`); the fighters, the arms and the foliage keep
  theirs.
- **Light blue fireflies** in the air.
- The **rifle** (the second weapon) is found **before the first xenomorphs**. This moves it out of `CRYSTALS`.

## The way up (about 10 minutes the first time)

| Part       | Place                                         | What happens                                                                                                                  |
| ---------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `PIT`      | the shaft he was thrown down; moss, a sunbeam | bare hands; a dead marine and the first weapon, then two crawlers                                                             |
| `TUNNELS`  | narrow, stalactites, glowing mushrooms        | scene `latched`: a marine beyond a chasm is taken, screams, rises, comes; then the second weapon, before the first xenomorphs |
| `RIVER`    | the stream, blocks to leap across, a fall     | xenomorphs off the walls, ammunition on bodies                                                                                |
| (calm)     | the lawn, then the drowned tunnel             | he dives, alone with the crystals: 22 s of swimming, up a well into the cavern (below)                                        |
| `CRYSTALS` | a tall cavern of crystals of every colour     | scene `ceiling`, then they drop: the first big fight                                                                          |
| `NEST`     | eggs, webs, a lost squad's camp               | spider invasion, then the squad's zombies, until he has broken the wall of eggs across the way on                             |
| `ASCENT`   | shafts and ledges up to the daylight          | everything at once on floor, walls and ceiling; he climbs, runs, boards ship                                                  |

The calm between two fights is part of the pace: 10 to 20 s with nothing but the cave's sounds.

| Class  | First          | Second          | Third (the plain) |
| ------ | -------------- | --------------- | ----------------- |
| marine | pistol         | rifle, grenades | sabre and shield  |
| ninja  | katana         | shuriken        | yumi              |
| hunter | blades, pistol | wrist laser     | disc              |

None of them leaves the caves with him: after them he has what his rank gives (rank 2 at their end).

## Rules (`Rules.escape` on top of mode `survival`, `src/shared/caves/`)

- The survival's brood, acid, crawlers, latch and zombies, unchanged (docs/SURVIVAL.md). No waves, no clock,
  no other human's bot: the map's ambushes bring the brood (`WorldDef.caves`).
- He starts bare-handed, at rank 1's health whatever his profile. A find gives its weapons full; `ammo` and
  `health` (`HEAL`, 6) are taken once a life. Any class strikes bare-handed until its first weapon.
- An ambush starts once, when he steps into its zone. `BROOD_UP` (5) of the brood go after him at once at most, and
  `AT_ONCE` of a kind for his class (the marine: 2 xenomorphs, 3 crawlers, 2 zombies; the ninja and the Hunter: one
  xenomorph; the ninja: 2 crawlers); 15 players in the room in all. The rest wait their turn, in their lairs or to come
  in. One hurt in its lair comes at once.
- A long fight is several ambushes on one zone, its waves (`waves()` in `places.ts`): those he has beaten stay beaten
  after a death.
- One of the brood he has not seen for 20 s (`LOST`) is gone (`src/shared/room/caves/lost.ts`): no way on waits for a death.
- A death puts him back at the part's `back` with the weapons found and their ammunition full. The ambushes of the
  current part that were not finished start afresh; the finished ones stay finished. The bodies' packs are back.
- He wins by reaching `exit` in the `ASCENT`, whatever is left alive.
- The page tells him nothing (the user, 2026-12-29: he finds his way himself, the level design is enough): no objective, no
  hint, no marker or arrow, no name nor red line on the brood, no word of a kill, no kill or player count. The match opens in
  the game with no menu; only a page without the pointer (a reload) says `Click to play`.
- A xenomorph has 4 health (`BROOD_HP`, the survival's 6), a crawler goes down at the first hit of anything (`room/caves/squashed.ts`; both the user, 2026-12-29).
- The profile's gain, the save and the promotion are the jails', already wired.

## The wall of eggs (the user, 2026-12-29)

"Rather a wall of eggs to destroy, the way is behind it. When the eggs are destroyed, no enemy is left in the room." And no
word nor mark tells him: the wall does.

- `CavesDef.wall` (`src/shared/caves/wall.ts`): six eggs in the nest's way out, each a weak spot of the world
  (`src/shared/weak/`, kind `egg`), and `gate`, solid to bodies until the last bursts: nobody slips between two.
- Each has 7 health (`BLOWS.egg`), 42 in all. A weapon takes what it takes from the brood (`src/shared/room/caves/eggs.ts`);
  a bare hand at least 1 a blow, so nobody is stuck without ammunition; a blast goes through the lot. Aimed well and left
  alone: rifle 3 s, pistol 4 to 5 s, wrist laser 4 s (60 of its 120 rounds), bare hands 7 to 11 s, katana 9 s, wrist blades 12 s.
- The nest's brood keeps coming until then, a new wave as today. With the last egg every one up falls, nobody's kill, and the
  part's ambushes are over: none comes after a death either. The eggs keep their wounds over a death.
- The host alone hurts them. The page has them from the snapshot (`CavesWire.eggs`, 4 bits each) for its own steps.
- Seen (`src/client/caves/eggs/`): they beat like a heart, brighter than anything in the nest, and light its end; a blow makes
  one swell, flash and spit; at 2 and 5 health lost its seams split wider; it bursts as a crawler does and leaves a cup. A
  green glow shows behind them. The nest's pillar stands off the line from its entrance, so that he sees them as he comes in.
- `npm run shots -- --target caves --pixel --cams wall-far,wall,wall-rest,wall-hurt,wall-gone`.

## The drowned tunnel (the user, 2026-12-29)

"A passage under the water in a tunnel, with crystals, a very beautiful passage". Between the river's fight and the crystals':
the only way on is down the pool at the lawn's end (`sump`), along a tunnel under the cavern, across a drowned chamber
17 x 15 m and 7 m high, and up a well open on the cavern. 87 m, 22.4 s of swimming for each class.

- Its shape is `HALLS` `sump`, `drowned` and `well`, `WAYS` `diveIn`, `diveOut` and `wellOut` (`map.data.ts`); its water, its one
  level and the middle of the way `src/shared/caves/drowned.data.ts`.
- `WorldDef.pools` (`src/shared/water/pools.ts`) is water in a box of the plan alone, on a map with no sea: he swims in it as in
  Landfall's, holds no weapon, and holds his breath: 40 s for the 22 s of the way (the breath, below).
- No foe is in it and none follows: a pool's bed is no floor of the bots' (`nav/geometry.ts`). The river's xenomorphs still up search
  round the pool, leave, and are gone after `LOST` (`caves/dive.test.ts`). Back in the river's part, a death there would put
  him back at the river: only the want of air hurts him in it.
- **The breath** (the user, 2026-12-29: "an oxygen gauge, for all the game, in the water", "and a sound of breathing out of the
  water"): `src/shared/water/breath.ts`, in Landfall's sea as here. With the head under he has 40 s of air (`HOLD`), then loses
  1 hp each 1.5 s (`HURT`), armour no help; the head out gives it all back in 4 s. The xenomorph needs none. The host counts it
  (`room/breath.ts`), and the page counts the same for the gauge over his face (`client/water/lungs.ts`, `i.o2`), red and
  pulsing under a quarter: nothing of it is sent. After 3 s under or more he comes up with a gasp, louder the less air he had left.
- Where to dive and where to come up are told by light: the bright deep end between two groves, the well's shining surface.
- Drawn by `src/client/caves/dive/`: great crystals (`DEEP`), beams through the water, motes, bubbles, weed and anemones.
- What moves in it is the GPU's alone, no code a frame. Nets of light on the rock (`caustics.ts`, `NETS`): the caustics Landfall has
  (`src/client/water/caustics.ts`, the creases of two noises that drift) on the caves' noise in space, so none stretches on a wall;
  strongest under the surface and in the beams, in the hue of the crystals near by, gone before a line is thinner than a pixel. The
  weed (`sway.ts`, `SWAY`) goes with the swell in the vertex shader, each clump at its own phase and pace. The surface from under it
  (`surface.ts`, `UNDER`) is the underside of the sheets seen from over it: a bright window over him, a mirror of the dark past it,
  thinned out over 0.7 m at the rock. A grid lit on the CPU before, 0.86 ms a frame near it.
- `npm run shots -- --target caves --pixel --cams dive-in,dive-shore,dive-down,dive-under,dive-tunnel,dive-chamber,dive-back,dive-on,dive-up,dive-out,dive-from`.

## The way on, by light alone (the user, 2026-12-29)

"The level design must be enough to find the way out": no mark, no arrow, no text. One language from the first passage to the
daylight: the way on is the warm light, or the green one, and the clearest in view (`way()`, `src/client/caves/data.ts`).

- Warm: the bend after the first ammunition, the squad's lantern, past the pillar on the way to the river, the river's far
  bank, the ramp out of the crystals and its head, the wall of eggs, the great shaft's ledge from its foot to its head. Green:
  the lookout's way round the chasm, the tall crystals by the ramp, the passage behind the eggs. The last bend: daylight.
- What drew him elsewhere is fainter (`FAINT`, `src/client/caves/flow/data.ts`): the niches over the river, the bay beside the
  pillar. A new glow off the way stays under those on it.
- `npm run shots -- --target caves --pixel --cams way-bend,way-lookout,way-third,way-river,way-river2,way-crystals,way-crystals2,way-shaft,way-ledge,way-ledge2,way-last`:
  each place as he comes to it. Judge them in grey levels too.

## Walls and ceiling

- A xenomorph of the brood goes up a wall, on under the rock, crosses it toward him, waits over him and drops on him,
  claws first (`src/shared/bot/caves/`). It can be shot there and falls when killed. Crawlers and zombies keep the floor.
- The state: `MODE.CLING` with `SIDE.CEILING` (5), its body flat under the rock, `y` at `CEILING.H` (0.6 m) below it
  (`src/shared/physics/ceiling.ts`). Steps of `STEP_H` do not stop it, an edge lets it fall. The body its hits meet is
  `CEILING` and `CEILING_HEAD` (`src/shared/constants/health.ts`), kept on the drawn one by
  `src/client/xeno/ceiling.test.ts`: a new pose moves both.
- Drawn by `src/client/xeno/hang/` (numbers in `data.ts`): each paw holds its point of the rock while the body goes on
  under it (`limbs.ts`), over the rock's real underside (`roof.ts`); a mark past the arm's reach drags the hand. The
  warning lets the hind legs go (`WARN`), the fall turns it over (`DROP`), a kill leaves it limp (`ragdoll/`).
  Moves `hang*` in `pose-report` and `motion-report`; shots `caves-hang` (in the cave) and `xeno-hang` (close).
- About a third of the brood is on a wall or the ceiling at once (`ALOFT.SHARE`, `src/shared/caves/data.ts`).
- A lair `wall` or `ceiling` holds its xenomorph still before he comes, at most `LAIN.MOST` at once, until its ambush
  starts or one of them is hurt (`src/shared/room/caves/lairs.ts`).
- Only this level's bots: a human xenomorph and the other modes keep today's moves.
- It must be fair: a hiss and falling dust half a second before it drops, and its eyes show in the dark. The page
  reads `CavesWire.diver` (the player's id, `NOBODY` for none) and `dive` (the ticks left, from `ALOFT.WARN`). Two never
  come down on him within `ALOFT.GAP`; dust and small stones fall from under the one that warns (`caves/grit.ts`); a leap off a wall counts in that gap and is not warned.

## Scenes (`SceneDef`)

- `latched` (11.1 s): seen from his own eyes across a chasm he cannot cross nor shoot over in time; he keeps moving. The
  marine backs away firing, the crawler climbs him to the head, he screams, falls and rises a zombie. 25 m off he is 25
  pixels high, so the lens of the player's own eyes closes on him while he stands and looks that way (`GAZE`), and lets go
  as he turns or runs. The torch on the marine's chest (`TORCH`) lights him, the crawler and the ledge round them.
- The one who rises is the room's own (`src/shared/room/caves/riser.ts`): from `TAKEN.rise` on a zombie of the lost
  squad lies at the first place of the scene's `path`, in the pose the page's marine died in, gets up and comes round for
  the player, 64 m on foot. The page draws its own until it has him. A player within `TAKEN.near` (6 m) of the place
  before that ends the scene there and then, and he rises at once: no actor is ever within reach. He is of no ambush, so
  no way on waits for him; a checkpoint puts him back at his place, up, unless he was put down or `TUNNELS` is behind.
- `ceiling` (5 s): a cinematic with its own camera, black bars, any key skips it. The world holds still
  for him meanwhile: nothing can hurt him. It hands back the view he had. Five cross the roof, each at its own pace; one stops
  and turns its head to the camera, one goes right over it; all are out of view when the ambush drops from the flues.
- Both are played by `src/client/caves/cast/` (the caves' chunk) with fighters no room has, through the runners' own code:
  numbers in `latched.data.ts` and `ceiling.data.ts`, lengths in `SCENE_TICKS`. `warm.ts` rehearses them while the match loads.
  Moves for the reports: `scenefire`, `sceneclimb`, `scenereel` (marine), `scenerun`, `sceneclose`, `scenelook`, `scenefits`,
  `scenefar` (xeno). `npm run shots -- --target caves-scenes --cams his,over`.
- `threat` and `leave`: see The way out. `escape`: see He gets away; no zone starts it, nor `leave`. `npm run shots -- --target caves-scenes --pixel --cams threat,threat-north,threat-south --frames 170 --fps 15 --warmup 1`
  (the last two: him stopped at either end of the opening).
- Each plays once a match, never again after a death.

## The rockfall (the user, 2026-12-31)

"An explosion that causes a rockfall at the way out of the plain, behind the player, so that it is more coherent to stay in the
arena and fight the boss." As he comes out of the gorge and `threat` starts, the rock falls under the bridge and shuts the way he came by.

- What stops him: `src/shared/caves/rockfall.ts`, four boxes from cliff to cliff, a step each (`TIERS`), `Brush.falls`: off
  the grid as built, so the light, the brood's mesh and the gorge are as before. `settle()` in `land.ts` puts them in from `CavesWire.fell` on, on the host and in the
  prediction alike. They are `sheer`: no class climbs them, holds to them, runs along them or hooks on.
- `SceneDef.seals` on `threat` sets `fell` on the scene's first tick (`bury()` in `room/caves.ts`), so a skipped scene needs nothing
  more; it stays over his deaths, till a new match. The scene stops him past x 69.5, over 4 m clear of it, however fast he comes, and its zone goes to the
  sky for who swings over. What of the brood was after him is gone with it. `fell` is the top bit of the wire's first byte.
- A death puts him at (66.6, 53), before it, facing the plain, the nearest guard 19 m off, out of the arena: they stay on their places until he comes in or hits one.
- As it is seen: `src/client/caves/rockfall/`. `heap.ts` lays some 380 hewn stones (`block.ts`), slabs of 3 m to chips, on a
  front of earth (`FRONT`), the same on every page; one mesh in the map's own rock, made as the level loads. `fall.ts` has each thrown out of the bridge,
  land, hop and roll to that very place; still, all is one draw. `dust.ts` has the charges' fire and dark smoke, by the rocket's puffs, and
  the dust, in fine grains as the ship's wind has it (`ship/wash.ts`): gone about 4 s into the scene.
  Nothing is drawn before the blast. `clock.ts` is told the moment by the stage.
- Timed by its sound (`sfx/caves/rockfall/data.ts`): the first slab lands at `ROCKS`, the others on its big stones (`SLABS`), all is down at `BURIED`.
- Its shot (`cast/blast.data.ts`): from the clearing, he turns to the blast and ducks before the bridge.
  `npm run shots -- --target caves-scenes --pixel --cams threat,rockfall --frames 130 --fps 30 --warmup 1`; what it leaves: `--cams shut,shut-back,shut-near`.

## The way out (the user, 2026-12-29)

At the cave's mouth, a clearing in full sun, and in it a ship of his faction, Terran, Krigare or Hyoko. A radio call
comes in on the same screen as the killer camera's messages (`src/client/play/radio.ts`): his own side calls him to
evacuate, his position has been detected. He boards, and the mission is over.

As built:

- The call comes once a match, the first time he steps into `CavesDef.call` in the ASCENT (`CavesWire.called`): his
  faction's mentor, or for the Terrans the pilot of the ship that comes for him, on the radio's screen, his words beside it (`src/client/caves/call.ts`; words, face and voice are the
  page's, `TinyFpsOptions.call`, from `demo/conquest/caves/call.ts`, whose `CALL_VOICE` waits for the clips).
- The Dictator's guards bar his way (the user, 2026-12-29: "guards of the Dictator come to kill us, a cinematic, and a guard
  threatens us"; then "we fight them, then the ship"). As he comes out from under the bridge of rock the scene `threat` plays (11.3 s, any
  key skips it; `cast/blast.ts`): the rock falls behind him ("The rockfall" below, 2.2 s), then the guards' part (9.1 s, `cast/threat.ts`). All six stand in the plain before he sees them, and stay there (the user, 2026-12-30: "they are not there
  when we arrive, they appear all at once in the cinematic"; "the boss must stay at the same place in the middle"). The room's own bodies
  play it, nobody else is drawn: `guards/stage.ts` gives each the part he plays (`Act.direct`), at rest till the scene
  (`createRest`: halberds on the shoulder or the ground, blades out), then coming on guard one after the other
  (`guards/data/threat.ts`), as the fight has them. Three shots: from behind the player (`BESIDE`, all six in it wherever he was stopped in the opening);
  their chief's face to the end of his line (`CLOSE_UP`, 3.4 s, to `FACED`, 7.8 s); the player from behind the chief (`BEHIND`). They are their chief and his
  five men ("The chief" below), an ambush of kind `guard` (`KIND.GUARD`): the marine's class
  with a halberd and nothing else (below), `GUARD` in `data.ts` for their health. They are never lost of sight nor dismissed
  (`lost.ts`). A death brings him back in the clearing, before the fallen rock (`SceneDef.back`; until 2026-12-31 on the gorge's last way south), and them all back, without the scene.
- No ship is there before the last of them, their chief, has got away ("He gets away" below; `beaten()` in `state.ts`, on the host and in the prediction alike).
  `CavesWire.came` counts the ticks since then (`LAND` in `src/shared/caves/data.ts`): a speck over the jungle at first, it brakes nose up over the trees
  for 5 s, swings its stern round to him as it hangs over its place, touches at 8 s (`TOUCH`; the user, 2026-12-30: slower), its ramp starts down
  at 8.8 (`RAMP`) and is down at 10.5 (`OPEN`), from when he may board; then it stands, its rotors turning. Drawn by `ship/arrival.ts`, its numbers in `arrival.data.ts`: a way and a
  temper a faction, the rest by the `Manner` it leaves with. A page that comes late finds it where the count has it.
- Until its ramp is down its wind keeps everyone 8 m off its middle (`buffet()` in `src/shared/caves/land.ts`, on the host and in the
  prediction): the nearer, the slower he comes in, so that he is never under it nor against a hull not there yet. From the
  clearing's entrance everyone is at its edge about 2 s later, and it holds them all (`leave.test.ts`).
  `npm run shots -- --target caves --pixel --cams land-run --frames 250 --fps 20 --warmup 1` (also `-krigare`, `-hyoko`, `land-near`).
- His feet in the bay (`CavesDef.exit`) end the danger: the brood and its acid are gone, the page is told (`{t: 'aboard'}`,
  the event `aboard`) and saves the win at once, whatever becomes of the rest. The scene `leave` (5 s, any key skips it)
  shows the ship going, by `src/client/caves/ship/flight.ts` (its numbers in `flight.data.ts`); then the end as wired,
  over the ship still flying into the sun. Only its way is drawn by keys: its hull leans by what pushes it, its engines (pieces
  of their own, `EvacShip.pods`) tilt before the hull does, its hover hunts. One `Manner` a ship, by its weight, on the same
  `CUES`: 0 he goes up the ramp (`boarding.ts`, his own figure), 0.6 the ramp starts up, 1.3 it slams, 1.55 the first foot lets
  go, 1.8 off the ground, 2.35 it swings round, 3.2 nose down and away, 4 over the trees, 5 the end. Full power at 1.2 s
  (Hyoko), 1.5 (Terran), 1.9 (Krigare). `wash.ts` blows dust and grass off the ground, from 0.35 to about 4.2 s. The dust is fine grains on the painted layer (-2), at most 10,000 vertices with the grass, not the smoke's layer (-3), which the pixel mode draws solid from a fifth of opacity on. `npm run shots -- --target caves-scenes --cams leave,leave-krigare,leave-hyoko`.
- Terran: the tactics' transport the user approved (`src/client/dropship/`, which the tactics page loads too), a heavy
  armoured transport since 2026-12-29 (#1221): plates over a dark hull, four engines tilting in the yokes of its arms, a power
  plant on its back, a portal with rams at its stern. It has no skids: four big legs unfold from its flanks as it lands
  (`legs.ts`, a pure function of the moment, `Gear`, that both modes call; `LEGS_OUT`, `LEGS_BEAR` and `LEGS_TUCK` have their times),
  their pieces the optional `EvacShip.legs`. Each leg has its own time, its shin after its thigh, past its lock and back, by the
  `TEMPER` in the ship's data. On the ground a foot stays where it stands, flat, while the hull rocks: each leg bends by what its own
  corner does, and pushes down as the weight leaves it before it lets go. `legs.motion.test.ts` holds them clear of the hull, the
  engines, the ramp and the ground over the whole of both modes' flights, and their feet from sliding. Krigare: an iron
  assault craft (`src/client/dropship/krigare/`): ram jaws, ember eyes, a reactor in a rib cage, hewn pods, four clawed legs with
  the same timing. All three are a `Kind` of `src/client/dropship/fleet.ts`: `fleetOf()` gives its builders and warm-ups for the
  tactics, `assemble.ts` the caves' ship with its bay (`terran-ship.ts`, `krigare-ship.ts`, `hyoko-ship.ts`).
  Hyoko: a twin-bladed craft (`src/client/dropship/hyoko/`): white shells on a dark core, cyan light in the joints, a blunt
  mask of a nose, a long blade a side that carries the rotors in trunnions, four slim legs on the same timing; its test holds
  the pods clear of the blades and the hull through all their tilt. Only his faction's ship is fetched, a chunk of its own (`loadShip()`), and built, while the match loads.
  In the tactics each side's drops come in its faction's ship, the class of its army (`demo/rts/dropship/fleets.ts`: marine
  Terran, hunter Krigare, ninja Hyoko; the user, 2026-12-29), in its team's colour. That is the conquest's offensive; an army
  that mixes classes (the plain Battle, a server's room) keeps the Terran ship. The Krigare and Hyoko meshes load only when a
  side has them, and only the two sides' are built, in idle time. The drop's timing, landing zones, solid boxes and rotors are
  one for the three. `npm run shots -- --target rts-drop --pixel --cams krigare-3q,krigare-lz,hyoko-3q,hyoko-lz`.
- The ships are in `src/client/caves/ship/` (`loadShips()`, `loadShip(role)`, then `buildShip(role)`, a slice at a time): `placeShip()` adds
  what is still, `placeMoving()` the ramp (0 to 1), the legs (their `Gear`), the rotors (their turns) and the lights. All three share `RAMP`; the
  test holds their footprints, heights and ramps together. `npm run shots -- --target evac` shows them.
- As laid out (`src/shared/caves/outside.data.ts`; the user, 2026-12-29: "an outdoor passage before arriving in the clearing"):
  the canyon opens east on a jungle gorge under the open sky, 118 m of it, 19 s of a marine's run and 15 of his sprint. It goes up
  over a narrow crest (y 36.25), under or over a great leaning trunk, down to a wide hollow where water stands (33.75), up again
  past a fallen trunk to a last bend under a bridge of rock (`ARCH`). The clearing and the ship's place are hidden until there
  (`glade.test.ts`). Nobody waits in it, no sign shows the way; its cliffs are 7.75 m high at the least, more than anybody climbs.
- The clearing: 45 x 35 m round `GLADE` (89, 52), under cliffs 9 m high, the jungle over them (`HALLS.glade`;
  `client/caves/day/glade.ts`, `trees.ts`, `glade.data.ts`; the gorge's look is `day/gorge.ts` and `gorge.data.ts`). The ship, its
  scene, its light and its lawn are placed from `GLADE`: to move it all, move that and the gorge's end.
- It is a fight's ground: `STAGE`, 14 m across and bare, inside the entrance, off the ship's wind; `CLEFTS`, two clefts in the
  cliffs, at (80, 39) and (81.6, 66), each round a corner of its own, which nobody comes out of since 2026-12-30; and cover round it 5 to 9 m apart
  (`CRAGS`, `TRUNKS`), off the ship, its ramp and its way in.
- Its rocks (`CRAGS`), thirteen and two smaller blocks against two of them, are 4.5 to 6 m high, 1 to 2.25 until 2026-12-31 (the
  user: "you can climb on a rock of the scenery and kill everyone without doing anything", the guards having halberds alone;
  "make them higher"). No height stops who runs from wall to wall, so they are bounds to a body (`Brush.sheer`, `slick`,
  marked by `boxesOf()`): no way over, no hold, no wall-run, no chain. Shots and sight have their drawn shape.
  `rocks.test.ts` tries them by the real physics, thousands of moves a rock and a class, and with a kusarigama. A man on a
  trunk, 1.16 m up, is within a halberd's reach.
- `CavesDef.ship` is where it stands, its yaw a quarter turn's; `CavesDef.call` the gorge's first metres;
  `CavesDef.exit` its bay, up the ramp. Its solid boxes, the same for the three, are `src/shared/caves/ship.ts`'s, one
  round each of its four legs too (in the caves only, not in the tactics), and `glade.test.ts` runs each class up the ramp and
  against each leg.
  They are in the grid from the touch-down on (`Brush.lands`, `land.ts` `settle()`, the host's and the page's): until then a
  shot goes through the empty place.
- As it lands and waits it is drawn as pieces of the store (`ship/pieces.ts` `layShip()`, which takes the same place and motion
  as `placeShip()` and `placeMoving()`) by `ship/stand.ts`, his faction's by the own class's racks (`CtfScene.rackSet`).
  `npm run shots -- --target caves --pixel --cams evac-terran,evac-krigare,evac-hyoko` shows each from the clearing's entrance; `gorge-in`, `-crest`, `-trunk`,
  `-wide`, `-water`, `-climb`, `-bend`, `-end`, `-open`, `-back`, `-up`, `-over` the gorge, `stage-north`, `stage-south` the clefts.

## The chief (the user, 2026-12-30)

He was "too easy to beat; he should hang back and send his troops, then be the boss to beat last". No text, arrow nor
menu tells any of it, but for his bar (below). His numbers: `CHIEF` and `KEEPS` in `src/shared/caves/data.ts`, `BOSS` in `src/shared/bot/halberd/data.ts`.

- He is the first of the guards' ambush (`Ambush.chief`), marked in the roster (`PlayerInfo.chief`): the same man for the host, the page and
  whoever comes later.
- **The plain** (the user, the same day: "the fight must take place in the plain; the boss must stay at the same place in the middle"):
  `Ambush.arena`, an ellipse of 20 x 16 m half axes round (89, 52), clear of the gorge's mouth, the clefts and the cliffs.
  `caves/arena.ts` has its maths, `room/caves/guards.ts` who stands and who fights, `room/caves/chief.ts` where each goes.
- All six are there, real bodies, from his entry in the last stretch of the gorge (`Ambush.on`), before any can be seen, in
  the places of `GUARDS` (`places.ts`), facing his way in; so too after a death, without the scene. The brood behind him leaves if the
  room lacks bodies. Till he comes within `KEEPS.heed` after the scene they stand (`Sight.stands`), and nothing hurts them.
- Two men attack first (`Ambush.first`), the other three once those are down; one who is hurt, or has him within `KEEPS.near`, at once.
- While one of his men is up (`hangsBack()`, `room/caves/ward.ts`) he does not move from the centre: `pen()` holds him there, whatever strikes
  him. He turns to the player, and strikes who comes within his reach.
- Alone he goes at the player in the plain only, and all the way back to the centre after each attack and special (`plan.away`). `pen()` stops him and his men at
  `KEEPS.hard` of the way to its edge, leaps, whirl and blows taken included.
- Nothing is won from outside: what is shot from beyond the edge is turned aside (`shrugs()`), and those who fight wait for him in
  a line across his way in.
- **Supplies** (`CavesDef.supplies`, "put ammunition and health in this arena"): four of ammunition and two of health round its edge, in sight of the centre,
  off the ship and the run to its ramp. An ammunition pack fills all he carries and is back after 22 s, a health pack
  gives `SUPPLY_HEAL` (3) and is back after 35 s (`BACK_IN`). Taken in the player's own step, on the host and in the
  prediction alike; `CavesState.gone` counts each one's ticks, on the wire. A death puts them all back.
  `npm run shots -- --target caves-plain --pixel` shows the places and the supplies, marines standing in for the guards.
- **The third weapon** (the user, 2026-12-31; `Find.kind` `third`): by a guard who lies dead from the start at the plain's west edge, 2.6 m off
  the player's way in. It is there once the chief's last man is down (`CavesWire.offered`, a bit on the wire), and nothing tells of it but its own light: a ring, a
  shaft 5 m high and what it throws on the grass (`src/client/caves/dead/prize.ts`, `shaft.ts`, numbers in `THIRD` and `SHAFT`). Found once, it is his
  after each death; not found, it goes with his death and is back when the men are down again. Taken in the player's own step, as every find.
- Until it is found the chief stays at the centre and strikes only who comes within his reach, 12 s at most or till he has lost 8 health
  (`LULL`, `lulls()` in `room/caves/chief.ts`): a stray shot does not start the duel. His bar and his specials come with the duel; the weapon stays there during it.
  `npm run shots -- --target caves-plain --pixel --cams prize,prize-mid,prize-in,prize-ninja,prize-hunter`.
- Meanwhile nothing hurts him. A ball goes off his blade to one side, never back, with the ring and the ball of the katana's
  parry; a blast, an arc, a cut or a fist is told as a block (`{t: 'fend'}`), with the halberd's steel. No hit marker.
- His last man down, he comes: `bot/halberd/chief.ts`, a third faster. He follows an attack with a swing or two, or steps out of
  reach and in again, more often from half his health down. The warnings (36 and 33 ticks) are whole:
  he chains by cutting short what follows a strike (`Kit.flow`, `gun/swing.ts`). He follows nobody who stumbles.
- A cut makes him stumble, then not again for `firm` ticks, nor in a special; a parry always does. No hit takes more than
  4 hp (`CHIEF.most`). A glory kill takes his men at 3 hp or less, as anyone, and never him (`mayTake()`; no prompt, no glow).
- He has no pose of his own yet for a shot turned aside, for sending his men, nor for standing on his guard at the centre.

### As a boss (the user, 2026-12-30: "do it like a boss with a visible health bar in yellow and special attacks")

- **Health**, by the class he is met with (`CHIEF.hp`): 240 for the marine, 130 for the ninja, 255 for the Hunter, the most the wire holds. Shots hurt him as
  anyone, his specials included; his men's is `GUARD.hp`: 6 for the marine and the Hunter, 5 for the ninja (3 before).
- **Bar**: the bosses' own (`hud/boss/view.ts` `alone()`), in yellow, "Captain of the Guard": from the moment he comes alone until
  he is beaten, or the player is down. The one exception to the level's rule of no text and no HUD.
- **State**: `CavesWire.chief`, a `Duel` (`src/shared/caves/chief/state.ts`): `hp`, `of`, `act` (`SPECIAL`), `t` (ticks since it started), `low`
  (told below half his health), `rings` `{x, y, z, t}` and `blades` `{x, y, z, yaw, t, back}`. It is in each snapshot whole, so a page that
  comes back has all of it (`protocol/chief.ts`: 5 bytes, 7 a ring, 10 a crescent). A player's health on the wire is still 31 at most: the chief's is here.
- **Specials** (`chief/data.ts` for every number, `room/chief/specials.ts` for the rules), told, then an opening in which cuts and shots
  count double. Never the same twice running, and between two of them one of his two blows, or 6 s. Ticks from the start:

| Special  | Warning                                | Blow                                                                          | Below half           | Open after | Got out of by                         |
| -------- | -------------------------------------- | ----------------------------------------------------------------------------- | -------------------- | ---------- | ------------------------------------- |
| SLAM     | 48, crouched, then a leap of 45        | 93: a ring at 8 m/s to 16 m, 0.5 m high, 3 hp                                 | a second at 144      | 60         | a jump, a wall                        |
| CRESCENT | 48, the aim set from 36                | 48: a flat blade at 12 m/s, 1.3 m each side, 0.55 m high, 3 hp                | a second at 96       | 48         | a step aside, a jump, a rock, a guard |
| WHIRL    | 54, turning faster and faster in place | 54 to 204: at 4.5 m/s, 2.5 m round him, 2 hp and thrown off, once in 45 ticks | sooner after another | 90         | running off                           |

Its blade dead, the whirl turns him on `WHIRL.lands` more, slowing down, and stops him facing where the man then was (`leftTo()`, `landed()`; the user, 2026-12-31): his
winded face is seen. He does not turn after him from there: walking round him pays.

- A katana's or a sabre's fresh guard sends the crescent back at him: 4 hp, a stumble, his special broken off. A guard up for longer only stops it.
- The ring is the Dreadnought's (`boss/dread/ring.ts`, `Wave`), the crescent Kazehime's (`boss/kaze/gales.ts`, `crosses()`), each with his numbers.
- His moves (`guards/data/{slam,crescent,whirl}.ts`, keyed in seconds, their other numbers in `specials.ts`; `guards/specials/moves.ts` lays them on his rest pose): the slam crouches, leaps
  arched and drives the blade in ahead of him at the tick, then pulls it free; the crescent winds up on his back foot, hips first, and its
  second comes on from the first, off the other side; the whirl turns him with the blade under 0.95 m, his feet stepping round,
  then leaves him bent on the shaft, a fist on his thigh. Broken off, each fades from where it was. `npm run pose-report -- --role guard
  --move chiefslam` (`chiefslams`, `chiefcrescent`, `chiefcrescents`, `chiefwhirl`, `chiefstopped`), and `motion-report` the same.
- On the page: `src/client/guards/specials/`. `clock.ts` runs the ticks on between two snapshots; `pass.ts` blends the ring and its crack, the
  crescents, the whirl and a crescent's burst over the finished scene, with the halberds' blades (`guards/energy.ts`, `Decor.lasers`), at the rule's own
  radii and heights, by ticks alone; `blade.ts` charges his blade and dims it while he is out of breath; `lights.ts` is what they throw on
  the grass, two lights at most. His sounds are his own ("Sound" below).
  `npm run shots -- --target chief-specials --pixel --cams slam --frames 180 --fps 30 --warmup 0` (`crescent`, `whirl`, `parry`, each `-low`, `-side`, `-over`; `whirl-met` from the man's place; `slam-dies`, `crescent-dies`, `whirl-dies`: put down in the middle).
- `caves-report --from 5`, 8 seeds a class (2026-12-31, his men at 6 hp), each time 24 runs won of 24. The time on the chief has his wait
  before the duel (`LULL`) in it. `--leave` has the machine walk past the third weapon: the fight stands without it.

  | Class  | Before it: deaths, chief | Taken: deaths, chief | Left (`--leave`): deaths, chief |
  | ------ | ------------------------ | -------------------- | ------------------------------- |
  | Marine | 0.6, 52 s                | 1.1, 58 s            | 0.6, 57 s                       |
  | Ninja  | 0.1, 49 s                | 0.6, 54 s            | 0.6, 55 s                       |
  | Hunter | 0.8, 42 s                | 0.0, 50 s            | 0.1, 50 s                       |

  The slam and the crescent take 3 hp, the whirl 2: none of them kills from full health by itself. An arrow at full draw takes
  `CHIEF.most` like any other hit: nothing ends him at once.

- **No safe place on a trunk** (the user, 2026-12-31: "you can climb on a rock of the scenery and kill everyone without doing anything"): the men and
  the chief strike at one up on something as on the ground, 2 m over their feet at most (`HUNT_Y`), and the blade meets feet up to 1.8 m. On a fallen trunk
  (1.1 m) the first blow lands within 4 s from the men, 8 s from the chief alone; measured on every raised place of the plain, all up to 1.5 m are
  struck within 10 s, and those of 2 m or more are not always. Their aim goes up at him (`Bot`'s `up`, the caves alone), and a blow that lands, a halberd's or the whirl's, throws him down on the
  lowest side at 8 m/s (`PERCH`, `room/caves/perch.ts`); against one up there the chief keeps to his halberd and his whirl, as his ring and his crescent pass
  under him. The palace's guards are as before. `perch.test.ts` stands a man on each trunk.
- He waits at the centre for a special only while one can reach the player (`open()`): else who stood behind a rock, or 13 m off after a crescent, held him there for good.

### He gets away (the user, 2026-12-31: "beaten, he teleports away in a cinematic, with a last line of defiance", to be met again in the palace)

- He does not die in the caves. The blow that would take his last health leaves him up with 1 (`yields()`, `room/caves/ward.ts`), untouchable
  (`spent()`), his special, rings, crescents and swing over: no frag, no death, no body. The palace's guards and his own men die as before.
- As that tick ends (`flees()`, `room/caves/escape.ts`) he is put on the ground under him, his face to the player, all shots in the air are gone, and the
  scene `escape` starts: a cinematic of 7.6 s (`SCENE_TICKS`), which any key skips, once a match. His bar goes with it.
- At its end, or skipped, he leaves the room (`vanish()`), his ambush is over and the ship starts to come. A level without the scene (the tests') has him gone at once.
- The player down in the same tick: no scene, and the fight starts afresh as after any death.
- On the page (`client/caves/cast/escape.ts`): the room's own chief plays it, found by `PlayerInfo.chief`. Its moments (`escape.data.ts`): his line at `SAYS`
  (1.6 s, "soon" ends at 5.35 s), the energy gathers from `CHARGE` (5.15 s), he is gone at `VANISH` (6.15 s: not drawn from then on, `Act.hides`, nor in the
  frames that lag behind the scene's end), the empty place till 7.6 s.
- His acting (`beaten.ts`, moments and breath in `guards/data/beaten.ts`): thrown back by the blow, he drops on his left knee and catches himself on his
  halberd, gets his breath with his head hanging, raises it for his line, then plants himself and pushes up on the shaft till he is gone; his blade fails with
  the blow and lights again from `CHARGE`. It is laid on his guard as any `Part` (`guards/stage.ts`); its `lays` pins what the ground holds, his knee, his feet
  and the butt of his halberd (`Own.kneel`, `Own.stick`; `guards/move.ts` puts his hips and his hands by them), so none slides. He goes on from whatever the
  last blow found him in: the pose and its blow fade over `TAKEN`, he comes round to the player over `TURNS`, and falls if he was in the air.
- His face and his lips: `defies.data.ts`, keyed on the recording as those of `threat` (`speech.ts` plays both). A new recording needs them set again.
- The camera goes on one rail (`railOf()`, `seenAt()`, keys in `RAIL`): all of him, within 1.4 m of his face for the line, then all of him, 1.5 m of ground round him
  and the air over his blade from before `VANISH` on. The first way round him in `CAMERA` that is clear from its start to its end (`STOPS`) is taken, and kept
  while it stays so; no ray meets a bush, so `day/bushes.ts` keeps where they stand, and of the clear ways the one with the fewest leaves before him wins. The player's own body is not drawn.
- His teleport (`client/guards/going/`, its numbers in `guards/data/going.ts`; the user, 2026-12-31: "it needs a light effect") keeps the rhythm of its
  sound, all of it worked out from the seconds since `VANISH`. A white core of light grows at his chest over the second from `CHARGE`, in a red halo with soft
  shafts; it lights him, the grass and the rocks (`Act.light`, one point light), beats ever quicker (under three times a second, 14 % at the most: no
  strobe), and he drinks up to 48 % of the daylight meanwhile, or no light would read in full sun. A ring closes round him on the grass, eight thin arcs and
  72 grains are drawn in to him. His face stays clear of it: the core is at 0.84 m, his head over it.
- In the last 0.13 s he falls in on himself, his halberd with him, to that point: `Part.folds` (`guards/stage.ts`), `going/fold.ts` for the frame's own vertices,
  `Draw.o` and `FOLD` in VERT for the store's, a code the caves alone compile. One burst as he is gone, white-hot, red at its edge, shut to a point in 0.16 s; then a ring
  that runs out over the grass, a few sparks, a red glow and a scorched ring, all gone 1.3 s after him.
- It is a few more kinds in the three programs of his specials (`specials/glsl.ts`), on their meshes: no program nor buffer of its own, at most 6 draws (8 in the pixel mode)
  and none outside the scene. What is red hides the grass behind it: added over green it were yellow.
  `npm run shots -- --target caves-scenes --pixel --cams escape-teleport --frames 78 --fps 25 --warmup 1`.
- Gates: `npm run pose-report -- --role guard --move chiefbeaten` (from his guard) and `chiefbeatenwhirl` (out of his whirl), the same with `motion-report`.
  `npm run shots -- --target caves-scenes --pixel --cams escape,escape-rock,escape-edge,escape-far,escape-gone`.

## The guards' outfit (the user, 2026-12-29)

The Dictator's elite guard on an ordinary marine's body (`src/client/guards/`, numbers in `data/`): a closed helm with a
slit and a gold crest, a whole suit of black plates edged in gold, a purple tabard and a cape to the calves, his halberd in hand. It
takes the place of the marine's own plates (`RANKED.cover` 0). Built after a blockout and the exile's picture (#1225).

- He is met again in the Dictator's palace, at the head of his last wave, and dies there (the user, 2026-12-31; [BOSS.md](BOSS.md), "Their chief").
  His fight is the same code there, his health and his places its own.
- Who wears it: `setGuards(ids, leads)` in `guards/state.ts`, a set of player ids on the page, empty by default. It needs the marine's
  role, the man's body, a map without space helmets and the caves' chunk loaded; anyone else is drawn as he was. It is no class,
  no skin and nothing on the wire: the roster's kinds tell the page (`survival/crawler/kin.ts`). His own body in first person is not dressed.
- Their chief: the same builders with `LOOKS.chief` of `data/look.ts` (wider gold, ridges, a longer
  hemmed cape), and no helmet (the user, 2026-12-30: "we will see his face"): his face, scar, dead eye and long white hair are in
  `chief/`, numbers in `data/chief.ts`. He is the one who speaks in `threat`, and in the fight the one the room calls so (`PlayerInfo.chief`), up or
  lying dead. `setChief(id)` is the shots page's.
- Their halberd is their only weapon (the user, 2026-12-29), and theirs alone: no rack, no rank. The rules are in
  `src/shared/halberd/`: a guard's `Kit.halberd` makes the katana's code read its two attacks (`ATTACKS`) in place of the cuts.
  FIRE thrusts (strikes at 0.6 s, 3.2 m, 11 degrees each side, 3 hp), FIRE with LEFT or RIGHT swings (0.55 s, 3 m, 75 degrees,
  4 hp). A thrust's aim is set 0.15 s in (`COMMIT`), so a step aside leaves its line; a step back leaves the swing. The
  katana's guard and parry work on both; no charge, chain, special, saber lock nor glory kill.
- The bots (`src/shared/bot/halberd/`) plant their feet to strike, rest between two attacks, and never start one within `APART` of a
  mate's nor on a man who stumbles.
- Its look (the user, 2026-12-30): a gunmetal staff with a gold emitter, its edge, point and beak of blood red energy, painted (layer -2).
- It is drawn by `halberd.ts` in both hands (`poled()` in `attack.ts`); `Runner.pole` tells the attack, how far through it he is
  and when it strikes. How he moves with it (`Runner.bearing`): `bear()` in `bearing.ts` works out once a frame a row of numbers
  (`data/moment.ts`: hips, trunk, head, feet, the leading hand, the shaft's way, the grips, the blade's turn), the living carry
  (`data/carry.ts`) under a blow or a parry's stumble (`data/blows.ts`) or what a scene asks; `borne()` in `move.ts` lays it on the
  gait's pose. The blows are keyed by the share of the way to the strike (-1 to 0) and back (0 to 1), so `ATTACKS` may be
  retuned alone. As drawn the point is 2.9 m ahead of his centre as the thrust strikes, the swing's 2.4 m, and 2.8 m as it goes round.
- As he goes down it falls from his hands (`drop.ts`), lies flat by him and sinks with him; nobody picks it up.
  `setHalberd(id, 1 | 2)` is the shots page's.
- It is in a chunk of the guards' own (`guards/index.ts`, `guardsKit.guard`; 2026-12-31), which the caves and the Dictator's palace
  load (`guards/kit.ts` `guarded()`), built into the store while the match loads (`guard.steps`). Their chief's head and specials are
  in it too (`guards/led.ts`): the palace has him as well (the user, 2026-12-31).
- The cloth (`cloth.ts`) is worked out each frame from the solved skeleton: hung from the chest, put off each limb, streaming
  after him as he runs, sunk on him when he lies on his face. `clear.test.ts` keeps it within 1.5 cm of the body and
  of every plate, standing, on the move and lying dead (`CLEAR=1` prints the figures of a move that fails). `attack.test.ts` keeps
  both hands on the halberd's shaft through its attacks, `move.test.ts` its reach, its smoothness and its fall.
- Its moves are in `src/client/pose/report/guard.ts`, for `npm run pose-report` and `npm run motion-report`
  (`-- --role guard --move poleswing`) and for `npm run shots -- --target guard-fight --pixel --move poleswing --warmup 1`.
- `npm run shots -- --target guard` (scenes `look`, `close`, `run`), `guard-dead`, `chief`, `chief-dead`, `halberd`,
  `halberd-two`, `chief-halberd`, `guard-fight`, `chief-fight`; a wave of them in the palace, `palace-guards`.

## Sound (`src/client/sfx/caves/`)

- In the caves' chunk (`cavesKit.createDen`), made while the match loads (`Den.ahead()`), told of each frame by
  `play/frame/camera.ts`. How the sounds are made: `data.ts`; when, where and how loud: `mix.ts`. The rock's echo is laid in the
  samples (`cavern()` in `render.ts`), so it costs nothing as they play.
- The way out of the gorge blown behind him, `CAVES_ROCKFALL` (`rockfall/`, the user, 2026-12-31): one sound of 3.8 s, noise alone, with
  no tone, ring or echo: a muffled thump, heavy blocks on the ground, dull and dead in a tenth of a second, that grind on each other,
  then dust and gravel that thin out. Played once, on the blast's frame, at the foot of the fall: `audio.play(SOUND.CAVES_ROCKFALL, at)`.
  The first rocks land `ROCKS` (0.32 s) after it, the pile shuts the way at `BURIED` (1.5 s), a slab at each of `BIG`: what is drawn follows them.
- The warning, `CAVES_WARN`, is for a drop on him and nothing else: placed at the diver, 3 to 6 dB over his own pistol,
  higher than any gun. The claws overhead are heard of one at a time, and only of those that move.
- The scenes' cues follow the cast's own beats (`scenes.ts` reads `latched.data.ts`, and `guards/data/threat.ts`: the chief's butt on the ground, each man's
  plates and foot): moving a beat moves its sound. A skipped
  cinematic takes its sounds with it.
- His own feet (`feet.ts`; the user, 2026-12-29: louder, with a reverb): his steps, jumps and landings play on `Den.feet()`, 8 dB
  over their level on any other map, with the rock's answer in the sample (`STEPS_NEAR`, 1 s, in a passage; `STEPS_HALL`, 1.5 s, in
  a hall 6.5 m high or more); 5 dB over it and dry in the clearing. Still under the claws overhead within 8 m, and 13 dB under
  the warning.
- The ship (`ship.ts`) is a heavy military helicopter, low and grave (the user, 2026-12-29: "like a helicopter's throb"): 10
  (Krigare), 11 (Terran) or 12 (Hyoko) slaps a second, 14 at most at full power, its energy at 40 to 160 Hz, the slaps' edge at
  200 to 500 Hz for small speakers, nothing that whines (`ENGINE`). Nothing of it is heard before the last guard is down (the user, 2026-12-29: the guards first, then the ship); then it comes down
  (`COMES`, heard where `ARRIVES` in `arrival.data.ts` has it, on the clock it is drawn by): its feet, its ramp's catch and the ramp heard home follow `LANDS`, however long the landing takes, its load gusting on the way (`COMES.gusts`), then it idles. The scene `leave`
  has a sound a phase (`LEAVE`): the turbines take the load, the ramp home, the air it pushes down.
- The call: `evacVoice(faction)` (`src/client/voice/evac/play.ts`) gives the sprite and the clip for `RadioCall.voice`;
  made by `scripts/evac.py`. The Krigare and the Hyoko hear their mentors; the Terrans' is a woman, a pilot, panicked, who
  begs him to hurry out of there (the user, 2026-12-29): Kokoro's `af_sarah`, which nobody else speaks with, quick, high,
  her voice shaking, gasping between phrases (`panicked()`).
- The pilot at the ramp (the user, 2026-12-30: "the voice of the pilot who presses you to get in, panicked"):
  `src/client/caves/pilot.ts`, called from `createCall()`; `RadioCall.pilot` has who, a drawn face (`look`) and the lines. The
  first as the ramp starts down (`LANDS.ramp`), two shorter, more frantic, 6.5 s apart (`PRESS` in `pilot.data.ts`), then
  nothing; each once a match, held back while he is down, none for a page that joins late, cut as he boards. Reyes for the
  Terrans; Shiori, a Hyoko whose composure cracks, a voice nobody else has; for the Krigare their mentor himself, his name, picture and
  voice as in his call (the user, 2026-12-30) (`scripts/pilot.py`; the words are `PRESS` in `demo/conquest/caves/words.ts`). One sprite a faction
  (`src/client/voice/pilot/`), fetched as the level loads. By the ramp they are 11 dB over the engines past 300 Hz, so the
  engines are not lowered.
- The guards' scene, `threat` (the user, 2026-12-29: "a guard threatens us"): their chief says "End of the road, convict. The Dictator
  wants you dead." from 3.7 s, his face on the screen, to 7.6 s, the same for every faction. A bareheaded man of 55 to 60, cold
  and slow, as clear as the Terrans' mentor, a villain's voice (the user, 2026-12-30: "not loud enough and odd"; final, his choice
  among five): Kokoro's `am_adam` for the timbre, `bm_lewis` for the melody, 96 Hz by itself, no pitch processing, no helm
  (`scripts/guard.py`). At the player's ear he is 4 dB over the mentor in the briefings, 6 dB at 1 to 4 kHz, 14 dB over the
  clearing's wind and insects. Its sprite
  (`src/client/voice/guard/`) is a chunk of its own, fetched and decoded as the level loads; `Audio.line()` places it at his
  head and returns what cuts it, called as the scene ends, skipped or not. `THREATENS` in `mix.ts`.
  His face speaks it to its last word (`caves/cast/speech.ts`, keys in `speech.data.ts`): set on this recording, a new one needs them set again.
- The scene `escape` (the user, 2026-12-31: beaten, he teleports away with a last word of defiance): "This is not over, convict. We will meet
  again... soon.", the voice of his threat to the last number and as loud, said quicker, 3.79 s. `scripts/guard.py` has three readings
  (`READINGS`; `READING` is the one written): C, the user's choice (2026-12-31), runs on, "not" and "will" stressed; A holds "soon" back,
  B is short of breath. The sprite is `src/client/voice/guard/parting.ts`, loaded with the level.
  - He vanishes to `CHIEF_VANISH` (`halberd/chief/vanish.ts`, rendered by `fold.ts`), no longer the halberds' torn current (the user,
    2026-12-31: "less saturated, more science fiction"): a clean machine that folds space. A field gathers for a second (`GATHERS`), its
    pitch and its pulse climbing, he falls in on himself in one deep drop of pitch, next to nothing, then a glitter that dies away. No shaper at
    all: tones, air through a sweeping comb and grains, summed; the weight is the lows' and `glue`'s. No pitch stands still, so no hum, no
    note, no tune. This smooth implosion is the user's choice of three (2026-12-31). Under "soon" it stays 10 dB below him from 300 Hz to 4 kHz.
  - `escapePart({ line, vanish, at })` (`caves/escape.ts`) makes the scene's part of the cast's own moments (`SAYS`, `VANISH` in
    `cast/escape.data.ts`), at the chief's place in the room, his voice at his face as he kneels (`CAMERA.face`): the sound starts `GATHERS` before
    `vanish`, so that its blow is on the frame he is gone. Its last glitter, 0.25 s, dies away past the scene's end;
    skipped, the scene takes both with it, as any other. Levels: `ESCAPES` in `mix.ts`.
- Round it, sounds the game has: each footfall of their run in, counted along the cast's own ways (`footfalls()` in `scenes.ts`), is a
  boot (`STEP`, lower) and the plates it shakes (`STEP_METAL`, higher, fainter); three rifles brought to bear (`FLAK_SNAP`) as the
  player is seen before them. Nothing but his voice while his face is on the screen.
- The guards' halberds (`src/client/sfx/halberd/`, in the guards' chunk: the palace hears them too, `play/den.ts`), a laser weapon's since 2026-12-30 (the user): a rough arc and its sparks
  (`current.ts`), no pure hum. Each attack is told as it starts by a cue of its own, heard from behind: the thrust's a charge, high
  and rising, let go at the strike in one dry discharge; the swing's a low, wide breath, then a sweep handed over from the guard's
  right to his left (its two takes are its two sides). They carry as far as he can come from (`NEARBY`, `presence/data.ts`). The
  strike is at the attack's own tick (`LEAD`): retuning `ATTACKS` moves them. A blow broken off cuts its sounds.
- One hum for all the guards on their guard, a loop placed between those within 5.5 m (`NEAR`), silent with none alight and while
  a scene plays, as all their halberds are: nothing under the chief's words. As one dies his blade runs down (`HALBERD_OFF`), and
  the shaft and the head, steel still, knock when each end meets the floor as drawn (`hearDrops()`, `guards/drop.ts`).
- Their chief's specials (`src/client/sfx/halberd/chief/`, the user, 2026-12-30), the same laser weapon, bigger: `slam.ts`, `crescent.ts` and `whirl.ts` what they
  sound like, `mix.ts` when and how loud. Everything goes by the ticks and lengths of `shared/caves/chief/data.ts`: retuned there, they follow.
  - Each warning is known in its first 0.2 s, from behind: the slam's two iron knocks and a charge that climbs (250 Hz to 1 kHz), the
    crescent's dry, broken crackle (2 to 8 kHz) that holds still once his aim is set, the whirl's even flutter (500 Hz to 2 kHz)
    that whirs up. They carry 24 m (`TOLD`, `presence/data.ts`). For a second blow below half his health it is told again at once.
  - The slam: next to nothing during the leap, then the blow, the loudest of the fight. Its ring, the crescents and the whirl are
    loops that go where they are drawn, the ring heard from its nearest point to the player; their pitch falls as they go by, far more than
    the air would have it (`bend`). The blade in the whirl sweeps by once a turn (`PASSES`), louder as he nears.
  - A crescent sent back rings over the parry's own steel, and bursts as it is gone within 3.2 m of him (`HOME`). The whirl over, it runs
    down and he pants as long as he is open: the signal to strike.
  - His grunts (`scripts/grunts.py`, `src/client/voice/guard/grunts.ts`): his voice of the threat, no word, pressed; two
    a special at most, never the same twice running, and one of pain as he passes half his health. The only recording.
  - His bar comes with one low knock of his halberd and its arc catching (`CHIEF_COMES`), placed at him: no note, so no music.
  - None of it saturates (the user, 2026-12-31: "very saturated"). `drive` in `current.ts` is on a sound brought to its peak
    first: 1 is next to clean, 2 already torn. Weight comes from `glue`, a slow gain that adds no harmonic, never from more
    drive; what `forge()` is given stays next to 1 in all. The worst of the fight (two slams at 2 m, his ring, hits, the own
    rifle) sums to -3 dB, where the master's limiter starts (`limiter.ts`): a sound made louder is weighed against that.
- The own wound comes with the newest snapshot, a guard being drawn 0.1 s behind (`INTERP_DELAY`): the blow is laid to him who
  can have struck it (`BLAMED`) and heard as his blade is seen to strike. The game's own thud and cry (`combat/frame/own.ts`)
  stay with the wound. One on another is in `melee/index.ts`; one blocked or parried in `combat/fend.ts`, in place of the
  katana's steel.
- No music at all in this level (the user, 2026-12-29), nor the map's in its place: `createDen()` takes the music's bus
  (`Audio.stage()`) and leaves it silent. The menus' theme has a bus of its own and is as in every match.

## The map (`src/shared/caves/`, arena key `caves`)

- About 150 x 120 m in plan, the gorge and the clearing east of the caves (60 x 120 m without them), and 35 m from the pit to the surface, folded on itself; one way on, small side pockets with a
  body to find. Every class can walk it. A fall into the stream costs a detour, never a dead end.
- No bare box and no straight corridor in the end: rock that bulges, floors that slope by steps, arches.
- Light tells the way: moss and mushrooms on the way on, crystals in the big rooms, daylight at the end.
- First a blockout: true sizes, routes, ambush places and a first rock shape; the scenery after the user's play.

The rock and the water are drawn by the caves' own shader code (`src/client/caves/rock/`): the grain, strata, cracks,
damp and moss are worked out from the point in space, so nothing stretches; the pools are part of the rock's skin; the
stream and its fall are one sheet blended in two passes (`stream.ts`, `water.ts`); the mist lies in the boxes of
`MISTS`. `npm run shots -- --target caves-foes --pixel` shows whether a xenomorph stands out of the dark.

What stands in it is drawn only, under `src/client/caves/`: the skin's own growth (`dress/`), the great crystals
(`crystals/`), what the daylight brings and the canyon with its sky (`day/`), the pieces set by hand round the fall, on
the first bend and in the nest (`set/`), and the dead on the finds (`dead/`, the runners' own bodies). A leaf carries its
own colour: under the glows' lights a white texture stays white, whatever its tint.

The flowstone (the user, 2026-12-28) is solid and drawn from one list, `src/shared/caves/flow.data.ts`: `NICHES` cut
in the walls, with a shelf at their back where crystals grow, and `FLOWS`, masses at the walls' feet (terraces, stands of
candles, columns). `layout.ts` fills three quarters of each mass; `src/client/caves/flow/` draws it whole, with skirts
round the blocks and pillars and curtains down the walls. Every piece is widest at its foot: the other way round it reads
as a mushroom of rock. `STRETCH` (`flow/data.ts`) gives each hall and way its two hues; the glows of the niches take
theirs from it, those placed by hand (`GLOWS`) keep to it (`flow.test.ts`). The lawns are `dress/lawn.data.ts`, their
groves of mushrooms `GROVES`.

## Played by a machine

`npm run caves-report -- --roles marine,ninja,hunter --seeds 8 --most 20 --verbose` plays the level from the first second to the
boarding, on the real room and map: minutes, deaths by part, kills, ammunition, where he got stuck. The seat
(`test/caves-run.ts`, `test/caves-hands.ts`) sees and strikes as a middling player: 0.35 s to react, an aim that strays,
180 degrees a second at most, no cheat. He gets out of 7 in 10 of a halberd's blows, goes round
a guard, and with a katana parries now and then; he shoots and cuts without a pause, never runs for cover, and learns nothing from a death. Of the
chief's specials he answers 3 in 4 (`test/caves-dodge.ts`): jumps the ring, steps out of the crescent or parries it, runs from the whirl; with a blade in hand he keeps off him until he has struck or is open. Through the drowned tunnel, where the bots have no way, it swims the middle
(`SWUM`). It knows the way, which a newcomer does not: read its minutes as the least the
level takes. Run it after any change to `places.ts` or to the caps, on 8 seeds a class at least: two seeds of one class
can be 3 and 12 deaths. The aim (2026-12-29): 1 to 4 deaths, no part above 2. `src/shared/room/caves/run.test.ts` keeps
one run finishable.

## Frame time

Monkey, seed 1, 6 minutes over the six parts, 2560 x 1426, pixel mode, vsync (2026-12-29): median 16.7 ms, p99 19.7,
0.8 % of frames over 20 ms, CPU median 5.0. Before the rock hid what is behind it and the first bodies were built at load:
p99 22.4, 4.4 %, and a freeze of 460 ms at the river. `npm run perf -- --monkey --maps caves --seed 1 --minutes 6 --tries 0`.

## Lots

1. Rules, finds, ambushes, checkpoints, screen; the jails' code leaves the branch (`builder`).
2. The blockout (`level-designer`), beside lot 1.
3. Ceiling: moves and bots (`builder`), its poses (`animator`). Then the user plays.
4. The two scenes (`animator`), the cave's scenery (`level-designer`, `render-engineer`).
5. The way out: the ships (`sculptor`), the clearing (`level-designer`), the call and the boarding (`builder`), the lift-off
   (`animator`).
6. Sounds, screams, words (`sound-designer`); the story picture, offered to the user first.
7. Perf monkey, budgets with the user, PR (`release:minor`).
