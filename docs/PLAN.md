# Rooftop CTF

The Hunter class addition requested on 2026-11-20 is planned in [HUNTER.md](HUNTER.md). It adds
Predator-inspired weapons and vision as a class feature; the existing rooftop CTF rules remain
unchanged for other classes.

A new direction, set by the user on 2026-11-05: an open-air capture-the-flag game between two teams of players, inspired by Mirror's Edge. The parkour movement and the character come first. There are no CPU enemies, no campaign levels and no weapons: a carrier is stopped by a tackle.

[PARITY.md](PARITY.md) and [GRAPHICS.md](GRAPHICS.md) record the work that came before. The renderer (lights, shadows, bloom, materials), the netcode (prediction, lag compensation), the sound and the HUD carry over.

Budgets: client 40 KB gzip, local 16 KB.

## The game

- **Map**: one symmetric rooftop map under an open sky. Two team bases on opposite towers, with routes between them at several heights: rooftops, gaps, ledges, ramps, pipes and cranes. Falling off the roofs sends you back to your base.
- **Teams**: red and blue, balanced as players join, up to 8 a side.
- **Capture the flag**:
  - Touch the enemy flag to take it.
  - Carry it home to your own flag while that one is at its base, and you score.
  - A dropped flag returns home after a few seconds, or at once when a teammate touches it.
  - A match ends at a score limit or a time limit.
- **Movement**, the heart of the game:
  - momentum (acceleration, air control, friction);
  - sprint and dash, the dash with a cooldown;
  - double jump;
  - ledge grab, then climb up;
  - wall-run along a wall, and slide under an obstacle;
  - coyote time and jump buffering, so jumps feel fair.
- **Look**: clean white concrete and glass with strong colour accents, and "runner vision" (red on the edges and objects you can use). A bright sky and a sun with sharp shadows, a hazy city skyline, bloom.

## Steps

One PR per step, each playable on its own. Steps 2 to 4 carry the priority.

Step 1 is done: the client weighs 15.1 KB gzip and the local host 4.3 KB, down from 27.6 and 9.9. Step 2 is done: the brush world, ROOFTOPS, an open sky and the sun, at 15.0 and 4.2 KB. Step 6 is done: the client weighs 26.4 KB gzip and the local host 8.4 KB. Step 7 is done: the client weighs 29.2 KB gzip and the local host 8.8 KB. Step 8 is done: 31.1 KB and 8.9 KB. Step 9 is done: 32.2 KB and 10.0 KB.

| #   | Step                       | What changes                                                                                                                                                                                                                                                                                                                                                  |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Clean slate (done)         | Remove monsters, levels, keys, gates, the goal and the exit, the chaingun and its hitscan, health, and the progression rules tied to them. Keep the netcode (prediction, the rewind history that tackles will use), the renderer, post-processing, sound and the HUD shell. One flat test rooftop, `ROOF`.                                                    |
| 2   | Brush world (done)         | Replace the sector maps with brushes: boxes now, slopes later. Platforms at any height, overhangs and ledges, which sectors cannot do. Capsule physics against brushes (step-up, ground, ceilings), exact prediction kept. Rendering of brushes with the existing materials, an open sky dome and a sun with a directional shadow map. A parkour test course. |
| 3   | Movement (done)            | Momentum, sprint, dash, double jump, ledge grab and climb, wall-run, slide, coyote time, jump buffer, all in the shared deterministic physics, predicted exactly. Tunable constants, and a test per move.                                                                                                                                                     |
| 4   | First-person body (done)   | Visible arms and legs (body awareness), animated from the movement state: arms pumping on a sprint, hands reaching on a grab and pushing on a climb, a tuck on a double jump. Camera feel: FOV kick on sprint and dash, a landing dip, roll, speed lines. Footsteps, a whoosh on the dash, a grunt on a grab.                                                 |
| 5   | Third-person runner (done) | The other players drawn as runners with the full set of moves (run, sprint, jump, double jump with a tuck, no flip since 2026-11-08, dash, hang, climb, land) in their team colour. Movement state carried in the snapshots.                                                                                                                                  |
| 6   | Capture the flag (done)    | Teams and team spawns, bases, flags (take, carry on the back, drop, return, capture), score and match rules, end screen. HUD: score, the state of both flags, a marker toward each flag. Sounds.                                                                                                                                                              |
| 7   | Tackle (done)              | A dash or slide into an enemy carrier makes them drop the flag and stumbles them for a moment, resolved by the host with the rewind history. The tackled player's camera and body react, with a sound.                                                                                                                                                        |
| 8   | Mirror's Edge look (done)  | Palette and materials (white concrete, glass, coloured panels), runner vision, sky and sun tuning, the city skyline backdrop.                                                                                                                                                                                                                                 |
| 9   | The CTF map (done)         | The symmetric rooftop map with several routes and heights, laid out for the moves of step 3, checked by a reachability test and by playing it. `HIGHLINE` in `src/shared/map.ts`, the room's and the client's default map; `ROOFTOPS` stays as the test course of the physics.                                                                                |

