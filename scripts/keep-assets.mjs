// Keeps the files of the builds before on the site (deploy-pages.yml). A page open since before a
// deploy, or kept by the browser's cache, still asks for its own build's lazy chunks: gone, a match
// on Seraphfall started with no map at all (2026-12-24). Their names carry a hash of what they
// hold, so an old file never stands in a new one's way.
// Usage: node scripts/keep-assets.mjs <the site online> <the new build>
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** How long a file stays once no build uses it, ms: two days. */
export const KEEP_MS = 2 * 24 * 3600 * 1000;
/** Bytes of such files at most, the last replaced first: a deploy replaces some 10 MB, and GitHub Pages holds 1 GB. */
export const KEEP_BYTES = 300e6;
/** The manifest at the site's root: each kept file and when a build replaced it (ms). */
export const MANIFEST = 'kept.json';

/**
 * The manifest of the next site. `old`: the files online and their sizes; `fresh`: the names in the
 * new build; `was`: the manifest online. A file replaced by this very build is replaced `now`.
 */
export const kept = (old, fresh, was, now, ms = KEEP_MS, bytes = KEEP_BYTES) => {
  let room = bytes;
  return Object.fromEntries(
    [...old]
      .filter(([f]) => !fresh.has(f))
      .map(([f, size]) => [f, Number.isFinite(was[f]) ? was[f] : now, size])
      .filter(([, at]) => now - at < ms)
      .sort((a, b) => b[1] - a[1])
      .filter(([, , size]) => (room -= size) >= 0)
      .map(([f, at]) => [f, at]),
  );
};

/** The files under `assets/` of a site, as `assets/<name>`: the only ones with a hash in their names. */
const assets = dir => {
  const at = join(dir, 'assets');
  return existsSync(at)
    ? readdirSync(at, { recursive: true, withFileTypes: true })
        .filter(e => e.isFile())
        .map(e => join(e.parentPath, e.name).slice(dir.length + 1))
    : [];
};

/** The manifest online; none, or one that does not read, is an empty one. */
const manifest = dir => {
  try {
    return JSON.parse(readFileSync(join(dir, MANIFEST), 'utf8')) ?? {};
  } catch {
    return {};
  }
};

/** Copies into the build `next` the files of the site `prev` to keep, and writes its manifest. */
export const keepAssets = (prev, next, now = Date.now()) => {
  [prev, next] = [join(prev, '.'), join(next, '.')].map(d => d.replace(/\/$/, ''));
  const old = new Map(assets(prev).map(f => [f, statSync(join(prev, f)).size]));
  const keep = kept(old, new Set(assets(next)), manifest(prev), now);
  for (const f of Object.keys(keep)) {
    mkdirSync(dirname(join(next, f)), { recursive: true });
    copyFileSync(join(prev, f), join(next, f));
  }
  writeFileSync(join(next, MANIFEST), JSON.stringify(keep));
  return keep;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [prev, next] = process.argv.slice(2);
  if (!prev || !next) {
    throw new Error('usage: keep-assets.mjs <the site online> <the new build>');
  }
  console.log(`${Object.keys(keepAssets(prev, next)).length} files of earlier builds kept`);
}
