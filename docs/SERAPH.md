# Seraphfall: the parkour level (the user, 2026-11-30)

The user asked for "the ultimate parkour map": every movement technique of the game, several at
once on the hard passages, a theme and a lore of the designer's choosing, visuals that never read
as square or pixelated, and bots proven able to run it.

## Lore

A seraph the size of a city was struck down in the war of Heaven. Seven chains caught it mid-fall,
between Heaven above and Hell below, and it has hung there since. Two orders climb its body for the
ember of its heart: the Ascendants (blue) would haul it back up, the Penitents (red) would let it
drop.

Menu card: name `Seraphfall`, tag `A fallen angel in chains`.

## Frame and symmetry

Numbers live in `src/shared/seraph/frame.ts` and `constants.ts`; this section says what they mean.

- A body is symmetric left to right, so the capture-the-flag mirror is the seraph's own. The spine
  lies along x on the centre line z = 100 (`MID`); the wings spread along z. Red's wing is z > 100,
  written once and flipped across z = 100 for blue. The torso, the heart, the halo and the sword are
  on the line and written once.
- Each camp is the perch at a wing tip (y 16): the flag, 8 spawns, the racks.
- Gravity is normal (no `gravity`). Hell's crust (y -14, `hell.ts`) catches every fall but into
  the river of lava along the centre line, whose kill floor is a metre under its surface (y -16.5;
  the walls and the blade still end at `LEVEL.hell`, -30). `fires` are geysers of embers on the low
  route. The heart's basin is dry for now: `WorldDef.water` makes every body under its
  level swim wherever it is (`wade()` in `src/shared/physics/modes.ts` tests the height alone), and
  the Chains route runs 12 m under the basin. See "As built".
- Everything collided with is an axis-aligned box. Feathers, ribs, links and the halo are ghost
  brushes under drawn-only meshes (`LAYOUT`, `Piece.kind`); a mesh stays within `SKIN` (0.15 m) of
  any face a runner touches. Wall-runs need one brush face from 0.5 m over the feet to over the
  head: write each run's wall as one box.
- Stays a capture the flag: no race mode, no moving platform, no pad, no new movement rule.

## The three routes

Each is written for red (spawn to centre line, centre line to flag) and mirrored, as Highline's.
They cross the centre line at different heights so they are seen from one another.

| Route  | Where                                              | Height at the line | Character                                |
| ------ | -------------------------------------------------- | ------------------ | ---------------------------------------- |
| Halo   | over the wing's feathers and the back              | 22                 | fastest, combos required                 |
| Ribs   | the wing's bone, the shoulder, through the ribcage | 12                 | wall-runs in series                      |
| Chains | under the wing, the stair, the sword's guard       | -4                 | the stair, the dash over the void, fires |

## Passages

Sizes are targets from `REACH`; each is fixed only once its leg is flown with the real physics.

| #   | Name           | Route          | Geometry                                                                                                                                             | Techniques                                              |
| --- | -------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1   | Feather steps  | Halo, Ribs     | two feathers a lane, gaps of 4 m, the second 2 m down                                                                                                | run, jump; back up: ledge grab                          |
| 2   | The Pinion     | Halo           | a 17 m gap along one feather's flank                                                                                                                 | sprint, wall-run, dash, double jump                     |
| 3   | The Quill      | Halo           | two parallel faces 3.5 m apart and 18 m long, 8 m of climb, a ledge on top                                                                           | four wall-kicks in zigzag, ledge grab                   |
| 4   | The Collarbone | Ribs           | a 1.2 m slot 3 m long, 2 m of bone, then a 9.5 m gap                                                                                                 | sprint, slide, jump out of it, double jump, ledge grab  |
| 5   | The rib arcade | Ribs           | two ribs across the spine, 5 m apart, 6 m and 6.5 m long, 7.5 m of bare void between their ends, over 20 m                                           | wall-run, a kick from rib to rib, wall-run              |
| 6   | The chains     | Chains         | a stair of 0.4 m steps, a landing on it; optional: a deck (the facing chain) 6 m out and 10.25 m under the landing, a curtain along the lower flight | sprint; hang and vault                                  |
| 7   | The heart      | Chains to Ribs | two stairs up beside the guard to the dry basin, two more from it to the sternum                                                                     | sprint                                                  |
| 8   | The Halo       | above the head | the broken ring at y 31, 10 m off the skull's crest                                                                                                  | wall-run, kick, air dash, double jump, ledge grab       |
| 9   | The Sword      | Chains         | a 10 m gap to the guard, 2 m up                                                                                                                      | sprint jump, dash at the top of it, ledge grab, pull-up |

The Halo carries the map's double damage (`furies`); the super armour (`plates`) sits on the
sword's guard. Routes are sized for the Marine; the Ninja (three dashes) and the Xenomorph (cling)
get shortcuts for free.

## Bots

The nav mesh covers walking, drops, hops and pull-ups by itself. Authored legs (`routes.ts`, now
the entry of `routes/`) cover the rest; they were extended for this map (the user, 2026-11-30):

- `leap` takes `kicks`, the step of each wall-run at which it is kicked off, in order (`[0, 0, 0,
  0]` is the Quill's zigzag, `[32]` the arcade's kick from rib to rib), and `via`, the point looked
  at until the last kick (the Halo runs east along the crest and lands south of it). With `kicks`,
  `dash` and `double` count from the last kick. A ledge caught on the way is climbed: forward is
  held until the leg stands.
- `hang` comes to a point beside an edge, braking (down a stair too), backs off the edge crouched,
  catches it, hangs 8 steps, then lets go or turns and vaults toward its landing.
- `go` may dash on the floor at its first step.

The tests' pilot (`test/routes.ts`) and the bots' follower (`bot/movement.ts`) ask the same
steppers for each step's keys (`airborne()`, `hanging()` in `routes/legs.ts`), so a leg flown by
`fly()` is flown the same by a bot. No physics changed.

`routes/seraph.ts` has `HALO`, `RIBS` and `CHAINS` for red (a spawn to the centre line, the centre
line to the flag), `twin()` for blue (across z = 100), and `CROWN`, the Halo's spur from the back
to the ring and down. `nav.ts` links them, tags each route's floor on the centre line (the back,
the sternum, the guard) and gives the map three ways: a bot prefers the route of its id modulo 3.
The Chains' stair and the walk round are the mesh's own, so a bot whose link failed still has a way.

