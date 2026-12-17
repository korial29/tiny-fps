# Refactor: data apart from methods

The user, 2026-12-06: rebuild the project's architecture so that each model and
map is **data** (its dimensions, profiles, curves, colours, layout) read by
**methods** shared by everyone (a geometry kit, generators, deterministic
maths). Scope: the whole project, `src/client` and `src/shared`. Small
differences a player cannot see are allowed on drawn geometry, each one shown
before and after; the simulation stays bit-exact.

This plan is written for the subagents that carry it out. Read
[AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md) first; this file adds
the rules of the refactor and the lots.

## What we know (measured 2026-12-06)

- The pilot (PR 1) moved seven ninja pieces onto a shared kit with
  identical geometry (43 fingerprints equal). It saved 549 B gzip on
  `dist/index.js` (0.13 %) and 110 lines. **This refactor is for clarity and
  maintenance, not for size**: expect a few KB at most over the whole project.
  The weight is in the content each model describes.
- About 70 % of the client's gzip is modelling: characters 31 %, maps and
  scenery 28 %, weapons 11 %, vehicles 4 %.
- Construction idioms, client (approximate file counts): sweeps and lofts of
  rings along a spine ~100, analytic (u,v) grids ~45, lathes ~25, capsule and
  rod chains ~22, hand-wound quads with inline cross products ~16, scatter and
  instancing (scenery), CSG-like cuts (rift, hull holes, hatch, burnt carpet),
  heightfields (moon, beach relief).
- Local re-implementations: ~40 vector helpers, ~30 `clamp`, ~16 `quad`,
  ~12 integer `hash`, 6 `noise`/`fbm`, ~8 seeded RNGs, 9 `box`, 7 `tube`,
  6 `sweep`, 6 `disc`, 5 `loft`, 4 `lathe`.
- Data share of a typical file: ninja 35–45 % named data; xeno, hunter, gun,
  armour 15–25 % named data plus many inline literals (`hunter/marine.ts` has
  none at top level).

## Target architecture

```
src/shared/maths/      deterministic maths both sides use: hash, rng, clamp, noise
                       (bit-exact, DOM-free; one copy of each)
src/client/shape/      the geometry kit, owned by one agent:
  vec.ts               vector helpers missing from mesh.ts (mesh.ts keeps its names)
  emit.ts              STRIDE vertex push, quad winding, cell loops
  normal.ts            central differences, grid normals
  grid.ts              (u,v) surface tessellation
  sweep.ts             rings along a spine (loft, tube, sweep)
  lathe.ts             profiles revolved (from ninja/parts.ts)
  solid.ts             box, disc, ring, rod, capsule
  cache.ts             once(key, make), Lod
src/client/<feature>/
  data.ts              the model's numbers: plain constants and tables, typed,
                       with the doc comments and the user's dated decisions;
                       imports only types and other data
  <piece>.ts           builders: read data.ts, call the kit, hold no tuned
                       literal (0, 1, 2, ½ and TAU fractions are fine)
src/shared/<map>/
  layout.ts            the map's brushes, spawns, racks, routes as data
  <piece>.ts           generators that turn layout into brushes, in a fixed order
```

Rules that every lot follows:

1. **Data files hold numbers, methods hold none.** A tuned value (a radius, an
   exponent, a colour, a row count) lives in `data.ts` with its comment. A
   builder that needs a new number adds it there.
2. **One copy of each helper.** Use `mesh.ts`, `shape/` and `shared/maths/`.
   A lot that needs a primitive the kit lacks asks the main session; only the
   kit's owner adds it.
3. **Keep the hubs' names.** `mesh.ts` (≈270 importers), `rig.ts` (≈104),
   `verts.ts` (≈89), `shared/types.ts`, `shared/world.ts`, and the barrels
   `shared/beach.ts` and `shared/moon.ts` keep every exported name. Add, never
   rename or move out.
4. **Per-frame code keeps its speed.** A shared callback in a hot loop made
   `mask()` 60 % slower in the pilot. Anything built or placed each frame
   (CPU-posed xeno, hunter, soldier, pads and mask placement, instanced
   scenery) is benchmarked before and after; a slowdown is reverted.
5. **Cut flat files into folders only in PR 8.** Moving files while other
   lots port them causes conflicts.
6. **Preserve the comments** that record the user's decisions and dates;
   move them with the numbers they explain.

## Parity

Every lot proves what it changed.

- **Fingerprints.** Before touching a lot, write a script in the scratchpad
  (`npx tsx`) that builds every geometry of the lot at every `Lod`, build
  (MALE, FEMALE), side and variant, and records the float count and a hash of
  the Float32-rounded values. The helper from PR 1, `test/fingerprint.ts`, does
  the hashing. Re-run it after each piece.
