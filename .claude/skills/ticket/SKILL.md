---
name: ticket
description: Run the light factory on tiny-fps backlog tickets (GitHub issues labelled factory) - /ticket lists the backlog, /ticket <n> [<m>] ships one or two non-visual tickets up to a green PR, /ticket new <idea> drafts a ticket.
---

# /ticket

The backlog is the open GitHub issues of `korial29/tiny-fps`. Two labels sort
them:

- `factory`: the result is checked by a machine (tests, byte or pixel
  identity, sizes, frame times, bot matches). Agents take it to a green PR
  without the user; the user only says yes to the merge.
- `visual`: the user's eye decides (look, animation, feel). Never run it
  here: it follows the interactive "Session workflow" of `AGENTS.md`.

A `model:opus` label sends the builder to opus (shaders, physics, bot
steering); otherwise it runs on sonnet.

## /ticket (no argument)

List the backlog: `gh issue list --state open --json number,title,labels`.
Show one line per ticket, factory first, and recommend the next one.

## /ticket <n> [<m>]

At most two tickets at a time, and only `factory` ones. For each:

1. Read the issue. Refuse a `visual` ticket or one without a "Done when"
   list, and say why in one line.
2. `git fetch origin`, then create a worktree from `origin/master`:
   `git worktree add ../tiny-fps-<slug> -b <feature|fix>/<slug> origin/master`.
3. Say in one line which model the builder gets and why, then launch the
   `builder` agent in the background with the issue number, the worktree
   path and the branch. Nothing else: the issue is the brief.
4. When it reports, check each "Done when" item against its evidence. If one
   is missing or a decision is needed, ask the user or resume the builder
   with `SendMessage`. Never relax a criterion yourself.
5. Hand the branch to the `pr` agent in the background: worktree, branch,
   summary, the release label the issue names, "Closes #<n>" in the body, the
   figures from the builder's report. No screenshot unless the ticket asks
   for one.
6. When the `pr` agent says the PR is green, give the user the PR link and
   ask whether to merge with admin rights. Merge only on their yes.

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

Then `gh issue create -l factory|visual [-l model:opus]`. Release labels
go on the PR only; the ticket names its release in "Context". A ticket whose result needs the user's eye is
`visual`, even when part of it is mechanical.
