// The reference build: a ref (master by default) built once per commit into
// <cache>/ref/<sha>/ from a temporary git worktree, removed afterwards. The harness files are copied
// into it, as master does not have it. A cached build is reused while the page is unchanged.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRef } from './git.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The harness files of this checkout that the ref's build takes, as master does not have them: the
 * page, and each file of demo/ it imports (shots.test.mjs checks the list against its imports).
 */
export const HARNESS_FILES = [
  'demo/shots.html',
  'demo/shots/main.ts',
  'demo/shots-hang.ts',
  'demo/shots-lock.ts',
  'demo/shots-scenes.ts',
  'demo/shots/advance.ts',
  'demo/shots/config.ts',
  'demo/shots/feast.ts',
  'demo/shots/glory.ts',
  'demo/shots/leader.ts',
  'demo/shots/map.ts',
  'demo/shots/menu.ts',
  'demo/shots/radio.ts',
  'demo/shots/reset.ts',
  'demo/shots/scene.ts',
  'demo/shots/state.ts',
  'demo/shots/step.ts',
  'demo/shots/survival.ts',
  'demo/shots/zap.ts',
  'demo/shots/smite.ts',
  'demo/shots-kit.ts',
  'demo/shots-types.ts',
  'demo/shots-glory.ts',
  'demo/shots-survival.ts',
  'demo/shots-pins.ts',
  'demo/shots-champion.ts',
  'demo/shots-gun.ts',
  'demo/shots-bolts.ts',
  'demo/shots-marks.ts',
  'demo/shots-boss.ts',
  'demo/shots-squad.ts',
  'demo/shots-shell.ts',
  'demo/shots-storm.ts',
  'demo/shots-evac.ts',
  'demo/shots-special.ts',
  'demo/shots-jarl.ts',
  'demo/shots-held.ts',
  'demo/shots-raid.ts',
  'demo/shots-lamps.ts',
  'demo/shots-weak.ts',
  'demo/shots-machine.ts',
  'demo/shots-dread.ts',
  'demo/shots-duel.ts',
  'demo/shots-goddess.ts',
  'demo/shots-kaze.ts',
  'demo/shots-gladius.ts',
  'demo/shots-gladius-pose.ts',
  'demo/shots-gladius-motion.ts',
  'demo/shots-guard.ts',
  'demo/shots-shelled.ts',
  'demo/shots-wave.ts',
  'demo/shots-downed.ts',
  'src/client/pose/report/downed.ts',
  'demo/had.ts',
];

/** The perf harness's page (scripts/perf/): the same list for it, in the same checkout. */
export const PERF_FILES = [
  'demo/perf.html',
  'demo/perf.ts',
  'demo/perf-freeze.ts',
  'demo/perf-probe.ts',
  'demo/perf-horde.ts',
  'demo/perf-caves.ts',
  'demo/perf-fort.ts',
  'demo/perf-tour.ts',
  'demo/perf-monkey.ts',
  'demo/perf-monkey-plan.ts',
  'demo/had.ts',
];

/** A hash of what the build takes from this checkout: the page and the build script. */
const pageHash = (root, files) =>
  files
    .reduce((h, f) => h.update(readFileSync(join(root, f))), createHash('sha256'))
    .update(readFileSync(join(here, 'build-ref.mjs')))
    .digest('hex')
    .slice(0, 12);

/**
 * Resolves `ref` and returns { sha, dir, cached, ms } with dir the built page, building it when needed.
 * `page` picks the harness page: the shots one by default, `perf` for scripts/perf/ (its own folder).
 */
export const ensureRef = (root, cache, ref, page = 'shots') => {
  const sha = resolveRef(root, ref);
  const files = page === 'perf' ? PERF_FILES : HARNESS_FILES;
  const dir = join(cache, 'ref', page === 'shots' ? sha : `${sha}-${page}`);
  const meta = join(dir, 'meta.json');
  const hash = pageHash(root, files);
  if (existsSync(meta) && JSON.parse(readFileSync(meta, 'utf8')).page === hash) {
    return { sha, dir, cached: true, ms: 0 };
  }
  const t0 = Date.now();
  const wt = join(cache, 'ref', `.worktree-${sha.slice(0, 7)}`);
  mkdirSync(join(cache, 'ref'), { recursive: true });
  rmSync(wt, { recursive: true, force: true });
  execFileSync('git', ['worktree', 'prune'], { cwd: root });
  execFileSync('git', ['worktree', 'add', '--detach', wt, sha], { cwd: root, stdio: 'ignore' });
  try {
    symlinkSync(join(root, 'node_modules'), join(wt, 'node_modules'));
    for (const f of files) {
      mkdirSync(dirname(join(wt, f)), { recursive: true });
      cpSync(join(root, f), join(wt, f));
    }
    console.log(`building ${ref} (${sha.slice(0, 7)}) once for the cache...`);
    execFileSync('node', [join(here, 'build-ref.mjs'), dir, `demo/${page}.html`], {
      cwd: wt,
      stdio: 'inherit',
    });
    writeFileSync(meta, JSON.stringify({ sha, page: hash }));
  } finally {
    rmSync(join(wt, 'node_modules'), { force: true });
    execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: root, stdio: 'ignore' });
  }
  return { sha, dir, cached: false, ms: Date.now() - t0 };
};
