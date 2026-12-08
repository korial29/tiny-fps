// The reference build: a ref (master by default) built once per commit into
// <cache>/ref/<sha>/ from a temporary git worktree, removed afterwards. The shots page is copied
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

/** A hash of what the build takes from this checkout: the page and the build script. */
const pageHash = root =>
  createHash('sha256')
    .update(readFileSync(join(root, 'demo/shots.html')))
    .update(readFileSync(join(root, 'demo/shots.ts')))
    .update(readFileSync(join(here, 'build-ref.mjs')))
    .digest('hex')
    .slice(0, 12);

/** Resolves `ref` and returns { sha, dir, cached, ms } with dir the built page, building it when needed. */
export const ensureRef = (root, cache, ref) => {
  const sha = resolveRef(root, ref);
  const dir = join(cache, 'ref', sha);
  const meta = join(dir, 'meta.json');
  const hash = pageHash(root);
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
    cpSync(join(root, 'demo/shots.html'), join(wt, 'demo/shots.html'));
    cpSync(join(root, 'demo/shots.ts'), join(wt, 'demo/shots.ts'));
    console.log(`building ${ref} (${sha.slice(0, 7)}) once for the cache...`);
    execFileSync('node', [join(here, 'build-ref.mjs'), dir], { cwd: wt, stdio: 'inherit' });
    writeFileSync(meta, JSON.stringify({ sha, page: hash }));
  } finally {
    rmSync(join(wt, 'node_modules'), { force: true });
    execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: root, stdio: 'ignore' });
  }
  return { sha, dir, cached: false, ms: Date.now() - t0 };
};
