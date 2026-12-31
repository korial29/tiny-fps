# Landfall: the beach level (the user, 2026-11-25)

A capture the flag on a Caribbean beach: turquoise water, a wide strand of pale sand, a procedural
forest along it and large rocks at its ends. A huge ship has crashed across the beach, its tail in
the water and its nose in the trees, and cuts the sand between the two camps. Its debris is the
parkour. The mood is the first minutes after a crash on a desert island: a broken hull on the sand,
an engine torn off, a wing standing as a ramp, smoke over a blue lagoon. An original ship and
scene, nothing copied from a film or a series.

## Frame and symmetry

- Metres, y up. Play area x 0..110, z 0..250 (`ZED = 250`, 200 until 2026-11-26). Red's half is
  z > 125, blue's the mirror (z → ZED − z, the red tint to blue), as Tranquility.
- Across x (`FRAME` in `src/shared/beach/frame.ts`): deep water at x = 0, the waterline at x = 30, the
  first trees at x = 90, nothing walked past x = 110. Along z the sand runs on past each camp to
  the headlands, whose walls stand 10 m past each end, at z = −10 and z = 260.
- The water's surface is y = 0. The sand rises from the waterline to about 2.5 m at the trees and
  the seabed falls to about −3 m at x = 0.
- Full gravity, no vehicle, no helmet: Highline's runners. `scenery: 'beach'`, key `landfall`.
- Sun high over the sea, warm. Blue sky paling to the horizon, a light haze.

## The water (the user, 2026-11-25: no new rule)

The lagoon is waded, not swum. The seabed is relief like the sand; the water is drawn only. Where
the bed is deeper than a runner can stand in (`floor`, `DEPTH` = −1.4 m of feet: the eye is 1.6 m
over them and stays over the drawn surface), the runner is put back at a spawn, as a fall from
Highline's roofs: at about x = 16. A drowned carrier's flag drops on his last ground. No slowdown,
no swimming, no new wire data. (Swimming came later: see the last section.)

## The wreck

The hull lies along x on the centre line z = 125, which is its own plane of symmetry, so it is
written once and a wing falls in each half. Radius 7 m, sunk 2 m: its back is 12 m over the sand.
Broken in three (`HULL.sections`): the tail x 6..36 in the water, the middle x 44..74 on the sand,
the nose x 82..106 in the trees at the end of the furrow it ploughed, a bank of sand on each side.

Ways across:

1. The two gaps between the sections, on foot, through debris.
2. The inside of the middle section: a hold and a corridor, a door on each side.
3. The high road: each half's wing (`WING`) is a ramp from the sand to the hull's back. Fast, in
   everyone's sights.
4. Round the tail through the lagoon, from floating debris to a torn engine, where the bed is
   too deep to wade.

In each half a field of debris leads from the camp to the wing: hull panels, containers, a landing
gear, an engine nacelle one runs through (`ENGINES`). Every jump is checked with the physics.

Each camp: the survivors' hearth (`HEARTH`) with tarpaulin shelters, the flag on its step before it,
the racks under the shelters. Round the hearth, drawn only and walked through (`PROPS`,
`src/client/hulk/camp.ts`): a ring of round stones and a fire that burns nobody, three logs to sit
on, a pile of firewood, three dirty torn mats and a rack of fish drying, all turned askew so that
nothing lines up with the map. An escape pod stood there until 2026-11-27: a 6 m box read as a
building.

## Edges

- East: the forest. Palms and undergrowth, the first row's trunks solid, the forest's ghost solid
  behind (`FOREST_SOLID`) but for the paths to the bunker (see below), as tall as the trees and a
  bound nobody gets over (see the forest below).
- North and south: headlands of large rocks, Tranquility's forms (`rockOf`, `stone()`), in light
  granite, wet at the foot (see the longer beach below).
- West: the sea, by its depth.

## Pieces

| Piece    | Files                                                            | What                                                                                   |
| -------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Contract | `shared/beach/` constants, `world.ts`, `maps.ts`, stubs          | The frame, the wreck's footprint, a flat playable map                                  |
| Map      | `shared/beach/`, `shared/beach/*.test.ts`                        | Relief, the wreck and the debris as grey boxes, packs, spawns, the tests               |
| Shore    | `client/landfall/shore.ts`, `water.ts`, the water in `render.ts` | The sand's mesh, the water, the horizon, the sky                                       |
| Edge     | `client/jungle/`, `client/foliage/`, `client/burnt/`             | The forest with its levels of detail, the headlands, the burnt trees round the nose    |
| Wreck    | `client/hulk/`                                                   | The hull, wings, engines, debris and inside, drawn on the map's boxes (after playtest) |
| Bots     | `shared/nav.ts`, `shared/routes/`                                | Navigation, 24 bot matches (after playtest)                                            |
| Mood     | `client/sfx/`, `demo/`                                           | Smoke, fire, surf, a song, the menu card (after playtest)                              |

Target: 300,000 vertices at most (Tranquility: 436,467), match-frame JavaScript under 8 ms.

Racks (`shared/beach/camp.ts`): the gun and blade racks (the marine's sabre) under the shelters, the rail by the water
(38, 156), the rifle by the trees (84, 185), the rocket launcher on the sand by the wing (52, 180) and
the flak super shotgun on the open strand (60, 199), all on the sand as walked and mirrored for blue
(the user, 2026-12-06). Every map of `MAPS` gives each team all six (`shared/maps.test.ts`).

## As built (2026-11-25)

- The solid east edge is a ghost wall at x = 95 (`EDGE.east`), just behind the first trunks; the
  forest is drawn from there. The capes' walls are at z = 4 and z = 196.
- Each hull section lies level at its own height (`HULL.axis`): backs at 11, 13.25 and 14.5 m, a
  flat back 5 m wide. The hold's side doors are at x 57.5..60.5.
- The headlands' collision is `massed()`: `fitted()` (Tranquility's, on `cover()`) round `blockOf()`
  up to a body's height over the highest ground round the rock (`cap` = band + 0.2), the old coarse
  strips above it (the user, 2026-12-11: "on passe souvent dedans"; a body went 0.5 to 5.7 m into
  a sand rock, now none: within `PLAYER_R` + 0.1 of the drawn surface). Fitting the whole height
  doubled the bots' navmesh build (373 → 810 ms); capped it is master's (~540 ms), polygons 3,132 →
  4,165. Boxes behind the headland's wall (z > ZED - EDGE.cape) are dropped or clipped. Map boxes
  1,607 → 2,782. Blue's rocks are drawn on the twins of red's ground.
- The sea is the last of the ground's vertices (`lagoon()`), drawn apart in two blended passes
  after the runners. Paint layers −5 (sea) and −1.09 (sand) are taken.
- `LAYOUT.pieces` lists every drawn box by kind for the wreck's artist.

## The wreck drawn, the mood, the bots (2026-11-25)

- `hulk.ts` draws the ship on the map's boxes, which are ghosts (`LAYOUT.pieces`): 37,839 vertices.
  The hull follows the terraces of `RINGS`, their corners cut, not a circle: a 7 m circle stood up
  to 1.5 m off the ledges runners walk. Worst gap where a body touches: 0.28 m. A wing's top is the
  plane through its steps' upper edges: a foot sinks 0 to 0.47 m in it.
- `smoke.ts`: eight columns over the engines and the gaps' frames, static balls the shader
  turns to smoke (paint layer −6), one blended draw. `AIRS` in `sfx/air.ts` is a map's ambience: the
  surf, the wind, insects, fire and gulls, scaled by where the listener stands.
- Bots (`nav.ts`, `routes.ts`, `bot.ts`): no floor within 0.3 m of the kill floor, five routes on
  the centre line a bot is given by its id, the lagoon's legs as links. Over 24 matches: east gap
  1,130 crossings, west 1,053, hold 998, back 801, lagoon 516; no drowning; 113 wins for the north
  camp against 115 for the south with the camps swapped.
- The fires burn (the user, 2026-11-25): `FIRES` in `shared/beach/camp.ts` is where smoke.ts draws the
  columns, sfx.ts crackles and the room burns (`WorldDef.fires`): a body in the flames takes
  `FIRE_HP` at once, then each `FIRE_TICKS` (3 hp a second), nobody's hit. None on a way across:
  the nacelle's fire on the sand east of it, the lagoon engine's on its south-west corner.
- The fires as a challenge (the user, 2026-11-29): the four that stood in the air past the hull's
  broken ends burn on the frames fallen in the gaps (`FRAMES` in `beach/wreck.ts`), on their half
  away from the heap. Each has a way round: `nav.ts` cuts the square a body's middle burns in out
  of the floors within the flames' height, so the bots go round. Four more on the sand before the
  gaps cost the bots a quarter of their captures over 24 matches, and went.
- The flag's step is a hatch cover lying flush on the sand (5 cm): a 40 cm step read as a floor
  floating over it.
