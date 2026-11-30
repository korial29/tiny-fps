# Seraphfall: the parkour level (the user, 2026-11-30)

The user asked for "the ultimate parkour map": every movement technique of the game, several at
once on the hard passages, a theme and a lore of the designer's choosing, visuals that never read
as square or pixelated, and bots proven able to run it.

## Lore

A seraph the size of a city was struck down in the war of Heaven. Seven chains caught it mid-fall,
between Heaven above and Hell below, and it has hung there since. Two orders climb its body for the
ember of its heart: the Ascendants (blue) would haul it back up, the Penitents (red) would let it
drop.

Menu card: name `Seraphfall`, tag `A fallen angel, chained mid-fall`.

## Frame and symmetry

Numbers live in `src/shared/seraph/frame.ts` and `constants.ts`; this section says what they mean.

- A body is symmetric left to right, so the capture-the-flag mirror is the seraph's own. The spine
  lies along x on the centre line z = 100 (`MID`); the wings spread along z. Red's wing is z > 100,
  written once and flipped across z = 100 for blue. The torso, the heart, the halo and the sword are
  on the line and written once.
- Each camp is the perch at a wing tip (y 16): the flag, 8 spawns, the racks.
- Gravity is normal (no `gravity`). Hell is the kill floor at y -30. `fires` are geysers of embers
  on the low route. The heart's basin is the map's `water` (surface y 8); the basin is the only
  place below that height a runner can stand, so nothing else swims.
- Everything collided with is an axis-aligned box. Feathers, ribs, links and the halo are ghost
  brushes under drawn-only meshes (`LAYOUT`, `Piece.kind`); a mesh stays within `SKIN` (0.15 m) of
  any face a runner touches. Wall-runs need one brush face from 0.5 m over the feet to over the
  head: write each run's wall as one box.
- Stays a capture the flag: no race mode, no moving platform, no pad, no new movement rule.

## The three routes

Each is written for red (spawn to centre line, centre line to flag) and mirrored, as Highline's.
They cross the centre line at different heights so they are seen from one another.

| Route  | Where                                              | Height at the line | Character                            |
| ------ | -------------------------------------------------- | ------------------ | ------------------------------------ |
| Halo   | over the wing's feathers and the back              | 22                 | fastest, combos required             |
| Ribs   | the wing's bone, the shoulder, through the ribcage | 12                 | wall-runs in series                  |
| Chains | under the wing, link to link, the sword's guard    | -4                 | drops, slides, fires, the void close |

## Passages

Sizes are targets from `REACH`; each is fixed only once its leg is flown with the real physics.

| #   | Name           | Route            | Geometry                                                           | Techniques                                        |
| --- | -------------- | ---------------- | ------------------------------------------------------------------ | ------------------------------------------------- |
| 1   | Feather steps  | all, out of camp | gaps of 4 m between feather tips                                   | sprint, jump                                      |
| 2   | The Pinion     | Halo             | a 17 m gap along one feather's flank                               | sprint, wall-run, dash                            |
| 3   | The Quill      | Halo             | two parallel faces 3.5 m apart, 8 m of climb, a ledge on top       | wall-kicks in zigzag, ledge grab                  |
| 4   | The Collarbone | Ribs             | a 1.2 m slot, then a 6 m gap                                       | sprint, slide, slide-jump, double jump            |
| 5   | The rib arcade | Ribs             | ribs across the spine, 6 m apart, over the void                    | alternate wall-runs, a kick from rib to rib       |
| 6   | The chains     | Chains           | links stepping down 2 m at a time, a facing chain                  | drops, hangs, vault                               |
| 7   | The heart      | Chains to Ribs   | the basin of ichor, an arch under the surface, a rim 1.2 m over it | swim, dive, climb out                             |
| 8   | The Halo       | above the head   | the broken ring at y 31, reached from the skull                    | wall-run, kick, double jump, air dash, ledge grab |
| 9   | The Sword      | Chains           | an 11 m gap to the guard, level with the void                      | dash, ledge grab and pull-up                      |

The Halo carries the map's double damage (`furies`); the super armour (`plates`) sits on the
sword's guard. Routes are sized for the Marine; the Ninja (three dashes) and the Xenomorph (cling)
get shortcuts for free.

## Bots

The nav mesh covers walking, drops, hops and pull-ups by itself. Authored legs (`routes.ts`) cover
sprint, jump, dash, double jump, wall-run and slide. Passages 3, 5 and 8 chain wall-kicks, which
the legs cannot say yet: the legs are extended for them (the user, 2026-11-30), judged on 24 bot
matches against master (docs/BOTS.md).

Acceptance: every route flown by `fly()` for red and blue (flag taken and carried home, no fall
damage, times within 0.5 s); the gaps fail with `plain()` legs; one test checks that every technique
of the table above is used by at least one route; a bot alone runs each route; a match of bots
scores a capture.

## Visuals

Light falls gold from above; embers and a red glow rise from below; feathers drift down. Budget:
at most 300 000 vertices for the map's own scenery, match-frame JavaScript under 8 ms
(docs/PERFORMANCE.md). The scenery is one lazy chunk with its own budget in `scripts/size.mjs`
(the user agreed to a new budget of about 45 KB gzip and a small rise of `local.js`, 2026-11-30).

Continuous polish runs on a fixed harness of 12 cameras (three a route, the camps, the halo, a wide
view). Each pass fixes the worst square or pixelated spot and is checked against: no bare brush seen
from where a runner stands, curved silhouettes, bevelled edges, no visible repeat of the 128 px
textures, no shimmer on chains and thin feathers.

## As built

Nothing yet: the frame and this plan (2026-11-30).