## Decisions

- A carrier is stopped by a tackle; there are no weapons (the user, 2026-11-05).
- A tackled flag stays on the ground (the user, 2026-11-05): for `FLAG_LOCK` (2 s) nobody can send it home, so the tackler standing on it does not, and the carrier's teammates may pick it up; the tackled carrier himself is locked out for the same time. After that the step 6 rules apply: a defender's touch sends it home, an attacker's takes it, and it goes home by itself after `FLAG_RETURN`.
- Wall-run and slide come in step 3, with the other moves (the user, 2026-11-05).
- Step 6 rules, chosen by the agent that built them: a match ends at 3 captures or 480 s and a level score at the time limit is a draw (no overtime); teams are not rebalanced when players leave, a joiner fills the smaller side; a flag dropped by a fall or a leave lies where the carrier last stood on a floor, and one dropped by a tackle lies under him, which he cannot take back for 2 s.
- Step 7 rules, chosen by the agent that built them: a dash (its burst) or a slide into an enemy carrier tackles him, as the tackler drew him (`rewind()` with the input's `view`), with 0.3 m of reach on top of touching; the carrier drops the flag and stumbles for 0.8 s (no sprint, dash or jump, 2.5 m/s at most, thrown 6 m/s along the tackler, about a metre); a tackler waits 0.5 s between tackles. Only enemy carriers are tackled: a short stumble on anyone would turn the move into a general shove and take the flag out of it.
- Step 8 rules, chosen by the agent that built them: runner vision is decided from the brushes alone (`render/vision.ts`, no map data). A top edge of a box is banded red when the ground beside it (the highest top under a point 0.4 m out, a taller brush there blocking it) is more than `STEP_H` and at most the grab range (2.4 m) below, and the edge is at least 1.5 m long; a brush whose two smaller sides are at most 0.6 m wide is a pipe or a beam and is red all over (lit); a free-standing brush at least 8 m long and 2.5 m high and at most 3 m thick gets a red stripe at hand height (1.2 to 1.45 m) on its two long faces. A roof edge over a void is no ledge, so the roofs themselves stay white, except the 2.4 m face of C over B. The skyline is two rings of seeded towers (`skyline.ts`) around the play area, drawn only; the renderer adds them to its own copy of the world (`city()`), so `build()` and the physics never see them. Each team's base gets a painted square (`zones()`), the map's team colour inside a frame.
- Step 9 rules, chosen by the agent that built them: the map is `HIGHLINE`, 212 brushes in a box 94 m wide and 240 m long, written as red's half (z 120 to 240) plus what stands on the centre line, and flipped across z = 120 in code, so the symmetry holds by construction and a test pins it (a red tint flips to blue, every other tint stays). Each base is a 26 m tower (40 by 28 m, glass) with the flag, eight spawns and two crates and a low wall for cover, 208 m from the other one. Three routes: the **Spine** (west, roofs at 26 m: an 11 m gap that takes a dash or a double jump, the **viaduct**, a 17 m gap along a wall that only a wall-run plus a dash crosses, and a 0.5 m beam over the plaza, about 25 s base to base), **Midtown** (centre, roofs at 19 and 21 m: gaps of 4 to 6 m and ledges to grab, a ladder of three platforms up the tower's face, about 36 s) and the **Lowline** (east, 14.5 m: a 24 m stair down the tower's east face, gaps of 4 m, a sign to slide under with a way round it, about 39 s, and walkable end to end with no sprint). They cross at the plaza (15 m, a dais, a glass canopy, cover) and at two shortcuts: a stair between the Lowline and Midtown's forecourt, and ledges from the forecourt up to the first Spine roof. A miss costs time: under the first gap and the viaduct a roof and a ladder of ledges lead back up, and the plaza under the beam has four platforms up to the Spine and Midtown's roofs have one to the plaza. Only a fall into the street (the kill floor at -25 m) sends a player back to his tower. The sun stands low in the east, along the short side, so the light is the same for both teams; the haze is thinner (0.0035) for the 200 m view.
- A ledge the hands can catch must be at least 2 m above the floor it is caught from when the two touch, since the hanging body needs 2 m under the top: the ledges of the ladders are 2.2 m or more, or a metre away from the roof under them (the last step to a roof is a jump of 1 m).

## Who holds Highline's bases

The user, 2026-12-23: each base shows the emblem of the faction that holds it, one banner and one
statue ([whose](ARCHITECTURE.md#whose-emblems-the-bases-show)). Drawn only, in Highline's chunk:
`src/client/highline/crest.ts` finds the places from the map's brushes, its numbers are in
`highline/data.ts`, and `crest.test.ts` checks them on Highline and on 60 seeds.

- **Banner**: 2.4 m by 4.6 m on the painted slab down the Spire's face toward the other base (x 28 to
  31, its top at 25.2 m), over Midtown's forecourt. Its front glows at 0.7 of its colours
  (`CREST_LAMP`; the moon's 0.5 was dull here): the sun runs across the map, so this face is always in the shade.
- **Statue**: 18 m wide, on a slim stepped building of its own across the road behind the tower, its
  foot at 25 m, 71 m from the flag. The building's near face is 50 m past the map's end: the
  longest leap off the tower, the xeno's, falls past the kill floor 47.5 m out, so nobody gets to it.
- **Maps drawn from a seed**: the same rules. The banner takes a side's slab where a roof hides the
  front one and the side is in clearer view; where every roof beside the tower is about as high as
  its deck (about half the seeds) it is seen only from close by. The statue's building moves aside, alike at both bases, off the city's towers.
- The test course and the tactics' open maps have none.

## Level design rules (every map)

Moved from `AGENTS.md` (2026-12-17); the `level-designer` agent reads this section first.

- Highline mirrors red's `half` and has a symmetric `centre`
  (`src/shared/highline/layout.ts`). Edit those two lists. Keep ROOFTOPS test-course geometry fixed.
  Check `src/shared/highline.test.ts` for symmetry, clearance, routes and captures.
- The route legs in `src/shared/routes/` are used by tests and bots. Before changing a leg, check
  where it lands with the actual physics: `npm run map-report` prints it ([map report](#map-report)).
- The other maps: [Tranquility](MOON.md), [Landfall](BEACH.md) (the beach) and
  [Seraphfall](SERAPH.md) (the parkour level), each with its own frame and symmetry.
- A new weapon gets its rack on every map in `MAPS` (`src/shared/maps.ts`), for both teams,
  mirrored as the map's other racks, which every room but conquest plays (conquest's ranked
  rooms, `Rules.ranked`, give the weapon at each spawn instead of racks). The test over `MAPS`
  (`src/shared/maps.test.ts`) fails on a map that misses a rack.
- Scenery shaders and cost: [map scenery](PERFORMANCE.md#map-scenery).
- A large building or structure whose silhouette decides how it reads: weigh a Blender blockout
  first and say which way you went and why; small pieces go straight to code. Name the pieces worth
  a blockout when briefing. One agent at a time drives the live Blender: sketch before fanning
  out, and hand the agreed numbers to the others ([Blender for
  agents](CHARACTERS.md#blender-for-agents-keeping-the-tokens-down)).

## Map report

`npm run map-report` (`scripts/map-report.ts`, `src/client/maps/report/`) checks a map by numbers
before any picture, as `pose-report` does a pose. It is the gate of map work: run it before and
after a change and compare.

```sh
npm run map-report                                  # every map in MAPS
npm run map-report -- --map seraphfall              # one map (rooftops: the test course)
npm run map-report -- --map highline --measure sym,route.high
npm run map-report -- --map landfall --targets targets.json --json
```

For each map it prints, a line per measure (metres unless said):

- `sym.*` (not on Rooftops, the test course, which is not mirrored): how far the mirror image of each half, across the line halfway between the flags, is
  from the other half: `sym.brushes` the worst brush (and `sym.unmatched` how many have no exact
  twin), then the bases, spawns, racks and pick-ups.
- `overlap.count` and `overlap.depth` (brushes into each other: only pairs where neither is a
  `ghost` brush, the collision-only boxes under a drawn mesh), `crack.count` (slots narrower than
  a body that a player could fall in, at least 0.01 m wide, between two brushes of which one at
  least is not ghost), `cracks.ghost` (the same between two ghost brushes: body-height steps
  under a mesh, kept apart so they stay visible; 0 on every map since 2026-12-17),
  `room.spawn`, `room.flag`, `room.rack`,
  `room.pickup` (the least room round a standing body there, negative inside a brush) and
  `spawn.spacing`.
- `racks.missing` and `pickups.problems` (the rules of `maps.test.ts` and `test/pickups.ts`).
- `route.<route>.<side>.fail`, `.miss` and `.seconds`: each route in `src/shared/routes/` flown
  from either side with the real physics, there and home (Tranquility has none); the first leg
  that did not end on its roof (-1: none), and the farthest a leg landed from its aim. A note per
  leg gives where it landed, where it aimed and the distance.
- `verts.all`, `verts.near` and `verts.far`: the scenery's vertices (the count `vertices.data.ts`
  pins), at most near the eye (no stand-ins) and past the switch distances (no fine detail or
  plants).

Every map in `MAPS` is held to the rules the map tests enforce (`src/client/maps/report/data.ts`):
mirrored, all six racks, sound pick-ups, every route leg flown, and on Highline no overlap nor
crack, and on Tranquility and Landfall no overlap nor crack, ghost or not. `--measure <names>` prints only those measures (a name, its leading part, or `*` for one
part) and their notes. `--targets <file>` adds targets, `{"name": [target, tolerance]}` for every
map or `{"<map>": {"name": [target, tolerance]}}` for one, patterns allowed (`route.*.*.miss`).
The command exits 1 when a held measure leaves its target, 2 on an unknown map.
`src/client/maps/report/report.test.ts` pins the report of ROOFTOPS.
