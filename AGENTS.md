# tiny-fps

Browser multiplayer rooftop capture the flag with parkour. Keep the project
on the personal `korial29` account. Never move or mirror it to an organisation.
Tooling, CI and transport follow `korial29/air-hockey` (`~/dev/air-hockey`).

## Project rules

- Read these instructions before changing the repo. Change a gameplay rule
  only when the user asks.
- The Node server or local host tab is authoritative. Clients send inputs and
  replay unacknowledged inputs from the host snapshot. Keep host and client
  prediction in exact float32 agreement.
- Keep `src/shared` independent of DOM and Node APIs. Coordinates are in
  metres with y up. Yaw zero faces -z. Read keys through `KeyboardEvent.code`
  and keep HUD controls and input mappings in sync.
- Use syntax allowed by `erasableSyntaxOnly`. Avoid enums, parameter properties
  and namespaces.
- Keep the runtime dependency-free. Use raw WebGL2 and procedural geometry and
  textures. Keep game and 3D libraries, WASM, images and fonts out of the game.
  Reimplement ideas from the GPL-3.0 `carlini/js13k2019-yet-another-doom-clone`
  without copying its code into this Apache-2.0 project.
- Encode every spoken or recorded sound in Ogg Opus at 12 kbps mono
  (`opusenc --speech --bitrate 12`), as `scripts/voice.py` and
  `scripts/cast.py` do. Keep the MP3 fallback as those scripts make it. Load
  each sprite lazily with `import()`, never in the main bundle.
- Every piece of music takes its sound from 8-bit consoles (the user,
  2026-12-13): pulse leads, fast arpeggios, a triangle bass, noise drums. The
  mood stays each map's own. Synthesise it at load in `src/client/sfx/`, with
  `moon()`, `sky()` and `anthem()` as the models; no recording.
- Check gzip budgets with `npm run build` and `npm run size`. The active limits
  live in [scripts/size.mjs](scripts/size.mjs). When a change costs a
  budget less than 3 KB gzip (the change's own cost on that bundle, against
  `master`), raise that budget yourself, without asking (the user,
  2026-12-10): round the measured size up to the next multiple of 256 B,
  leave room for CI, which reads about 300 B above a local build, write the
  reason and the measured size in the dated comment, and say it in the
  report and the PR. A cost of 3 KB or more on a bundle needs the user's
  agreement.
- The application's quality comes before the size budgets, and so does the
  split into small files from "Code layout". Never make code fragile to save
  bytes: no source built by cutting another file's text at markers, no hidden
  coupling between files. Never keep a file long or merge pieces back to
  save bytes either: a split costs a few hundred gzip bytes. Share code
  through exported constants and functions. When the robust version passes a
  budget, raise it as above, or propose raising it and say by how much when
  it costs 3 KB or more, rather than trimming the design.

## Code layout

`src/client` keeps only its entry and hubs flat (`index.ts`, `mesh.ts`, `rig.ts`, `verts.ts`, `render.ts` and their tests),
but no source file passes 2 000 lines; `wc -l` lists the long ones, mostly
tests. Keep new code small and in folders.

- Put each new feature in a folder named after it (`src/client/render/`,
  `src/client/hunter/`), not in a new flat file.
- When a file you touch passes 600 lines, split it by responsibility in the same
  PR, unless the user says otherwise. Split along existing seams (shaders,
  geometry, maths, state, types) and keep each piece under about 400 lines.
- When you split or move a file, rewrite the importers to the new paths in the
  same PR and leave no re-export file behind (a codemod that resolves each
  symbol to its declaring file does it). Move a test next to the piece it
  covers when you split.
- Keep a split a pure move: no behaviour change, no renamed symbol. Check it
  with `tsc`, oxlint, oxfmt and the narrow tests of that module.
- Avoid import cycles between the pieces: shared constants and types go in
  their own file (`constants.ts`, `types.ts`) that the others import.
  `npm run lint` fails on a run-time cycle.
- Update the paths in `docs/` and `scripts/size.mjs` when a file moves.

The architecture refactor ([plan](docs/REFACTOR.md)) adds six rules:

- **Data apart from methods.** A tuned number (radius, exponent, colour, row
  count) lives in the feature's `data.ts` with its comment; builders read it
  and call the kit.