- **Drawn geometry (client).** Identical fingerprints are the default. A
  difference is allowed when it simplifies the code and no player can see it
  (rounded normals, triangle order, a vertex merged): list each one, keep
  vertex counts per level of detail within the table in
  [PERFORMANCE.md](PERFORMANCE.md), and show before and after from the same
  harness cameras in one picture. The user approves each.
- **Simulation (shared).** Brush lists, relief lattices, spawns, racks, packs,
  doors, fires, routes and every physics or nav input stay bit-exact, in the
  same order. Any difference fails the lot. `half.map(flip)` pairs brushes by
  index, and `level(world, from)` and `highline/bevel.ts` count brushes, so
  order matters as much as values.
- **Tests.** Run the narrow tests of the touched folders. About 45 client
  tests pin lengths or counts (`rig`, `limbs.gpu`, `skin/mesh`, `helm`,
  `armor`, `hulk`, `xeno`, `hunter`, `soldier.*`, `body.*`): they stay green
  unchanged unless the user approves a geometry change.
- **Size.** Report `npm run size` before and after. A kit module imported by
  both the entry and a lazy chunk moves bytes from the chunk's budget to the
  entry's (highline's chunk has about 1 KB of room). Propose budget moves to
  the user with numbers; never raise one alone.

## Eight PRs

The user, 2026-12-06: eight PRs for the whole refactor. Each PR is one
branch (`feature/refactor-<n>-<name>`, from `origin/master`) holding several
lots; each lot is one commit inside it, so the PR stays reviewable commit by
commit. A PR whose lots touch separate folders may use two agents, each in
its own worktree on a sub-branch, merged by hand into the PR's branch (AGENTS.md,
multi-agent work). PRs 2, 3 and 4 touch separate folders and may run two at a
time once PR 1 is merged; the others run alone.

| PR  | Name           | Lots (one commit each)                                                                                                                                                  | Agents    |
| --- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `kit`          | the pilot; `shared/maths`; the full kit; `test/fingerprint.ts`; this plan and the AGENTS.md rules                                                                       | 1, opus   |
| 2   | `fighters`     | ninja (rest); xeno; hunter; soldier, gait, ragdoll                                                                                                                      | 2, opus   |
| 3   | `bodies`       | body, skin, render/flesh.ts, ragdoll/limbs.ts; armor, helmet, helmet/helm.ts, hair, face                                                                                | 2, opus   |
| 4   | `gear`         | gun; katana, melee, combat, beams, rocket, tesla; vehicle, rover, buggy, craft                                                                                          | 2, opus   |
| 5   | `city-moon`    | highline, city; moonbase, moonscape, station; render surfaces, render/textures.ts, moonbase/brick.ts, shape/stone.ts, render/props.ts, doors/doors.ts, face/features.ts | 2, opus   |
| 6   | `beach-seraph` | hulk, bunker, landfall; seraph, seraph-sky; jungle, palms, foliage, seabed, volcano, burnt                                                                              | 2, opus   |
| 7   | `maps`         | shared Highline; Moon; Landfall; Seraph (bit-exact)                                                                                                                     | 1, opus   |
| 8   | `layout`       | flat files into folders; cycles broken; cycle check in lint; docs and size.mjs paths                                                                                    | 1, sonnet |

Order: 1, then 2 and 4 together, then 3, then 5 and 6 together, then 7,
then 8. PR 3 waits for PR 2 because body, soldier and ninja import each
other most.

### PR 1: kit

Everything else depends on it.

1. The pilot (already done on `feature/ninja-data`):
   `src/client/shape/{vec,normal,emit}.ts`; ninja `pads`, `collar`, `kote`,
   `tekko`, `bezel`, `buckle`, `mask` ported with identical geometry.
2. `src/shared/maths/`: one bit-exact `hash`, seeded `rng`, `clamp`, value
   noise and `fbm`. Port `shared/relief.ts` and `client/render/textures.ts` onto
   them with identical output (relief lattices and texture layers equal).
   Leave the other copies to their lots.
3. `src/client/shape/`: add `grid`, `sweep`, `lathe` (moved from
   `ninja/parts.ts`, which re-exports nothing: rewrite its importers),
   `solid`, `cache`. Design each from at least three existing call sites,
   with the call sites' exact op order so they can port without drift.
4. `test/fingerprint.ts`: the hash used by every lot's harness.
5. Doc comments on each kit export; a short "Kit" section in
   [ARCHITECTURE.md](ARCHITECTURE.md); the rules above added to AGENTS.md's
   "Code layout".
6. Freeze the kit's API. Later additions go through the main session.