- Known: a bot can still stand on the middle section's shoulder west of x = 50 (a drop over 8 m);
  the health pack by the hold's door stands on a panel 0.59 m high, a jump.

## The ship reworked (the user, 2026-11-25)

The first wreck read as a pipe in terraces. Its shape was blocked out in Blender with the user
(nothing of it ships), then written again here. What follows replaces the hull, the wings and the
bots' routes described above.

- **Hull** (`SHIP`, `LINES`, `DECKS`, `section()` in `beach/frame.ts`): round and hollow, a shell 0.85 m
  thick, the backs where they were (11, 13.25, 14.5 m). Each section has a floor and two decks: the
  middle one the hold (1.25 m), a deck (4.5 m) and the gallery (8.5 m). Tears in both flanks at
  every level, holes in the back and in the decks offset from one level to the next, the broken
  ends open on the gaps, a crate under every hole that is climbed (a jump, then a pull up).
- **Fairings**: a shoulder along each flank at the belt; on the middle section its top is a ledge
  at 8.5 m, level with the gallery.
- **Wings** (`WING`, `thick()`): from the fairing's ledge down to the sand in three pieces, two
  breaks of 0.98 m crossed in a stride or on one of two rails 0.45 m wide (a buggy drives up it,
  below). Thin: 0.6 m at the
  root, 0.15 m at the tip, drawn and collided alike. Rows rise 0.15 m at most, so a foot is within
  0.075 m of the drawn plane.
- **Engines**: both flank engines are torn off, one on the sand in each half (`ENGINES[0]`,
  about (38.5, 125.3) for red), burning; the tail keeps its main bell and two stubs.
- **Drawn** (`hulk.ts`): one lofted skin a section with smoothed normals, gloss white (paint layer
  −1.05 under `BEACH`: the sky mirrored with a fresnel, a sun glint, panel lines), soot round the
  tears. A nose after Tranquility's ship, its canopy panes of the skin itself; two canted fins,
  blue's snapped. 67,722 vertices. Worst gap to the collision where a body touches: 0.28 m.
- **The ground under it** (`shore.ts`, `jungle/`): the furrow is cracked ash, plates of 0.3 to
  1 m with dark sunk cracks, a few glowing, out to the banks, then scorched sand; the trees ahead
  of the nose are snapped and burnt (`snags`), the undergrowth gone in a fan.
- **Ways across**, a runner from red's spawn to blue's flag: west gap 21.3 s, hold 22.0 s, high
  road (wing, ledge, gallery, wing) 23.1 s by jumps and 25.9 s on the rails (before the breaks
  closed, below), east gap 25.8 s,
  lagoon 26.9 s. The back is also reached from the ledge by two jumps up the skin.
- **Bots**: the nav joins no two floors with a third between them, knows a jump and pull up of at
  most 2.8 m as a link, and keeps five ways on the line (any floor over 4 m is the high road).
  Over 144 matches the camps score 51 % and 49 %.
- Known: fins and stubs are drawn only; the sand banked under a wing's solid rows is a wall; the
  wing's root is free between x 45 and 55; bots rarely go up inside the hull; no frame time was
  measured with the new ship and the ash.

## The cabin and the canopy (the user, 2026-11-26)

The ship carried troops. Its inside now says so, and the canopy is glass.

- **Troop seats** (replaced by an airliner's cabin on 2026-11-27, below): fold-down rows along both flanks,
  facing in, a seat every 0.55 m: a canvas pan and a webbed back slung from three tubes, legs every
  other seat; down, folded up, hanging broken or gone, a belt's strap dangling now and then. In the
  middle section's hold (x 44.6..57.1 and 60.9..73.4) and deck (44.6..47.3, 55.3..66.8,
  70.7..73.4), on the nose's floor (82.6..88.9, 91.1..94.5) and deck (91.2..94.5). The rows leave
  the doors, the tears, the holes across a deck and the broken ends free, none within 2.9 m of the
  centre line, and stop short of the wall in the trees. Drawn only: they stand 0.22 to 0.64 m off
  the lining, so a runner pressed to the wall passes 0.3 to 0.6 m into them.
- **The flight deck** (`cockpit()`), past x 97 on the upper deck's line, behind the wall in the
  trees: seen, never reached. A floor to the panel (x 101.4), two pilots' seats with their harnesses,
  their backs one rounded shell up to the headrest (`chair.ts`) (the co-pilot's torn from its rails
  and tipped against the pedestal), the pedestal with four throttles, two pulled back, the
  instrument panel under the windscreen and its glare shield, faces dim green, amber or dead, the
  overhead panel torn from its forward mount and hanging, cables down from it, and on the floor a
  fallen panel, a cushion and plates against the flanks. Nothing on it is a box (the user,
  2026-11-27): rounded slabs, round tubes and ball knobs (`ball()` in `shapes.ts`).
- **The canopy's glass** (`canopy()`, paint layer `CANOPY` = −7, `CANOPY_GLSL` in `paint.ts`): the
  panes past the arch (x 92) over the sill, no longer of the skin; one pane on each flank broken
  (`SHATTER`, x 98.3..101), shards round it. It is `Decor.glass`, the ground's vertices before the
  smoke and the sea, drawn after the runners in the sea's two blended passes: what it lets through
  multiplied into the frame (dark blue-green, less at a grazing angle), then the sky it mirrors by a
  fresnel term and the sun's glint added. Seen from either side; it writes no depth and casts no
  shadow (the shadow maps draw only the opaque runs).
- **The skin seen from inside**: the hull paint's inner face is dark and matt (`PANEL` in
  `paint.ts`), so the nose round the panes reads as the flight deck's lining with no mesh of its own.
- The nose's front, under and ahead of the canopy, stays opaque skin.
- **Vertices**: 80,886 opaque (67,722 before; the cabin 13,632, drawn first so the skin and the
  linings it hides from inside are not shaded twice) and 576 of glass. The map has no level of
  detail: one count.
- **Frame** (headless Chrome on Metal, 1600 × 900, three runners at 3 m, before and after
  alternated in one series on a loaded machine, medians of the runs not slowed by the load): GPU
  16.6 to 16.9 ms at the spawn (CPU 8.5 to 8.7), 16.7 to 17.1 ms looking down the nose at the flight
  deck from (90, 11.3, 100) (CPU 8.7 to 8.9). Highline unchanged (12.4 to 12.5 ms); Tranquility's
  path is untouched. A first version cost about 1 ms of CPU and 2.6 ms of GPU there (measured
  under load): taking the glass out saved 0.5 ms of GPU, taking the cabin out (with a lining of the
  nose drawn 5 cm inside the skin, after it) another 0.5 ms, both shading the inside twice. Now that
  lining is the skin's own dark inner face, the cabin goes first, and the glass is one run of its
  own whose two passes are skipped when it is out of the frustum.

## The longer beach (the user, 2026-11-26)

The beach is 25 % longer, the camps further apart, and the headlands read as the beach going on.

- `ZED = 250`: the wreck on z = 125. Everything of the wreck's (the hull, the wings, the engines,
  the floats, the lagoon's legs, the debris and the packs on it) keeps its place from the centre
  line, 25 m on in red's half. The camp goes 45 m on: hearth (60, 219), flag on the hatch at
  (60, 211), spawns at z 226 and 229, the camp's level sand z 209..229. Into the 20 m between the
  field of debris and the camp went a panel (west), a standing container and the rifle's crate.
  The line of debris's first panel and container are lower (0.65 m, 1.875 m over the sand): the
  dunes are higher there than on the camp's level sand, and the jumps keep their steps.
- The lattice (`relief.origin`, `NODE` in `beach/ground.ts`) runs through z = 1, so a row of nodes lies on
  the centre line and every node has its twin (250 / 4 is not whole). The sand round the wreck is
  node for node what it was round z = 100.
- The headland (the user, second pass): the beach is seen to go on. Behind the camp, ten low
  blocks scattered on the sand (`ROCKS`, solid), bigger toward the trees where the mass begins;
  along the waterline open sand. The wall at z = ZED − `EDGE.cape` = 260 stands on open sand there,
  unseen, and the drawn sand and sea run on past it to a few stacks standing in the sea and a reef.
  Past the wall, drawn only: low blocks thinning out on the sand, the mass on the trees' side as
  tors (a block or two set on a wide one, `lift` in jungle/rocks.ts), stepping up inland; the forest's
  line runs 70 m past the end on the trees' side only (from x = 80). `massed()` is finer on a low
  block (1 m strips, 1 m layers): 356 boxes for both headlands, 851 brushes in all (1,007 before).
  The palms' first row is 28 trunks a side.
- The blocks' form is `blockOf()` in `beach/rocks.ts`, not moon.ts `rockOf()`: superellipsoids of the
  powers 4 and 8 blended (flat faces, rounded edges), turned and stretched by the seed, sheared by
  two steep planes, dented by a low noise. jungle/rocks.ts turns each triangle's normals a quarter of the
  way to its face's, so the faces read.
