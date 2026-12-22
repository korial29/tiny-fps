// The landing's beach (cover.ts, ground.ts BANK; the user, 2026-12-22: "make the beach longer to
// cross", "the beach must be the main challenge of the map"): how long it is, how open, that two
// ways of cover lead up each third of it, and that no line of it hides a runner all the way.
import { describe, expect, it } from 'vitest';
import { SHELL_CLEAR, SHELL_COVER } from '../assault/data';
import { coverBoxes, keepOut, offCover } from '../assault/shells';
import { coverOf } from '../bot/assault';
import { EYE } from '../constants/core';
import { build, hidden } from '../world';
import { ARCS, BOULDERS, HEDGEHOGS } from './cover';
import { FRAME } from './frame';
import { BANK, bankAt, gy, HOLES } from './ground';
import { BEACHHEAD } from './level';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;
const PIECES = [...HEDGEHOGS, ...ARCS, ...BOULDERS];

describe("the landing's beach", () => {
  it('is 90 m from the water to the seawall, the barges grounding by the shore', () => {
    expect(FRAME.wall - FRAME.shore).toBe(90);
    for (const z of [10, 60, 110]) {
      expect(gy(FRAME.shore, z)).toBeCloseTo(0, 1);
    }
    for (const b of A.barges) {
      expect(gy(b.to[0], b.to[2])).toBeCloseTo(-0.6, 1);
    }
  });

  it('leaves 30 % of its shell band open: over SHELL_COVER m from any cover or hollow', () => {
    const [x0, z0, x1, z1] = A.shells;
    const cover = coverBoxes(world, A);
    const keep = keepOut(
      A,
      BEACHHEAD.teams.flatMap(t => t.spawns),
    );
    let [open, n] = [0, 0];
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        n++;
        open +=
          keep.every(([a, b]) => Math.hypot(x - a, z - b) >= SHELL_CLEAR) &&
          cover.every(c => offCover(c, x, z) >= SHELL_COVER)
            ? 1
            : 0;
      }
    }
    expect(open / n).toBeGreaterThan(0.3);
  });

  it('has two bare stretches of 14 to 18 m right across it, and a sparse last one', () => {
    const xs = PIECES.map(p => p[0]).sort((a, b) => a - b);
    const near = xs.filter(x => x < 10).length;
    const last = xs.filter(x => x > 50).length;
    expect(near).toBeGreaterThan(2 * last);
    // From the belt by the water to the bank, and from what stands past it to the clusters.
    for (const z of [10, 40, 75, 110]) {
      expect(bankAt(z)[0] - Math.max(...xs.filter(x => x < 10))).toBeGreaterThan(14);
      expect(Math.min(...xs.filter(x => x > 36)) - bankAt(z)[0]).toBeGreaterThan(14);
    }
  });

  it('has two ways of cover up each third of its width, no step over 24 m: 3 s at a sprint', () => {
    /** Where a man hides: behind a piece or the bank, or in a hole. */
    const spots: number[][] = [...PIECES, ...HOLES];
    for (let z = 2; z < FRAME.wide; z += 4) {
      const [x, h] = bankAt(z);
      if (h > 1.4) {
        spots.push([x - BANK.sea, z]);
      }
    }
    for (const z0 of [0, 40, 80]) {
      const left = new Set(spots.filter(([, z]) => z >= z0 && z <= z0 + 40));
      let ways = 0;
      for (;;) {
        // The next piece up the beach, the nearest one ahead of each, back to the water.
        const from = new Map<number[], number[] | undefined>();
        const todo = [...left].filter(p => p[0] < -4);
        todo.forEach(p => from.set(p, undefined));
        let end: number[] | undefined;
        while (todo.length && !end) {
          const p = todo.shift()!;
          if (p[0] > 54) {
            end = p;
          }
          for (const q of left) {
            if (!from.has(q) && q[0] > p[0] + 3 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 24) {
              from.set(q, p);
              todo.push(q);
            }
          }
        }
        if (!end) {
          break;
        }
        ways++;
        for (let p: number[] | undefined = end; p; p = from.get(p)) {
          left.delete(p);
        }
      }
      expect(ways, `from z ${z0}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('hides no runner all the way up any line from every gun', () => {
    for (let z = 3; z < FRAME.wide; z += 3) {
      let seen = 0;
      for (let x = FRAME.shore; x < FRAME.wall - 2; x++) {
        const eye: [number, number, number] = [x, gy(x, z) + EYE, z];
        seen += A.bunkers.some(({ gun: [a, b, c] }) => !hidden(world, [a, b, c], eye)) ? 1 : 0;
      }
      expect(seen, `z ${z}`).toBeGreaterThan(50);
    }
  });

  it('has bot cover all the way up each lane, no gap over 18 m, five places or more by the bank', () => {
    A.gullies.forEach((_, g) => {
      const xs = [...new Set(coverOf(world, A, g).map(s => s[0]))].sort((a, b) => a - b);
      const gaps = xs.slice(1).map((x, i) => x - xs[i]);
      expect(Math.max(...gaps), `lane ${g}`).toBeLessThanOrEqual(18);
      const mid = coverOf(world, A, g).filter(([x]) => x > 10 && x < 40);
      expect(mid.length, `lane ${g}`).toBeGreaterThanOrEqual(5);
    });
  });
});
