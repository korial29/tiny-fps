---
name: ticket
description: Run the light factory on tiny-fps backlog tickets (GitHub issues labelled factory) - /ticket lists the backlog by priority, /ticket next ships the highest-priority ready ticket (loop it with /loop /ticket next), /ticket <n> [<m>] ships one or two non-visual tickets up to a green PR, /ticket new <idea> drafts a ticket.
---

# /ticket

The backlog is the open GitHub issues of `korial29/tiny-fps`. Two labels sort
them:

- `factory`: the result is checked by a machine (tests, byte or pixel
  identity, sizes, frame times, bot matches). Agents take it to a green PR
  without the user and merge it once CI is green.
- `visual`: the user's eye decides (look, animation, feel). Never run it
  here: it follows the interactive "Session workflow" of `AGENTS.md`.

A `model:opus` label sends the builder to opus (shaders, physics, bot
steering); otherwise it runs on sonnet.

## Priority

Each ticket carries one of `priority:high`, `priority:medium` or
`priority:low`; a ticket without one counts as `medium`. The backlog order is
priority first, then the oldest issue number. Only the user sets or changes a
priority (the user, 2026-12-11).

A `blocked` label marks a ticket that waits for a decision of the user; no
agent takes it until the user removes the label.

The ordered list of ready factory tickets (open, `factory`, not `blocked`, no
open PR that closes it):

```sh
gh issue list --state open --label factory --limit 200 \
  --json number,title,labels \
  --jq 'map(select([.labels[].name] | index("blocked") | not))
        | map(. + {p: ([.labels[].name] as $l
            | if ($l | index("priority:high")) then 0
              elif ($l | index("priority:low")) then 2 else 1 end)})
        | sort_by(.p, .number) | .[] | "\(.number)\t\(.title)"'
gh pr list --state open --json body --jq '.[].body' | grep -oiE 'closes #[0-9]+'
```

Drop from the first list every number the second prints.

## /ticket (no argument)

List the backlog: `gh issue list --state open --json number,title,labels`.
Show one line per ticket in backlog order (see Priority), with its priority
and its labels (`factory`, `visual`, `blocked`, `model:opus`), and name the
ticket `/ticket next` would take.

## /ticket next

Ship the first ready factory ticket of the ordered list (see Priority), one
ticket at a time: heavy checks never run side by side.

1. Take the first number of the list. If the list is empty, say that the
   factory backlog is empty; when looped, stop the loop.
2. Run steps 1 to 6 of `/ticket <n>` below for it, then wait for the `pr`
   agent to report the merge before taking another ticket.
3. When a ticket needs the user (a missing "Done when" list, a decision, a
   budget raise of 3 KB or more, a failing test the brief does not settle,
   a conflict that is not obvious), add the `blocked` label, comment on the
   issue with the question in a few lines, tell the user, and go on to the
   next ticket of the list.

`/loop /ticket next` empties the backlog in the user's session (local Mac:
worktrees, headed Chrome for perf, `caffeinate`). Each iteration ships one
ticket; the loop stops when no ready factory ticket is left. Prefer it to a
cloud schedule, which has no GPU nor headed Chrome for the perf and render
checks.

## /ticket <n> [<m>]

At most two tickets at a time, and only `factory` ones. For each:

1. Read the issue. Refuse a `visual` ticket or one without a "Done when"
   list, and say why in one line.
2. `git fetch origin`, then create the worktree with
   `scripts/worktree.sh <feature|fix>/<slug> origin/master`: it adds
   `../tiny-fps-<feature|fix>-<slug>`, links `node_modules` and checks that
   `pose-report` runs; it prints the worktree's path.
3. Say in one line which model the builder gets and why, then launch the
   `builder` agent in the background with the issue number, the worktree
   path and the branch. Nothing else: the issue is the brief.
4. When it reports, check each "Done when" item against its evidence. If one
   is missing or a decision is needed, ask the user or resume the builder
   with `SendMessage`. Never relax a criterion yourself.
5. Hand the branch to the `pr` agent in the background: worktree, branch,
   summary, the release label the issue names, "Closes #<n>" in the body, the
   figures from the builder's report. No screenshot (AGENTS.md).
6. The `pr` agent merges with admin rights once CI is green. Give the user
   the PR link and the merge commit when it reports.

## /ticket new <idea>

Draft the issue and show it before creating it:

```
## Goal
One sentence.

## Done when
- [ ] machine-checkable criterion (test, identity, figure)

## Scope
Files or modules; what stays untouched.

## Checks
Exact commands.

## Context
Links to docs, PRs, decisions of the user with dates. Release: <patch|minor|skip>.
```

Ask the user for its priority (`high`, `medium` or `low`) with the draft.
Then `gh issue create -l factory|visual -l priority:<p> [-l model:opus]`. Release labels
go on the PR only; the ticket names its release in "Context". A ticket whose result needs the user's eye is
`visual`, even when part of it is mechanical.
