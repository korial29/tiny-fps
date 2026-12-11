// The base's numbers, kept per base sha, machine, target, spot and run length in .perf/cache/ (git-ignored).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';

/** This Mac, as a file-name part: its chip. */
export const machine = () =>
  (cpus()[0]?.model ?? 'unknown')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * The file a base's spot is kept in: `<sha>-<machine>-<target>-<map.spot>-<secs>.json`.
 * The target places a different runner in each spot, so it is part of the key (`none` without one).
 */
export const cacheFile = (dir, sha, mach, target, spot, secs) =>
  join(dir, `${sha.slice(0, 12)}-${mach}-${target || 'none'}-${spot}-${secs}.json`);

export const readCache = file =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;

export const writeCache = (file, value) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
};
