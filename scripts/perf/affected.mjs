// Whether a pull request can change the GPU work counters (counters.mjs), for CI to skip that job
// when it cannot (the user, 2026-12-23): `node scripts/perf/affected.mjs <base>` prints `run=true`
// or `run=false`, for $GITHUB_OUTPUT. The counters play a real match, bots and physics included, so
// it is not a list of folders: every file the perf page or the harness may load counts, by the
// relative paths they name (types and import() too), and any doubt runs the job. No dependency.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

/** Where the graph starts: the page, the harness, the table and its test. */
export const ROOTS = [
  'demo/perf.html',
  'scripts/perf/cli.mjs',
  'src/client/perf/counters.test.ts',
  'vite.config.ts',
];
/** Files that no import names and that change how the page is built or the job runs. */
const ALWAYS = [
  'package.json',
  'package-lock.json',
  '.nvmrc',
  'tsconfig.json',
  '.github/workflows/ci.yml',
  'scripts/perf/affected.mjs',
];

// A quoted run of packed data (a picture's string) can look like a relative path too long for the
// system to stat: no file has such a name.
const isFile = path => {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch (error) {
    if (error.code === 'ENAMETOOLONG') {
      return false;
    }
    throw error;
  }
};

/** Every file under `root` that `roots` reach by a quoted relative path, themselves included. */
export const reached = (root, roots = ROOTS) => {
  const seen = new Set(roots);
  // A Set's walk takes in what is added on the way.
  for (const file of seen) {
    // The generated Base64 payloads import nothing and are large: left unread.
    if (/\/voice\/(mp3|opus|cast-mp3|cast-opus)\.ts$/.test(file)) {
      continue;
    }
    const text = readFileSync(join(root, file), 'utf8');
    for (const [, spec] of text.matchAll(/['"`](\.\.?\/[^'"`\s]*)['"`]/g)) {
      const base = posix.join(posix.dirname(file), spec);
      const to = [base, `${base}.ts`, `${base}.mjs`, `${base}/index.ts`].find(p =>
        isFile(join(root, p)),
      );
      if (to) {
        seen.add(to);
      }
    }
  }
  return seen;
};

/** The first of the `changed` files ({ path, gone }) that may move the counters, or undefined. */
export const cause = (changed, files) =>
  changed.find(
    ({ path, gone }) =>
      files.has(path) ||
      ALWAYS.includes(path) ||
      // A file of the game deleted, or one that is not code (a style, an asset): no import tells.
      (/^(src|demo)\//.test(path) && !path.endsWith('.test.ts') && (gone || !path.endsWith('.ts'))),
  )?.path;

if (import.meta.main) {
  const out = execFileSync(
    'git',
    ['diff', '--name-status', '--no-renames', process.argv[2], 'HEAD'],
    { encoding: 'utf8' },
  );
  const changed = out
    .split('\n')
    .filter(Boolean)
    .map(l => ({ path: l.slice(l.indexOf('\t') + 1), gone: l.startsWith('D') }));
  const why = cause(changed, reached(process.cwd()));
  console.error(
    why ? `counters: run, for ${why}` : 'counters: skipped, no file of the page changed',
  );
  console.log(`run=${!!why}`);
}
