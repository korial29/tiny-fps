# CI/CD

Single-branch model: everything lives on `master`. Work happens on short-lived
branches that are merged back into `master` through pull requests.

| Branch      | Role                                       |
| ----------- | ------------------------------------------ |
| `master`    | Production. Tagged + published on merge.   |
| `feature/*`, `fix/*`, `hotfix/*` | Short-lived, branched from `master`, PR'd back into it. |

## Workflows

### `ci.yml` — quality gate
Runs on every PR and push to `master`: `npm ci`, lint (oxfmt + oxlint + tsc), `build`, `test:ci`
and the bundle size budget (`npm run size`).
Exposes the **`verify`** status check used by branch protection.

### `pr-validation.yml` — release label
On every PR into `master`, enforces exactly one label among
`release:major` / `release:minor` / `release:patch` / `release:skip`.
Exposes the **`require-release-label`** status check.

### `release.yml` — release on merge (label-driven, automatic)
When a PR is merged into `master`:
1. **prepare** reads the release label and computes the bump (skips on `release:skip` or no label).
2. **release** runs at once on the PR's merge commit: it computes the next version
   from the latest git tag, builds, publishes to npm (`--access public`), pushes the
   `vX.Y.Z` tag and creates the GitHub Release. Releases are queued one at a time.

The **`release`** environment has no required reviewer while the project has a single
maintainer. Add one in **Settings → Environments → release** to turn releases back
into proposals awaiting approval.

The released version lives in the **git tag** and the **published npm package**, not
in a commit on `master`. Nothing is pushed to the protected `master` branch, so no
PAT or bypass rule is needed — `GITHUB_TOKEN` can push a tag. `package.json` on
`master` is only a baseline; the tag is the source of truth for the next bump.

A manual `workflow_dispatch` (with a `patch`/`minor`/`major` input) is available as a fallback.

### `codspeed.yml` — benchmarks
On every PR and push to `master`: runs `npm run bench` (the Vitest benchmarks in `bench/`) under
CodSpeed's CPU simulation and uploads the results to https://app.codspeed.io/korial29/tiny-fps.
CodSpeed posts a report on each PR that compares every benchmark with `master`. It authenticates
with OIDC (`id-token: write`): no secret needed. Not a required check.

### `dependabot-automerge.yml` — dependency bumps
Approves Dependabot's minor and patch bumps and enables auto-merge, so they merge once the
required checks pass. Majors wait for a manual merge. Dependabot groups the npm bumps in one PR
and rebases it itself when it conflicts with `master`.

A merge made by `GITHUB_TOKEN` starts no other workflow: these bumps ship with the next
release and the next demo deploy.

### `deploy-pages.yml` — demo
On every push to `master`: builds the demo (`npm run build:demo`) and force-pushes
`dist-demo/` as an orphan commit on `gh-pages`, served at https://korial29.github.io/tiny-fps/.
The demo plays over `BroadcastChannel` between tabs of the same browser, so it needs no server.

## One-time setup

Run the helper (requires `gh` with admin rights):

```bash
./.github/setup-repo.sh
```

It creates the labels, protects `master` and allows auto-merge.

Then **Settings → Pages →** source *Deploy from a branch*, branch `gh-pages`, folder `/`.

Then, in the GitHub UI:

1. **Settings → Environments →** create `release`. A *required reviewer* there turns each
   release into a proposal awaiting approval; leave it empty for automatic releases.
2. **Settings → Secrets and variables → Actions:**
   - `NPM_PUBLISH_TOKEN` — npm automation token, for `npm publish`. (Only secret required.)

## Day-to-day

1. Branch `feature/x` off `master`.
2. Open a PR into `master` with one `release:*` label.
3. Merge once CI is green.
4. The release follows on its own: npm publish, tag, GitHub Release.
