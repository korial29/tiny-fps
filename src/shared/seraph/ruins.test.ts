// Seraphfall's ruins (docs/SERAPH.md): kept off the flag, the spawns, the racks and the perch's front
// strip, and blue's are red's mirrored across z = ZED / 2.
import { describe, expect, it } from 'vitest';
import { BASE, BLADES, GUNS, LAYOUT, PERCH, RAILS, RIFLES, ROCKETS, SPAWNS, ZED } from '../seraph';
import type { Piece } from './constants';
import { RUIN_PIECES } from './ruins';

/** Horizontal distance from (x, z) to a box's footprint. */
const away = (p: Piece, x: number, z: number) =>
  Math.hypot(Math.max(p.min[0] - x, 0, x - p.max[0]), Math.max(p.min[2] - z, 0, z - p.max[2]));

const KEPT: [string, number, number][] = [
  ['flag', BASE[0], BASE[2]],
  ...SPAWNS.map((s, i): [string, number, number] => [`spawn ${i}`, s[0], s[2]]),
  ...[GUNS, BLADES, RAILS, RIFLES, ROCKETS].map((r, i): [string, number, number] => [
    `rack ${i}`,
    r[0],
    r[2],
  ]),
];

describe('Seraphfall ruins', () => {
  it('keeps 1.5 m from the flag, every spawn and every rack', () => {
    for (const [name, x, z] of KEPT) {
      for (const p of RUIN_PIECES) {
        expect(away(p, x, z), name).toBeGreaterThanOrEqual(1.5);
      }
    }
  });

  it("leaves the perch's front edge strip open", () => {
    for (const p of RUIN_PIECES) {
      expect(p.min[2]).toBeGreaterThanOrEqual(PERCH.z[0] + 2);
    }
  });

  it("mirrors red's ruins for blue across z = ZED / 2", () => {
    const has = (p: Piece) =>
      LAYOUT.some(
        q =>
          q.kind === p.kind &&
          q.min[0] === p.min[0] &&
          q.max[0] === p.max[0] &&
          q.min[1] === p.min[1] &&
          q.max[1] === p.max[1] &&
          q.min[2] === ZED - p.max[2] &&
          q.max[2] === ZED - p.min[2],
      );
    for (const p of RUIN_PIECES) {
      expect(has(p)).toBe(true);
    }
  });
});