### PRs 2 to 4: characters, weapons, vehicles

Folders import each other heavily (soldier → xeno, ninja, gun, hunter;
body → gun, ninja, katana, hunter): a lot changes the inside of its folders
and keeps their exported names.

- ninja: sash is cloth simulation, port its geometry only.
- xeno, hunter, soldier are posed on the CPU each frame: benchmark.
  `hunter/marine.ts` has no named data yet.
- body and skin: GPU skinning, `ragdoll/limbs.gpu.test.ts` must stay equal.
- gun: hand-wound quads in rifle, pistol and flak.

### PRs 5 and 6: scenery, client

Each lot renders its map's harness cameras before and after and measures
match-frame time on the map's two worst cameras
([PERFORMANCE.md](PERFORMANCE.md#how-to-measure)).

- highline: its chunk budget is tight; `bevel.ts` counts brushes.
- moonscape: the rift's cuts. hulk, bunker: hull holes, hatch cut-outs.
- jungle, palms, foliage: instanced, benchmark.

### PR 7: maps, shared

Bit-exact, one commit per map.

1. **Highline** (`map.ts`): already declarative; move `half`, `centre` and
   helpers into `layout.ts` and generators.
2. **Moon** (`moon.ts`, `moon/`, `moonbase.ts`, `station.ts`): tables
   (LAYOUT, DAIS, MOUNDS, CRACKS) apart from brush generators.
3. **Landfall** (`beach/`): replace the side-effect registration in
   `beach/boxes.ts` (pieces "note" boxes into module lists, so import order
   decides brush order) with an explicit, ordered composition that yields the
   same brushes in the same order.
4. **Seraph** (`seraph/`).

Each map: brush fingerprint equal, its `*.test.ts` and routes flown by the
physics green, one 8-minute bot match against master on the map
(`BOTMATCH=1`) as a smoke test.

### PR 8: layout and cycles

1. Move the ≈150 flat files of `src/client` into feature folders, pure moves
   (AGENTS.md "Code layout"), importers rewritten, no re-export file. One
   commit per feature.
2. Break the import cycles between `body`, `ninja`, `soldier`, `hunter`, `gun`
   by moving shared constants and types into `constants.ts`/`types.ts` files.
   Add a cycle check to `npm run lint` (a dev dependency is fine; the runtime
   stays dependency-free).
3. Update `docs/` paths and `scripts/size.mjs` chunk names.

## How a PR is run

- The main session briefs each agent with: this file, its lots, its
  worktree and branch, the harness path and camera names for visual lots,
  the kit's frozen API.
- The agent: fingerprints first, ports piece by piece re-running them,
  narrow tests, `tsc`, oxlint, oxfmt, size before and after, benchmark if
  per-frame, one commit per lot. It does not push.
- Report per lot, ≤ 300 words: per file gzip before → after, parity (exact,
  or the list of allowed differences with the picture), vertex counts per
  level of detail, frame time if relevant, helpers removed, data share
  before → after, anything that resisted.
- The main session merges the agents' sub-branches, shows the user the
  result; once the user approves, the `pr` agent opens the PR
  (`release:skip` unless behaviour changes) and the next PR starts from the
  new `origin/master`.

## Progress

| PR  | Name         | State                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | kit          | merged (#651): pilot, maths, kit, fingerprint, docs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2   | fighters     | merged (#653), done on `feature/refactor-2-fighters` (ninja, xeno, hunter, soldier, gait, ragdoll: numbers in data files, kit helpers), identical geometry and poses; `dist/index.js` 431670 B gzip (+1609 B), its budget raised to 431872 B (the user, 2026-12-06)                                                                                                                                                                                                                                                                                                                                                                                                            |
| 3   | bodies       | merged (#657)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 4   | gear         | merged (#652)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 5   | city-moon    | merged (#654)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 6   | beach-seraph | merged (#655)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 7   | maps         | merged (#656), done on `feature/refactor-7-maps`: Highline's layout and generators in `shared/highline/`; the moon's tables in `moon/layout.ts`, `moon/cracks.ts`, `moon/dome.ts`, its base generators in `moon/hall.ts`, one `box` for moon and station; Landfall's and Seraphfall's pieces composed explicitly instead of noted into module lists (Seraphfall's `LAYOUT` order no longer depends on the first import); every brush, relief, nav, grid and exported table bit-identical (891 fingerprints equal), bot matches identical to master on the four maps; `dist/index.js` 432382 B gzip (+350 B, budget 432384 B), `dist/local.js` 84573 B (+213 B, budget 84736 B) |
| 8   | layout       | #658: flat `src/client` files moved into feature folders, run-time import cycles broken, cycle check in `npm run lint`, paths updated                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
