# tiny-fps

The shared agent instructions live in `AGENTS.md`. This file adds Claude Code
rules that keep each session's token use down. `.claude/settings.json` enforces
the file exclusions and quiet test output; these rules cover the rest.

@AGENTS.md

## Reading the repo

- Never read a whole file over 500 lines. No source file passes 2 000 lines
  now; the long ones are mostly tests (`src/shared/weapon.test.ts`,
  `src/shared/moon.test.ts`, `src/client/gait.test.ts`…). When unsure, check with
  `wc -l`.
  Find the symbol with Grep (`-n`), then Read only that range with
  `offset` and `limit`.
- The docs are long (`docs/WEAPON.md` and `docs/ARCHITECTURE.md` are the
  longest; `docs/MOON.md` about 70 KB, `docs/BEACH.md` 55 KB,
  `docs/PERFORMANCE.md` 45 KB, `docs/SERAPH.md` 35 KB, `docs/HUNTER.md`
  25 KB). List the headings
  first with `grep -n '^#' docs/<file>.md`, then read the section you need.
- Never read or grep the generated Base64 files in `src/client/voice/`
  (`mp3.ts`, `opus.ts`, `cast-mp3.ts`, `cast-opus.ts`, about 1 MB). When you
  search the tree from Bash, pass `--exclude-dir=voice` or
  `-g '!src/client/voice/**'`.
- Ask before exploring broadly. A precise target ("the jaw in `skin.ts`")
  beats a scan of `src/client`.

## Running checks

- Run only the narrow tests: `npx vitest run <test files>`. Never run the
  full suite locally (`npm run test:ci`, `npm test`), not even before a
  commit or a PR (the user, 2026-12-11): push and let CI run it, then fix
  each CI failure on its own with its narrow test. Run `npm test` only when
  the user asks for coverage.
- Delegate `npm run lint`, `npm run build && npm run size` and bot matches
  (`npm run botmatch`) to the `checker` subagent. It returns only the
  failures. `npm run test:durations` runs the full suite: only when the user
  asks (2026-12-16).
- Delegate every frame-time measurement to the `perf` subagent (sonnet): it
  runs `npm run perf` and returns the table and the flagged deltas. It opens
  a Chrome window and needs the Mac on mains: never run it beside another
  heavy check. Monkey testing only
  (`--monkey`, 10 minutes at most; the user, 2026-12-23): never a fixed or
  staged camera, never `--at`, `--target`, `--spots` or `--hot`. No
  comparison with master: the feature alone, against 60 fps.
- When a test fails, read the failing assertion and the code under test. Don't
  rerun the whole file with more logging before you have a hypothesis.

## Delegating to subagents

A subagent inherits the session's model unless told otherwise, and a session
on the top model that fans out pays the top price on every branch.

- Pass `model` on every Agent call. Use `sonnet` for mechanical work (merges,
  pure-move splits, docs, menus, harness scripts, running checks) and `opus`
  for hard work (3D sculpting, shaders, bot steering, physics). Never let a
  subagent run on the session's own model when that is the top tier, unless
  the user asks.
- Character animation goes to the `animator` agent
  (`.claude/agents/animator.md`, opus, effort medium; the user, 2026-12-19: the
  sculptor's Dictator throne laugh passed `pose-report` and still read as stiff,
  so animation has its own agent and its own gate, `npm run motion-report`).
  Brief it like the sculptor: one defect, the measures that must not move, a
  fixed base commit; send feedback to the same `animator` with `SendMessage`.
- 3D sculpting (shapes, weapons, held props) goes to the `sculptor` agent
  (`.claude/agents/sculptor.md`, opus). It runs at effort medium (the user, 2026-12-10):
  on the xeno shoulders, medium matched high's result with 40 % of its tokens.
  Brief it with one defect and a measurable target; that cut a run from
  300-450 tool calls to about 60. Rendering, GIFs, measurements and
  montages that need no judgment go to sonnet.
