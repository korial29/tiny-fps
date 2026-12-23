---
name: level
description: Run one tiny-fps map defect end to end - /level <map> <defect> prepares the worktree on a fixed base, briefs the level-designer with the measures that must not move, shows the user before/after on fixed cameras, loops on their feedback through the same agent, then hands bot matches to checker, perf and the PR.
---

# /level <map> <defect>

One level-design defect on one map (highline, tranquility, landfall,
seraphfall, or a conquest generated variant), judged by the user. Routing and
costs are in `CLAUDE.md` ("Delegating to subagents"); the map rules are in
`docs/PLAN.md#level-design-rules-every-map`. This skill applies them. The main
session orchestrates and decides; the `level-designer` does the editing.

## 1. Frame the defect

- Turn the user's words into one defect and a target in numbers: a position,
  a clearance, a leg length, a count of racks, a width. Read only the layout
  file and the test that cover it (Grep, then ranges).
- List what must not move: ROOFTOPS geometry, the map's symmetry, its routes
  (the leg tests), racks on every map, and the vertex counts in
  `src/client/perf/vertices.data.ts` unless the defect changes them.
- No `map-report` numeric gate exists yet (a ticket is to come). Until then
  the gate is the map's narrow tests (`highline.test.ts`, `maps.test.ts`, the
  map's own layout and route tests) plus the shots. When the ticket lands,
  put its `--targets` file in the brief.
- A gameplay rule is never decided here unless the user asked for it.

## 2. Prepare

- `git fetch origin master` (by name), then `scripts/worktree.sh
  feature/<slug> origin/master`. Its start sha is the fixed `--ref` for every
  render. Never `master`.

## 3. Brief the `level-designer` (model opus, effort medium; say so in one line)

The brief holds, and nothing else:
- the defect, the target numbers, the user's words and the date;
- the files to start from and the doc section to read;
- the measures that must not move, with tolerances;
- the cameras of the map (`scripts/shots/cameras/<map>.mjs`, named views and a
  `--crop`) and `--ref <base sha>`;
- at most 3 passes, commit each, no push, no subagents;
- a test in the map's test file that holds the target;
- the report: numbers before and after, sheet paths, vertex counts, a row in
  `docs/agent-runs.md`, and its hand-offs (bot match, perf).

## 4. Show and loop

- Read the sheets yourself first. Open before/after from the same cameras for
  the user (`open <sheet.png>`; GIFs in the browser: `open -a "Google Chrome" <file.gif>`, the user, 2026-12-22) and ask if it is OK.
- Send each piece of feedback to the same agent with `SendMessage`, never to
  a fresh one.

## 5. Check, then ship

On the user's OK, in this order, one heavy check at a time:
1. `checker` (sonnet): a bot match on the affected map only when routes,
   racks or cover changed (`BOTMATCH_MINUTES=8`, 6 matches first, 12 if the
   gap is unclear), plus lint and size when it asks.
2. `perf` (sonnet) when scenery changed: the monkey test (`--monkey --maps
   <map>`, 10 minutes at most), on the branch alone against 60 fps, no
   comparison with master. Never a fixed camera (the user, 2026-12-23).
3. The `pr` agent (sonnet) in the background: worktree, branch, what changed
   and why with the user's dated words, release label, regression test,
   the shots command base against branch, vertex counts. No screenshots in
   the PR.

## Cost

On the first runs, log the tokens with `scripts/agent-cost.py` and append the
row to `docs/agent-runs.md`, to see whether the agent pays for itself.