- Granite (`GRANITE` in `granite.ts`, compiled under `BEACH` for TEX.ROCK only), from large to small:
  a tone warmer and cooler over metres (what is seen from afar), dark weathering streaks down the
  steep faces, lichen in patches (pale or dark) on those facing up, thin dark cracks and a few pale
  veins, then interlocking crystals of about 6 cm (a cheap Voronoi on a warped lattice: white and
  pinkish feldspar, grey and smoky quartz) with black mica in uneven clusters, and laths of pink
  feldspar up to 10 cm in patches. Each scale fades to its mean with distance. Tranquility's basalt
  is untouched. The rocks' vertex shade is 0.72 to 0.86 (it was 0.4 to 0.6), the wet foot as before.
- The granite's GLSL comes with Landfall's chunk (`Decor.rock`, `granite.ts`), spliced into the map's
  program by `fragOf()`: not in the main bundle. Every scale a pixel no longer holds is skipped, not
  faded; the noises are shared. At 1600 × 900 (headless Chrome, Metal), the granite costs about
  3 ms of GPU with a boulder filling half the screen (it cost 8 ms all on), and the camp's view is
  1 ms cheaper than master's.
- Vertices, the drawn level without smoke: 257,634 → 262,734 (sand 35,232 → 40,440, sea 13,908 →
  16,008, rocks 51,756 → 45,006, palms 29,736 → 39,648, forest, undergrowth and canopy 55,872 →
  51,624). Ways across, red's spawn to blue's flag side (beach/ways.test.ts): east gap 23.4 → 27.8 s,
  west gap 19.0 → 23.4 s, hold 19.7 → 24.1 s, high road 22.5 → 24.8 s, rails 23.5 → 27.9 s, lower
  deck 20.8 → 25.1 s, lagoon 19.8 → 22.7 s.

## Climbed, not walked (the user, 2026-11-26)

No way across is walked any more: every one is climbed, on the wreck or through it. This replaces
the gaps crossed on foot and the hold walked into described above.

