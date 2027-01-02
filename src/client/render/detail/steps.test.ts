import { describe, expect, it } from 'vitest';
import { STRIDE } from '../../mesh';
import { createSteps, laySteps, type Step } from './steps';

const FROM = 100;
/** Everything within 1000 m is in it. */
const ALL = Float32Array.from([1e-3, 0, 0, 0, 0, 1e-3, 0, 0, 0, 0, 1e-3, 0, 0, 0, 0, 1]);
const KINDS = ['near', 'far', 'rough', 'cast', 'bare'] as const;

/** A row of tiles along x, a triangle to a step, each vertex knowing its step (its fourth float). */
const row = (n: number, tile: number) => {
  const steps = createSteps(tile);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * tile;
    const t = steps.at(x, 1);
    KINDS.forEach((k, id) => {
      for (const [dx, y] of [
        [-1, 0],
        [1, 0],
        [0, 1],
      ]) {
        t[k].push(...Object.assign(Array(STRIDE).fill(0), [x + dx, y, 1, id]));
      }
    });
  }
  return steps;
};

/** What is drawn for an eye at `x`: the steps' names by tile. */
const drawn = (n: number, tile: number, x: number, shadow = false, scale = 1) => {
  const { v, drawer } = laySteps(row(n, tile), { tile, reach: 20, end: 55 });
  const out: (keyof Step)[][] = Array.from({ length: n }, () => []);
  const gl = {
    TRIANGLES: 4,
    drawArrays: (_: number, first: number, count: number) => {
      for (let i = first - FROM; i < first - FROM + count; i += 3) {
        out[Math.floor(v[i * STRIDE] / tile)].push(KINDS[v[i * STRIDE + 3]]);
      }
    },
  };
  drawer(gl as unknown as Parameters<typeof drawer>[0], FROM)(ALL, [x, 0, 1], shadow, scale);
  return out;
};

describe('dressing in steps', () => {
  it('draws one step of each tile and its bare ground, wherever the eye is and whatever the scale', () => {
    for (const scale of [1, 0.5]) {
      for (let x = 0; x < 100; x += 0.7) {
        for (const t of drawn(20, 5, x, false, scale)) {
          expect(t).toHaveLength(2);
          expect(t).toContain('bare');
          expect(t).not.toContain('cast');
        }
      }
    }
  });

  it('goes from the fine pieces to the rough shapes with the distance', () => {
    const t = drawn(20, 5, 0).map(k => k.find(s => s !== 'bare'));
    expect(t[0]).toBe('near');
    expect(t[8]).toBe('far');
    expect(t[19]).toBe('rough');
  });

  it('casts from the rough shapes and the casters alone, near or far', () => {
    for (const t of drawn(20, 5, 0, true)) {
      expect([...t].sort()).toEqual(['cast', 'rough']);
    }
  });
});

describe('dressing out of sight', () => {
  it('asks each step by its own points when they are `apart`, else the tiles once', () => {
    for (const apart of [true, false]) {
      const asked: number[] = [];
      const { drawer } = laySteps(row(4, 5), { tile: 5, reach: 20, end: 55, apart }, (_, runs) => {
        asked.push(runs.length);
        return () => new Uint8Array(4);
      });
      let n = 0;
      const gl = { TRIANGLES: 4, drawArrays: () => n++ } as unknown as Parameters<typeof drawer>[0];
      drawer(gl, 0)(ALL, [0, 0, 1]);
      expect(n).toBe(0);
      // The shadow maps have them all the same.
      drawer(gl, 0)(ALL, [0, 0, 1], true);
      expect(n).toBeGreaterThan(0);
      expect(asked).toEqual(apart ? [1, 1, 1, 1] : [5]);
    }
  });
});
