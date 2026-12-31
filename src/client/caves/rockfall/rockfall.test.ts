// The rockfall as drawn (docs/CAVES.md "The rockfall"): on its sound's beats, to a heap that fills the way and lets the scene's
// cameras by, nothing of it before.
import { describe, expect, it } from 'vitest';
import { GROUND } from '../../../shared/caves/outside.data';
import { SEALS, TIERS } from '../../../shared/caves/rockfall';
import type { Vec3 } from '../../mesh';
import { stored } from '../../render/store';
import type { Draw } from '../../render/store';
import { BURIED, ROCKS } from '../../sfx/caves/rockfall/data';
import { LEAD } from '../cast/blast.data';
import { rockNow, tellRock } from './clock';
import { FALLS } from './data';
import { fallsOf, poseAt, stillAt } from './fall';
import { heapAt } from './heap';
import { createRockfall } from './index';

const make = () => {
  const g = createRockfall(
    () => 0,
    () => 1.4,
  );
  for (;;) {
    const r = g.next();
    if (r.done) {
      return r.value;
    }
  }
};
const EYE: Vec3 = [76, 36.5, 53];

describe('the rock that shuts the gorge', () => {
  const draw = make();
  const at = (t: number | undefined, eye = EYE) => {
    const pieces: Draw[] = [];
    tellRock(t);
    draw(pieces, undefined, eye, 0);
    tellRock(undefined);
    return pieces;
  };

  it('is drawn neither before its blast nor from the caves, all in motion then, one piece once still', () => {
    expect(rockNow()).toBeUndefined();
    expect(at(undefined)).toHaveLength(0);
    expect(at(FALLS.blast)).toHaveLength(0);
    expect(at(Infinity, [10, 5, 10])).toHaveLength(0);
    expect(at(1).length).toBeGreaterThan(100);
    expect(at(Infinity)).toHaveLength(1);
    expect(at(LEAD + 0.3)).toHaveLength(1);
  });

  it('has the first slab down as it is heard, and all of it as the way is heard to shut', () => {
    const lands = fallsOf().map(f => f.lands);
    expect(Math.min(...lands)).toBeCloseTo(FALLS.blast + ROCKS, 5);
    expect(Math.max(...lands)).toBeCloseTo(FALLS.blast + BURIED, 5);
    // The guards' part is not kept waiting.
    expect(Math.max(...fallsOf().map(stillAt))).toBeLessThan(LEAD + 0.1);
  });

  it('comes down without a jump, to the very place it lies in', () => {
    for (const f of fallsOf()) {
      expect(f.start).toBeGreaterThan(FALLS.blast);
      const where = (t: number): Vec3 => {
        const [q, p]: [Draw['q'], Vec3] = [
          [0, 0, 0, 1],
          [0, 0, 0],
        ];
        poseAt(f, t, q, p);
        // Its middle.
        const [x, y, z, w] = q;
        const [a, b, c] = f.at;
        const [i, j, k] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
        return [
          p[0] + a + w * i + y * k - z * j,
          p[1] + b + w * j + z * i - x * k,
          p[2] + c + w * k + x * j - y * i,
        ];
      };
      let last = where(f.start);
      expect(last[1]).toBeCloseTo(f.from[1], 6);
      for (let t = f.start; t < stillAt(f) + 0.02; t += 1 / 120) {
        const now = where(t);
        expect(Math.hypot(...now.map((v, i) => v - last[i]))).toBeLessThan(0.2);
        last = now;
      }
      f.at.forEach((v, i) => expect(last[i]).toBeCloseTo(v, 6));
    }
  });

  it('fills the way behind what stops him, and leaves the room he stands in and the cameras’', () => {
    const [{ m }] = at(Infinity);
    let [out, toe] = [0, 0];
    for (let i = m.first * 10; i < (m.first + m.count) * 10; i += 10) {
      const [x, y] = [stored[i], stored[i + 1] - GROUND];
      expect(Number.isFinite(stored[i + 3] + stored[i + 4] + stored[i + 5])).toBe(true);
      out = Math.max(out, y > 1.4 ? x : 0);
      toe = Math.max(toe, y > 0.45 ? x : 0);
    }
    // The cameras are at x 65.3 and over (threat.data.ts BESIDE); he is put back at 66.6.
    expect(out).toBeLessThan(65.4);
    expect(toe).toBeLessThan(66.3);
    // No step of the boxes stands bare before it.
    for (const [x, high] of TIERS) {
      for (let z = SEALS.z[0] + 1.5; z < SEALS.z[1] - 1.5; z += 0.5) {
        expect(heapAt(x - 0.6, z)).toBeGreaterThan(high - 1.1);
      }
    }
  });
});
