import { describe, expect, it } from 'vitest';
import { nodes, off } from '../../../test/relief';
import { FLATS, CRACKS, HOLLOW, PYLONS, SINKS, MOON, ZED } from '../moon';
import { NX, NZ, S } from './cracks';
import { gap, mask } from './rift';
import { ground } from '../relief';
import { TEX } from '../types';
import { hidden } from '../world';
import { world, brushes, topAt, relief, at } from '../../../test/moon';

describe('MOON, the field, the mounds and the carved rille', () => {
  const bowl = (x: number, z: number) =>
    Math.hypot(x - HOLLOW[0], Math.abs(z - 140) + 140 - HOLLOW[1]) < 14;

  it('rolls the field: mounds of up to 2.6 m over the slabs, never under them, on a quarter of it and more', () => {
    let [high, rough, all] = [0, 0, 0];
    for (let x = 2; x < 160; x += 2) {
      for (let z = 162; z < 204; z += 2) {
        const h = at(x, z);
        expect(h >= 0 || bowl(x, z)).toBe(true);
        high = Math.max(high, h);
        rough += h > 0.3 ? 1 : 0;
        all++;
      }
    }
    expect(high).toBeGreaterThan(2);
    // The mounds are 2.6 m at most, the hummocks on them 0.45 m.
    expect(high).toBeLessThanOrEqual(3.05);
    expect(rough / all).toBeGreaterThan(0.25);
    // Enough to hide a runner from one standing 40 m off on the flat: a line of sight is cut.
    let cut = 0;
    for (let x = 10; x < 150; x += 10) {
      cut += hidden(world, [x, 1.6, 165], [x, 1.6, 200]) ? 1 : 0;
    }
    expect(cut).toBeGreaterThan(2);
    // Nothing in the arena is under the floor, but the hollow.
    expect(nodes(relief).some(([x, z, h]) => !off(x, z) && h < 0 && !bowl(x, z))).toBe(false);
  });

  it('stays exactly flat where a base, a rover, a pack or a jump needs it', () => {
    expect(FLATS.length).toBeGreaterThan(10);
    // (The last but the hollow's middle, which only keeps the field's mounds off its rim.)
    for (const [x0, z0, x1, z1] of FLATS.filter(f => f[0] !== HOLLOW[0])) {
      for (const side of [1, -1]) {
        for (let x = x0; x <= x1; x += 1) {
          for (let z = z0; z <= z1; z += 1) {
            expect(Object.is(ground(world, x, 140 + side * z), 0), `${x}, ${z}`).toBe(true);
          }
        }
      }
    }
    // Every brush that stands on the floor but the rocks stands on flat ground, and so does each rover.
    const standing = brushes.filter(b => b.min[1] === 0 && !(b.ghost && b.top === TEX.STONE));
    expect(standing.length).toBeGreaterThan(100);
    for (const b of standing) {
      for (const x of [b.min[0], b.max[0]]) {
        for (const z of [b.min[2], b.max[2]]) {
          expect(at(x, z), `${b.min} to ${b.max}`).toBe(0);
        }
      }
    }
    for (const [x, , z] of MOON.rovers!) {
      for (const [dx, dz] of [
        [3, 3],
        [-3, 3],
        [3, -3],
        [-3, -3],
      ]) {
        expect(at(x + dx, z + dz)).toBe(0);
      }
    }
    // The lips where a route jumps or lands: the west spurs, the bridge's ends, the east stones.
    for (const x of [13, 18, 23, 75, 80, 85, 127, 132]) {
      for (const z of [148, 150, 155]) {
        expect(at(x, z)).toBe(0);
        expect(at(x, ZED - z)).toBe(0);
      }
    }
  });

  /** The rift's open cells joined to (i, j), across sides (not across the centre line), from a set of starts. */
  const reached = (from: number[][]) => {
    const seen = new Set(from.map(([i, j]) => i + j * NX));
    const todo = [...from];
    while (todo.length) {
      const [i, j] = todo.pop()!;
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ]) {
        if (a >= 0 && a < NX && b >= 0 && b < NZ && gap(a, b) && !seen.has(a + b * NX)) {
          seen.add(a + b * NX);
          todo.push([a, b]);
        }
      }
    }
    return seen;
  };

  it('cuts a rift from the rille almost to the base: two long cracks to 6 m of the dome door and the airlock, no floor in them, floor round them', () => {
    // Every open cell has no ground and no top under it (but a pylon's); every closed one a top, both sides.
    const pylon = (x: number, z: number) =>
      PYLONS.some(([px, pz, h]) => Math.abs(x - px) < h + 0.01 && Math.abs(z - pz) < h + 0.01);
    for (let j = 16; j < NZ; j += 3) {
      for (let i = 1; i < NX; i += 3) {
        const [x, zc] = [(i + 0.5) * S, (j + 0.5) * S];
        for (const z of [140 + zc, 140 - zc]) {
          if (gap(i, j)) {
            expect(ground(world, x, z), `${x}, ${z}`).toBe(-Infinity);
            expect(pylon(x, zc) || topAt(x, z) === -Infinity, `${x}, ${z}`).toBe(true);
          } else {
            expect(topAt(x, z), `${x}, ${z}`).toBeGreaterThanOrEqual(-3);
          }
        }
      }
    }
    // From the rille, through open cells only: to 9 m of the dome's door (80, 74 from the line) and of the airlock (103, 56).
    const rille = Array.from({ length: NX }, (_, i) => [i, 15]).filter(([i, j]) => gap(i, j));
    const open = [...reached(rille)].map(k => [
      ((k % NX) + 0.5) * S,
      (Math.floor(k / NX) + 0.5) * S,
    ]);
    for (const [x, z] of [
      [80, 74],
      [103, 56],
    ]) {
      const near = Math.min(...open.map(([u, v]) => Math.hypot(u - x, v - z)));
      expect(near, `to ${x}, ${z}`).toBeLessThan(9);
      expect(near).toBeGreaterThan(3);
    }
    // Not boxes: a chamfer on hundreds of cells, and a long crack's width wanders row to row.
    let chamfers = 0;
    for (let j = 16; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const m = mask(i, j);
        chamfers +=
          gap(i, j) && (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1) === 3 ? 1 : 0;
      }
    }
    expect(chamfers).toBeGreaterThan(200);
    const widths = new Set<number>();
    for (let j = 40; j < 120; j++) {
      let w = 0;
      for (let i = 110; i < 170; i++) {
        w += gap(i, j);
      }
      widths.add(w);
    }
    expect(widths.size).toBeGreaterThan(8);
    expect(CRACKS.length + SINKS.length).toBeGreaterThanOrEqual(8);
  });
});
