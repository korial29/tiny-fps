#!/usr/bin/env bash
# Usage: scripts/worktree.sh <branch> <base>
# Creates a worktree ../<repo>-<branch> on a new <branch> from <base>, links node_modules,
# then checks that pose-report runs. Exits non-zero when any step fails.
set -euo pipefail
[ $# -eq 2 ] || { echo "usage: $0 <branch> <base>" >&2; exit 2; }
branch=$1
base=$2
main=$(git worktree list --porcelain | sed -n "1s/^worktree //p")
dir="$(dirname "$main")/$(basename "$main")-${branch//\//-}"
git worktree add -b "$branch" "$dir" "$base"
ln -s "$main/node_modules" "$dir/node_modules"
cd "$dir"
npm run pose-report -- --role xeno --measure >/dev/null || {
  echo "pose-report failed in $dir" >&2
  exit 1
}
echo "$dir"