Acceptance, as tested (`seraph.routes.test.ts`, `seraph.bot.test.ts`): every route flown by
`fly()` for red and blue (flag taken and carried home, no fall damage, never put back at a spawn,
times equal to the step); every gated leg fails flown `plain()`; one test counts thirteen
techniques and the combos of passages 2, 3, 4, 5, 8 and 9 across the three routes and the spur; a
bot alone runs each route; a carrier comes home; a match of bots scores a capture.

## Visuals

Light falls gold from above; embers and a red glow rise from below; feathers drift down. Budget:
at most 470 000 vertices for the map's own scenery (raised from 300 000 to 400 000 by the user,
2026-12-01; 415 000 proposed with Hell, 2026-12-06; 470 000 agreed with the camps' ruins, 2026-12-15), match-frame JavaScript under 8 ms
(docs/PERFORMANCE.md). With the camps' emblems the scenery is 469 890 vertices for Krigare and
Terran; a pair with Hyōkō goes over the 470 000, 472 620 with Terran and 473 358 with Krigare,
which the user accepted (2026-12-23). The scenery is one lazy chunk with its own budget in `scripts/size.mjs`
(the user agreed to a new budget of about 45 KB gzip and a small rise of `local.js`, 2026-11-30).

Continuous polish runs on a fixed harness of 12 cameras (three a route, the camps, the halo, a wide
view). Each pass fixes the worst square or pixelated spot and is checked against: no bare brush seen
from where a runner stands, curved silhouettes, bevelled edges, no visible repeat of the 128 px
textures, no shimmer on chains and thin feathers.

## Audio

All of it is synthesised at load (`src/client/sfx/air.ts`, `src/client/sfx/songs/`): no recording, no
asset. The air is tested in `src/client/sfx/seraph.test.ts`. Nobody has listened to the air yet: its
levels are set against Landfall's by their numbers (peak, RMS, share of the mix), not by ear.

The air is `AIRS.seraphfall` (`SERAPHFALL`): four beds that loop, mixed each frame by where the
listener's eyes are, and a cry now and then. `up` is the eye's height from `LEVEL.low` (0, the
Chains route) to `LEVEL.halo` (1), `down` is `(1 - up)` cubed, `fall` runs from the Chains route (0)
to the kill floor (1).