- **One copy of each helper.** Use `mesh.ts`, `src/client/shape/` and
  `src/shared/maths/` (see [Kit](docs/ARCHITECTURE.md#kit)). Ask the main
  session for a missing primitive instead of writing a local one.
- **Keep the hubs' names.** `mesh.ts`, `rig.ts`, `verts.ts`,
  `shared/types.ts`, `shared/world.ts`, `shared/beach.ts` and `shared/moon.ts`
  keep every exported name: add, never rename or move out.
- **Per-frame code keeps its speed.** Benchmark anything built or placed each
  frame before and after; revert a slowdown.
- **Move flat files into folders only in PR 8**, so the lots that port them
  do not conflict.
- **Keep the dated comments** that record the user's decisions; move them
  with the numbers they explain.

## Working on a subsystem

- **Simulation and networking.** Start in `src/shared/room.ts`,
  `src/client/play/predict.ts` and `src/shared/protocol/` as relevant.
  [Architecture reference](docs/ARCHITECTURE.md) has the module map and
  implementation notes. Code and tests define the current wire format and
  behaviour.
- **Maps.** Layouts, route legs, racks and static scenery: the rules (symmetry,
  fixed ROOFTOPS geometry, checking a leg against the actual physics, the map
  tests) are in [level design rules](docs/PLAN.md#level-design-rules-every-map),
  with each map's doc ([Highline](docs/PLAN.md), [Tranquility](docs/MOON.md),
  [Landfall](docs/BEACH.md), [Seraphfall](docs/SERAPH.md)). Hand the work to
  the `level-designer` agent (`.claude/agents/level-designer.md`), the way
  models go to the `sculptor` (the user, 2026-12-17).
- **Bots and combat.** See [bots](docs/BOTS.md) for decision-making and
  benchmarks. Judge a bot change on 12 bot-only matches of 8 minutes against
  master, on the affected map only (`BOTMATCH_MINUTES=8`): start with 6
  matches and stop when the gap in captures is clear (twice its noise, or one
  side wins every match), else go to 12 (`BOTMATCH=12`); go to 24 only when
  the gap is within the noise and the decision depends on it. Judge on
  captures, flags and falls a match, not on wins (see
  [how a change is judged](docs/BOTS.md#how-a-change-is-judged)). See [weapons](docs/WEAPON.md) for combat and
  [Hunter](docs/HUNTER.md) for that class. A new weapon gets both, in the
  same PR: its rack on every map in `MAPS` (rules in
  [level design rules](docs/PLAN.md#level-design-rules-every-map)); and its
  unlock rank in `src/shared/rank/data.ts` for its class, which conquest's
  ranked rooms (`Rules.ranked`) give at each spawn instead of racks. The test
  over classes (`src/shared/rank/rank.test.ts`) fails on a weapon without its
  rank.
- **Client.** `src/client/index.ts` owns the entry point, `hud/` the HUD and
  menus, and `render.ts` the WebGL renderer (its shaders, camera maths, world data, shots, programs, buffers, targets, ground draws, frame vertices and portraits live in `src/client/render/`). See [characters](docs/CHARACTERS.md)
  and [graphics](docs/GRAPHICS.md) for their specific work,
  [parity](docs/PARITY.md) for the feature list taken from the doom clone, and
  [design tools](docs/CHARACTERS.md#design-tools) for the turntable page and
  Blender, which sketches shapes but never ships them. Before modelling a
  large 3D shape whose silhouette decides how it reads (a ship, a vehicle, a
  creature, a weapon, a helmet), weigh a Blender blockout first and say which
  way you went and why; small pieces go straight to code. When briefing
  subagents on 3D work, name the pieces worth a blockout. One agent at a time
  drives the live Blender: sketch before fanning out, and hand the agreed
  numbers to the agents (buildings: the level design rules). For audio start
  with `sfx/audio.ts`, `voice/cast.ts`, `voice/clips.ts` (paths under
  `src/client/`) and the generators in `scripts/cast.py` and `scripts/voice.py`.
  Exclude `src/client/voice/{mp3,opus,cast-mp3,cast-opus}.ts` from general
  searches. They contain generated Base64 payloads.
  Shaders, materials, render modes and engine cost go to the `render-engineer`
  agent (`.claude/agents/render-engineer.md`), the way models go to the
  `sculptor` (the user, 2026-12-17).
  Hand-drawn pixel art (the conquest's story scenes, the title page's mode
  pictures, the class tiles in `scripts/art/`) goes to the `pixel-artist` agent
  (`.claude/agents/pixel-artist.md`): drawn in Python from captures of the
  models, retouched by the user in Pixelorama, free tools only (the user,
  2026-12-19).
  Voices, music and sound effects go to the `sound-designer` agent
  (`.claude/agents/sound-designer.md`): Kokoro voices from `~/models/kokoro/`
  in the venv `~/.venvs/kokoro`, 8-bit music synthesised at load (the user,
  2026-12-20).

## Session workflow

A session is continuous improvement by default. These steps override any
default habit of finishing a change with checks and a PR.

1. Make the change. When it is visible, take a screenshot of the result and
   show it. Then stop and ask the user whether the result is OK.
   Showing it means opening it for the user, not printing a path: links are
   not clickable in every terminal. Open the preview in Claude Code's side
   panel (the preview or browser pane) when the session has one. Otherwise
   open the picture with the system viewer (`xdg-open`, `open` on macOS).
   Open every GIF in the browser (`open -a "Google Chrome" <file.gif>` on
   macOS), never in the system viewer, which does not play it (the user,
   2026-12-22). Put before and after in one picture.
2. Do not chain into tests, lint or PR creation after a change. Tests and lint
   are optional: run them only when the user asks or when you need them to
   understand a problem.
3. Keep iterating on the user's feedback until they say it is OK.
4. Once the user says it is OK, hand the PR to the `pr` subagent
   (`.claude/agents/pr.md`) in the background. Brief it with the worktree
   path, the branch, what changed and why, the release label, the regression
   test to add and the harness command that renders the change. Do not run
   /clear or write a handoff file: the main session keeps its context and
   answers the agent's questions with `SendMessage`.
5. The `pr` agent commits, pushes, opens the PR and watches its CI right away.
   It fixes failures that the brief and the diff settle, and reports back for
   anything that needs a decision. When the PR is in conflict with `master`
   (no check runs then), it rebases on `origin/master` at once, without
   asking, and pushes with `--force-with-lease`; so does the main session
   when it holds the branch. Run tests locally only when the user asks.
6. When every CI check is green, the agent merges with admin rights
   (`gh pr merge --merge --admin`) without asking (the user, 2026-12-10: the
   user's OK at step 4 covers the merge). It still stops and reports instead
   of merging when a check needs a decision: a budget raise the user has not
   agreed to, a failing test it cannot settle from the brief, a conflict whose
   resolution is not obvious.
7. Once the PR is merged, the agent cleans up locally without asking: it
   removes the PR's worktree (`git worktree remove`), deletes its local branch,
   switches the main checkout back to `master` and pulls `origin/master`.

### Backlog and factory tickets

The backlog is the open GitHub issues. A ticket labelled `factory` has a
machine-checkable "Done when" list (tests, byte or pixel identity, sizes,
frame times, bot matches): `/ticket <n>` (`.claude/skills/ticket/`) runs the
`builder` agent in its own worktree, then the `pr` agent, which merges once CI is
green. A ticket labelled `visual` follows the steps
above, with the user judging each result. Steps 1 to 3 do not apply to
`factory` tickets: their checks replace the screenshot. A gameplay rule, a
budget raise of 3 KB or more or a look is never decided inside a `factory`
ticket; a raise under 3 KB follows the rule above.

## Commands and checks

Use Node 24 (`.nvmrc`). Run `npm start` for the Vite demo and
`npm run dev:server` for the WebSocket server on port 8787.

- A fix comes with a regression test, added when the PR is created. Iterate with
  `npx vitest run <test files>` and expand to the affected integration tests.
  Never run the full suite locally (`npm run test:ci`, `npm test`), not even
  before a PR (the user, 2026-12-11): CI runs it on every push; fix each CI
  failure on its own, with its narrow test.
- `npm run test:durations` runs the full suite to refresh the timing data of
  the four CI shards: run it only when the user asks (the user, 2026-12-16),
  never as a step of a change or a PR. A file without timing weighs the
  median (`test/sequencer.ts`), so a new test file needs no refresh. Aim for
  about 15 s or less per test file locally. Split slow files by `describe`
  block.
- For prediction changes, run the same inputs through the room and predictor
  and check exact agreement. Pass `ROOFTOPS` explicitly to the test room.
- Run `npm run lint` for formatting (oxfmt), linting (oxlint), TypeScript checks
  and import cycles (`scripts/cycles.mjs`: any run-time cycle in `src` fails;
  type-only imports are erased and skipped) and lazy chunks (`scripts/lazy.mjs`:
  an entry that reaches a chunk's code at run time fails; see
  [lazy chunks](docs/ARCHITECTURE.md#lazy-chunks)).
- CodSpeed (`bench/`, `npm run bench`) runs only on merges to `master`, never on
  pull requests, and is not a required check (the user, 2026-12-20): a `pr`
  agent never waits for it. A regression opens a `priority:high` `factory`
  issue (`.github/workflows/codspeed-issue.yml`) that `/ticket` takes.
- Mute every browser launched for a test, a measurement or a screenshot
  (`--mute-audio` for Chrome), headless or not. Otherwise the game's sound plays
  on the user's speakers.
- For visual work, render the built client with a fake socket in headless
  Chromium and inspect the screenshot.

## Visual changes

Judge a visual change on a fixed camera harness, not on a view picked after
the fact.

- The harness lives in `scripts/shots/` (`npm run shots`, see
  [design tools](docs/CHARACTERS.md#design-tools)): fixed named cameras per
  target in `scripts/shots/cameras/`, master against the branch, stamped
  contact sheets, pixel diff and GIFs. Reuse it; add a camera under a new name
  for a new target or view. Never move a camera to flatter a result.
- Each pass fixes the worst spot, then renders the same cameras again. Show
  before and after from the same camera in one picture.
- Check every pass against the same list: no bare box seen from where a
  player stands, curved silhouettes, bevelled edges, no visible repeat or
  blur of the 128 px textures, no shimmer on thin shapes, and the vertex and
  frame-time budgets below.
- On 3D models and animations, iterate as long as you find defects, before
  showing the result to the user: render, list the defects, fix the worst,
  render again. Stop when two full passes in a row show nothing a player would
  notice. Look at the pictures at full size, with close-ups of the hands and of
  what they hold, in first and third person, and at strips of consecutive
  frames for fast moves. Hands close round what they hold, and joints stay
  within what a human body can do.
  Fix a known defect that a player can see before showing the result; don't
  just list it.
- Brief a visual subagent with the harness path, the camera names and these
  rules.
- Run 3D modelling and every GPU-heavy job (screenshot harnesses, headed or
  headless Chrome renders, Blender) under `caffeinate -dimsu <command>`. A Mac
  that dims or sleeps mid-run clocks the GPU down: renders stall, frames lock
  at 30 fps and screenshots or timings come out wrong.

For 3D modelling (shapes, weapons, held props), brief the `sculptor`
(`.claude/agents/sculptor.md`); for every animation and pose in motion the
`animator` (`.claude/agents/animator.md`, the user, 2026-12-19); for maps the
`level-designer`; for rendering the `render-engineer`. Each holds these rules and its loop.

## Character animation

Character movement follows the human anatomy and skeleton, and looks fluid,
flexible and natural: stiff movements and postures are not allowed. The rules
(whole-body motion, staggered joints, `pose-report` before rendering, GIFs for
the user, the user, 2026-12-08) are in
[character animation rules](docs/CHARACTERS.md#character-animation-rules); the
`animator` agent holds them (the user, 2026-12-19). Always add imperfections
to the movement to soften stiffness, and move the whole body even where it is
barely visible; `npm run motion-report` gates both (frozen joints, single
sines, chains in lockstep, mirrored sides) beside `pose-report`.

## Rendering performance

Before changing anything drawn each frame, read the
[render rules](docs/PERFORMANCE.md#rules-for-every-change) and
[the hard limits](docs/PERFORMANCE.md#the-hard-limits-from-agentsmd) (8 ms
match frame, exact vertex compare for a pure speed-up, `vertices.data.ts`,
constant GLSL loop bounds, animations and one-off events, map scenery). The
`render-engineer` agent (`.claude/agents/render-engineer.md`) holds them.

Measure with the `perf` agent (`.claude/agents/perf.md`), which runs
`npm run perf` ([how to measure](docs/PERFORMANCE.md#how-to-measure)): a real
bot match with every class, headed Chrome for the GPU time, on mains power and
under `caffeinate`, the base's numbers cached by sha. Never write scratch
benchmark scripts for a frame-time question the harness answers.

Two kinds of measure (the user, 2026-12-19):

- **A feature gets one feature check: about 5 minutes, aimed at the
  feature alone.** It answers two questions: does the feature work in a real
  match, and does it cause no major frame drop (a p99 above 16.7 ms, a burst
  of long frames, a drop that repeats)? It is not a millisecond comparison.
  Brief the `perf` agent with the change and a fixed base sha; it runs only
  the feature's target (a character: `--target <role>`; a map detail:
  `--target <map> --at x,y,z`; one map: the targeted pass on that map), in
  Fine, never every map. A GLSL change gets the GPU time in that same run
  (the user, 2026-12-04). The PR gives its numbers (frame median, CPU p99,
  long frames, GPU, vertices) or says unmeasured where the brief skips it.
- **The longer measures (quick `--hot` tour, targeted map, full every map)
  run only when the user starts them**, when they notice a big frame loss in
  play. Never start one on your own, not for shared render code, not before
  a PR, not for a change of default: propose it in one line instead.

Recover a drop the feature check finds in the same change and consult the
user about any remaining increase.

Preload 3D pieces when it pays (the user, 2026-12-19). A mesh built on first
sight (a cached builder: a helmet, an armour piece, a skin, a held prop)
must be built while the match loads or in idle time, never in the frame it
first shows. This applies when its first build takes over about 1 ms, or
when several builds can land in one frame (a spawn, a roster joining). Warm
up only what the room can show (its rules, roster and team colours). Warm
up from the lazy chunk that owns the piece, never from the main entry.
Time the first build before and after, and say it in the PR
([rule 5](docs/PERFORMANCE.md#rules-for-every-change)).

What a measure the user starts looks at (the user, 2026-12-18):

- Measure where the game lags, in the pixel mode's Fine grain (the default):
  high viewpoints over the map and the crowded middle with fighters
  attacking (the `hot` spots: Landfall's forest, Seraphfall's lava stairs
  with a saber attack, Tranquility's ship at altitude; Highline is smooth).
- Change scene often (about 5 s a scene, about 10 minutes a run), keep
  movement in view, check one screenshot a scene, and never measure a camera
  facing a static wall.
- One game tab at a time, never more: before each measure, check that
  exactly one game page runs in the test Chrome, close each page after its
  play or replay, and discard any number taken while another one ran.
- On a big frame drop, stop the sweep, replay the scene until it repeats,
  then find the cause and fix it: the `perf` agent reports the replayable
  scene, and the `render-engineer` finds the cause and fixes it.
- To find where a map lags or check a fix there, start with the targeted
  pass (about 5 minutes): the `--hot` tour of that map in Fine, then 3 short
  rounds replaying its slowest scenes. Read the CPU p99 and the long frames,
  not only the median: a good median can hide stutters
  ([perf agent](.claude/agents/perf.md#the-targeted-pass-the-default-way-to-look-for-lag-the-user-2026-12-18)).
- Three levels, all started by the user: quick (`--hot`, about 10 minutes),
  targeted (one map, about 15 minutes), full (every map, about 40 minutes)
  ([perf agent](.claude/agents/perf.md)).

## Git, PRs and releases

- At the start of every session, run `git fetch origin` and rebase the branch
  you work on onto `origin/master` (`git rebase --autostash origin/master`; on
  `master` itself this is a fast-forward), in the main checkout and in any
  worktree you resume. Resolve conflicts before any other change, and push a
  rebased public branch with `--force-with-lease`.
- Before starting a feature, fetch `origin/master`, create a worktree on it
  and create the feature's branch there. Never start on the branch or the
  uncommitted changes of another task.
- Branch from `master` (`feature/…` or `fix/…`). Rebase on `origin/master`
  and use `--force-with-lease` when updating a rebased public branch.
- Give every PR one release label (`release:major`, `release:minor`,
  `release:patch` or `release:skip`). On merge, the first three publish to npm,
  tag the merge commit and create a GitHub release.
- No screenshots in PRs (the user, 2026-12-11): the user judges pictures
  during the session (step 1 of the workflow), and pushing images costs time
  on slow networks. Describe a visual change in words and figures (sizes,
  vertex counts, frame times), and give the harness command that renders it,
  base against branch (`npm run shots -- --target <t> --cams <c> --ref
  <base sha>`). Never commit pictures.
- For multi-agent work, commit the shared types, constants and signatures
  first. Give each agent its own worktree and files. Merge by hand, run every
  check and inspect a screenshot.
- Write code, comments, docs, conventional commit subjects and PRs in English.
  Comment on facts that the code leaves implicit.

## Context hygiene

- When my request is unrelated to the current task, say so in one line
  and suggest I run /clear before continuing. Don't start the new task
  until I confirm.
- After about five visual iterations (screenshots) on the same change,
  suggest I run /compact.
- For broad searches or exploration, delegate to a subagent so the
  results don't pile up in the main context.