- **The gaps** (`GAPS` in `beach/wreck.ts`): a heap of wreckage across each, from one broken end to the
  other on the centre line, 3 m deep. Its top is 1.875 m over the highest sand under it, so no
  jump lands on it, and at most 2.8 m over the lowest, a jump and a pull up (the bots' limit):
  1.875 m in the west gap, 2.66 m in the east. The pack stays on it. The west gap's easy wade is
  gone.
- **The broken ends** (`JAMS`): each end's lowest floor is crushed shut, from the floor to the
  deck over it and skin to skin, so the heap is not gone round inside the hull. The tail's floor
  is reached only by its hole now. The decks over it stay open onto the gaps: from the west heap
  the tail's lower deck is a step, from the east heap the nose's a pull up.
- **The hold's doors**: their sills are a metre over its floor (`LINES[0]`), and the sand before
  them is 0.95 m under it (`FLATS`), so a sill is 1.95 m over the sand: a jump and a pull up, the
  opening 1.95 m high.
- **The wings**: no sand under them, drawn or collided with. Every row is as thin as the wing
  (`thick()`); where it is too low to pass under, a body is stopped at its edge.
- Drawn (`hulk.ts`, `heap`, `jam` alike): a dark core, plates of skin and metal leaning on it
  with torn tops, a deck plate in the stripe's colour on the heap; a jam's plates face the gap.
- **Vertices**: the wreck 80,928 → 81,156 (debris 16,476 → 17,040, wings 5,688 → 5,328).

## The camps' materials (the user, 2026-11-26)

- **The tents**: stretch tents, not square sheets (the user, 2026-11-27; `hulk/tent.ts`). Four
  wooden masts lean out from the poles' boxes, two tips 0.75 m over `AWNING` and two 0.25 m over it
  across the diagonals (blue's mirrored); the cloth is a Coons patch between their tips, its edges
  arcs drawn in and pulled down at their middles by ropes to the sand, its middle lifted 0.45 m
  over `AWNING`. Two guys run from each mast's tip to the sand. Only the brushes collide: the
  walkable roof stays the flat box at `AWNING` (3.75 m over the camp's sand), the poles 3.6 m
  high. The cloth is lit in the team's colour on a layer of its own (`paint.ts` `TARP`, -1.098:
  between the sand's band and GLOSS's spec, under the runners' layers): a 4 mm canvas weave that
  fades before it aliases, sun-bleach and dirt. The shader tears it: holes where a slow noise
  peaks, frayed and scorched at the edge. The holes are not in the shadow maps' program: a tent's
  shadow is whole. 1,248 vertices a tent (8 × 6 quads of cloth on each face, masts in two lengths
  of three sides, ropes as two crossed ribbons).
- **Wood with the grain up** (`Mat.r` swaps a face's u and v): the tents' poles and the crates'
  corner battens (their two outer faces and their top only).
- **The containers**: brushed steel, upright, its ribs darker; the iron lock bars stay. They
  mirror the sky: Landfall's boxes are all ghosts, so the mirrors (MIRROR) trace none of them.
  Tracing the ghosts too was tried and dropped (the user, 2026-11-26): grey boxes, stair-stepped
  under the wing, for a cost nobody could measure. Instead Landfall's steel and plates shine
  (`BRIGHT_METAL`, 3 and 200) and mirror more of the sky, less where the sun does not reach (the
  hold).
- **The floors' grating** (`inside.ts` `FLOOR`): brighter, 12.5 cm bars, and on Landfall its
  relief stands out `GRATE_RELIEF` (4) times more than RELIEF.
- **Vertices**: the wreck 81,156 → 83,244 (camps 4,476 → 6,348, debris 17,040 → 17,256).

## Torn metal, the doors and the shine (the user, 2026-11-26)

- **Torn metal** (`teeth()` in `hulk/common.ts`, for every hole, tear, broken end and piece of
  debris): each tooth was one flat triangle. It is now a petal: its root on the edge, a shoulder
  pinched in by a random share, a ragged tip (one point, two, or a fork), widths uneven so the
  roots overlap or leave a notch, curled on the way it already leans off the edge's plane and
  twisted a little, darker toward the tip. Its back, a centimetre behind, is bare steel (`RAW`);
  the canopy's shards have none. The seed is the same either side of the centre line, so red's
  and blue's twins tear alike.
- **The tears' frames** (`skin()` in `hull.ts`): the jambs, sills and lintels between the skin and
  its lining are bare steel (`RAW`), no more strips of iron and steel. A sill on a deck's top or a
  lintel on its underside (0.3 m under it) goes 2 cm into the deck: they lay in its faces and
  fought them.
- **Lamps and cables** (`inside.ts`): none under a hole in the deck or the back over them. One
  hung in the nose's back hole with nothing over it.
- **Shine**: the floors' grating shines on Landfall (`BRIGHT_GRATE`, 3 and 180, and a little sky
  on its bars, none in its gaps); the hull's white is darker (0.48) and its glint and mirrored sky
  weaker (`hk` 0.7, `GLOSS` about half); the containers are dull steel, STEEL's texture on the
  layer `STEEL + DULL` (`paint.ts`), with `DULL_METAL` (0.5 and 60) and a quarter of the sky.
- **Vertices**: the wreck 83,244 → 109,146 (hull 24,276 → 33,744, ends 1,788 → 2,244, inside
  14,616 → 18,708, wings 5,328 → 7,224, debris 17,256 → 27,246). Building it at load 35 → 44 ms
  (Node, median of 12).
- **Frame** (headless Chrome on Metal, 1280 × 720, GPU timer, medians of 120 frames, before and
  after alternated three times): at the spawn looking at the wreck 8.32 → 8.41 ms, in the hold
  facing its door 8.73 → 8.69 ms, within the noise. Highline and Tranquility draw none of it; the
  shader's changes are under `BEACH` but for one comparison.

## An airliner's cabin (the user, 2026-11-27)

The wreck was an airliner: its inside now says so, every room in its place. Drawn only, as the
troops' seats were: nothing within 2.9 m of the centre line under head height, none in a tear, on
a hole or at a broken end, so a runner pressed to the wall passes into the furniture.

- **Linings** (`inside.ts`, `trim.ts`): walls and ceilings one light grey in painted 1 m panels
  (`TEX.PAINT`; a ceiling, lit only from below, at a texture's strongest light, 1.99). The ribs are
  gone. On the main deck the overhead bins (`BIN`) round the wall into the ceiling, a door seam
  every 1.5 m, about one door in seven burst open, oxygen masks hanging; elsewhere a quarter-round
  cove (0.45 m in the hold, 0.35 m upstairs) and a 12 cm cove at the floor. A lighting strip glows
  along each ceiling's edge, dead here and there. Rounded windows on the passengers' decks, some
  with the shade down. A bulkhead closes the nose's main deck and hold at x 95 (`EDGE.east`).
- **Floors**: the passengers' decks in carpet, the holds keep the grating.
- **Seats** (`seats.ts`): economy three abreast on the main decks (0.8 m pitch), business pairs
  in white shells upstairs and on the nose's main deck (1.25 m), facing the nose. The backs' tops,
  the cushions' front edges, the armrests and the shells' wings are rounded (`slab()` and `plate()`
  in `shapes.ts`: a rounded rectangle swept along an axis); a back stands, lies broken forward or
  is gone.
- **Galleys and a lavatory**: aft galleys at the tail's bulkhead, a forward one and a lavatory
  (its sign green, vacant) at the nose's: carts, ovens and lockers, one cart rolled out on its side.
- **Holds** (`hold.ts`): suitcases piled along both flanks behind cargo nets, a diamond mesh of
  olive webbing between yellow straps; the doors and the tail's flooded hold left clear.
- **The flight deck**: the captain dead in the left seat (`pilot.ts`): the marine's body without
  its armour, in white, posed once from a rover rider's seat, slumped toward the window with the
  right arm hanging, and baked into the hulk (the pouch's glow left out); his cap on the floor; the first officer's seat is the one torn from its rails.
- **The holes' edges**: the tears' frames, the broken ends' rings and the backs of the torn panels
  round the holes in a deck are flat grey (`TRIM`): brushed steel's fine lines shimmered on them.
- **Textures on the props**: two layers, `FABRIC` (a twill with a small printed diamond) and `HIDE`
  (grained leather, stitched panels), near white so a tint is their colour; galleys in brushed
  steel. A world may list tints of its own (`WorldDef.tints`): Landfall's `CABIN` (navy cloth,
  brown leather, carpet, red, green and tan cases). `tints()` (`shared/world.ts`) puts them first
  after white, so the brushes the renderer adds (`city()`) never move their slots; the props
  encode their slot as the textures' brushes do (2 a slot over the light). Landfall's palette is
  now full, 16 of `MAX_TINTS` 16.
- **Vertices**: the wreck 109,146 → 204,504 (inside 18,708 → 14,784, cabin 13,632 → 112,914: seats
  about 80,000, luggage 18,600, trim 15,000). Building it at load 55 → 98 ms (Node, median of 14).
- **Frame** (headless Chrome on Metal, 1280 × 720, GPU timer, medians of 120 frames, before and
  after alternated four times): on the main deck 12.0 → 12.7 ms, in the hold 12.1 → 12.75 ms
  (medians of the four runs), outside looking at the wreck 8.8 → 9.4 ms (two runs each). Without the cabin's props
  the main deck draws in 10.9 ms. Highline (5.3 ms) and Tranquility draw none of it and measured
  the same.

- **Once a match** (the user, 2026-12-11): the bunker's button follows the station's rule (see [MOON.md](MOON.md#the-orbital-station-the-user-2026-11-14)): once a match per side in capture the flag (a cancel uses nothing), one arming a match in deathmatch (the strike spares the one who armed it, bots stay away), one arming a match in survival by the humans' side only, never by xenomorphs. A spent button is dim and the HUD reads `Bunker spent for this match`.

## The buggies (the user, 2026-11-27)

A buggy a camp. `BEACH.rovers` parks red's at (79, 222) on the camp's level sand, east of the
spawns and clear of the crates and the tarpaulins, its nose toward the other camp; blue's is its
twin across the centre line. The four wheels stand on lattice nodes inside `FLATS`' level margin:
at x 80 the sand rises toward the node at x 84 and a wheel there sat 8 cm high.

- **The simulation is the moon rover's** (`src/shared/rover/`): the same chassis, two seats,
  lasers, 10 HP, wreck and respawn, under Landfall's full gravity. No gameplay rule changed.
- **The look is its own** (`src/client/buggy/`, built in `rover()`'s `look`, `Look` in
  `src/client/rover/draw.ts`): an armoured buggy (see below, 2026-11-28). Landfall's chunk brings
  it (`Decor.car`, `landfall/landfall.ts`): nothing in the main bundle.
- **The client's rover model** moved to `src/client/rover/` (`constants`, `mesh`, `parts`,
  `body`, `draw`), `src/client/rover/`; the moon's rover draws as before
  (`MOON_LOOK`, the default).
- **Dust**: the wheels throw pale sand on the beach (`SAND_TINT` in `dust.ts`), the moon's grey
  elsewhere.
- **Cost**: vertices far / mid / near 816 / 2,682 / 5,934 a buggy (the moon rover 396 / 1,194 /
  3,714). Match-frame JavaScript at red's camp looking at its buggy (headless Chrome on Metal,
  800 × 450, medians of 120 frames, alternated three times): 0.1 ms without the two buggies, 0.6
  ms with them; Tranquility's eight vehicles cost 1.2 ms the same way. Highline draws none.

## The armoured buggy (the user, 2026-11-28)

On a reference picture of an armoured dune buggy, the open buggy above became an armoured one,
then lost its roof, its rear panel and its windscreen for a cage of steel tubes. The simulation is
unchanged: the same chassis, seats, lasers, wheels and headlights.

- **The hull** (`hull.ts`): a closed tub lofted through six sections from the tail to the nose,
  narrower than the track (0.72 m half width low down, inside the tyres' 0.77 m), so the wheels
  stand bare outside it: no mudguards (`fender()` returns nothing). A black iron rocker, the doors,
  the bonnet and the nose painted in the team's colour (`PAINT`, a little darker than the flag),
  the shoulders in brushed steel, the engine deck behind. Open on top along the crew.
- **Brushed steel** (`BRUSHED`, `streaks()`): matte, its streaks cut into the panels as strips a
  shade apart, so they read at a vehicle's distance and ride with it. The shader's `TWILL` brushes
  too finely to show past a metre, on the world's place (it would slide over a buggy driving by),
  and mirrors the sun off a long flat panel; only the round bumper takes it.
- **The front** (`front.ts`): the grille's upright bars, a painted scoop with dark vents down the
  bonnet's middle, a brushed hump over each front damper (their towers stand in them), and a
  rounded steel bumper swept round the nose's corners back toward the wheels. The first version's
  spiked blades were taken off.
- **The cabin** (`cabin.ts`): a front hoop over the dash, a roll hoop behind the seats with a
  diagonal, rails between their tops, a bar along each door and braces to the rear dampers'
  towers, in light steel tubes as Tranquility's rover. The bare engine with its air filters shows
  behind the crew, a gun with a painted shield stands on a post over the roll hoop (scenery: the
  bolts still leave from the lasers along the sides, `GUNS`). No windscreen: a see-through one
  (the smoke's layer, as the ship's canopy) cost about 0.5 ms of a frame near by.
- **The tyres** (`wheel.ts`): 12 staggered tread blocks showing on the shoulders, dark steel rims.
- **Cost**: vertices far / mid / near 894 / 2,706 / 5,964 a buggy (816 / 2,682 / 5,934 before).
  Match-frame JavaScript at red's camp 4 m from its buggy (headless Chrome on Metal through the
  DevTools, 800 × 450, means of 120 frames, alternated three times): 2.52 / 2.40 / 2.11 ms against
  master's 2.50 / 2.46 / 2.35 ms. Highline and Tranquility draw no buggy; the moon's rover is
  unchanged (a test compares it).

## A wing to drive up (the user, 2026-11-27)

"On Landfall, the buggy must get up the plane's wings." It could not: the tip stood 0.3 m over the
sand at the end of a narrow ramp, and the first break was 3.56 m long, longer than the buggy's
2.5 m wheelbase. The buggy dropped into it and drove on _under_ the wing to the hull.

- **Breaks**: the pieces were pushed out 0.2 and 0.4 m instead of 2 and 4 m, and each break is a
  unit of span (0.78 m) instead of two. Each break is 0.98 m long, shorter than half the wheelbase:
  one axle at a time hangs over it. A runner crosses it in a stride; the rails stay.
- **Lower**: the tip lies on the sand (top 1.45 m, its 0.15 m under it), and the outer piece
  meets the middle one at 3.0 and 3.2 m instead of 3.3 and 3.6 m. The wing is 3.6 m shorter.
- **Check**: from the sand at x 54.5 to 56.5, at full throttle or half, the buggy drives up onto
  the fairing's ledge (`beach.buggy.test.ts`). The routes on foot no longer jump on the wing.

## The forest, the burnt trees and the sand round the crates (the user, 2026-11-27)

- **Sand round the boxes** (`drift()` in `client/hulk/common.ts`): a soft bank all round a box
  that stands in the dry beach, its height set by the distance to the box's footprint, so it is
  round at the corners, and falling to the sand with a smoothstep: level against the box and at
  its rim, which is a hair under the sand. 1.3 m out, its crest 0.1 to 0.4 m and never over the
  box. Its normals are the bank's own. 3 rings and 3 steps a corner (4 and 4 looked the same).
- **The burnt trees round the nose** (`client/burnt/`): charred trunks faceted on purpose
  (`charred()`: rings jittered in and out, a flat normal and shade each triangle, so the light
  breaks on them as on charcoal), roots flared, splinters along the trunk at each break, logs
  broken at both ends with a branch's stub, bare branches or a palm's dead fronds on the tall
  ones. Where they stand and how each was broken is `clearing.ts`, shared with the fires.
- **Fires among them** (`burnt/fire.ts`, drawn by `smoke.ts` after the wreck's): three stumps in
  five burn, a low one at its break, a tall one at its foot, each under a short column of smoke.
  They stand past the ghost wall, so they are not `WorldDef.fires` and burn nobody.
- **The bank of the clearing** is the forest's sheet where it burnt down to the ground: smooth
  there, on the burnt earth's layer (`EARTH` in `foliage/layers.ts`: ash mottled by noise and a
  few embers, Landfall's shader only).
- **Palms only**, in nine rows from 2 to 30 m behind the line, a palm every 3.5 to 4 m along
  each, young palms between the trees of the first three (the forest's middle storey): 506 palms.
  Eleven rows and four more of cheaper palms at the back cost some 2 ms of GPU over the seven of
  before; nine some 0.5 ms (the user, 2026-11-27). The rows nearer the wall of leaves are low
  hills of ferns now: the sheet rises 2.5 m over the first 6 m, smooth (each point's normal and
  shade its own out to 30 m), ferns on every point of its near rows, red flowers
  (`foliage/flower.ts`) among them and along the sand's edge, two ferns a metre there. No
  broadleaf, no round bush.
- **No texture read on the leaves** (the user, after a frame-rate drop): they are plain paint; their
  layers (`LEAF`, `BARK`) tell the shader to take one tap of the sun's shadow map on them, not
  four, and not to compute the sky they mirror. A palm's **bark** (`palms/glsl.ts` `BARK_PIXEL`)
  is ringed every 22 cm by the scars of its fallen fronds, with fibres over them: a 2D noise
  stretched up the trunk in the palm's own frame and fine streaks bent by it. Each fades out as it
  gets finer than a pixel (`pw`), not at a set distance (the user, 2026-11-30: the bark seen from
  further): the rings show at 30 m and more, the noise to some 20 m, the streaks close up. A **fern's leaflet** is still one triangle; within
  12 m the shader keeps only a blade in it, rounded and pointed (`FERN_BLADE`), and paints a midrib
  and slanting veins on it (`FERN_VEINS`, the user, 2026-12-03), worked out from the triangle's
  corners: no noise, no texture, no vertex more. They fade out from 8 to 12 m. The banana plants'
  leaves, built by the same code, have them too.

- **Its own shade, painted** (the user, 2026-11-30): past some 30 m the sun's shadow map has let
  go of the palms, and the sun stands over the sea, so their shadows fall behind them into the
  forest: a shadow painted on the sand was right and showed only from above (tried, taken out).
  What reads from the beach is the plants' own shade, in their vertices' paint, at no cost a
  frame: a trunk darker at its foot and under its crown (the far palm's trunk has three rings for
  it, not two), fronds darker toward the crown's heart, a fern darker toward its own
  (`jungle/models.ts`).
- **Ferns to the chest** (the user, 2026-11-30: more cover, taller): steeper, longer fronds (2.5
  to 3.6 m) and leaflets three times as broad, no vertex more. The flowers are held over them,
  1.55 to 1.9 m up. Those before the line stand where runners walk: they hide a crouching one.
- **The undergrowth past 20 m** (`Decor.grassFar`): each fern's far shape (`tuft()`: two
  triangles a frond, 18 to 30 vertices a fern) and a red spot for one clump of flowers in two (two
  upright triangles: a level bloom is seen edge on from the beach), in tiles of their own, drawn
  to `GRASS_FAR` (60 m). They fade in over the metres the fine ones thin out (`Gn`, the same
  dither's other pixels) and out over their last 12 m; a vertex 4 m short of fading in is put
  out of the view, so the GPU fills none of them near the eye.
- **A block of leaves under a fern on the sand, far off only** (`jungle/mound.ts`, the user,
  2026-11-30, after the bushes of Red Dead Redemption 2: a worked block with twigs out of it): to
  the knee, faceted, a leaf out of its corners, among the far shapes. Far off it hides the sand
  with one layer of pixels and reads as a mass of leaves; near the eye it showed as a block
  whatever dressed it (tried: a low bed, leaves all round), and saved no time that could be
  measured, so the fronds alone are the cover there. Its sides and leaves are built only where a
  runner sees them: toward the beach, or toward the path it grows along. Its layer is `MASS`,
  leaves to the light but not cut to a blade. An idea kept for later: a speckle by the pixel on
  its facets.

- **The forest's solid as tall as the trees, and nobody on it** (the user, 2026-12-07: he came
  back 40 m over the forest; its box was 40 m high). Its boxes (`FOREST_SOLID`, `beach/forest.ts`)
  are cut every 5 m across and 10 m along (`SOLID` in `beach/frame.ts`), each as tall as the drawn
  sheet gets over it and over its mirror twin, a metre more, rounded up to a whole metre: 4 to 38 m,
  1.6 to 11 m over the leaves (median 3.8). The sheet's height is shared, not copied: `rise()`, the
  lumps, the burn and the sheet's formula (`mass()`) are in `shared/beach/canopy.ts`, read by the
  client's `jungle/canopy.ts` (the same floats) and by the solid's `crown()`; `client/jungle/solid.test.ts`
  checks the sheet stays under the boxes. Shots, rockets and grenades over the trees fly on.
  These boxes and the walls in the headlands are `sheer` (`Brush.sheer`, `world.ts`): to a body (any
  class, a buggy) they rise to the sky, so their tops are no floor, and their sides give no hold (no
  ledge, no wall run or wall jump, no cling, no chain). The bots' floors make none on them, so no
  xenomorph and no deathmatch player comes in there (`deathmatch/havens.test.ts`);
  `beach/forest.bound.test.ts` throws every class at them from the beach, the paths and the high
  tops nearby.

### What it costs, and how it is drawn

The forest made the frame drop on the user's Mac (1440 × 749 at a pixel ratio of 2, 1080p after
`MAX_PIXELS`): 95th centile 33 ms, master 17.6 ms. Measured on the GPU (headed Chrome over CDP,
timer queries, alternated runs), the cost was neither the vertices nor the draws nor the shadows:
it was the pixels of the crowns stacked row behind row, each shaded in full. What is drawn:

- **Undergrowth** (`Decor.grass`): the ferns, fronds and flowers, sorted into tiles of 16 m
  (`render/detail/tiles.ts`), drawn within 20 m of the eye only (`GRASS_REACH`) and in no shadow map.
- **Palms by instance** (`Decor.instances`, `src/client/palms/` on the generic
  `src/client/instances/`): four variants of each shape level (the first row's, the rows
  behind, the forest's back), each built near (fine) and far (8 fronds of 4 leaflets, 2 rings),
  13,188 vertices in all. A palm is 16 floats (`INST`): its foot, yaw, height, lean, crown and
  trunk scales, how burnt, its sway's phase, and its fade code. The chunk's vertex code
  (`PALM_INSTANCE`, `Decor.instanced`, spliced into VERT's `Sm` 4) stretches the variant's trunk
  to its height, turns it, leans it by its top as `palm()` did, sways it in the wind and singes
  it. Each pass sorts the copies alone (`instances/cull.ts`): out of the frustum, near within
  20 m (`GROVE_NEAR`, with a shadow) or far to 100 m (`GROVE_FAR`), nearest first, then one
  instanced draw a mesh, the near meshes first. `expand()` is the shader's mirror on the CPU, for
  the tests.
- **No sudden change**: across 6 m round `GROVE_NEAR` a palm is drawn with both meshes, each
  keeping its share of the pixels by a fixed dither (`dz()`, interleaved gradient noise); its
  shadow fades out with its near mesh, and the far mesh fades out before `GROVE_FAR`. The
  undergrowth thins out the same way over its last 7 m (`Gf`). The dither's `discard` is only in
  the program those draws use (`FADE`), not in the land's.
- The undergrowth and the palms are drawn before the rest of the ground, nearest first.

Vertices: jungle 1,191,795 built (rocks 45,006, palms near 229,692 and far 78,372, undergrowth
834,411, sheet 72,594, snags 10,092), of which a frame draws the tiles in reach. By instance
(2026-11-27): the palms are 13,188 vertices of variants and 506 instances in place of 308,064
vertices, the snags 15,270 with the denser rows, the decor built some 60 ms sooner (412 ms
against 474 in headless Chrome). Wreck 238,158
(debris 37,710, camps 12,684 with the sand banks); smoke 22,410. The user's Mac after it: 57 fps,
95th centile 17.7 ms (master 17.6 ms).

With the painted shade, the bark's rings, the taller ferns and the undergrowth's far shapes
(2026-11-30): the palms' variants 13,548 vertices (13,188), the fine undergrowth 927,075
(934,731), its far shapes and blocks 201,360 more, drawn by tile from 13 to 60 m. A frame at
1920 × 1080 in headless Chrome on a desktop GPU (no runner, the GPU waited for each frame, two
alternated runs, the dev server restarted at each): trunks close up 1.72 ms (1.58 to 1.60
before), ferns close up 1.57 (1.37 to 1.39), the forest's edge at 20 to 30 m 1.51 (1.31 to
1.34), the beach with the forest past 40 m 1.35 (1.32 to 1.34). Ending the fine ferns at 14 m
saved nothing that could be measured. Not yet timed on the user's Mac.

## The volcano (the user, 2026-11-27)

Scenery only, in the island's middle behind the forest (`src/client/volcano/`, in `Decor.land`):
no collision, no rule.

- Its crater's axis is (700, 125), on the centre line; the rim stands about 400 m over the sea
  (750 and 480 were too high, 340 too low). Rings of 96 points from the crater's floor to the foot, lit
  paint (layer −1): 16,128 vertices, one level of detail (160 points a ring, 26,880 vertices, kept the fine gullies but cost more for little).
- Not a cone (the user: too symmetric): the foot runs out 560 to 800 m and the flank's concavity
  changes round it (`swell()`), the rim is higher on one side and breached on the beach's side
  toward +z (`BREACH`), the breach running on down the flank as a valley, and an older, lower
  cone (`SHOULDER`, 220 m) stands on the −z flank, blended in by a soft maximum.
- The foot never comes nearer the sea than x = 160 (`SHORE`), under the canopy's hills. Pulled
  out by the noise, it once reached the waterline: a sheet a few metres over the camps that hid
  the sky and shaded the beach (`volcano.test.ts`).
- Radial gullies (ridged noise stretched down the slope) rib the flanks; forest on the foot,
  scrub, then ash, the green climbing higher on the ribs than in the gullies.
- Cost, camp toward it, headless Chrome (Metal), three alternated runs: match-frame JavaScript
  median 0.5 to 0.8 ms against 0.5 to 0.6 ms without, first draw unchanged (about 1.65 s).

## The seabed and the swimmer's arms (the user, 2026-11-27)

- **The seabed** (`src/client/seabed/`): pebbles, shells and laminaria in the lagoon, built once
  with the land (`landfall/landfall.ts`) and mirrored about the centre line. Pebbles lie in tight groups
  over the shallows and the wet sand (grey granite, sandy brown, pale quartz, the volcano's dark
  basalt); shells, scallops with ribs and pointed whelks, mostly near the waterline where the swash
  leaves them; laminaria in clumps of 6 to 11 blades wherever the bed is at least 1.2 m deep, each
  a ribbon from a finger-thin stipe to a broad rippled blade, olive brown with paler tips, its tip
  25 cm under the surface at most. Nothing goes under the hull's tail. Static: no sway yet.
- **Cost**: 51,366 vertices (a kelp blade 36), drawn
  in the land's draws and its shadow maps. Headless Chrome (Metal), a view over the lagoon, three
  alternated runs against master: GPU median 7.7 to 8.1 ms → 8.0 to 8.2 ms (in the noise), match-frame
  JavaScript 0.3 to 0.7 ms either way, decor build unchanged (about 450 ms).
- **The arms at the surface**: a swimmer's own hands take the view's heading but not its pitch
  (`stroke()` in `body/pose.ts`), so looking at the sky leaves them swimming in the water, out
  of view. Diving, they come back to the view's pitch over the first `SURFACED` (0.6 m) under the
  swimming level. The palms (`ROLLS` in `body/motion.ts`) turn down quickly once the hands join
  under the chin and shoot out, then a little outward at the end of the reach, before the pull.

## The factions' emblems at the camps (the user, 2026-12-23)

Each camp shows the emblem of the faction that holds it, one banner and one statue
([whose](ARCHITECTURE.md#whose-emblems-the-bases-show)). Drawn only, in Landfall's chunk:
`src/client/landfall/crest.ts` finds the places from the map, its numbers are in `landfall/data.ts`,
and `crest*.test.ts` check them on Landfall and on 60 seeds. None on the tactics' open maps nor on
the landing's.

- **A camp on the sand** (the hand-made map, a seed's beach): it has no wall, so the banner, 2.2 m by
  4.2 m, hangs from a mast lashed to the west tent's pole nearest the flag (x 51.5, z 219; blue's
  mirrored), which is solid to 3.6 m over the sand: nobody walks through the mast. The cloth's foot is 4.3 m over the sand,
  over the highest single jump of any class (the ninja's and the xeno's second jump brushes it).
- **Its statue**: 10 m wide on a rock of its own at (52, 268), 8 m past the wall that closes the
  beach (z 260, to 40 m high, from the sea to the forest), 57 m from the flag. The rocks nearer
  the camp are all climbed.
- **A forest seed's home clearing**: both stand at its far edge, inside the trees' solid (sheer: no
  body gets into it nor over it). The banner, on two posts, is in line with the way in from the plaza; the
  statue, 3.4 m wide, is on a block of the ruins' stone some 15 m from the flag, where the solid,
  which stops the shots, is as high as it. No palm's trunk goes through either (the user,
  2026-12-23): `room()` follows each trunk's bend past `KEEP_OUT`'s boxes, and the pair moves along
  the edge until clear. The two homes are alike where both homes' trunks allow it; else each has its
  own places (about one forest in three), then a lower block, then a statue 2.9 m wide (seed 16's blue).
- **The forest statue's light**: the crowns keep the sun off it, so its emblem glows at 0.4 of its
  colours (`HOME_GLOW`, `statue()`'s `glow`; the user, 2026-12-23: too dark there); 0.3 was grey on a bright day, 0.6 looked like a lamp at dusk.
- **Glow**: the banners' fronts at 0.7 of their colours (`CREST_LAMP`), chosen on renders of 0.5,
  0.7 and 0.9 in the noon's sun, against it and in the forest's shade.
- **Vertices**: +11,712 on Landfall, 10,428 on a forest seed (the Krigare against the Terrans).

## The islets and climbing out of the water (the user, 2026-11-28)

- **The islets** (`ISLETS`, `isletOf()` in `shared/beach/islets.ts`): 34 slabs of granite in red's
  half of the sea behind the tail, their twins in blue's, over a wide band (x −40 to 7, z 128 to
  205): a grid 9 m apart, jittered by up to 2.5 m, one in five left out, so most gaps are a jump
  and some a swim. Each has a flat top, a rounded edge over its top metre (`CAP`) and straight
  walls that flare out from 0.4 m under the surface to the bed (`FLARE`). Four in five tops stand
  0.3 to 1.2 m over the water, low enough to be caught by a swimmer; the others 1.8 to 2.6 m,
  reached from a neighbour. They keep clear of the engine, the tail and the relief's bound
  (`BOUND`, the ellipse a swimmer never crosses).
- **Collision**: strips 1 m wide (`STRIP`) across x and across z, from the bed to the top, each
  as long as the outline over the whole strip: the walls step by at most a metre and are met
  where they are drawn above the water. The flare under the water is drawn only. About 6 boxes an
  islet, 400 in all: the map's test caps its boxes at 1,300 (1,237).
  **Rewritten 2026-12-11 (the rocks' hitbox)**: `cover()` (`shared/maths/cover.ts`, moved out of
  the moon's `fitted()`) picks boxes on a 0.08 m grid in the outline, `NEAR` 0.16 m, one layer from
  the bed - 0.5 to the top. A body went 0.3 to 0.5 m into the walls and up to 1 m into the feet;
  now it is stopped within `PLAYER_R` + 0.1 of the drawn wall (`src/shared/beach/rockgap.test.ts`,
  `client/jungle/islet.test.ts`). A swimmer stopped head-on on a corner of the boxes takes it by the corner and climbs straight on, his centre moved in front of the top (`cornerHold()` in `shared/physics/probe.ts`, by a few tenths of a metre).
- **Drawn** (`islets()` in `client/jungle/islet.ts`, the scenery's own part, redrawn 2026-12-06 below): `stone()` on rings round the form's outline, granite,
  darker where the water wets it, with the headlands' facets.
- **Climbing out** (`swim()` in `physics.ts`): a swimmer near the surface who swims forward
  against a top GRAB_MIN to GRAB_MAX over his feet (0.1 to 1.3 m over the water) pulls himself
  straight up onto it (`MODE.CLIMB`), from where he is: `ledgeAt(p, w, afloat)` asks for no room
  for a hanging body and lets the hands find a top beside him, within his width, on a stepped
  wall. The floats in the lagoon are climbed the same way.
- **Hanging over the water**: a runner hanging from a low top over the sea settles no deeper than
  a swimmer's feet (`hang()`). He settled HANG_H under it before and, under DEPTH, was put back
  at a spawn.
- **Cost**: 36,720 vertices (68 islets at 540), drawn in the land's draws and its shadow maps.
  Headless Chrome (Metal), 800 px, vertices drawn a frame, master → branch: the beach from over
  the hull 703,374 → 763,722, over the tail 422,094 → 485,787, among the islets at the water
  300,105 → 349,932; draws +1 to +4. Match-frame JavaScript unchanged (static
  geometry); the GPU's time was not read (headless timer queries do not resolve).

## The bunker in the forest (the user, 2026-11-29)

A forest zone past the first palms, with a hatch station of our own in its glade (an original
design in the spirit of a TV mystery bunker; the logo on its screen is our own emblem).

- **The zone** (`FOREST` in `beach/frame.ts`, `beach/forest.ts`): a glade 34 m by 36 m round the
  centre line, x 138 to 172, and a path 5 m wide from the middle of each half, four legs from the
  strand at x 88 (red's z 185 to 190, blue's its mirror). The rest of the forest is solid:
  `FOREST_SOLID`, ghost boxes over the complement of the walked rectangles (`WALKED`,
  `walkedIn()`), merged into strips; over the bunker they stand on its ceiling. The old ghost wall at x 95 is gone. The relief's bound is longer to the east (`bound` in `beach/level.ts`); the
  trunks are kept out of the paths' mouths.
- **The bunker** (`beach/bunker.ts`): 44 m by 24 m along x on the centre line, its roof the ground
  (a FLAT at 6 m; the relief's `hole` over its footprint `FOOT`, where the brushes are the
  floor). Its stair goes down toward the volcano (the user, 2026-12-14), its top at x 152 facing the
  beach: red's path and blue's come into the glade just west of it, one from each side, and each
  turns once onto the stair. The whole bunker is its own mirror image. (From 2026-11-30 it was
  turned a quarter, along z into red's half: red had to go round the hatch.) An open hatch 4 m by
  7.5 m, its two leaves hinged on its long sides, the stair going down between them: 24 concrete
  steps to a corridor at 1.2 m (4.8 m under the ground; 16 steps and 3.2 m before), the dormitory
  and the armoury either side, five steps down to the computer room at 0.2 m. The rooms are 2.7 m
  high under a roof 2.1 m thick. They end at x 191, short of the volcano's foot (`SHORE`, 192). The
  console (`POST`) is the mission's: `StationDef.kind = 'bunker'`, its user on its west side.
- **The mission**: the station's rules (`Station` in `station.ts`, READY, ARMED, STRUCK, COOL;
  60 s, 15 s, 90 s). Pressing shows the DARMA PROJECT logo and the countdown on the terminal;
  at 0 a blinding flash (`fx.blind(true)`, `FLASH` in `play/effects.ts`) kills the enemy, who respawns
  after the hold ("BURNT BY THE FLASH").
- **Bots** (`room/bunker.ts`, `bunkerErrands()`, from `SORTIE_AFTER`): one bot a team, the nearest
  to the console, walks in (`walkIn()` in `sortie.ts`, no car: `ride()` refuses for the station).
  It arms only while its team is not ahead, always cancels the enemy's countdown and guards its
  own while it runs.
- **Drawn** (`client/bunker/`): the hatch's collar and leaves (`hatch.ts`), the shaft's walls and
  steps in flat colour (`shaft.ts`: Landfall's shader turned the sunlit textured brushes red), the
  rooms' paint, tubes, bunks, lockers, racks and crates (`rooms.ts`), the desk, CRT, keyboard and
  tape cabinets (`terminal.ts`), the 64 by 56 dot screen (`screen.ts`, `font.ts`), lamps
  (`lamps.ts`). A dead man on his back on the floor by the swivel chair, his feet 0.4 m west of it,
  clear of the console (`corpse.ts`, the user, 2026-11-30: sat in it at first; posed upright, then
  laid down a quarter turn). The chair on a column, a gas spring's sleeve and rod, over a star of
  five legs on casters (`props.ts`): its column was there but drawn as nothing, as was every plumb
  `bar()` (`station/kit.ts` turned its section toward y, along the bar), the stools' legs among
  them. The marine's body without its armour, pale skin, thin, sparse grey-white hair of mid length, no beard, a white jumpsuit, the DARMA PROJECT emblem printed on
  one breast and a name tag, DESMOND, on the other. The palms, ferns and snags keep out of the
  paths and the glade (`clear.ts`).
- **The forest denser** (`jungle/index.ts`, `jungle/canopy.ts`): palms in five rows along the
  paths and the glade (OUTS, deduplicated within 2.2 m), ferns every 0.7 m on their edges with
  flowers, the canopy sheet's rows every 1.5 m. Palms 506 → 984 instances, undergrowth 834k → 935k
  vertices, canopy 73k → 131k vertices.
- **Cost**: headed Chrome over CDP, GPU timer queries, median of 5 alternated rounds, ms a frame,
  master → branch: camp 13.0 → 14.1, the path's mouth 14.1 → 15.4, on the path 13.1 → 16.7, the
  glade 12.9 → 16.5. On the path and in the glade master's view is from inside the solid forest,
  which draws less, so those two do not compare like for like.

## The buggies' way over the wreck (the user, 2026-11-30)

"A way for the buggies to get from a wing up onto the plane's back and jump across to the other
side, for fun", and the bots get lost driving the buggy. The user approved no full ramp: a burnt,
broken piece of wing fallen from each wing onto the middle section's back.

- **The piece** (`src/shared/beach/ramp.ts`, drawn by `src/client/hulk/ramp.ts`; both files were deleted the same day, see the next section): x 58..62.5,
  between the flank's two tears so it blocks no way in or out of the wreck. One straight slope of
  0.36 from the back's edge (z 127.5) down to the wing (`RAMP_Z` about 145.3), 17.8 m long. It is
  built from collision rows 0.08 m apart (`ramp()`, noted `'ramp'` in LAYOUT, `Brush.road`). Over
  the fairing's ledge the rows are 0.3 m planks, so runners walk under them (2.4 m clear) from the
  wing to the gallery; elsewhere they sit on the highest wreck box below, never overlapping. Red's
  half carries it (`beach/level.ts`); blue's is the mirror.
- **Slope limit**: measured with the real rover physics. At 0.38 to 0.42 a buggy at full speed
  hits the slope like a wall a few metres up and goes on at a walking pace; 0.36 is the steepest
  that keeps 18 to 20 m/s. Half the length is not possible without changing the rover (the user
  accepted).
- **Drawn**: the wing's aerofoil across x, dull brushed steel, burnt in blotches darker toward both
  broken ends, ends open in soot, a girder spar and ragged skin at the lower end. 852 vertices for
  both; the hulk is 264,924, under its 265,000 budget.
- **Bots**: `WorldDef.drives` holds Landfall's road (camp, red wing tip, the piece's axis x 60.25,
  the back, blue's mirror, blue camp; blue's is reversed). `roadOf()` in `valet.ts` takes one that
  starts within 30 m of the car and ends within 40 m of the goal; `Valet.start(t, road)` keeps it
  for the ride. On a road the bot sprints when aimed and does not brake for drops. On a map with
  roads a bot wants the car only when a road leads to its goal (`bot/ride.ts`).
- **Foot navigation**: `Brush.road` tops are not floors for the bots' nav (`nav.ts`), so their five
  ways across are unchanged. The foot routes from the wing to the gallery go west of the piece and
  under it along the ledge.
- **Tests**: `beach.buggy.test.ts` drives from the sand over the piece onto blue's side (sprint
  keeps 17 m/s on the slope); `valet.test.ts` rides the road with the real `Valet` for both teams.
  The brush caps in `beach/layout.test.ts` rose with the user's agreement (1,400 to 1,500 in all, 480 to
  600 drawn/solid).

## Through the wreck, not over it; the power-ups up columns (the user, 2026-11-30)

"The gangway breaks Landfall's aim of bringing the players into the plane's carcass: remove it."
"The buggy must go by the opening in the plane at the very top of the wing, on the right; update
the bots on this path." "The islets with the power-ups must be harder to get: raise them and make
a platforming climb to them." This replaces the piece of wing of the section above.

- **The piece is gone**: `beach/ramp.ts`, `client/hulk/ramp.ts`, its rows and its kind `'ramp'`.
  The foot routes from the wing to the gallery are back on the fairing's ledge as before it. The
  road machinery stays: `WorldDef.drives`, `roadOf()`, `Brush.road`.
- **The buggy's way** is the gallery's tear, x 64..71, 2.75 m high, its floor level with the wing's
  root (8.5 m): up the wing's middle, a turn right on the first piece toward its leading edge (x 71
  at the root), straight in, across the gallery under the back and out by blue's tear onto blue's
  wing. The buggy (2.1 m wide, 1.5 m of body) fits as built; the piece caught it before. The wing
  narrows to x 59..61 at its leading edge until z 157, so the turn is made on the first piece only.
- **The bots' road** (`ROAD` in `beach/level.ts`): camp, wing tip, its middle, then 58 → 61.5 →
  65.5 → 67.5 at the tear and on the centre line, mirrored. On a road a bot steers for the point
  5 m ahead (`RIDE.ROAD_LOOK`, 15 m off roads) and drops a point it has gone by along its leg, so
  it neither cuts the wing's narrow middle nor circles a point it missed.
- **The spires** stand at 5.75 m (the double damage, x −13) and 6 m (the super armour, x −31),
  2.3 and 2.4 before. No islet within 5 m of one is less than a jump, a double jump and a pull up
  under it (4.53 m).
- **The columns** (`STEPS` in `beach/islets.ts`, red's; blue's are twins): seven narrow islets, a
  metre across, each 0.94 to 1 m over the one before and about 2 m of water from it. A jump clears
  a top by a hand with a run of a few steps; a standing jump falls short, and a runner who falls
  short is under the top by less than `GRAB_MIN`: in the water, he swims back to the start. To the
  double damage from the islet at (−15, 140): three columns west of the low islet at (−16, 132.5)
  and a jump east onto the spire. To the super armour from the islet at (−28.5, 133.4): four
  columns, east, back west, then south onto the spire. The two ways cross by a hop between their
  second columns. Drawn as islets at level 2 (`islets()` in `client/jungle/islet.ts`).
- **Cost**: islets 36,720 → 38,994 vertices (the columns, 14 at level 2); the hulk 852 fewer (the
  pieces). Static geometry: match-frame JavaScript unchanged.
- **Tests**: `beach.buggy.test.ts` drives up red's wing, in by the tear and out down blue's;
  `valet.test.ts` checks that each team's bot crosses the centre line in the gallery;
  `beach/islets.test.ts` flies each way up the columns in both halves, with and without the
  double jump, and checks the rises and the spires' reach.

## The xenomorph in the water, and the bots that swim (the user, 2026-12-06)

"Xenos should swim better than that, and it looks like they have a limit that prevents them from
going onto the rocks where the bonuses are." In survival a man far out in the lagoon was safe: the
xenomorph bots stayed on the sand.

- **The limit**: from the water a swimmer only pulls himself onto a top GRAB_MIN to GRAB_MAX over
  his feet (0.1 to 1.3 m over the water); the xenomorph's hold on a wall (`clingTo()`) was not
  asked for afloat. The columns, the spires and the islets 1.8 to 2.6 m high stood out of its
  reach. Its body is a man's (PLAYER_R, PLAYER_H): it climbs out onto every low top as he does.
- **Physics** (`swim()` in `physics/modes.ts`): the pace is the kit's (`Kit.swim`, `Kit.stroke`),
  a man's SWIM_SPEED 4 m/s and SWIM_ACCEL 6/s, the xenomorph's XENO_SWIM 7 m/s and XENO_STROKE
  10/s (`constants/health.ts`). Afloat with forward and the sprint held, the xenomorph takes hold
  of a wall too high to pull itself onto and climbs it (MODE.CLING); climbed back down under the
  surface it swims (`wade()`). Its hands are free in the water: it claws and stings afloat
  (`gun.ts`), a man's are not.
- **The bots' map** (`nav/geometry.ts`, `nav/portals.ts`, `nav/swim.ts`): the deep water within
  the relief's bound is floor at the swimming level (`Poly.wet`). Any top is jumped into it from;
  a way out of it onto a box's top is a `climb` leg, flown first with the real physics for the
  class (a man's pull up, the xenomorph's hold for a high top). A metre swum costs PACE / kit.swim
  times a metre run (`Nav.swim`). Survival's lairs are never in the water.
- **The bots**: a climb leg is flown from the water (`scale()`); a walk goes into deep water when
  its point is there or the bot swims; the xenomorph fights afloat. Within BOON (45 m) of a power-up
  there now it takes it (`boon()`, `Sight.boons`): the double damage, and the super armour for a
  class that wears armour; only the xenomorph's mesh climbs the spires.
- **The other classes in the water** (#795, the user, 2026-12-13: bots stayed stuck there): a man's
  hands are not free afloat, so a bot that is no xenomorph goes after no swimmer (`strikes()` in
  `bot/goal.ts`; two who hunted each other swam in place for minutes, mostly in deathmatch), nor,
  for `GIVE_UP`, after an enemy on a top its way ends in the water under. A walk that crosses deep
  water says so (`Step.wet`), so a bot steps off a float whose next point is on the sand. Crouched
  under the wreck's flank with no room to stand, it creeps out (`creeps()` in `bot/movement.ts`).
- **Tests**: `swim.test.ts` (the pace, the hold, the room against the predictor);
  `beach/water.bot.test.ts` (each other class out of the lagoon from a
  grid of points); `beach/islets.test.ts` (out onto every islet, column and spire); `beach/swim.bot.test.ts` (each
  way out of the water piloted, a xenomorph from the shore to the double damage, survival's
  xenomorphs swimming out to kill a man in the lagoon).
- **Cost**: Landfall's two maps take about 95 ms together to build at load (best of six, warm),
  48 ms before: 1,045 rectangles of water and the climbs out flown. A way out is flown once per
  start 2 m apart on a top (`EXIT_GAP`); a low top once for both maps, a man's way (`pulls`); the
  xenomorph's hold is checked as the mesh's climbs are (`holds()`) once it has it.

## Rocks with a wide foot and a torn turbofan (the user, 2026-12-06)

The tall rocks in the water tapered to a point under it: the deformed icosahedron had two or three
rows over a 5 m wall. The lagoon engine was a bare cylinder.

- **Islets** (`client/jungle/islet.ts`; `islet`, `islets`, `spires` left `jungle/rocks.ts`): rings
  round `isletOf()`'s outline. The cap is exactly `isletOf()`'s, the walls straight and pitted
  inward with a lean of at most 0.12 m over the boxes. The foot swells from 0.5 m over the water
  (`FOOT`) to its full width about 1.6 m under it (`SWELL`), lumpy, drawn only. 3 or 4 fallen
  blocks (`scree`, drawn only) lie round each column and spire. Collision (`shared/beach`) is
  unchanged. **2026-12-11**: the walls now go straight down to `FOOT` = a swimmer's feet - 0.2 m
  (`-SWIM_DEPTH - 0.2`), the foot swells below that (`SWELL_TOP` 0.5, `FALL` depths under `FOOT`)
  and the scree tops stop 0.3 to 0.8 m under a swimmer's feet (`SCREE`); islet vertices 59,556 →
  71,652 (Landfall's scenery +12,078).
- **Engine** (`client/hulk/engine.ts`, `KIND.engine` in `hulk/debris.ts`): a torn turbofan
  nacelle. Its back is a superellipse flat within 0.1 m over the middle 3 m (the lagoon's runners
  stand on it), with the intake lip, duct, spinner, 22 twisted blades (some bent or snapped), the
  exhaust plug, torn petals, soot and the team band. `arch` left `debris.ts`.
- **Cost**: islets (both halves and the spires) 38,994 → 59,556 vertices; the engine 474 → 4,572
  each, so the debris is 45,930 (budget in `hulk/hulk.test.ts` 38,500 → 46,500, agreed by the user).
  Static geometry: the frame time was not measured.
- **Test**: `client/jungle/islet.test.ts` checks that no column or spire is pointed at its base
  (as wide at the water as up its walls, wider still 1 m under it) and that no vertex over 0.5 m
  sits more than 0.15 m outside the outline.

## The music (the user, 2026-12-13)

`SONGS.landfall` (`tide()` in `src/client/sfx/songs/landfall.ts`) replaces the default `music()`. The
user asked for an 8-bit piece, turned down a first one (a calypso), and set the mood: suspense and
action, for a crash, but calm as the sea and its waves.

Thirty-two bars in A minor at 90 bpm, 85 s, a chord a bar (`CHANGES_SEA`, `SHOALS`). Two things run
all the way through: an arpeggio that climbs and falls a bar at a time, louder at its crest (`WAVE`),
and a wave of chip noise that breaks every two bars (`surf()`). Over them, four sections of eight
bars (`DRIFT`):

- **The calm.** A far triangle with an echo, a heartbeat in the bass and the wreck's beacon, two
  pings on E. A B flat chord with a raised fourth brings the suspense.
- **The search.** The lead on a thin pulse, over a light beat.
- **The action.** A wide pulse in threes over a driving bass and busier drums: the loudest section,
  about 40 % over the calm.
- **The ebb.** The triangle and the beacon again, nearly no drums, then the loop.

Tested in `src/client/sfx/songs/songs.test.ts`.

## The breath under the water (the user, 2026-12-29)

A swimmer whose head is under the sea holds his breath: 40 s of air, then 1 hp lost each 1.5 s, all of it back after 4 s at the
surface; the xenomorph needs none. The rule, the gauge and the gasp are those of the caves' tunnel ([caves](CAVES.md), "The breath").
