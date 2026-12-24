import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KEEP_MS, MANIFEST, keepAssets, kept } from './keep-assets.mjs';

describe('kept', () => {
  const old = new Map([
    ['assets/a-1.js', 10],
    ['assets/b-1.js', 10],
    ['assets/c-1.js', 10],
  ]);

  it('keeps what the new build replaces, from now, and leaves out what it still has', () => {
    expect(kept(old, new Set(['assets/c-1.js']), {}, 5)).toEqual({
      'assets/a-1.js': 5,
      'assets/b-1.js': 5,
    });
  });

  it('drops a file two days after the build that replaced it, not after the last deploy', () => {
    const was = { 'assets/a-1.js': 0, 'assets/b-1.js': 1 };
    expect(Object.keys(kept(old, new Set(), was, KEEP_MS))).toEqual([
      'assets/c-1.js',
      'assets/b-1.js',
    ]);
  });

  it('keeps the last replaced when there is not room for all', () => {
    const was = { 'assets/a-1.js': 3, 'assets/b-1.js': 1, 'assets/c-1.js': 2 };
    expect(Object.keys(kept(old, new Set(), was, 4, KEEP_MS, 20))).toEqual([
      'assets/a-1.js',
      'assets/c-1.js',
    ]);
  });
});

describe('keepAssets', () => {
  let dir;
  beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'keep-'))));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  /** A build of one chunk and its page. */
  const site = (name, chunk) => {
    mkdirSync(join(dir, name, 'assets'), { recursive: true });
    writeFileSync(join(dir, name, 'index.html'), name);
    writeFileSync(join(dir, name, 'assets', chunk), name);
    return join(dir, name);
  };

  it("serves an open page's chunk through the deploys of two days, then no more", () => {
    const [one, two, three, four] = [1, 2, 3, 4].map(n => site(`v${n}`, `map-${n}.js`));
    const has = (d, n) => existsSync(join(d, 'assets', `map-${n}.js`));
    keepAssets(one, two, 0);
    expect(has(two, 1)).toBe(true);
    keepAssets(two, three, 1000);
    expect([has(three, 1), has(three, 2)]).toEqual([true, true]);
    keepAssets(three, four, KEEP_MS);
    expect([has(four, 1), has(four, 2), has(four, 3)]).toEqual([false, true, true]);
    // The page is the new build's own.
    expect(readFileSync(join(four, 'index.html'), 'utf8')).toBe('v4');
  });

  it('goes without a site or a manifest that reads', () => {
    const [one, two] = [site('v1', 'map-1.js'), site('v2', 'map-2.js')];
    expect(keepAssets(join(dir, 'none'), two, 0)).toEqual({});
    writeFileSync(join(one, MANIFEST), '<html>');
    expect(keepAssets(one, two, 7)).toEqual({ 'assets/map-1.js': 7 });
  });
});
