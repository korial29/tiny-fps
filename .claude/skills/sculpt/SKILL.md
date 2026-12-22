---
name: sculpt
description: Run one tiny-fps sculpt or animation defect end to end - /sculpt <target> <defect> picks the route, prepares the worktree on a fixed base, briefs the sculptor (shapes) or the animator (motion) with the measures that must not move, shows the user before/after and loops on their feedback through the same agent.
---

# /sculpt <target> <defect>

One visual defect on one model (ninja, marine, hunter, xeno), judged by the
user. The routing rules and their measurements are in `CLAUDE.md`
("Delegating to subagents"); this skill applies them.

## 1. Frame the defect

- Turn the user's words into one defect and a measurable target: a
  `pose-report --measure` name, a `--clearance` pair, or a number in the
  feature's `data.ts` (a reach, a width, an extent) with its value now and
  the value wanted. Read only the module that builds the part (find it with
  Grep), by range.
- List the measures that must not move: `npm run pose-report -- --role <r>
  --measure` (all of them unless the defect is a proportion), the moves that
  must stay clean (idle, run at least), and marine renders at 0.00 %
  changed when the target is not the marine.
- When the user leaves the shape to you, decide it in one or two sentences
  and say it to the user before launching.

## 2. Pick the route

- A defect of motion (a stiff laugh, a gait, a reload, an attack, a seated or
  idle loop, a death): the `animator` (opus, effort medium), not the
  sculptor. Its brief adds `npm run motion-report` clean (exit 0) beside
  `pose-report`, GIFs at a player's distance and close up, and first and third
  person when the player sees both. Send feedback to the same `animator`.

- A shape to make or rework: the `sculptor` alone (opus, effort medium).
- A tweak held only by numbers: the `sculpt-loop` workflow
  (`.claude/workflows/sculpt-loop.js`), with `targets` and, for collisions,
  `clearance`.
- A new silhouette: a blockout or a reference picture first.

Say in one line which route and model, and why.

## 3. Prepare

- `git fetch origin master` (fetch by name: a full fetch stalls on slow
  networks), then `scripts/worktree.sh feature/<slug> origin/master`. The
  base sha it starts from is the fixed `--ref` for every render.

## 4. Brief

The brief holds, and nothing else:
- the defect and the target numbers, with the user's words and the date;
- the files to start from;
- the measures that must not move, with tolerances;
- the cameras (`front,side,threeq` and a named `--crop`, or `--scene` when
  it exists) and `--ref <base sha>`;
- at most 3 passes, commit each, no push, no subagents;
- a test in the part's test file that holds the target numbers;
- the report: numbers before and after, sheet paths, vertices per level of
  detail, and a row appended to `docs/agent-runs.md`.

## 5. Show and loop

- Read the sheets yourself first. When poses the sculptor did not render
  matter (raised arms, first person), brief a read-only critic with the
  exact cameras and flags, only then.
- Open the before/after for the user (`open <sheet.png>`; GIFs in the browser: `open -a "Google Chrome" <file.gif>`, the user, 2026-12-22) and ask if it is
  OK.
- Send each piece of feedback to the same sculptor with `SendMessage`,
  never to a fresh agent: it keeps its context (5-7 tool calls a feedback
  pass on the ninja pads, against 25 for the first).

## 6. Ship

On the user's OK, hand the branch to the `pr` agent (sonnet) in the
background: worktree, branch, what changed and why with the user's dated
words, release label (`release:minor` for a visible change), the regression
test, the harness command that renders base against branch, and the
vertex counts. No screenshots in the PR (`AGENTS.md`).
