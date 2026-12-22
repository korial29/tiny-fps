---
name: render
description: Run one tiny-fps rendering defect or speed-up end to end - /render <target> <defect> prepares the worktree on a fixed base, briefs the render-engineer with the measures that must not move, checks pixel and vertex identity for a pure speed-up, then hands perf (GPU run for any GLSL), checker and the PR.
---

# /render <target> <defect>

One rendering concern (a shader, a material, a render mode, a level of detail,
an engine cost) on a target (a map, a role, the pixel mode). Routing
is in `CLAUDE.md` ("Delegating to subagents"); the rules are in
`docs/PERFORMANCE.md` ("Rules for every change", "The hard limits", "Map
scenery"). The main session orchestrates; the `render-engineer` edits.

## 1. Frame the defect

- State the target as a number: a GPU or frame time to reach, a vertex count,
  a pixel result. Say which kind of change it is:
  - **Pure speed-up**: the result must be pixel-identical (`npm run shots`
    pixel diff reads 0 %) and vertex-identical (compare every float, rule 11).
    Any difference means revert, not "close enough".
  - **Visual change**: judged by the user on fixed cameras, before/after.
- List what must not move: `vertices.data.ts` (unless on purpose), hubs'
  exported names, the flesh mirror (`test/flesh.ts` follows `vert.ts`), the
  other maps' compiled shaders (`render/glsl.test.ts`).
- A GLSL change always needs a real GPU run (the user, 2026-12-04).

## 2. Prepare

- `git fetch origin master` (by name), then `scripts/worktree.sh
  feature/<slug> origin/master`. Its start sha is the fixed `--ref` and the
  perf base. Never `master`.

## 3. Brief the `render-engineer` (model opus, effort medium; say so in one line)

The brief holds, and nothing else:
- the defect, the target number, the kind of change (pure speed-up or visual);
- the files to start from and the doc sections to read;
- the measures that must not move;
- the cameras (`scripts/shots/cameras/`, named) and `--ref <base sha>`;
- at most 3 passes, commit each, no push, no subagents, no perf runs;
- the report: pixel and vertex identity result, sheet paths, and the exact
  `perf` brief it would run.

## 4. Show and loop

- For a pure speed-up, read the pixel diff first: if it is not 0 %, send the
  agent back or revert. For a visual change open before/after from the same
  cameras for the user (GIFs in the browser: `open -a "Google Chrome" <file.gif>`) and ask if it is OK.
- Send each piece of feedback to the same agent with `SendMessage`.

## 5. Measure, then ship

One heavy check at a time:
1. `perf` (sonnet) with the agent's brief and the base sha, on mains power
   for the feature check only: about 5 minutes on the change's own target
   (`--target <role>`, `--target <map> --at x,y,z` or the targeted pass on
   one map, in Fine), to see it works with no major drop. Never `--maps all`
   unless the user asks (2026-12-19). Any GLSL change gets the GPU time.
   A regression is fixed in the same change; consult the user about what
   remains.
2. `checker` (sonnet): `npm run lint` (GLSL loop bounds, cycles) and `npm run
   build && npm run size`.
3. The `pr` agent (sonnet) in the background: worktree, branch, what changed
   and why, release label, regression test, the shots command, and the
   perf figures (match-frame CPU, GPU, first draw, vertices far, near, close).

## Cost

On the first runs, log the tokens with `scripts/agent-cost.py` and append the
row to `docs/agent-runs.md`.
