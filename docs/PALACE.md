# The Dictator's palace: the boss arena (the user, 2026-12-19)

The conquest's final fight (`src/shared/boss/`) is played in a throne hall of its own: the
Dictator's palace on the rim of his volcano. It is an arena (`ARENAS` in `src/shared/maps.ts`), not
a map of the rotation: `MAPS`, the menus and the map picks leave it out; `mapOf()` and `mapKey()`
know it, and a boss room plays it unless its rules name another map (`BOSS_MAP`).

## Frame and symmetry

Metres, y up, the floor's top at 0. x runs across the hall (±26 between its bounding walls), z along
it from the north wall (-44) to the south wall (35). Red, the player and his three bots, comes in at
the south door and faces north (yaw 0) toward the throne. Everything is mirrored east to west
(x to -x) and nothing north to south: a boss arena, readable, about 50 m by 80 m.

## Layout (`src/shared/palace/data.ts`, `layout.ts`)

- **Red's terrace** at the south door, 1.2 m up, two 0.4 m steps down; red's six spawns and its six
  racks on it.
- **The duel's floor** in the middle: a 6 m clear circle round (0, 0, 0), a gold ring inlaid; four
  columns (plinths 1 m high, vaulted onto) at (±9, -10) and (±9, 8), which stop his energy balls; low
  cover a waist high, vaulted over, which does not: across the hall at z 14, and along the side
  aisles at x ±15, z -3 to 3 and z -15 to -10 (behind a parapet block, clear of the gaps' run-ups).
  The last phase is fought round (0, 0, -3) (docs/BOSS.md "SHELL"), so no low cover lies within 11 m
  of it, nor between it and the great stair: the slab at z -16 went, and the pair by the bunker's
  flanks moved to the aisles (the user, 2026-12-25).
- **The galleries** east and west, 2.2 m up against the bounding walls, from z -26 to 21: a ledge
  from the floor, stairs at their south ends, a parapet with gaps along their inner edge.
- **The guards' rostrums** north, 2.6 m up between the galleries' ends and the great stair.
- **The great stair** against the tower, x ±8, z -30 to -22 (`STAIR`): the bunker that stood there
  had no use left, and the user chose a monumental stone stair in its place (2026-12-25), solid, with
  no inside. Eight steps of 0.4 m by 0.6 m, 11.2 m wide, walked up from the floor to a landing at
  3.6 m, 3.2 m deep. The landing comes forward as a shoulder either side of the flight (x 5.6 to 8, to
  z -24.4), then a plinth 2 m high to z -22, an obelisk on each (`OBELISK`, to 5.7 m, `sheer`: nobody
  stands on it; a body passes behind it). From the floor a jump catches no ledge 1.8 m up, so the
  plinth stands at 2 m.
- **The throne's tower** behind it, 12 m wide, 10 m high, slick: 6.4 m over the stair's landing, out
  of reach (a jump, a double jump and a hand reach 4.5 m). The throne faces the hall 2 m back from
  its front edge, seen from the floor but under the tower's foot. He is out of reach in phase 1 and
  takes no damage there anyway (`Throne.hurt()`). Behind it a steel backdrop (`SCREEN`, solid,
  x ±6, 10 to 28 m up) carries his great sun (3.8 m, gold rays) over a red canopy on four gold
  posts: the throne reads from the whole floor (2026-12-19, second pass).
- **The guards' corners** north of the rostrums either side of the tower: blue's spawns (the
  Dictator and his waves) and racks, by two doors in the north wall.
- The bounding walls are sheer (6 m): the stands and their crowd are over them, out of reach.

The Dictator's spots (`SPOTS`, read by `LAIRS.palace`): the throne (0, 10, -32) and the arena
(0, 0, -3), facing south. `SPOTS.bunker` (the arena's spot) and `BUNKER` (laid on the stair) stay only
until the shell phase merges.

## Parkour lines (`jumps.ts`, `WorldDef.jumps`)

Flown with the real physics by `palace.test.ts` and linked by the bots' mesh, east and mirrored
west: floor onto the gallery's edge through a parapet gap; the gallery's north end to the rostrum
(3.5 m over, 0.4 m up); the rostrum to the stair's landing (3 m over, 1 m up); the landing back down
to the rostrum, so a runner crosses from gallery to gallery; the floor onto a plinth by its outer
side. The stair itself is walked.

## Scenery (`src/client/palace/`, its own lazy chunk `palace`)

Its brushes bevelled (Highline's `bevel()`); fluted steel columns on round plinths with gold rings
and braziers, and the low cover as dark steel slabs with round ends, a rounded top, a gold bead and a thin red band (`rounds.ts`, over ghost
boxes inscribed in their plans, 2026-12-19); the throne, his sun emblem and standards
on the tower; red banners down the tower's face; the great stair; the rostrums' red panels; the galleries' pilasters; the lit south
gate and the guards' doors; stands of six tiers east and west with a static crowd of about
eight hundred figures; four corner towers under gold spires and red beacons; the volcano's ground, its
caldera's lava lake north and a ring of far ranges with lava in their gullies. No shader code of its
own: the scene's default sky and fog over the map's colours.

The great stair (`stair.ts`, `masonry.ts`, 2026-12-25): old warm stone in three tones, laid in
staggered courses of bevelled stones, each on its own patch of the texture; a gold lip and a red band
round the flanks; the hall's red carpet carried up the steps under gold rods, to his sun inlaid in the
landing; his sun on each plinth's face; the obelisks' gold collars, points and red inlay.

Harness: `npm run shots -- --target palace --pixel` (`overview`, `spawn`, `bunker`, `roof`,
`caldera`; `stair`, `stairtop`, `stairside` for the great stair up close). `bunker` and `roof` keep
their old names and views.
