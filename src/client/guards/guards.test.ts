// @ts-expect-error: a script without types.
import { SRC, readGraph } from '../../../scripts/graph.mjs';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PlayerState } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { loadCavesKit } from '../caves/kit';
import { guardsKit } from './kit';
import { STRIDE } from '../mesh';
import { load } from '../pose/report/run';
import { filled, mesh } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { LOOKS } from './data/look';
import { LODS, counted } from './draw';
import { setChief, setGuards } from './state';

const up: PlayerState = {
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 30 },
};
/** Runner 1 in `look`, drawn close. */
const drawn = (look: { role: number; body?: number }, lod = 3) => {
  const book = new Map<number, Runner>();
  const build = look.body ?? 0;
  animate(
    book,
    [up],
    1 / 60,
    undefined,
    undefined,
    [],
    new Map([[1, build]]),
    new Map([[1, look]]),
  );
  const out: number[] = [];
  soldier(out, book.get(1)!, [1, 1, 1], lod, false, true);
  return out;
};
const MARINE = { role: ROLE.MARINE };

afterEach(() => {
  setGuards();
  setChief(1, false);
});

describe('the outfit of the Dictator’s guards', () => {
  let bare: number[];
  beforeAll(async () => {
    // Before its chunk is in: the marine as every other map draws him.
    expect(guardsKit.guard).toBeUndefined();
    bare = drawn(MARINE);
    setGuards([1]);
    expect(drawn(MARINE)).toEqual(bare);
    await load();
    await loadCavesKit();
  }, 60000);

  it('changes nothing of a marine who is not told a guard, nor of another class or a woman', () => {
    setGuards([2]);
    expect(drawn(MARINE)).toEqual(bare);
    for (const look of [{ role: ROLE.NINJA }, { role: ROLE.HUNTER }, { role: 0, body: 1 }]) {
      setGuards();
      const own = drawn(look);
      setGuards([1]);
      expect(drawn(look)).toEqual(own);
    }
  }, 60000);

  it.each(['guard', 'chief'] as const)('stays in its budget at every level: the %s', key => {
    const plain = LODS.map(lod => drawn(MARINE, lod).length / STRIDE);
    const n = LODS.map(lod => counted(lod, LOOKS[key]).reduce((sum, [, k]) => sum + k, 0));
    setGuards([1]);
    setChief(1, key === 'chief');
    const whole = LODS.map(lod => {
      const v = drawn(MARINE, lod);
      expect(v.every(Number.isFinite)).toBe(true);
      return v.length / STRIDE;
    });
    // A whole suit takes the place of the marine's plates: near, he draws less than one who wears those.
    expect(n[2]).toBeLessThan(22500);
    expect(whole[2]).toBeLessThan(plain[2] * 0.75);
    expect(whole[1]).toBeLessThan(plain[1]);
    expect(whole[0]).toBeLessThan(plain[0] * 1.1);
    expect(n[1]).toBeLessThan(n[2] * 0.7);
    expect(n[0]).toBeLessThan(n[2] * 0.4);
  });

  it('is in the store before a frame shows it', () => {
    guardsKit.guard!.steps(false, true).forEach(step => {
      while (step()) {}
    });
    const had = filled;
    for (const look of Object.values(LOOKS)) {
      for (const lod of LODS) {
        const drawnLive = /^(cape|tabard|hair|face)$/;
        for (const [key] of counted(lod, look).filter(([k]) => !drawnLive.test(k))) {
          mesh(`${look.key} ${key} ${lod}`, () => expect.unreachable(key));
        }
      }
    }
    expect(filled).toBe(had);
  }, 60000);

  it('is out of the entries, but for who wears it', () => {
    const { graph } = readGraph() as { graph: Map<string, Iterable<string>> };
    const seen = new Set(['client/index.ts', 'local/index.ts'].map(e => `${SRC}/${e}`));
    for (const file of seen) {
      for (const dep of graph.get(file)!) {
        seen.add(dep);
      }
    }
    expect(seen.size).toBeGreaterThan(100);
    // Its flag and what loads it alone may be, and how far through his attack he is, which every runner keeps: who sets them is.
    const own = [...seen].filter(
      f => f.includes('/client/guards/') && !/\/(state|attack|kit)\.ts$/.test(f),
    );
    expect(own).toEqual([]);
  });
});
