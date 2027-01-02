# Landfall – Assault: the landing (the user, 2026-12-19)

An asymmetric mode for Landfall. One team lands from the sea in barges, crosses a beach under
fire and climbs a hill held by the other team, whose two bunkers each mount a laser machine gun.
The attackers win by taking the summit. The feel of a beach landing under fire, but our own map,
look and weapons: nothing copied from any game's level, characters or art.

## Decisions (the user, 2026-12-19)

- **Where.** Assault replaces capture the flag as Landfall's default everywhere: quick play and
  conquest. Capture the flag on Landfall stays in the mode list.
- **Map.** A new, dedicated, asymmetric map (key `landfall-assault`). The symmetric Landfall map
  stays untouched for capture the flag.
- **Phases.** The summit is locked while both bunkers hold. The attackers neutralise one bunker
  (hold its zone), then hold the summit.
- **Machine guns.** Mounted by a player or a bot, never automatic. A defender mounts it; once a
  bunker falls, an attacker can mount its gun and turn it on the hill.
- **Cover on the beach.** Props to hide behind, in rows from the water to the hill's foot.
- **Shell fire.** Explosions at random spots of the beach that deal damage.

## Proposed defaults (to confirm in play)

- Two rounds, sides swapped; the team that takes the summit faster wins. A round the attackers
  do not finish counts as its time limit.
- A round lasts 6 minutes at most.
- In the conquest, one round of 5 minutes (`Rules.landOnce`, `ONLY_ROUND`; the user, 2026-12-24: two
  were too long): the attackers win with the summit taken, else the defenders do, with no draw. The
  player lands when his attack on a rival's lesser Landfall land draws it (`landingOn()`; the user, 2026-12-31), and defends
  Landfall's capital against a counter-attack. Before he lands, his mentor speaks from the frigate's deck, in place of the
  usual briefing (scene `landing`, `?conquest=landing`). Battle and
  multiplayer keep the two rounds.
- Attackers respawn in barge waves, one about every 10 s; defenders respawn behind the crest, 10 s
  after a down (`DEFEND_DOWN`; the user, 2026-12-22, 5 before), 14 s once the summit is unlocked.

## Frame

Metres, y up, the water's surface y = 0, as Landfall. The attack runs along +x, from the sea to
the land; the map is not mirrored.

| Band            | x           | What                                                    |
| --------------- | ----------- | ------------------------------------------------------- |
| Open sea        | −125 .. −45 | barges set out at x ≈ −104, drawn sea past it           |
| Shallows        | −45 .. −20  | barges ground at x ≈ −26; wading, swimming deeper       |
| Beach           | −20 .. 70   | 90 m of sand, a bank half way, uneven cover, shell fire |
| Seawall         | 70          | a 2.2 m wall, the last cover; climbed, with gaps        |
| Cliffs, slope   | 75 .. 135   | cliffs to y 29 at x ≈ 97 .. 104, then sand and a trench |
| Bunkers         | ≈ 105       | two on the clifftop, z ≈ 36 and 84, floors at y 30      |
| Summit          | 135 .. 150  | a plateau and the command post, the final zone          |
| Defenders' rear | 150 .. 175  | spawns behind the crest, out of sight of the beach      |

Width along z: 0 .. 120, closed by headlands (rocks) at both ends. The slope's walkable angle,
the paths' steps and the climbs are checked against the real physics by the `level-designer`
(rules: [level design rules](PLAN.md#level-design-rules-every-map)).

## The cliffs (the user, 2026-12-22)

"Put the bunkers much higher, on cliffs, with a platforming game on the cliff's rocks to climb up to
the summit". They replace the blockout's hill, gullies and spurs below (`src/shared/beachhead/cliff.ts`,
`climb.ts`).

- A natural sea cliff, not a terraced quarry (the user, 2026-12-22): sixteen blocks along z (`BLOCKS`),
  each with its own ledges, two to four walls of rock, tilted and broken where two blocks meet. The two
  bunkers' headlands stand proud, four chimneys run from the beach to the top beside the climbs, the
  edge of the clifftop goes from y 29 to 30.7 outside the climbs and the guns' fronts.
- The rock is boxes in the physics: a body walks up any slope of the relief, so its steep part hides
  inside them. The rock is broad facets 2 to 6 m wide (`CORNERS`), their corners leaning, no two
  alike side by side; the boxes follow them in strips 0.25 to 1 m wide (`ROWS`), the headlands cut to
  the face that stops a body (`heads.ts`): `solid.test.ts` holds drawn and solid together. Bunker floors at y 30, the summit at 37.5.
- Fallen boulders at the headlands' foot (`scree.ts`), solid, too low to reach a ledge from; the stones
  round them are drawn only. No fern grows on the way to a climb.
- Three climbs in bays facing the seawall's gaps. The easy way takes three moves a wall (a jump, a
  jump, a pull up), its ledges near y 10 to 11, 17 and 23, at other heights in each bay; the hard one,
  on the upper three walls, a double jump onto a tall column and a pull up. The columns are paler, bare
  stone: the climbs read from the beach. Each wall's top is a ledge out of both guns' sight, and a slip lands on it. The bots take
  the easy way only. A move rises 1.6 m at most or 2.1 m at least: between the two the hands find no hold.
- Each gun aims 45° down (`GUN_DOWN`, 25° before; the user, 2026-12-22) over a sill cut to 0.4 m: a
  runner's chest is in its fire from the shore to the seawall, cover aside, across its whole arc. The rock's
  lip 2.3 m before the pivot masks what lies past x 74: the cliffs' foot and the climbs are dead ground.
- The slit and the rock 5.5 m either side of it are bounds (`Brush.sheer`): bolts and sight pass, no
  body. Past them two crags (`HORN_X`), 3 to 4.7 m over the clifftop, falling away
  from the casemate, close the way: over any jump, and no hold on them (`slick`).
- Two open nests (`nests.ts`) at the lip, guns at (104.2, 22.9) and (103.6, 69.6): each covers its climb's gap in
  the seawall, the bunkers' dead ground, and the beach before it; the north climb has none over it.
- Shells fall on the open beach alone, x −19 to 68, never past the seawall (the user, 2026-12-22), nor
  in a shell hole or behind the bank (`AssaultDef.hollows`): over 30 % of that band is left to them.
