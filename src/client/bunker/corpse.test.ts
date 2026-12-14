import { describe, expect, it } from 'vitest';
import { BEACH, BUNKER, ZED } from '../../shared/beach';
import { STRIDE } from '../mesh';
import { corpse } from './corpse';
import { SEAT } from './data/drawn';
import { loadWeapons } from '../weapons/kit';

// The dead man is a runner built through `arms` (weapons/kit.ts): its chunk in before he is,
// at the file's collection rather than in the setup's beforeAll (test/weapons.ts).
await loadWeapons();

describe('the dead man at the console', () => {
  const o: number[] = [];
  corpse(o);
  const count = o.length / STRIDE;

  it('is whole triangles within a vertex budget', () => {
    expect(count % 3).toBe(0);
    expect(count).toBeGreaterThan(1000);
    expect(count).toBeLessThan(45000);
  });

  it('has no unlit glow and only finite numbers', () => {
    for (let i = 0; i < o.length; i += STRIDE) {
      expect(o[i + 8]).not.toBe(-2);
    }
    expect(o.every(Number.isFinite)).toBe(true);
  });

  it('lies on his back on the floor beside his chair, west of it, inside the room (the user, 2026-11-30)', () => {
    const { ROOM, LOW } = BUNKER;
    const x = ROOM[1] + SEAT[0];
    const [lo, hi] = [Math.min, Math.max].map(f =>
      [0, 1, 2].map(k => {
        let v = f === Math.min ? Infinity : -Infinity;
        for (let i = k; i < o.length; i += STRIDE) {
          v = f(v, o[i]);
        }
        return v;
      }),
    );
    // On the floor, not in it, and no higher than a lying man.
    expect(lo[1]).toBeGreaterThan(LOW);
    expect(lo[1]).toBeLessThan(LOW + 0.01);
    expect(hi[1]).toBeLessThan(LOW + 0.6);
    // Laid out along x: a man's length, his feet short of the chair's casters.
    expect(hi[0] - lo[0]).toBeGreaterThan(1.5);
    expect(hi[0]).toBeLessThan(x - 0.3);
    expect(lo[0]).toBeGreaterThan(ROOM[0]);
    expect(Math.max(Math.abs(lo[2] - ZED / 2), Math.abs(hi[2] - ZED / 2))).toBeLessThan(ROOM[2]);
  });
});

describe("the bunker's stair toward the volcano (the user, 2026-12-14)", () => {
  it('goes down east on the centre line to the console, in 24 steps', () => {
    const { hatch, post } = BEACH.station!;
    expect(hatch![1] + hatch![3]).toBe(ZED);
    expect(post[0][0]).toBeGreaterThan(hatch![2]);
    expect(post[0][2] + post[1][2]).toBe(ZED);
    expect(BUNKER.STEPS).toBe(24);
  });
});
