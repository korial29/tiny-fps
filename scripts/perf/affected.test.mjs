import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cause, reached } from './affected.mjs';

const files = reached(fileURLToPath(new URL('../..', import.meta.url)));
const on = (path, gone = false) => cause([{ path, gone }], files);

describe('the files that may move the GPU work counters', () => {
  it.each([
    'src/client/render/shader/vert.ts', // the shaders
    'src/client/classes/classes.ts', // a chunk loaded by import()
    'src/shared/room/bots.ts', // the match played
    'demo/perf.ts',
    'scripts/perf/counters.mjs',
    'scripts/shots/chrome.mjs',
    'src/client/perf/counters.data.ts',
    'package-lock.json',
    'demo/perf.html',
  ])('runs for %s', path => expect(on(path)).toBe(path));

  it.each([
    'docs/PERFORMANCE.md',
    'scripts/size.mjs',
    'src/shared/room/room.test.ts',
    'src/server/cli.ts',
    'demo/conquest/start.ts',
  ])('skips for %s', path => expect(on(path)).toBeUndefined());

  it('runs for a file of the game deleted or that is not code', () => {
    expect(on('src/client/gone.ts', true)).toBe('src/client/gone.ts');
    expect(on('demo/style.css')).toBe('demo/style.css');
  });
});