- Wire (`wires.ts`), 4 m wide: along both flanks of each bunker and across its back but for a mouth
  on the passage's line, and across the clifftop by each climb. `climb.test.ts` checks a way in 2 m wide.
- One rack of each weapon on the whole map, each on one team's `TeamDef`. 18 rear seats.

## The blockout (approved by the user, 2026-12-19)

Sketched in Blender, never shipped: `~/dev/tiny-fps-blockouts/landfall-assault.blend` (scene
"Assault", Blender x = game x, Blender y = game z, Blender z = game y), outside the repo with its
renders. The user approved the layout, then asked for no cubes or boxes anywhere: every piece in
the game gets a curved or bevelled silhouette, as the blockout's second pass shows. Its numbers:

- The hill is higher in the middle: crest about 28 m at z = 60, about 18 m at the ends; its foot
  waves along x 74 ± 4; a steeper bluff between x 85 and 115.
- Three gullies (z = 20, 60, 100, about 6 m wide, up to 6 m deep), the attack paths up the slope,
  each facing a gap in the seawall.
- The bunkers sit on spurs between the gullies at (104, 35) and (104, 85), about 19 m up (higher
  than first planned; check the climb is fair in play). Their fire crosses over the middle gully.
  Each is a round-fronted casemate dug into an earth berm, a wide slit under an overhanging visor,
  the gun on a pivot, sandbag wings each side.
- A zigzag trench lined with sandbags runs under the crest at x ≈ 121.
- The command post at (143, 60): a round concrete tower, a ring of sandbags, a mast, a dish, a flag.
- The beach: five staggered rows of cover at x ≈ 33, 42, 51, 60, 66, 9 to 16 m apart along z, lanes
  left open. Steel wedge barriers (were Czech hedgehogs), sandbag arcs three bags high, rounded
  rocks, shell holes with a sand rim.
- The seawall: a curved wave-return profile about 2.8 m high, on a gently waving line at x ≈ 70,
  gaps at z 15..25, 55..65, 95..105.

## The barges

Three barges side by side (z ≈ 30, 60, 90). Each carries up to 4 runners. It runs in from x ≈ −60
at 13 m/s and grounds at x ≈ 18 (6 s), its bow ramp drops, the runners run out into knee-deep
water, and it waits for the last of them (below). Model: the `sculptor`, from the approved blockout (the user,
2026-12-19: "too simple" first, then "perfect"): an 11.5 × 4 m hard-chine hull with flared sides,
vertical stiffeners every 0.9 m, a rub strake and a gunwale cap, tyre fenders, a hull number
plate; an armoured bow ramp (ribbed, side flanges, hinge drum, two winch cables) lowered to about
25°; a ribbed deck; a raised stern deck with a slanted armoured helm with view slits, two laser
turrets in round tubs, an exhaust stack, an aerial, louvres on the transom.

**The round's first crossing is longer** (the user, 2026-12-31: "the first landing must take longer";
the 9 s are the main session's). The barges of a round's start set out `LEAD` = 9 s further out, at the
same pace, before the 6 s run: 15 s to the sand, rather than 6. Their lane's `start` is tick 540
(`LEAD_TICKS`), so their run is negative until then (`runOf()`); riders walk the deck all the way. The
round lasts `LEAD` longer (`roundTicks()`) and its clock stands meanwhile (`Assault.left()`). A later
wave's barge runs in 6 s, and the waves stay every 10 s from the round's tick 0.

**Shells fall in the sea round them** (the user, 2026-12-31: "explosions close to the boat and shakes";
the figures are the main session's): 6 to 8 a barge from 2 s in to 1.1 s before the sand, 5 to 14 m off
the hull, on both sides and mostly ahead: 2 or 3 at 13 m or more while the leader speaks (`SPEECH`, to
9.5 s), which a close one would cover, then the close ones, nearer and nearer. Shown alone: they
hurt no one, and nothing is on the wire. `src/client/assault/approach/schedule.ts` works them out from
the lane, the round's side and the tick, so every screen has the same and a late joiner gets those left;
a later wave's barge has none. The water (`splash.ts`: a column, a flash, mist on the wind, a ring of
foam on the swell) is drawn by the storm's pass (`weather/pass.ts`), two draws a burst. Aboard, each
shakes the view (`SHAKE`) and knocks the hull for 0.4 s within `DECK_SLACK` of the feet (`rock()`, in
`barge/motion.ts`). `createApproach()` tells each burst once to its `onBurst`, for the sounds.