- Pick the sculpt route by the work (measured on the xeno, 2026-12-10):
  - A shape to make or rework (abs, hands, volumes): the `sculptor` alone, one
    defect a brief, 2 or 3 passes at most (40-80k tokens a lot).
  - A tweak held by numbers (a joint's place, an angle, a proportion): the
    `sculpt-loop` workflow (`.claude/workflows/sculpt-loop.js`): a sonnet
    maker, a script gate on `pose-report --measure --targets`, an opus
    critic on the pictures; 3 rounds and about 300k tokens at most. It
    failed on the abs (640k, no clean round): its fast maker guesses shapes.
  - A new silhouette (a creature, a vehicle, a helmet): a blockout or a
    reference picture first, then the `sculptor`.
- Send the user's feedback on a sculpt to the same `sculptor` with
  `SendMessage`, never to a fresh agent: it keeps what it learnt. On the
  ninja pads (2026-12-11) the first pass took 25 tool calls, each feedback
  pass 5 to 7. A fresh agent, as each `sculpt-loop` round is, starts again
  from the code.
- An independent critic (a second `sculptor`, read-only) costs about as much
  as a pass (55k on the ninja pads, mostly spent finding how to render the
  pose). Use it only for poses the sculptor did not render, and name the
  cameras and flags in its brief.
- Every sculpt brief gives the measures that must not move
  (`pose-report --measure` names with a tolerance) and a fixed base commit
  for the renders, never `master`, which moves.
- Domain agents (the user, 2026-12-17). Route each job to the agent that owns
  it: `sculptor` = characters' shapes, weapons, held props; `animator`
  (`.claude/agents/animator.md`, opus) = every animation and pose in motion
  (the user, 2026-12-19); `level-designer`
  (`.claude/agents/level-designer.md`, opus) = map layouts, routes, racks,
  conquest generated variants, shape and placement of static scenery;
  `render-engineer` (`.claude/agents/render-engineer.md`, opus) = shaders,
  materials, render modes (pixel, comic), level of detail, engine cost;
  `pixel-artist` (`.claude/agents/pixel-artist.md`, opus) = hand-drawn pixel
  art (conquest story scenes, mode pictures, class tiles; the user, 2026-12-19);
  `sound-designer` (`.claude/agents/sound-designer.md`, opus) = voices, music
  and sound effects (the user, 2026-12-20);
  `tactics-tester` (`.claude/agents/tactics-tester.md`, sonnet) = balance of the
  tactics' classes by short duels, `npm run duel` (the user, 2026-12-25);
  `perf` and `checker` = measures and checks; `builder` = factory tickets;
  `pr` = pull requests. The level designer and the render engineer never run
  bot matches or perf: their report names the `checker` and `perf` runs to hand
  over.
- Do not use `general-purpose` (the user, 2026-12-17). Searches go to `Explore`
  (pass `model: sonnet`); mechanical edits and docs go to a sonnet agent of the
  fitting type or to `builder`. Use `general-purpose` only when no agent fits,
  with `model: sonnet`, and say why in one line before launching it.
- The main session orchestrates: it plans, briefs, judges results and decides.
  It hands the heavy reading and writing to subagents instead of doing them
  itself.
- Run one or two subagents at a time. Fan out wider only when the user asks.
- Keep each brief narrow: one outcome, the files it owns, the checks to run,
  a word limit on the report. Leave optional follow-ups out unless the user
  wants them.
- Resuming an interrupted subagent keeps its original model. When that model
  was the wrong one, start a fresh subagent on the right model and point it at
  the worktree's state.
- Say in one line which model each subagent gets and why, before launching it.

## Visual iteration on 3D work

- Take screenshots at 800 × 450 unless the change needs detail; crop to the
  object under work for close views. One screenshot per iteration, not one per
  angle, unless the user asks for several.
- Before a long modelling loop, state the target (proportions, vertex budget
  per level of detail, what the screenshot should show) so each iteration is
  checked against it.
- Keep scratch scripts (benchmarks, screenshot harnesses) in the scratchpad and
  reuse them across iterations instead of rewriting them.

## Session hygiene

- When a task is done and the next one is unrelated, suggest `/clear` to the
  user rather than carrying the old context forward.
- Work in small steps: one change, its test, then the next. Stop and ask when
  the approach turns out wrong instead of patching on top.

## Compact instructions

When compacting, keep: the current task and its acceptance criteria, files
changed and why, failing tests and their errors, measured vertex counts and
frame times, and the user's decisions. Drop: file contents already saved,
passing test output, screenshots already judged, and exploration that led
nowhere.
