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
  columns (plinths 1 m high, vaulted onto) at (±9, -10) and (±9, 8); low cover a waist high, vaulted
  over: across the hall at z 14 and z -16, along the side aisles at x ±15, by the bunker's flanks.
- **The galleries** east and west, 2.2 m up against the bounding walls, from z -26 to 21: a ledge
  from the floor, stairs at their south ends, a parapet with gaps along their inner edge.
- **The guards' rostrums** north, 2.6 m up between the galleries' ends and the bunker.
- **The bunker** (phase 3) against the tower, x ±8, z -30 to -22: a squat block of dark concrete,
  walls 3.2 m under a slab to 4.4 m that stops 1.5 m short of the tower (a low step and a dark
  joint there break it from the tower), a firing slit across its front from 1.2 to 2 m, a door in
  each side wall at z -29 to -27, a 3 m hatch in its slab over the Dictator, a darker 45° glacis to
  the sill on its front and sides. Its roof is a ledge from the glacis's top step or a jump from a
  rostrum. He is seen through the slit from the floor, through either door and down the hatch: no
  spot where he cannot be hit.
- **The throne's tower** behind it, 12 m wide, 10 m high, slick: 6.8 m over the bunker's roof, out
  of reach (a jump, a double jump and a hand reach 4.5 m). The throne faces the hall 2 m back from
  its front edge, seen from the floor but under the tower's foot. He is out of reach in phase 1 and
  takes no damage there anyway (`Throne.hurt()`). Behind it a steel backdrop (`SCREEN`, solid,
  x ±6, 10 to 28 m up) carries his great sun (3.8 m, gold rays) over a red canopy on four gold
  posts: the throne reads from the whole floor (2026-12-19, second pass).
- **The guards' corners** north of the rostrums either side of the tower: blue's spawns (the
  Dictator and his waves) and racks, by two doors in the north wall.
- The bounding walls are sheer (6 m): the stands and their crowd are over them, out of reach.

The Dictator's spots (`SPOTS`, read by `LAIRS.palace`): the throne (0, 10, -32), the arena
(0, 0, -3), the bunker (0, 0, -27), all facing south.

## Parkour lines (`jumps.ts`, `WorldDef.jumps`)

Flown with the real physics by `palace.test.ts` and linked by the bots' mesh, east and mirrored
west: floor onto the gallery's edge through a parapet gap; the gallery's north end to the rostrum
(3.5 m over, 0.4 m up); the rostrum to the bunker's roof (3 m over, 0.6 m up); the floor onto the
bunker's roof by its front pier; the roof down the hatch; in by a side door.

## Scenery (`src/client/palace/`, its own lazy chunk `palace`)

Its brushes bevelled (Highline's `bevel()`); fluted steel columns on round plinths with gold rings
and braziers, and the low cover as dark steel slabs with round ends, a rounded top, a gold bead and a thin red band (`rounds.ts`, over ghost
boxes inscribed in their plans, 2026-12-19); the throne, his sun emblem and standards
on the tower; red banners down the tower's face; the bunker's ribs, frames and emblem; the rostrums' red panels; the galleries' pilasters; the lit south
gate and the guards' doors; stands of six tiers east and west with a static crowd of about
eight hundred figures; four corner towers under gold spires and red beacons; the volcano's ground, its
caldera's lava lake north and a ring of far ranges with lava in their gullies. No shader code of its
own: the scene's default sky and fog over the map's colours.

The bunker (2026-12-19, third pass): dark concrete, a darker glacis, a steel embrasure and a dark
inside so the slit reads black, a thin red band and his sun on the slab's face.

Harness: `npm run shots -- --target palace --pixel` (`overview`, `spawn`, `bunker`, `roof`,
`caldera`).