| Bed       | What it is                                                                             | Volume (0 to 1 of the world's bus)                                                                                             |
| --------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `gale()`  | 10 s: a broad band of noise and a whistle (a narrow resonance wandering 400 to 900 Hz) | 0.05 to 0.3 with `up`, swelling and easing with the time (0.4 to 1 of it), never still                                         |
| `choir()` | 12 s: D4, A4, D5 and F5, two voices a note that beat slowly, an open "ah", a vibrato   | 0.02 at the chains to 0.3 under the ring: `up` squared, clearest near the halo's ring                                          |
| `abyss()` | 10 s: noise under some 70 Hz, heaving three times a loop                               | 0.08 over the back, 0.5 on the Chains route, up to 1 in a fall toward Hell                                                     |
| `blaze()` | Landfall's fire: a rumble that crackles                                                | full within a few metres of a geyser of embers (`PYRES`), none past 24 m; 0.15 of it rises to the Chains route, more in a fall |

The cry is a chain taking the weight: two muffled low saws sliding apart, two partials of the iron
that are no harmonics of one another, and the creak of a link that slips; three seconds, every 5 to
14 s, at a random pitch and from a random point over the body (`from()`), so it is sparse and never
twice the same. It is placed in space as any sound and unheard past 80 m.

The beds loop without a click: the choir's every pitch, beat, vibrato and swell is a whole number of
periods of its loop, and the noise beds cross-fade their end into their start (`seam()`) with
wanderings that are whole numbers of periods too. `mix()` writes into the array it is given: nothing
is made a frame.

The song is `SONGS.seraphfall` (`dirge()` in `src/client/sfx/songs/seraphfall.ts`), 8-bit since
2026-12-13 (the user listened to it and approved it): twenty-four bars in D minor at 70 bpm, 82 s, a
chord a bar (`PROCESSION`, `NAVE`), in three sections of eight bars:

- **The nave.** An organ of thin pulses, in pairs a hair apart so that they beat, holds Dm, Bb and Gm
  over a pedal D on the triangle, then A; a chip bell tolls the motif (`KNELL`) once a bar, with a far
  echo, over a heartbeat.
- **The procession.** The motif falls from the octave over a broken chord and a funeral march.
- **The lament.** A new melody (`LAMENT`) on a hollow pulse, over a toccata's sixteenths and more
  chords; a roll on its last bar falls back on the bare nave.

It peaks at 0.26, as the other 8-bit pieces. Tested in `src/client/sfx/songs/songs.test.ts`.

## As built

The grey box (2026-11-30): collision only, every box a drawn brush tinted by its kind. Code in
`src/shared/seraph/`, flown in `src/shared/seraph/{halo,ribs,chains}.test.ts`; the test names say
what each proves. Coordinates are red's half and the centre line; blue's is the mirror (z to
200 - z). Feet heights are box tops.

### What differs from the plan

- **No water.** `wade()` puts any body under `water - 1.1` afloat, in the open air too. With
  `water: 8` the whole Chains route (y -6 to -4) would swim. The basin is built dry. Making it wet needs a physics rule (water bounded to a box), which is a
  gameplay change for the user to decide.
- **Ribs 5 m apart, not 6** (`KICK.ribs`). A kick carries 4.7 m sideways while forward is held
  (air control turns the speed back along the look), 0.5 m short of a face 6 m away.
- **The Sword's gap is 10 m, not 11** (`GUARD.gap`). At 11 m the hands pass 0.3 m under the
  guard's edge; at 10 m a dash 24 to 28 ticks into the jump catches it.
- **The Collarbone's gap is 9.5 m, not 6.** A sprint jump with the hands out crosses 8 m.
- **The skull is 3 m over the back** (y 25) and the ring 10 m off the crest, so that the Halo asks
  for the kick, the dash and the second jump together.
- **Feather steps are on the Halo and Ribs lanes only.** The Chains route leaves the perch by its
  stair, which touches it: the walked way has no gap.
- **The walked way** is the Chains route with the walk round the Sword's gap: perch, stair,
  anchor, the round chain (x 26 to 30, z 110 to 137, the embers on it), a link to the guard's
  flank (a 2 m pull-up), and the same mirrored. `nav.ts` joins the two camps by it (tested).
- **The rib arcade asks for its kick from rib to rib** (the user, 2026-11-30). The first rib was 14 m
  long: one wall-run and a kick at its 60th step reached the sternum, and a jump with a second
  jump came to the second rib 6 m from the shoulder and ran it to the end. Now the first is 6 m
  long (a run along it ends 14 m from the sternum, 2 m past what its last kick carries) and the
  second starts 13.5 m from the shoulder, under the feet of a jump with a second jump or a dash.
  What is left: jump, dash and second jump together come to the second rib without the first
  (226 of 304 timings tried). The three air moves are worth a wall-run, as on the Pinion; the void
  is 20 m and cannot be longer (the sternum is on the centre line).
- **Stairs are run** (the user, 2026-12-04: too many interruptions). The chains' stair was ten links
  2 m apart, eleven pull-ups on the way back, and the heart's seven. Now every stair is a `flight()`
  (`stairs.ts`) of steps under `STEP_H`: forward and the sprint held, no jump, no hand
  (`stairs.test.ts`). Steps of 0.4 by 0.5 m keep the eye within 6 cm of a straight slope.
- **The vault to the deck is optional** since then: off the stair's landing it takes 2.5 s more than the
  stair to the same place, so no route goes by it (`VAULT` in `routes/seraph.ts` flies it). A walk, a
  sprint or a jump off the landing lands on the deck hurt, a hang and a let-go falls short of it, to
  Hell, the vault lands at 19.3 m/s. A second jump or a dash late in a fall lands unhurt anyway.
- **The wing's two long bones are walked** (the user, 2026-12-04; `limb.ts`): boxes of 1 to 6 m, at most
  0.15 m apart in height and 0.6 m sideways, with one smooth bone drawn over them. The spar is jumped to
  from the stair (4 m) or dropped to from the perch, and left by a jump to the stair's landing. The arm is
  jumped to from the perch's flank, 4 m under it, and left by a jump and a second jump back, or at the
  shoulder by a jump down to the basin's rim. No chain of the ninja's holds on them (`slick`).
- **The feathers nobody stands on droop and are seen through** (the user, 2026-12-04: they read as a wall).
- Passages that are not hard gates: the Sword the other way (down 2 m) needs no dash. A dash
  replaces the slide's speed on the Collarbone. The Collarbone the other way is crossed under the
  lintel crouched, not sliding (the leg lands by the hands on the bone's end). The seven chains to
  Heaven are not drawn (the sculptor's).

### Hell (the user, 2026-12-06)

Players fell often and died of it. Now a crust of basalt lies under each wing, 8 m under the Chains
(`LEVEL.crust`, -14): a walk, a sprint or a jump off the Chains route lands on it unhurt (17.7 to
19 m/s, `FALL_SAFE` is 20). The user asked for about -20; at -16 a walk off the route lands at
20 m/s, on the limit, and a jump off it costs a point. Falls from higher still hurt by the same
rule, unchanged (`bruise()`, measured in `hell.test.ts`): off the guard's end (y -4) walked 20 m/s,
none, jumped 21.3 m/s, 1 point; dropped from rest from the Ribs' height (12) 32.3 m/s, 7 of 8; from
the perch (16) 34.7 m/s, 8; the back (22) 38 m/s, 10; the ring (31) 42.7 m/s, 12: all of a runner
without armour. A second jump or a dash late in a fall still breaks it.

- **The river of lava** (`RIVER`, 15 m either side of the centre line) is the one gap in the crust,
  and the one death left: the kill floor is under its surface. It keeps Hell from being a fourth
  way between the camps, under the gates: 30 m from bank to bank, 19 m between the two islets over
  it, more than a sprint jump, a dash and a second jump carry (tested). Falls off the back, the
  sternum, the skull, the guard's flanks and the ring land in it, as they landed in Hell before.
- **Back up**: on each side a stair of 19 steps (`CRAGS`, `flight()` with a `foot`: each step a
  block of rock down to the crust), run at a sprint with forward held, from the crust at x 16.5 to
  the walk round's flank at x 26, z 133 to 137 (between its two hangers, 2 m clear of the embers).
  The bots' mesh walks it by itself: a bot anywhere on the crust has a way up to its route (tested
  both sides), and no drop of more than 6.4 m is in the mesh, so no bot jumps down on purpose.
- **The islets** (`ISLETS`): small ones carry health or ammo, large ones armour or a gun, each off
  every route. Their legs (`ISLETS` in `routes/seraph.ts`) are flown both ways and both sides in
  `hell.test.ts` and linked in the bots' mesh as nobody's route, as the spur to the ring is.

| Islet  | Size, top    | Where (red)     | Pickup           | Reached by                                                       |
| ------ | ------------ | --------------- | ---------------- | ---------------------------------------------------------------- |
| ember  | 4 m, y -5.5  | x 48.5, z 134   | health           | a sprint jump off the tongue, 3.5 m, 0.5 m up; back the same     |
| anvil  | 8 m, y -5    | x 57.5, z 136.5 | armour           | a sprint jump off the ember, 3 m, 0.5 m up; back the same        |
| cinder | 4 m, y -6.5  | x 21, z 116     | ammo             | a sprint jump off the walk round, 3 m, 0.5 m down; back the same |
| forge  | 8 m, y -6.5  | x 17, z 146     | the flak shotgun | a sprint jump and a second jump off the anchor, 5 m; back so     |
| brand  | 4 m, y -12.5 | x 54, z 111.5   | health           | a jump and a second jump off the crust, 1.5 m up; over the lava  |

The flak shotgun had no rack on this map: the forge's is each team's (`TeamDef.flak`), and serves
both. 38 pickups of 48. In conquest's ranked rooms, which lay no racks, each forge carries a super
armour instead (`WorldDef.rankPlates`, the user, 2026-12-16): 40 pickups there.

### Routes and bots

Flown by `fly()` from the route's spawn to the other flag and home (`seraph.routes.test.ts`); blue's
times are red's to 0.02 s. A bot alone, the marine, from its spawn to the other flag
(`seraph.bot.test.ts`); the ninja takes 32 to 53 s and the xenomorph 24 to 26 s, each by its own
jumps.

| Route  | There, back (s) | A bot (s) | Legs that are gated                                                     | Techniques                                                                                               |
| ------ | --------------- | --------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Halo   | 23.8, 24.9      | 26.4      | the Quill (4 kicks), the Pinion both ways, the Quill come down          | sprint, jump, wall-run, wall kick, zigzag kicks, ledge grab and climb, air dash, double jump, dash, drop |
| Ribs   | 25.5, 25.0      | 26.6      | the slide and its jump, the arcade both ways, the gap and the slot back | sprint, jump, slide, slide-jump, double jump, ledge grab and climb, wall-run, wall kick, dash            |
| Chains | 23.2, 24.0      | 26.6      | the Sword                                                               | sprint, jump, air dash, ledge grab and climb, dash; its spur: hang and vault                             |

The spur to the ring (`CROWN`, passage 8) takes 5.8 s from the back and is nobody's route: a link
of the mesh for whoever goes for the double damage. The combos of passages 2, 3, 4, 5, 8 and 9 are
each one leg (the Collarbone's two: the slide, then the jump out of it).

Bench (docs/BOTS.md), 24 bot-only matches of 16 minutes, 8 bots, a match on average: Seraphfall
5.75 captures, 23.4 flags taken, 14.1 falls, 27.9 blocks. Highline, the same code against
`origin/master`: 7.13 captures, 6.58 falls, 26.54 blocks on both, every match equal number for
number (the bots' follower flies the old legs as before). The bench draws 8 skills, so 24 matches
are 8 different ones played three times.

### Measured, per passage

| #   | Take-off to landing (red, toward the body)                   | Inputs that pass (ticks at 60 Hz)                                                                                                     | Fails without                                                                                      | Other way                                                |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1   | perch z 176 to 172, y 16; z 166 to 162, y 16 to 14           | jump 0.3 m before each edge, running or sprinting                                                                                     | not gated                                                                                          | jump, catch the edge 2 m up, climb                       |
| 3   | feather (53.9, 14, 156.4) to ledge y 22 at z 138             | sprint, jump, kick each wall-run at once (or 2 ticks late): 4 runs, hang, forward                                                     | no kick: falls; jump, dash, double: falls                                                          | sprint jump at (56.1, 137.7), wall-run, dash, double     |
| 2   | ledge (57.5, 22, 128.3) to the back z 111, y 22: 17 m        | `leap({ run, dash: 1, double: 12 })`, 3.4 s with the run-up                                                                           | wall-run alone; a jump down the lane                                                               | the same from (57.5, 110.7), lands at z 132              |
| 4   | bone y 12, lintel z 142 to 145, edge z 140, shoulder z 130.5 | crouch from z 145.6 to 141.5 (slide), jump at z 140.4, double 22 to 30 ticks later, hang                                              | the double jump; the crouch                                                                        | sprint jump at z 130.2, double at 18 to 30, land sliding |
| 5   | shoulder (38.1, 12, 124.3) to sternum z 104: 20 m            | sprint, jump, kick the first rib 20 to 44 steps into the run (the leg: 32), hold forward on the second                                | no kick; one wall-run kicked at any step; a jump with a second jump or a dash along the second rib | from (41.9, 103.7), kick at 24 to 46 (the leg: 34)       |
| 6   | perch to anchor y -6: 22 m down at a sprint                  | forward. The landing (y 4) to the deck (y -6.25, 6 m out): hang, turn, vault, 19.3 m/s                                                | walked or jumped off: hurt; hang and let go: Hell                                                  | forward                                                  |
| 9   | tongue (40, -6, 126.3) to guard z 116, y -4: 10 m            | sprint, jump, dash at tick 24 to 28, hang, forward                                                                                    | no dash; a dash at tick 14                                                                         | sprint jump, no dash needed                              |
| 7   | guard (42, -4, 115.8) to basin y 6, then sternum y 12        | forward                                                                                                                               | n/a                                                                                                | forward                                                  |
| 8   | skull (63, 25, 101.1) to the ring's arc z 110, y 31          | sprint east, jump, kick 50 to 60 ticks into the run, face the arc, dash 22 to 26 ticks after the kick, double 30 to 34, hang, forward | the kick, the dash or the double jump                                                              | drop to the skull, 6 m                                   |

### Pieces

| Piece (constant)                       | Kind           | min x, y, z                                                                                                                                                                                                                                                                             | max x, y, z                                                                                  |
| -------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| perch (`PERCH_BOX`)                    | perch          | 22, 14, 176                                                                                                                                                                                                                                                                             | 62, 16, 192                                                                                  |
| Halo feathers (`HALO_STEPS`)           | feather        | 52, 15, 166 / 52, 13, 156                                                                                                                                                                                                                                                               | 58, 16, 172 / 58, 14, 162                                                                    |
| Ribs feathers (`RIBS_STEPS`)           | feather        | 36, 15, 166 / 36, 13, 156                                                                                                                                                                                                                                                               | 44, 16, 172 / 44, 14, 162                                                                    |
| Quill walls (`QUILL_WALLS`)            | feather        | 51.75, 13, 138 / 56.75, 13, 138                                                                                                                                                                                                                                                         | 53.25, 27, 156 / 58.25, 27, 156                                                              |
| Quill ledge (`QUILL_TOP`)              | feather        | 52, 21, 128                                                                                                                                                                                                                                                                             | 58, 22, 138                                                                                  |
| Pinion wall (`PINION_WALL`)            | feather        | 58, 20, 111                                                                                                                                                                                                                                                                             | 59.5, 27, 129                                                                                |
| bone (`BONE_BOX`)                      | bone           | 36, 11, 140                                                                                                                                                                                                                                                                             | 44, 12, 152                                                                                  |
| lintel (`LINTEL`)                      | bone           | 33, 13.2, 142                                                                                                                                                                                                                                                                           | 47, 20, 145                                                                                  |
| shoulder (`SHOULDER`)                  | bone           | 36, 11, 124                                                                                                                                                                                                                                                                             | 44, 12, 130.5                                                                                |
| ribs (`RIB_BOXES`)                     | rib            | 35.5, 10, 118 / 42.5, 10, 104                                                                                                                                                                                                                                                           | 37.5, 21, 124 / 44.5, 21, 110.5                                                              |
| stair (`flights`), landing (`LANDING`) | stair, link    | steps 0.4 m down and 0.5 m on, from z 176 and from z 158; 26, 3, 158                                                                                                                                                                                                                    | 30, 4, 161.5                                                                                 |
| arm (`ARM_BOXES`), spar (`SPAR_BOXES`) | limb           | along `ARM` and `SPAR`, 1.6 m wide, up to 2.1 m at a joint (`SWELL`); the spar's ends and the arm's root run on 0.75 m, its hand to the wing tip                                                                                                                                        |                                                                                              |
| anchor (`ANCHOR`)                      | link           | 26, -7, 137                                                                                                                                                                                                                                                                             | 44, -6, 146                                                                                  |
| tongue (`TONGUE`)                      | link           | 37, -7, 126                                                                                                                                                                                                                                                                             | 43, -6, 137                                                                                  |
| deck (`DECK_BOX`)                      | link           | 36, -7.25, 146                                                                                                                                                                                                                                                                          | 44, -6.25, 164                                                                               |
| curtain (`CURTAIN`)                    | link           | 30, -7, 146                                                                                                                                                                                                                                                                             | 31, 10, 158                                                                                  |
| walk round (`ROUND_BOXES`)             | link           | 26, -7, 110 / 30, -7, 110                                                                                                                                                                                                                                                               | 30, -6, 137 / 36, -6, 114                                                                    |
| back (`BACK`)                          | bone           | 28, 21, 89                                                                                                                                                                                                                                                                              | 60, 22, 111                                                                                  |
| sternum (`STERNUM`)                    | bone           | 34, 11, 96                                                                                                                                                                                                                                                                              | 48, 12, 104                                                                                  |
| skull (`SKULL_BOX`)                    | bone           | 60, 15, 94                                                                                                                                                                                                                                                                              | 72, 25, 106                                                                                  |
| crest (`CREST_BOX`)                    | halo           | 60, 25, 99.5                                                                                                                                                                                                                                                                            | 72, 34, 100.5                                                                                |
| ring arcs (`RING_BOXES`)               | halo           | 62, 30, 110 / 62, 30, 88 / 74, 30, 90                                                                                                                                                                                                                                                   | 76, 31, 112 / 76, 31, 90 / 76, 31, 110                                                       |
| guard (`GUARD_BOX`)                    | sword          | 36, -5, 84                                                                                                                                                                                                                                                                              | 44, -4, 116                                                                                  |
| blade (`BLADE`)                        | sword          | 39, -29, 99 / 39, -4, 99                                                                                                                                                                                                                                                                | 41, -5, 101 / 41, 11, 101                                                                    |
| spine's stair (`spine`)                | vertebra, bone | x 44 to 47, down from z 102 and from z 98; its landing 44, 5, 98                                                                                                                                                                                                                        | 48.5, 6, 102                                                                                 |
| heart's stair (`sinew`)                | sinew          | x 48 to 56.25, z 95 to 97.5 and 102.5 to 105                                                                                                                                                                                                                                            |                                                                                              |
| basin floor (`BASIN_FLOOR`)            | heart          | 48.5, 5, 94                                                                                                                                                                                                                                                                             | 60, 6, 106                                                                                   |
| basin rim (`RIM`), top 9.2             | heart          | 1 m thick round the floor                                                                                                                                                                                                                                                               | open toward the vertebrae, z 98 to 102                                                       |
| Hell's crust (`CRUST`)                 | crust          | 0, -15, 115                                                                                                                                                                                                                                                                             | 80, -14, 198                                                                                 |
| its stair (`CRAGS`)                    | crag           | steps 0.4 m down and 0.5 m on from x 26, z 133 to 137, down to -14                                                                                                                                                                                                                      | to x 16.5                                                                                    |
| islets (`ISLETS`)                      | islet          | a metre thick, see "Hell"                                                                                                                                                                                                                                                               |                                                                                              |
| skull's top (`LINE_FILLS`), no piece   | fill           | 72, 24, 91 / 60, 24, 91 / 60, 24, 106                                                                                                                                                                                                                                                   | 80, 25, 109 / 72, 25, 94 / 72, 25, 109                                                       |
| back's tail, spine's ridge (slick)     | fill           | 22, 19.9, 96 / 6, 21, 98                                                                                                                                                                                                                                                                | 28, 20.9, 104 / 28, 22.2, 102                                                                |
| lintel's heads (`fills`)               | fill           | 28.5, 13.2, 142 / 47, 13.2, 140.5                                                                                                                                                                                                                                                       | 33, 20, 146.5 / 50.8, 20, 145                                                                |
| back's flank lip                       | fill           | 28.9, 20.2, 111 / 45.5, 20.2, 111                                                                                                                                                                                                                                                       | 34.5, 21.2, 113.4 / 57, 21.2, 113.4                                                          |
| perch's rim, back and sides            | fill           | 19.5, 14, 192 / 19.5, 14, 176 / 62, 14, 176                                                                                                                                                                                                                                             | 64.5, 15.9, 194.5 / 22, 15.9, 192 / 64.5, 15.9, 192                                          |
| ruins (`RUIN_PIECES`, ruins.ts)        | ruin           | 9 wall sections in red's U, apart (`SECTIONS`): a low one a box a step of its top (2.6 to 3.6 m); a windowed one its sill (1.1 m) and the two sides of its lancet (to 4.8 to 5.1 m); the arch a wall (2.6 m) and two piers (3.6 m); 2 fallen blocks 21.3, 16, 189.6 and 26, 15.8, 192.2 | back 64.5, 193.8; west 21.3, 192; east 64.5, 187.6; blocks 23.7, 16.8, 192 and 28, 17, 193.8 |
| walls' steps (`WALL_STEPS`, raise.ts)  | as their wall  | the Quill's, the Pinion's, the crest's and the ribs' brushes, under their drawn vanes and blades ("Wall steps" below)                                                                                                                                                                   | Quill to 30.55, Pinion to 28, crest to 36.8                                                  |

Flag (40, 16, 184), spawns z 187.5 and 190, racks at (31, 181), (49, 181), (24.5, 184), (59.5, 184).
Double damage (75, 31, 100) on the crown arc, super armour (37.5, -4, 100) on the guard, armour in
the basin (55.25, 6, 100) and on the anvil, the flak shotgun on the forge. Embers at (26.5, -6, 131)
and (29.5, -6, 122), radius 0.6. Ghost walls at x -2 to 0, x 80 to 82, z 0 to 2 and z 198 to 200.
38 pickups of 48. 545 brushes: 433 pieces of `LAYOUT`, 100 steps of the 11 walls run along, 19
fills and the 4 ghost walls.

#### Wall steps

The walls run along (the Quill's two, the Pinion, the crest, the four ribs) have no brush of their own box: their
brushes are raised to the vane drawn over it (`src/shared/seraph/raise.ts` `WALL_STEPS`, the user,
2026-12-11: a kick up the Quill went into the drawn vane over the box's top and fell). Over the
box's span, steps from its foot up under the arch (the Quill's to 30.55 at z 142.75 to 150.75, the
Pinion's to 28, the crest's to 36.8 at x 63.5 to 69.25), so that one brush covers a runner from the
knees to the head and a run goes on up to the drawn top; past each end, steps under the blades (the
Quill's tip under its ledge, 2.75 m out, and its root, 1.5 m; the second rib's 3.3 m toward the first,
the first rib's 1.2 m toward the second, 1.5 m the other way, the far steps moved up to 1.1 m out
with the blade's bend). The ribs' tops are flush, so theirs are blade steps only. The first rib's
blade toward the second was 3.2 m, like the others: a run went on under it to z 115, and a jump off
its end, looking away, reached the sternum on one wall-run; cut to 1.2 m (`FIRST_RIB_BLADE`), its
run ends at z 116.7 and the arcade still needs the kick to the second rib (the user, 2026-12-11:
the first rib's blade shortened so the arcade still asks for the kick). `src/client/seraph/walls.test.ts`
holds them to the drawing: every drawn point of those walls over the top or past an end within
0.5 m of a brush, no step's face farther than that from the drawing.

A fill (`src/shared/seraph/fill.ts`) is a box no mesh of its own is drawn over, untinted and out of
`LAYOUT`: it sits under a neighbour's mesh that reaches past that neighbour's box where a runner
can stand on it or walk into it. `src/client/seraph/reach.test.ts` checks the whole sculpture:
over a floor (a piece whose top `fit.ts` touches, and the ribs) up to 3.2 m, nothing drawn stands
more than 0.3 m past every brush, nor more than 0.6 m round a floor's edge (1.5 m out, from 1.3 m
under its top). Undersides (2 m under a box, over its footprint) and the see-through feathers are
left out; its allowlist names what is left as it is (the great links round the arm, the heart's
rim and the knuckles under the slabs, the feather steps' barbs, the perch's front lip, the round of
the arm's bone, the shoulder's ball over which the drop to the basin's rim goes, the chains'
stair's stringers, Hell's islets and the curtain's foot over the crust). The hangers end 2 m past
the low platforms' edges, under them, rather than over a floor; a plate's blades (`plate.ts`
`room()`) stay clear of a floor's edge by 1.5 m from 1.3 m under its top to 4.2 m over it, and the
ribs' tops are flush with their boxes; the crest's arch stands on its raised steps (above).

### Sculpture

The brushes of `LAYOUT` are ghosts (`brushOf()` in `src/shared/seraph/boxes.ts` returns `ghost(b)` for each `piece()`; `level.ts` lists the brushes and the pieces in their fixed orders);
the angel is drawn over them by the lazy chunk `src/client/seraph/seraphfall.ts`, built once at load into
`Decor.land` by `src/client/seraph/` (`index.ts` assembles, `fit.ts` says which family draws a
piece and which of its faces a runner touches). Every vertex carries a flat colour and the layer of
its material ("Materials" below): nothing is a 128 px tile.

- A face a runner touches is drawn within `SKIN` of the box: `rbox()` rounds every edge at 0.3 m
  (0.12 m off the corner), a slab keeps its top and 0.45 m of ledge and tucks in under it, a wall's
  flanks are the box's and its outline arches past the top and the foot. `fit.test.ts` casts a line
  through each sampled point of each touched face: a surface within `SKIN`, nothing else within
  0.5 m in front of it, and nothing within 2 m over a floor but another box's skin.
- A wall run along (a rib, the Quill, the Pinion, the crest: `plate.ts`) is fluted along the run:
  stations up each flank a metre apart, a little uneven, every other one sunk 9 cm with its normal
  leaning down, the others leaning up: relief alone, no band of tone (shallower on a rib, 0.55, whose
  flutes a runner sees along the run; 0.2 on the gold crest); a bump at two scales and a pale band
  at hand height over the nearest floor. Past each end the outline runs on as a round blade (the
  rib's 3.2 m, a feather's tip 3 m, its root 1.6 m) bending away from the lane over three rows, its
  outline a superellipse (no chamfer where it meets the top), the flutes fading out over its first
  two thirds; `room()` shortens it wherever a floor's head room or another face is near, its sides
  ramping at 45 degrees, never a cliff. The rim is a half round all round that outline.
- A feather walked on has a raised shaft down its top and the corners of its tip rounded at 0.85 m
  (a point 0.4 m in from both edges is still on it).
- The skull (`skull.ts`) is one surface, a radius for each direction from its centre: an egg
  raised crown up over the box, 5 m toward the crown arc, with two faces, one toward each wing (each
  team sees one), turned 20 degrees toward the back and 40 degrees up, so the Halo's runners see
  red's over the Pinion (whose top was lowered from 30 to 27 m for it, polish pass 6, and whose
  vane barely arches past it): a brow, two sockets 3.4 m deep with a faint ember (layer -2) in
  each, cheekbones and their arches, the temples, the nose's pear and the mouth, its normals taken
  from the surface itself. Its poles are the crown and the chin; the box presses it: a smooth
  minimum keeps it under the top (a round plateau, larger than the box) and off the face toward
  the back (the nape, flat over the box's height, 0.6 m further off past its sides, where the
  back's ledge is taken, and rounding in under it). Under each face a row of upper teeth and the
  jaw hanging 10 degrees open from its hinges with its own teeth. The halo's crest stands on the
  plateau. From the camps the Quill's walls hide the head; the wing's arm now hangs from a
  shoulder 4 m lower, clear of red's face.
- A camp's perch (`perch.ts`, `camp.ts`): its top is a relief 3.5 to 13 cm over the box (under
  SKIN), a dish lowest round the flag, sixteen ridges radiating from it, the paths worn pale from
  the spawns' two groups to the three lanes, falling back to the box at the coverts. Every covert
  over the rim is its own (spacing, width, length, lean, tone, how scorched; four steps across,
  arching over its shaft past the rim). Drawn only: two knuckles under each outer corner and a ruff
  of 17 small feathers rising from under the back rim behind the spawns, their tips the team's,
  scorched with a faint ember edge on red's (the Penitents), rimed with a pale frost glow on blue's
  (the Ascendants).
- Round each camp, the wall sections of a ruined Gothic sanctuary fallen with the seraph (the user,
  2026-12-15; `shared/seraph/ruins.ts`, `client/seraph/ruins/`): solid, apart, in a U on the
  perch's back and sides, its front open for the routes, the east side breached where runners leap
  to the arm and back. Low sections 2.6 to 3.6 m with stepped broken tops; three lancets, empty to
  the sky, their rings of voussoirs broken at the crown, a mullion's stub on the sill; behind the
  flag a low wall between two piers, the haunches of a pointed arch springing from them and
  breaking off before they meet. Every face is squared blocks in staggered courses, bevelled, each
  its own length (`masonry.ts`): within SKIN of a face a runner touches; over a sill or up a pier
  loose, pushed in and out, turned, some gone, their holes showing the core. The flat faces
  between (tops, ends, reveals, the outer face) carry the shader's ashlar (STONY, glsl.ts).
  Heaps of blocks and voussoirs lie in the gaps, sunk and tilted, flat stones at the walls' feet,
  drawn only; two fallen blocks are boxes. Red's scorched with a faint ember edge, blue's rimed.
  The ruff stays: the back wall hides its roots, its tips still fringe the void.
- The great ring is a round bar of gold, greyer underneath where Hell's red would turn it orange,
  its inner face a glowing band (layer -2); each broken end is a jagged rim of gold round a glowing
  face, and so is the shard below the gap.
- Exception: the blade's two edges stand 1.3 m past the box along the guard (its flats are the
  box's). Its section is flat facets: a fuller down each flat, a bevel, and a narrow edge bevel
  that catches the light. Under the guard the box is drawn as the grip (diagonal turns of hide)
  and the pommel, which stop at y -19. The guard's underside sweeps down to the blade and a
  quillon curls under each end, below the ledge a hand takes, to a gold finial.
- A free link (`chain.ts` `link()`) is a stadium of a round, slightly uneven bar, a weld swelling
  halfway down one side when finely drawn, darker on its inner side, worn bright where the next
  link turns in it and warm underneath. Its steps round each end and round its bar are graded by
  how near a runner's eye can come (`sharp()`: the nearest box of the layout, over a floor's top
  only), from 7 and 7 down to 4 and 4, a link 3 m wide or more one step more round its ends within 40 m; the hangers are great links (5.6 m) capped at 6 and 5. A link of the seven thinner than a third of its bar is not drawn.
- The lintel (`rib.ts` `lintel()`) is the collarbone: over its box a rounded rectangle whose
  normals are an ellipse's, so its faces shade round; past each end it waists, bends (an S) and
  swells to a knuckled head. The ribs run along have growth bands across their flanks and worn
  patches, and taper under their box; the sternum carries a sunk seam between its segments.
- The heart (`heart.ts`): the basin's floor and rim are the boxes' (muscle, fibres up the rim, a
  tide line of ichor at its foot); under the floor hangs the heart to a leaning apex, a groove down
  its front, and veins of ichor (layer -2, glowing) climb its sides and on up the three ribs that
  end by the rim.
- The curtain (chains.ts `CURTAIN`, the only tall `link`) is touched on every face but its foot:
  a forged sheet 0.1 m in from the box, a rolled bar round its top and ends, and on each flank two
  columns of giant links laid flat whose bars stand at most 0.12 m off the box (`curtain.ts`).
  Under the play space the sheet ends torn and its columns hang on as free chains.
- A stair's step (`stair.ts` `tread()`) is a plate with a rounded nosing worn bright down its middle, its
  underside one slope with the next's. The chains' stair lies on two chains, the spine's on vertebrae.
  The walkways' plates are laid in two staggered rows of unequal plates; the middle seam is a fine dark
  line.
- See-through feathers (`Decor.veil`): the coverts off the arm, the blind, the secondaries, the primaries,
  the shroud and the camps' ruffs. They are drawn after the sky by `gauze()` (`render/blend.ts`): their
  depth first, then the nearest one's colour by its alpha, so there is nothing to sort and one layer is
  shaded however many overlap. They cast no shadow. The alpha closes from 45 to 130 m, so the angel keeps
  its wings from afar. Feathers a runner walks on or runs along stay opaque.
- The underwing (`underwing.ts`): the blind's feathers are vanes with a thickness, an
  arched top over an underside that looks down and takes Hell's red under-light, rows closer
  toward the round tip, drooping clear of the Chains.
  The wing's and the arms' bones swell from a waist to their knuckles. Vertices cost GPU time here
  almost in proportion (measured 2026-12-01: +9 % vertices drawn, +12 % GPU on the Chains).
- The back seen from afar (`back.ts`, drawn only): the small of the back, a half barrel from under
  the slab's tail end to the pelvis, narrowing to the waist, the vertebrae's spines standing 3 m
  through it as a ridge; and under each long edge of the slab a flank rolling down and out, either
  side of the Ribs' arcade (x 28.5 to 34.5 and 45.5 to 59.5), under the ledge. Under each perch a
  palm of bone, wider than the perch and round where it is square (`camp.ts`).
- Drawn only, colliding with nothing: the arm's coverts, the blind of feathers on edge
  beside the Ribs' lane, the secondaries off the spar, the primaries fanned past the perch and the map's
  edge, the perch's ruff, the rib arches, the spine under the back and on to the pelvis, the shroud
  of feathers over the legs, the arms before the head, the skull's face and jaw, the great ring over
  the halo's arcs (y 36 to 44), the chains under the stair, the hangers, and the seven chains toward
  the Gate (40, 400, 100), drawn up to y 120: past the wrist and past the elbow (each through a great link
  round the arm, which a runner goes through), the shoulder blade, and the base of the spine.
- Hell (`hell.ts`): the crust's top is flat over its box and runs on past the walls (22 m toward
  the tail and past the wing's edge, 5 m toward the head by the river, short of the hand that hangs
  there, 18 m away from it), ridged there; its lip is ragged and under it hangs a cone of rock down
  to y -64, its flat side the river's bank. The river is one sheet of lava along the whole crust and
  pours off both ends in three streams. An islet's top is the box's square, its corners rounded
  0.8 m (0.11 m off the box 0.4 m from a corner), its edge rounded and straight down the flank for
  the ledge's 0.45 m; under that a lip and an inverted cone, lobed, twisting and leaning, with three
  or five stalactites, 2.3 m clear of the crust (the brand's sinks into the lava). A step of the
  stair is a tread with a worn nosing over a block whose flanks are the box's. The curtain's free
  chains end 2.3 m over the crust. Few vertices: the plates, cracks and glow are the shader's.
- One mesh: the scenery is static and culled by runs (`render/cells.ts`). `count.test.ts` holds
  it under 400 000 vertices and counts each family (`COUNT`). The instances' path
  (`render/instanced/`, the scenery's `instanced` layer) is used by Landfall only (palms, 20 m and
  100 m); feathers and links are not drawn by it.

### Materials

Each pixel's material is worked out in the map's own program, from its place in the world (2026-12-04,
the user: the map looked bare). `seraph/matter.ts` names the layers (bone, iron, flesh, horn, a feather's
vane, beside mesh.ts's gold and steel), and `cast()` stamps one on what a family has written that has
none yet. `seraph/glsl.ts` is the code, spliced into the LAND program alone (`Decor.matter`, `mt()` in
`frag.ts`): no other map, no runner and no depth pass has it.

- Bone: stains along its sutures, cracks at two scales, pores. Iron: rust in patches, pits, hammered
  facets where it is bare. Flesh: fibres down the walls, vessels. Horn (the shafts, the thick edge of a
  feather on edge): long fibres. Gold: beaten leaves, tarnish. Steel: brushing along the blade, stains.
- A feather's layer also holds its shaft's azimuth (one of 48), its width (one of 4) and how far off the
  shaft the vertex is (`vaned()`), so its barbs leave the shaft and lean to the tip whichever way it lies.
  `mirrored()` turns the azimuth with the wing (`unturned()`).
- The noise is read from a 32 texel cube (`seraph/grain.ts`, `Gr` on unit 8), the cracks from the
  chitin's plates (`Pl`). The materials cost
  an M2 0.4 to 0.6 ms a frame at 1080p (5.1 to 5.7 ms on the camp, the Halo and the Ribs); with the noise
  worked out by hashes in the shader instead, they cost 1.2 to 2 ms.
- Basalt (Hell's rock, `BASALT`): plates of two sizes (3.6 m and 0.9 m) from the chitin's plates,
  their cracks glowing where the rock is hot. A vertex says how hot it is within `HEAT` of the layer
  (`basalt()`): cool on the tops a runner walks, hotter toward the river and down an islet's cone to
  its glowing tip; noise picks which cracks glow, and they flicker slowly. Lava (`MOLTEN`): a dark
  crust in drifting plates over glowing lava, seams bright, flowing down the falls. Both set `g`
  in `mt()`, the share of the pixel that glows unlit (frag.ts).
- Drawn strokes (the user, 2026-12-19, after Highline's, Tranquility's and Landfall's): a tile of
  1024 texels made at load (`seraph/drawn.ts`, `Decor.ink`, `Ik` on unit 10), read once a pixel by
  the stone's, the blocks' and the iron's branches only, at the mip level its pw asks for. Red: the
  ashlar's inked joints, cracks, chipped corners, drafted margins and mason's marks, in the space of
  its courses (16 blocks by 32 courses, no wall shows it twice). Alpha: the ruins' laid and loose
  blocks (`BLOCKY`, bone's material within its band) hairline cracks, chips and claw-chisel marks,
  16 m a tile on the face's main plane. Green and blue: the iron's bright scratches and rust drips,
  8 m a tile. Colour only; the numbers are in `seraph/data.ts`.
- Each scale fades out before its cells are 3 pixels wide. The branches are per pixel, so no derivative
  is taken inside `mt()`.

### Closing measurements (polish pass 5, 2026-12-01)

The scenery has one level of detail (a static mesh culled by runs, no far, near or close
version): 386 400 vertices of the 400 000 allowed, by family (`COUNT`): links 73 668, wing 63 666,
feathers 57 150, chains 51 960, perches 35 016, bones and skull 33 276, body 28 986, ribs 10 584,
heart 8 544, halo 6 300, sword 6 072, ring 5 658, vertebrae 5 520. The lazy chunk is 16 937 B gzip.

Headless Chromium on an RTX 5070 (ANGLE, Vulkan), 1280x720, a local room with 8 bots: frame
JavaScript is the median rAF callback, GPU the median of the frame's timer queries, both the
median of three interleaved runs before and after the pass; vertices are those drawn in the frame
(the shadow maps' passes count again). First draw: the longest frame at the start, 186 ms (188 ms
before).

| Camera   | Frame JS, ms | GPU, ms       | Vertices drawn |
| -------- | ------------ | ------------- | -------------- |
| wide     | 3.90 (3.85)  | 1.64 (+3.8 %) | 591 285        |
| camp-red | 3.60 (3.60)  | 1.14 (+1.8 %) | 578 826        |
| halo-2   | 4.10 (4.05)  | 2.49 (+2.7 %) | 876 645        |
| chains-2 | 4.25 (4.25)  | 2.73 (+3.2 %) | 945 507        |
| ribs-2   | 4.10 (4.05)  | 2.69 (+3.1 %) | 945 909        |

The same measure from the player's own view at a red spawn (own body drawn, the room's 8 bots
simulated in the tab), two runs each:

| Map         | Frame JS, ms | GPU, ms | Vertices drawn         | First draw, ms |
| ----------- | ------------ | ------- | ---------------------- | -------------- |
| Highline    | 7.7          | 1.29    | 488 517 to 726 864     | 180            |
| Tranquility | 8.6          | 3.57    | 1 181 310 to 1 475 883 | 196 to 287     |
| Seraphfall  | 8.9          | 2.99    | 955 521 to 1 342 656   | 188            |

### The factions' emblems at the camps (the user, 2026-12-23)

Each camp shows the emblem of the faction that holds it, one banner and one statue
([whose](ARCHITECTURE.md#whose-emblems-the-bases-show)). Drawn only, in Seraphfall's chunk:
`src/client/seraph/crest/`, its numbers in `crest/data.ts`; red's below, blue's is the mirror. Nothing
is collided, so no route, rack nor bot changes. The camp is the same on every generated map, so
the place is too, in the palette's tints; the tactics' open map has none.

- **The banner** hangs flat on the ruins' back wall between the lancet and the arch: 1.95 by 3.7 m,
  x 50.4, y 16.8 to 20.6, 0.2 m off the wall, past its loosest block (0.11 m) and short of a body
  against it (0.4 m). It is as wide as the wall that stands high enough for both brackets.
- **The statue** stands behind the arch, framed by its broken haunches, on a shrine: a fragment of
  the sanctuary hung from Heaven by two chains that meet behind and over it, as the lanes hang. The
  shrine is 11.2 by 6.6 m, its top at y 21.4, over the camp's flag as seen from the front edge; the statue is 10 m
  wide and 10.5 m high, z 201.3. A tower up from Hell would have pierced the wing's drooping
  feathers (up to 11 m high there); the shrine's foot is at 13.7 m, over them.
- **Out of reach**: the shrine starts at z 199.5, past the map's edge (`WING.edge`, 198, a wall 60 m high
  no rope holds on).
- **The statue's light**: the sun is overhead and its front was near black, so its emblem glows at
  0.45 of its colours (`STATUE.glow`).

### Harness

Kept in the session's scratchpad, not in the repo: `seraph-harness/run.sh` builds the page with
esbuild, shoots the named cameras of `cameras.mjs` in headless Chromium and makes the composite.
Cameras: `wide`, `camp-red`, `camp-blue`, `halo`, `halo-1` to `halo-3`, `ribs-1` to `ribs-3`,
`chains-1` to `chains-3`. Hell's (2026-12-06): `wide`, `hell-red`, `hell-blue`, `islet-small`,
`islet-large`, `chains-down`.
