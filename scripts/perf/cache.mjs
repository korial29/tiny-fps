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
 * The file a base's spot is kept in: `<sha>-<machine>-<target>-<map.spot>-<secs>-v<version>.json`.
 * A non-ctf `--game` adds `-<game>` and `--champion` adds `-champion` and `--rank <n>` `-rank<n>` and `--generated <seed>` `-gen<seed>` and `--shadows fine` `-fine` at the end. A pixel-mode run (`--pixel`) adds `-pixel` before the extension, and `-art<n>` after it for a grain other than Coarse (2). The target places a different runner in each spot, so it is part of the key (`none` without one).
 */
/** Bumped when the numbers change meaning: a cached base of an older version is never compared. v2: uncapped Chrome, GPU query ended before the canvas (2026-12-16); v3: the frame interval from the callbacks' start times over windows of 10, events with their frame (2026-12-18). */
export const CACHE_VERSION = 3;

export const cacheFile = (
  dir,
  sha,
  mach,
  target,
  spot,
  secs,
  pixel = false,
  art = 2,
  game,
  champion = false,
  rank = 0,
  generated,
  shadows = 'standard',
) =>
  join(
    dir,
    `${sha.slice(0, 12)}-${mach}-${target || 'none'}-${spot}-${secs}-v${CACHE_VERSION}${pixel ? '-pixel' : ''}${pixel && art !== 2 ? `-art${art}` : ''}${game && game !== 'ctf' ? `-${game}` : ''}${champion ? '-champion' : ''}${rank ? `-rank${rank}` : ''}${generated === undefined ? '' : `-gen${generated}`}${shadows === 'standard' ? '' : `-${shadows}`}.json`,
  );

export const readCache = file =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;

export const writeCache = (file, value) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
};
