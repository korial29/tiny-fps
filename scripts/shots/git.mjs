// What the sheets say about the checkout: its short sha, whether it is dirty and when its sources last changed.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const git = (root, ...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

export const shortSha = (root, ref = 'HEAD') => git(root, 'rev-parse', '--short=7', ref);
export const fullSha = (root, ref = 'HEAD') => git(root, 'rev-parse', ref);
export const isDirty = root => git(root, 'status', '--porcelain', '--untracked-files=no') !== '';

/** The sha a ref names: origin/<ref> when there is one (a local master may lag), else the ref itself. */
export const resolveRef = (root, ref) => {
  try {
    return fullSha(root, `origin/${ref}^{commit}`);
  } catch {
    return fullSha(root, `${ref}^{commit}`);
  }
};

const newest = (dir, since) => {
  let latest = since;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) {
      continue;
    }
    const p = join(dir, e.name);
    latest = e.isDirectory() ? newest(p, latest) : Math.max(latest, statSync(p).mtimeMs);
  }
  return latest;
};

/** The newest modification time (ms) under src/, demo/ and scripts/shots/cameras/: what a render depends on. */
export const sourceMtime = root =>
  ['src', 'demo', 'scripts/shots/cameras'].reduce((t, d) => newest(join(root, d), t), 0);