**It waits, its ramp down, until everybody has got off** (the user, 2026-12-22; the figures are the
main session's). The host holds a grounded barge while one living rider of its wave is on its hull or
its ramp (`src/shared/room/barges.ts`); it backs off 1.5 s after the last one left, and 3.4 s after its
grounding at the soonest. After 20 s aground (`STAY`) whoever is still aboard is set down on the
sand past the ramp, and so is anyone who stands on the deck as it goes (`carry()`). A wave (every
10 s) sails on the lanes whose barge has gone and the dead board those; when every lane is held, or
someone found no slot, the first lane freed sends its barge at once. So each lane has times of its
own (`src/shared/assault/lanes.ts`: set out, backing off, the last one's backing off), 4 bytes a lane
in the snapshot; where a barge is, its drawing and its sounds follow from them and the clock, for
a late joiner too.

**It comes only for someone** (the user, 2026-12-31: "the boat arrives and leaves only when characters
respawn, otherwise nothing"). At the round's start and at each wave, as many barges set out as the
attackers to bring ashore fill, four a barge (`sentOn()`, `src/shared/assault/lanes.ts`); none for
nobody, and a lane no barge has sailed yet has no barge (`IDLE`). The lane free the longest goes first.
When the dead come back does not change. Drawn, a barge sails off to sea until it is gone some 310 m
out, and one that is due is seen coming from 9 s before its wave: the client works it out by the
host's own rule from who is down (`src/client/play/due.ts`). Someone shot less than 9 s before a wave that no
barge was coming for yet has his appear part of the way in.

**The count of who is down** (the user, 2026-12-22: "the attackers' respawn timer is stuck at 2 s").
The host holds an attacker's `down` at 2 s until he boards, and a defender's until his rest is over,
so the veil counts by the room's own rules instead (`src/shared/assault/back.ts`, read by
`src/client/play/back.ts`): the next wave with a lane free and a slot left by the dead of lower ids;
the lane being freed when a wave is owed one; the round's end at the latest. While a barge someone
holds decides it, it says "Waiting for a barge", and "Out to the end" when the match ends first. The
owed wave (`AssaultState.owed`) is the spare top bit of the `firstFell` byte: no byte more.

**On its deck** (the user, 2026-12-22: "you cannot move in the barge, it is very jerky as it moves
forward, and you fall through its floor when it opens"; the figures are the main session's).
`src/shared/assault/barge.ts` has the bodies' side, on the hull's own numbers
(`src/shared/assault/hull.ts`, which the drawing and the gait read too):

- Running in, a rider walks, turns, crouches and jumps between the bulwarks, the closed ramp and
  the stern, and bumps into the others as anywhere. No weapon works. His step runs in the grounded
  barge's frame against its boxes alone (`sail()`), his place kept on a 1/4096 m grid there, so it
  comes back exactly from a snapshot's float32 and does not hang on the tick the host applies an
  input at. Who rides is told from where he is, over the hull (`aboardAt()`): nothing on the wire.
- Over the side he keeps the barge's speed, falls in the sea and swims; his slot is free for a late
  joiner.
- Grounded, the deck, the bulwarks, the stern and the lowered ramp are brushes of the world every
  body steps in (`shoreWorld()`), solid until it backs off: one walks down to the sand. Shots go
  through the barge, as they did.
- The eye and the deck are drawn at a clock of their own, one tick a step, eased toward the
  prediction's by 0.04 tick a step at most (`src/client/play/tide.ts`). The prediction's jumps by
  whole ticks with the network's jitter, 22 cm of barge each: the jerk. Once he is off, the barges
  ease back to the clock the others are drawn at.
- Bots stand still on the way in and run straight out over the ramp, round whoever stands in
  their way (`src/shared/bot/assault/ashore.ts`).

Heard (the user, 2026-12-22; `src/client/assault/barge/wake.ts`, sounds in `src/client/sfx/barge/`,
its own lazy chunk `wake`): each barge's diesel, a 2 s synthesised loop placed at its exhaust stack
(Loop.set() with a place), full within 8 m (on deck), falling 6 dB a doubling past it and gone at
160 m; spun down over 1.4 s as it grounds, silent on the sand, revved again 0.8 s before it backs off.
As it grounds, its ramp drops at the bow, once a wave: the latch knocked off, the chains rattling
out, and at 0.797 s, when the drawn ramp reaches the sand, the crash (boom, ringing steel, the
surf). Both from the round's clock (Predictor.landing()) and the lanes' times, as the barges are drawn.

## Cover on the beach

"The beach must be the main challenge of the map" (the user, 2026-12-22): 90 m, uneven on purpose. A
tight belt by the water (x −14 to 3); 15 m of bare sand; a bank of shingle (`BANK`, x 23, 2 m high,
three gaps), a line worth holding, the plasma gun's rack behind it; 18 m of bare sand; clusters (x 41 to 47); a
few last pieces before the seawall. Two ways of cover at least up each third of the width, no step over
24 m, and up each lane no more than 18 m between two places hidden from all four guns
(`beach.test.ts`). No line from a bunker's gun sees a whole path at once.

- Steel wedge barriers (the hedgehogs' boxes): low cover, its sloped plate hides a crouched runner
  from the front only in the drawing; the box is the hedgehog's.
- Concrete barriers on arcs, 1.4 m high (`ARC_HIGH`; 0.9 m until the user, 2026-12-22: "a little higher,
  one is easily hit behind them, even crouched"): crouched against one, on the sea's side, none of the
  four guns hits, with 0.15 m to spare; standing, the head shows. Jumped and climbed over, no more
  vaulted. A rock has such a place too; a wedge barrier, 1.1 m wide, hides from the guns within 20° of
  its front only (`cover.test.ts`).
- Rocks and burnt buggy wrecks (Landfall's rocks and buggy reused).
- Shell holes: hollows in the sand, cover when crouched or sliding in.
- The seawall: the last cover, climbed by parkour, with two or three gaps.
- Modern, not WWII (the user, 2026-12-21: "it looks very WWII, notably the stacked sandbags"): the
  sandbag arcs are drawn as precast concrete barriers (a safety-shape profile, an armoured steel cap),
  the trench's rims and the command post's ring as earth-filled gabion cells, and the hedgehogs as
  welded steel wedge barriers (the user, 2026-12-21: "oui en acier"): two galvanised tube frames,
  a deflector plate over the sea-facing slope, a hazard-striped top beam, skids
  (`client/beachhead/barrier.ts`, `hedgehog.ts`). Their
  ghost boxes are in `shared/beachhead/cover.ts` (bagBoxes()).

## The dune and what grows on it (the user, 2026-12-21)

"Add trees and vegetation", "clumps of trees, handled like Landfall's against lag", "clumps of
ferns on the hill", "a vegetated dune: sand with ferns and patches of grass at its summit"
(Normandy's beaches were only an example of the look; palms fit the map). The data lives in
`shared/beachhead/flora.ts`, the drawing in `client/beachhead/index.ts` and `clump.ts`.

- **Sand.** The hill is the beach's sand, drier and greyer (`COVE.sand`'s second colour); grass in
  irregular patches from x 116 up and over the plateau, all grass past the rear's wall
  (`turfAt()`, read by `client/landfall/shore.ts` through `Cove.turf`). The casemates' roofs are
  sand too. The patches are sand painted green: a real grass material is render work.
- **Ferns** in ragged clumps with gaps between them (a few banana plants), drawn like Landfall's
  undergrowth: in tiles near the eye, their far shapes to GRASS_FAR. Marram tufts dotted over the
  sand, from jungle `frond()` (the kit has no grass-blade builder), drawn with the far shapes.
- **Thickets of palms** (the user, 2026-12-22: "small bits of dense forest here and there", no
  leaf masses): seven or so, on the flanks and in the rear, palms 2.6 m apart at least (a body walks
  between), of several heights, bigger in the middle, each trunk solid, ferns and banana plants
  between them. Out of the map, the headlands' and the rear's palms stand in thickets too.
- **Kept clear:** gullies (ferns out of their floor), the legs climbed from the beach (marram
  aside) and the defenders' ways from the yard to each bunker's passage, the trench, 14 m round a bunker and along its passage, the command post, 4 m round a
  spawn, rack or pickup, the rear's yard; and every gun's fire lanes onto the beach (2.5 m either
  side of each line to a runner's chest on the sand at x 50 every 10 m and in each seawall gap,
  0.6 m under it).

## The frigate (the user, 2026-12-31)

"Make a frigate as scenery far off in the sea": `src/client/beachhead/frigate/`, scenery alone, still, with
no collision, light or fire. 126 m long and 41 m to its masthead, it lies at (-350, -125), its bow to the
lanes and a little to the beach: about 380 m from the shore and 480 from the bunkers, 80 m clear of the
southern lane's way out, off the far island's side. A pixel there is about half a metre, so nothing
on it is thinner than 0.7 m, and its hull goes 2.6 m under the water, past a swell's trough. Its sizes,
place and tones are in `data.ts`; the cameras are `shipsand`, `shipslit`, `shipslitnorth`, `shipdeck`,
`shipzoom` and `shipzoomslit` of `npm run shots -- --target beachhead`.

## Shell fire

- The host draws each shell's spot from the match's seed: every player sees the same shells.
- Warning: a rising whistle and a mark on the sand about 1.5 s before the hit.
- Damage: lethal within about 2 m, falling off to nothing at about 6 m; the blast throws a body
  as a rocket jump does.
- Where: the beach and the slope's foot (x 25 .. 85) only, never in a barge or at a spawn. Both
  teams are hit.
- Never where there is cover (the user, 2026-12-22): a spot within 4.1 m (`SHELL_COVER`) of the box of
  a brush that stands in the band and rises 0.6 m or more (barriers, wedges, rocks, the seawall:
  `coverBoxes()`, once a world) is drawn again. 28 % of the band is left, and under 0.1 % of the
  shells are skipped. A runner tight against his cover loses 7 of his 8 health at most. The shell
  holes in the sand have no brush: the map gives them (`AssaultDef.hollows`), kept off by 4.1 m past
  their rim.
- Pace: a shell every 0.8 to 1.3 s (the user, 2026-12-22: "raise the shells' frequency", "the beach
  must be the main challenge of the map"; 3 to 4 s before), so two are announced at once most of
  the time, at least 8 m apart (`SHELL_APART`). The fire stops when a bunker falls (the attack's reward).
- Effects: a sand spray, a camera shake, a ringing in the ears near a hit. Craters stay drawn
  for the round, not as relief (no change to the physics).
- As built (issue #964, the numbers in `shared/assault/data.ts`): the host draws the shells
  a little ahead of their warning (`shared/assault/shells.ts` drawShell(), `room/shells.ts`): a gap
  and a spot in `AssaultDef.shells`, from `hash()` of `Rules.seed` (0 without), the match's
  count since the room began, the round and the shell's index, so that a run replays; a spot within
  8 m of a barge lane's grounding point, a rear seat or a team spawn is drawn again (48 tries, then
  that shell is skipped). The spot is on the relief's sand, to the centimetre. The snapshot carries
  each shell from 1.5 s before its hit (`AssaultState.shells`, 8 bytes each, 3 at most, in
  `protocol/assault.ts`). Its burst, 0.3 m over the sand, takes 12 health within 2 m (through
  HP_MAX 8 and a full armour of 3) falling in a line to 0 at 6 m, from the nearest point of a
  body's axis, both teams, no killer; a brush that hides both that point and the chest hides him,
  as from a grenade. Who stays up stumbles away at 10 m/s and is lifted at 5 m/s, by the same
  share: the rocket's blast throws no one in this game, so the shell takes `stumble()`, the throw
  of the Hunter's ring and the katana. The first bunker fallen drops the shells not yet announced and
  stops the fire for the round; the next round starts it again.
- The client (`client/assault/shells/`, a lazy chunk with the landing's places): a red ring round
  the 2 m core and a fainter one at 6 m on the sand's slope, glowing and pulsing faster to the
  hit; a rising whistle at the spot; the rocket's fireball and a spray of sand puffs; the view
  shaken (`Effects.quake()`) from 1 at the burst to nothing at 24 m; a ringing in the ears under
  6 m, 0 to -14 dB; a scorched crater with a rim of sand for the round (40 at most, then the oldest shrinks away in 1.5 s).
  A whistle over others still heard is 6 or 9 dB lower, so that they do not add up, but for one
  within 10 m of the own player. The sounds
  (`sfx/shell/`) are synthesised as the other layers and banked by the chunk (`Audio.bank()`).

## The storm heard (the user, 2026-12-31)

`src/client/sfx/storm/`, a chunk loaded on this map alone (`play/match.ts`) in place of Landfall's calm surf, insects and gulls;
numbers in `data.ts`.

- Four loops of noise, 9, 7, 19 and 13 s: heavy rain (its hiss over 2 kHz, clear of the footsteps and the shells' whistle), its
  drumming on a roof, the swell, a gusting wind. Five rays straight up, one a frame, say how much of a roof is over the eye: the
  rain gives way to the drumming there, and under the water.
- The thunder of each strike the sky shows (`src/client/weather/strikes.ts`), at its `heard` time and from its side: near ones
  crack over their roll, far ones roll low. None before the player is in the game, none of those missed by a hidden tab.

**Bursts round the first barge** (`burst.ts`): `BURSTS`, three takes of a shell in the water (boom, column, water falling back),
and `KNOCKS`, two of the hull struck. The chunk banks them; the first barge's effects play them.

## The leader's words (the user, 2026-12-31)

On the round's first barge the own class's leader speaks: the Terran for the marine, the Krigare for the Hunter, the Hyōkō
for the ninja, nobody for a xeno. `scripts/leaders.py` reads the Krigare's and the Hyōkō's words in the briefings' own voices, whole band, firm and raised to
carry (the user, 2026-12-31: a first shout, thinned and pressed, "sounds filtered as in a radio message"; of three clean takes he
chose the firm one). `scripts/drive.py` gives Kokoro's own decoder the higher pitch and the held vowels; no low cut, no press
after it. The marine's leader no longer has the mentor's timbre (the user, 2027-01-01: "artificial acting, the timbre to change, too loud
against the war"): his words are a recording the user supplied, 2027-01-02, not read by Kokoro, which `leaders.py --given <recording>`
cuts, levels by a gain alone, encodes and times; it stays out of the repo. `leaders.py` writes one sprite a faction and `voice/leader/words.ts` (length and phrase times). `play/leader.ts` fetches
the own faction's on this map as soon as the roster tells the class. `chief.ts` has `say(at, eye)`.

While his words are heard the rest makes way, `under` dB lower (`MIX` in `chief.ts`, a level and an `under` each: 14 and -6 for the
marine, about level with the storm and the engine instead of 7 dB over; 18 and -8 for the two others): the bursts and knocks as they are played, the storm
(its thunders too) and the engines by a factor, `Crew.duck(now)`, which `play/frame/feel.ts` hands to `createStorm().frame` and
`createBargeSound().frame`. It goes down over 0.2 s and back over 0.5 s (`HUSH`) when he ends, is cut or a new round starts. The mix
stays under the limiter's threshold, so nothing colours him but the placing.

He stands at a front corner of the deck (starboard on the middle and right lanes, port on the left), off the slots and the
way to the ramp: decoration on the client alone (`src/client/assault/leader/`), with no collision, no name and nothing on
the wire. `crew.ts` shows him to whoever crosses on the round's first barge, and has him speak from 1.5 s to those aboard in
time for all of it. The match's first barges wait at sea, everyone aboard, until a first person has loaded and entered the game (`waits()`
in `room/assault.ts`, `FIRST_WAIT`: 60 s at most); dying or leaving the barge cuts him. `gestures.ts` writes his keys in the score of the phrases (2 is the third
phrase's start, 2.8 its end), so a new recording changes nothing there but the syllables' `beats`, when it rests elsewhere inside a phrase; `pose.ts` adds the swell, the breath and the shout.
At 12.3 s he turns to the ramp and braces, waves them out at the grounding and leaves with the barge. `play/leader.ts` builds his
body while the match loads. `Crew.burst(spot, aboard)` makes him duck from a shell in the water.
Render him with `npm run shots -- --target leader` (`scripts/shots/cameras/leader.mjs`).

## The bunkers and the laser machine guns

- Drawn in `client/beachhead/casemate/` (the user, 2027-01-01): board-cast concrete with its ties, rain
  and rust (two texture layers of this map alone, `texture.ts`), a stepped embrasure, steel round the
  slit and the door, blown sand over the roof.
- A concrete bunker half-buried in the slope, a wide slit facing the sea, a back door up the hill.
- The gun: mounted (key to use, the same to leave), fires a stream of laser bolts in a 100° arc,
  overheats after about 4 s of fire and cools in about 3 s. Its user is exposed in the slit.
- As built (issue #961, the numbers in `shared/assault/data.ts`): E (`KeyE`, the vehicles' key)
  within 1.5 m of the gunner's place (0.7 m behind the pivot `BunkerDef.gun`, 1.4 m under it)
  mounts a free gun of the bunker's holders: its defenders while it holds, its attackers once it
  fell. E again, going down or the gun changing sides gets him off; one gunner a gun. Mounted, the
  body stands at the gun, the look held ±50° round the seat's yaw and 25° up and 45° down, no other
  weapon. FIRE streams laser bolts (`GUN_BOLT`, 400 m/s as the rifle's rounds since the user, 2026-12-24: "as fast as bullets"; a
  vehicle's 120 before; 130 m) at 12 a second, `GUN_HP` 1 of the 8 health each (3, then 2 from that day, "reduce the damage a
  little"; 1 since the user, 2026-12-31: the landing was too hard): eight hits down a bare runner. The heat is
  whole: a tick of fire adds 3, a tick without takes 4, so 4 s of fire reach 720 and overheat it,
  and 3 s cool it; overheated it does not fire until cold. A held gun's heat goes by its gunner's
  inputs, so the client predicts it (`shared/assault/gun.ts` man(), `room/gun.ts`); a free gun
  cools by the room's ticks. The snapshot carries each gun's gunner and heat, 3 bytes
  (`protocol/assault.ts`).
- Zoom (the user, 2026-12-23): the right button or G held on a gun narrows the view from 70° to 35°
  (`GUN_FOV` in `play/constants.ts`, eased by `play/vision.ts`), the look at half its speed, no overlay.
  The camera alone: the bolts and the arc are the same.
- Heat shown (the user, 2026-12-23): the muzzles go from metal through dull red to orange
  (`assault/gun/redden.ts`, `REDDEN`), seen by everybody, and the gunner has a yellow bar at the foot of the
  view, red and marked OVERHEAT until the gun is cold (`assault/heat.ts`).
- Reticle (the user, 2026-12-23): a ring, four ticks and a dot, yellow edged in black, red while overheated,
  tighter zoomed (`assault/reticle.ts`); the other weapons keep their dot.
- Kick (the user, 2026-12-23): each bolt drives one barrel's muzzle 20 cm into its jacket, left and right in turn,
  on everybody's guns; its gunner's eye, roll (about 0.3°) and view width jolt with it, half as much zoomed
  (`assault/shake.ts`, `SHAKE`; about three times as strong since the user, 2026-12-24). The look never moves.
- Heard (the user, 2026-12-24: "not punchy enough"; `assault/report.ts`, `sfx/gunshot/`): its own heavy shot, with each kick
  drawn and so with no round trip for its gunner, a boom rolling off as a burst ends, steam as the own gun overheats.
- Shots seen (the user, 2026-12-23): a green flash and its light at the barrel that fires, and the green bolt drawn from
  that muzzle, for every gunner (`assault/muzzle.ts`, `Tracer.guns`).
- Open nests (`AssaultDef.nests`, 0 to 4; the user, 2026-12-22: "add 2 machine guns"): a nest's gun
  works exactly as a bunker's, and goes with the bunker `of`: its defenders' while that one holds,
  the attackers' once it fell. `gunsOf()` is the one list of guns the rules, the wire, the bots and the
  drawing go by, the bunkers' first. It is drawn on a tripod in place of the casemate's bracket.
- A bunker falls when the attackers hold its zone (inside and round the bunker) alone for about
  15 s. It stays fallen for the round; its gun changes sides.
- The defenders' banner (the user, 2026-12-23: "in the middle of the facade"; `client/beachhead/banners.ts`,
  `BUNKER_BANNER`): their faction's emblem on their team's colour, 4.4 m by 6 m, on the rock's face right
  under each slit, out of the gunner's sight, drawn only. The concrete under the slit shows 0.4 m and the band over it
  is 1.35 m high: too small for a banner read from the beach. Both teams' are built at load; the frame
  draws the holder's (`CtfScene.holder`, from the snapshot's `AssaultState.attack`), so they change with the sides.
  Cameras `banner*` of the harness's target `beachhead` (`2` at the end: round two).

## Weapons, seats and wire (the user, 2026-12-22)

The user's decisions: the starting weapons of the marine, the Hunter and the xeno; no bunker gun for
the xeno; a random spawn for the defenders, never the same place twice; barbed wire before the
bunkers. The rest, marked _default_, is the main session's of the same day, to confirm in play.

**Starting weapons** (`LAND_ARMS` in `src/shared/assault/data.ts`, given by `assault/arms.ts`), full,
at every spawn: a barge, the rear.

| Class  | Comes in with                                                      |
| ------ | ------------------------------------------------------------------ |
| Marine | the assault rifle with its grenades (in hand first) and the pistol |
| Hunter | the wrist blades and his pistol                                    |
| Xeno   | nothing: its claws                                                 |
| Ninja  | the katana and the shuriken (_default_)                            |

A new class taken in play gets its own at once. Racks work as before. A ranked room (the conquest's)
keeps its rank's weapons. The landing's bots go to no rack.

**The guns and the xeno.** The host refuses a xeno at a bunker's gun (`room/gun.ts`) and takes off it
one who turns xeno there; the client shows it no prompt; no xeno bot is a gunner nor goes for a
fallen bunker's gun.

**The defenders' seats** (`assault/rear.ts`). At a round's start and at each return, a seat of
`AssaultDef.rear` drawn from the match's seed, the match, the round, the player and his draws so far,
so that a run replays. Never his last one, from one round to the next too (a rear of one seat aside).
Of the others, one with no living body within 2 m (`REAR_CLEAR`, _default_), one just seated in the
same tick included; with none left, one of the least crowded. The host alone knows the seat: the
client's defender lies until its snapshot, as in deathmatch.

**Barbed wire** (`AssaultDef.wires`, `assault/wire.ts`). A run is a segment with its half width and
its height over the ground line between its ends. Feet within it, 1 m under its line at most, are
caught: both teams, every class. The figures are _defaults_.

- `WIRE_SPEED`, 1.5 m/s at most on the floor plane; no jump, dash, slide, tail leap or hold on a
  wall. In the shared step, exact on the host and the client.
- `WIRE_HP`, 1 health for each second spent in it since the last spawn, on the host, with no killer.
- It stops no shot, and no body over it. At a sprint one jump clears 1 m of height over 2.5 m of
  ground for a marine or a Hunter (top 1.2 m), 6.5 m for a ninja (2.1 m), 8.6 m for a xeno (2.5 m,
  4.3 m with its second jump): a run must be higher or wider than that to stop them.
- The bots' mesh has no floor in a run (0.45 m round it too), so their ways go round: leave a way
  round. One caught walks out by the nearer side.
- It is drawn as wide and high as what it holds (the user, 2027-01-01: "see it better and avoid crossing
  it"): concertina coils, hazard tape along its edges, danger plates, in near, far and rough steps
  (`client/beachhead/wire/`; `wire.test.ts` holds the drawing to the run).

## The trenches (the user, 2026-12-22)

"Make trenches behind the bunkers, a network of connecting trenches with larger round zones holding military
equipment (scenery)". Where they run is `src/shared/beachhead/trenches.ts`; `dig.ts` digs them in the
relief, `parapet.ts` walls them.

- **Front trench** along x 117 to 127, z 6 to 114, in bays of 4 to 12 m, joined to each bunker's back door by
  its passage and to within 5 m of each nest by a sap. **Support line** in two halves: the mortar pit
  (135, 22) and the ammunition dump (147, 31.4) in the south, the radio post (133, 83), the field gun
  (136, 102) and the aid post (149, 91) in the north. No trench within 10 m of the summit's zone: the way
  from one half to the other is the front trench.
- **Shape** (the user, 2027-01-01: "wider and deeper, with mud at the bottom"). Floors 2 m under the ground and
  3 m wide, ramps and passages too; the middle nest's sap is 2.6 m wide (`SAP`), all the two strips of wire beside
  it leave. Walls 2.4 m over the floor at least (a bank 0.4 m over the ground), fire steps of two treads (0.6 and
  1.1 m), three or four where they face up the slope, whose bank is higher: a standing marine sees over the bank
  from the last. Ten ramps, 6 m long (4 m at the summit's foot); a way out within 16 m of anywhere.
- **Lines run on even metres.** The relief's nodes are 2 m apart: a 3 m floor on an odd line digs a node more.
- **Mouths.** Up a ramp the bank comes down with the floor to nothing (`bankOf()` in `parapet.ts`), its
  revetment with it, and the turned earth ends 0.26 m under the ground all round. `mouths.test.ts` holds it: no
  outer edge over the ground, nothing drawn in a ramp's way, no gap between a ramp's wall and the bank's edge (`backing()` in `revet.ts`).
- **Banks over wire.** A bank's top just under the top of a sloping strip it buries is raised over it: the wire caught
  bots there, where their mesh has a floor.
- **Walls are boxes.** The relief's nodes are 2 m apart: alone it makes a ditch anybody walks out of. The
  nodes of every square a floor touches are dug and boxes stand on the slope beyond. `surface()` is the ground
  before the trenches: the cliffs, the nests and the wire stand on it.
- **Drawn** by `src/client/beachhead/trench/` (tuned numbers in its `data.ts`), modern, no stacked sandbags:
  turned earth over the banks and the floors on a 0.5 m lattice cut at the floors' edge (`spoil.ts`), clods,
  mud on the floors (`mud.ts`: trodden ruts and lumps, puddles that deepen from the mud's tone, boots' prints, a
  skirt splashed up the walls' feet). Its texture is its own (`soil-texture.ts`, `glsl.ts`, numbers in `MUD_TEX`): its share rides
  under the sand's layer (`MUD_BAND`), so it runs out into the sand; water fills the texture's height where the tone is soaked,
  and the storm mirrors its sky and rings its drops there; revetments that change every few metres (`revet.ts`, textures in `panel-texture.ts`, on layers nothing else here draws, `WEAR`: boards, corrugated sheets, cloth under mesh, gabion
  cells), duckboards half sunk in the mud and timber fire steps (`boards.ts`).
- **The hill's ground** (the user, 2027-01-02: "review the textures outside too: hill, grass and mud";
  `src/client/beachhead/hill/`). One function, `ground()`, says what the ground is at (x, z): dug earth round the
  trenches and in patches, grass (`turfAt()`), the dune's sand between. The relief, the spoil banks, the ramps' mouths
  and the sand over the bunkers' roofs all take it, so they meet with no line. The earth's share rides under the sand's layer
  up to `ROUGH.share` of the mud's band (the whole band is the trenches' trodden mud), the grass's over it; `trench/glsl.ts`
  paints them from two layers of their own (`ROUGH`, `TURF_TEX`) and breaks their edges by the textures' height. Three
  texture reads at most, in place of the sand's grain and the cove's noises (`landfall/turf.ts`, which the other maps keep).
  The relief is a bump of the painted height: `MUD_TEX.high` 0.16 (0.1 read soft), times `ROUGH.high` on the earth. Tufts
  stand 15 cm at most (`TUFT`). Cameras: `turfedge`, `turfnear`.
- **The rounds' equipment** is scenery: nobody uses or picks up any of it. Its large pieces are `GEAR` in
  `src/shared/beachhead/gear.ts`, solid where they are drawn (`solid.test.ts`), and leave a way 2 m wide
  between any two mouths of a round (`trenches.test.ts`). `trench/gear/` draws them and the small pieces on
  the walls: mortar, its rounds and tubes; crates under a tarpaulin and pallets of shells; radio sets, mast,
  dish, generator and jerrycans; a towed howitzer under a camouflage net; stretchers, chests and oxygen under
  an awning, with no white box nor cross that would read as a health pack.
- **Balance.** The network helps the defence: the summit is taken in 32 of 67 complete rounds (48 %), 58 of 77
  (75 %) before it, over 32 bot matches of 13 minutes each. The layout does it, not the equipment (28 of 68 with
  bare walls). The user keeps it (2026-12-23).
- Moved off the trenches: the rocket launcher (112, 50.3), the flak shotgun (134, 75), a pack, two
  ammunition boxes.

## The summit

The command post on the plateau: a zone (the `zone` mode's hold logic, `src/shared/zone/`),
locked while both bunkers hold. Unlocked, the attackers win by holding it alone for 10 s in total
(`HOLD`; 20 s before 2026-12-22).

## The objective on screen (the user, 2026-12-24)

"The objective is not clear at all": the points to take are told as in the control mode, in every
landing (`src/client/assault/objective/`, read from the snapshot alone, no rule changed). A round
badge marks each bunker while the summit is locked, then the summit alone: its holder's colour, amber
when contested, the hold done round it, an arrow when it is off screen. The summit's zone is ringed
on the ground. A line under the score says what to do and fills with the hold.

The score bar (`src/client/hud/scorebar/landing.ts`) gives each team its part, ATTACK or DEFEND,
round the clock, and under them the way to the hill: a chip per bunker, then the summit's.

## The storm (the user, 2026-12-31)

"Rain and thunder, a storm, and undulation of the sea with raindrop impacts", then "a ray of sun through the clouds on the
bunkers' side, to give a note of hope and point at the objective". Drawn only: the water, its height and every rule stay as they were.
`src/client/weather/` is a lazy chunk that `landfall/scenery.ts` asks for on this map alone; `storm.ts` says what the map's
Decor takes from it, `data.ts` holds every number.

- **Light and sky** (`AIR`, `glsl.ts`). A grey sun, sky and haze in place of the map's (`Decor.air`), a moving overcast. No light shafts here (`hasShafts()`).
- **The sunbeam** (`BEAM`, `beam.ts`). A gap 125 m over the hill inland, still in the world, three slanting rays to the crest between
  the bunkers and the command post, and a warm wash on the hill's top. The rays go out as the eye comes near them. Every level of Details has it.
- **The swell** (`SWELL`, `swell.ts`). Four crossing waves, in the sheet's vertices (`Decor.swell`, VERT's `//CROWD`) and its pixels. In the
  lanes -0.5 to +0.16 m, under a barge's deck (0.3 m); -0.95 to +1.05 m out past them; none at the waterline, nor round an eye at the
  water's level. The sheet has lines of its own offshore (`sheet.ts`). Its first pass writes the depth (`render/blend.ts`), or the waves behind add up at the horizon.
- **The rain** (`DROPS`, `SPLASH`, `pass.ts`). Streaks in three boxes that repeat through the world, and splashes round the eye, two programs
  without a stored vertex. A map of the roofs, drawn once from above, keeps both out of the bunkers and says what is wet. Details: none at Low, half at Medium.
- **The lightning** (`strikes.ts`, `light.ts`). The clock alone tells each strike's time and distance; 60 % stand ahead of the player, 450 to
  1,300 m off, where he looked as they fired (`placed()`, kept by id), so the thunder (`sfx/`) agrees with the picture. For the
  photosensitive the scene gains half its ambient at most, in two soft pulses, and the screen never goes white.

Shots: `npm run shots -- --target beachhead --cams sea,card,hope,rings,surf,swim,shelter,strike --pixel`, and `--target downpour` for men and barges in it.

## Bots

Attackers move from cover to cover, wait out the gun's bursts, avoid marked shell spots, push the
nearest bunker, then the summit. Defenders man the guns first, then hold the bunkers' zones and
the summit. Judged on bot-only matches (captures → summits taken, time to take).

As built (issue #965, `src/shared/bot/assault/`, tuned numbers in its `data.ts`). The room deals
the roles once a tick (`landSquad()`):

- **Attackers.** Each takes a gully (`AssaultDef.gullies`), spread by id. On the beach a bot goes
  from cover spot to cover spot (`coverOf()`: points hidden to a crouched eye from
  the guns the defenders man, every gun when none is manned; worked out once a world), about 9 m a
  step. It goes right in under the cover (a way ends 1 m short of its goal, in sight), crouches, stays down
  0.6 to 1.8 s (`BEAT`) and, while a gun fires at it in its arc, 5 s at most. It shuns every
  marked shell spot within 7 m during the warning, and flees one clear of the others. Past the seawall it pushes the nearest
  standing bunker's zone, and goes in by the door when its gun is manned. Once the summit
  unlocks, the attackers gather at one rally point a gully, then storm. An attacker within 6 m of
  a fallen bunker's gun may mount it, and leaves it after 4 s with no target.
- **Defenders.** The nearest bot mans each standing bunker's gun, then its nest's while an attacker
  is on the beach, one bot staying on foot (`landSquad()`). With no attacker left there a nest's gunner
  gets off. The one that had a gun keeps it, so two bots at one distance do not swap. The others
  split between the standing bunkers' zones, then all hold the summit once it unlocks.
- **Gunners** (`gunner.ts` Lay). A gunner stays on its man until another is 20 m nearer, leads him by the
  bolt's flight (up to 1 s), and finds its range by its bolts: wide on a man just come out, on him
  after 3.2 s in sight (`GUN_HOME`). It keeps the range from one man to the next, and loses it with
  nobody in sight. So a dash between two covers is much safer than a run in the open. It looks for a
  crouched man at his own height, not over his cover.
- **Bunkers.** The nav mesh runs under the casemates' walls. Bots therefore go in and out by the
  back door (`BunkerDef.door`) in straight steps (`exitOf()`), and no holder's spot lies inside
  a bunker or on its roof.

- **The beach's balance** (2026-12-22; the user: "the beach must be the main challenge of the map";
  the target and the figures are the main session's: the summit taken in about half of the rounds,
  half of the attackers' deaths on the beach).
  - Cause: a gunner aimed at where its man was, not ahead of him, so 1 bolt in 100 hit; and a fallen
    bunker was the attackers' forward spawn (2026-12-20), so only the first wave crossed the beach.
  - Every wave now comes by barge, all round. To make up for it, `HOLD` is 10 s (20 before) and
    `DEFEND_LATE` 14 s (8 before). `TAKE` (15 s) and the shells' pace are unchanged.
  - The shells kill almost no bot: they fall clear of the covers, and a bot shuns a marked spot.

  Measured on 12 bot-only matches of 13 minutes, long enough for both rounds
  (`BOTMATCH_MAP=landfall BOTMATCH_MODE=assault BOTMATCH_MINUTES=13 BOTMATCH=12 npm run botmatch`;
  the last four replay the first four), against 6 of 8 minutes before:

  |                                      | Before            | After    |
  | ------------------------------------ | ----------------- | -------- |
  | Summit taken, complete rounds        | 9 of 9            | 19 of 31 |
  | Attackers' deaths on the beach       | 15 %              | 60 %     |
  | Landings that cross the beach        | -                 | 48 %     |
  | A man alone, straight up, crosses    | 8 of 36 (old map) | 0 of 39  |
  | A man alone, cover to cover, crosses | 5 of 22 (old map) | 11 of 16 |

  **Again with the defenders 10 s down and the barriers at 1.4 m** (both the user's, 2026-12-22): the
  attack won 21 of 21 complete rounds. One man took the first bunker alone in about 80 s, its gunner
  downed and 22 s away, while the one defender on foot walked the other bunker's zone. So:

  - whoever is on foot goes to the bunker an attacker is at (`alarms()`);
  - `GUN_HP` is 3 (2 before);
  - a gunner finds his range a little sooner (`GUN_COLD` 37 for 45, `GUN_HOME` 3.5 s for 4).

  On 8 matches of 13 minutes each, by the summit's `HOLD`:

  | `HOLD`                         | 10 s     | 15 s     | 20 s    |
  | ------------------------------ | -------- | -------- | ------- |
  | Summit taken, complete rounds  | 14 of 20 | 10 of 17 | 7 of 16 |
  | Attackers' deaths on the beach | 62 %     | 58 %     | 55 %    |
  | Landings that cross the beach  | 45 %     | 50 %     | 53 %    |
  | First bunker, median           | 130 s    | 129 s    | 142 s   |

  A man alone who never waits in a gun's sight crosses 18 times in 34, one who runs straight up 0 in 39. The bots do wait there up to `WAIT_MAX` when they stop a step off their spot, so alone they
  seldom cross now; mended, 71 to 77 % of them cross and the beach's share of the deaths falls to
  about 30 %.

  **Easier to attack** (the user, 2026-12-31: "the landing is too hard"): `GUN_HP` 1 for 2, a gunner's aim
  half as unsteady again (`GUN_SHAKE` 0.045 for 0.03), and the defenders on foot keep 60 % of the shots
  that would hit (`DEFEND_HITS`), their aim wandering half as much again (`DEFEND_SHAKE`).

  **No bot left standing** (2027-01-02): on the landing's bench some attackers stood for good at the north
  casemate, xenos that had run up the wall by its door and held still under the lintel (36 bot-seconds a
  round): held so for `LET_GO` ticks one lets go (`landing()`). A defender sent to a nest's gun leaves it
  once its bunker has fallen, and the passage behind a door counts as outside (`BACK`): a holder went round
  in it.

  **The wider, deeper trenches** (2027-01-02), 96 simulated rounds each: the summit is taken 56 times before them,
  67 with them and the cliffs' new rocks; the first bunker falls at 191 s and 157 s (medians). On the old map
  attackers stood jammed up there; freed by hand, they took it in 10 rounds of 16 for 2. A rally point moved into
  the summit's sight, the rear's seats nearer, and the defender on foot kept up on the ground or by the door
  changed nothing beyond the noise. The 48 % of 2026-12-23 is from before the easing above.

  **The defenders' lasers a little surer** (the user, 2027-01-02): at the guns `GUN_SHAKE` 0.041 for 0.045 and
  `GUN_HOME` 3.2 s for 3.5; on foot `DEFEND_HITS` 0.75 for 0.6 and `DEFEND_SHAKE` 1.25 for 1.5. In 96 simulated
  rounds each, the summit is taken 53 times for 68 and the first bunker falls at 150 s for 138 (medians). A man alone
  who goes from cover to cover still crosses the beach 47 times in 72 (45 in 69 before). The guns alone surer, by a
  fifth (0.037, 2.8 s): 50 of 96, but he crossed 27 times in 71, and `assault.room.test.ts` failed.

## Pull requests, in order

1. Rules: the `assault` mode (phases, bunker and summit zones, rounds, swapped sides) on the host.
2. The mounted laser machine gun: mount, arc, overheat, prediction.
3. The map: hill, bunkers, beach, cover, seawall (`level-designer`, a Blender blockout first).
4. The barges: model, run in, ramp, waves (`sculptor` for the model).
5. Shell fire: draw, warning, damage, effects.
6. Bots for both sides.
7. Chiptune music: a march under fire, Landfall's own mood.
