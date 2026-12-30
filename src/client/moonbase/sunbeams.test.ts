// The sun through the bases' portholes: which windows, and light that stays in its room.
import { describe, expect, it } from 'vitest';
import { PALETTES } from '../../shared/gen/moon/data';
import { MODULES, WALL } from '../../shared/moonbase';
import { MOON, MOON_SURVIVAL, ZED } from '../../shared/moon';
import { mapOf } from '../../shared/maps';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { CX, CZ, R } from './constants';
import { HALL_PANE } from './hall';
import { sunbeams } from './sunbeams';

const maps: [string, WorldDef][] = [
  ['the hand-made map', MOON],
  ['a generated map', mapOf('tranquility', 'ctf', 1)],
  ...PALETTES.map((p, i): [string, WorldDef] => [`palette ${i}`, { ...MOON_SURVIVAL, sun: p.sun }]),
];

describe('the sun through the portholes (the user, 2026-12-30)', () => {
  it.each(maps)('comes in both bases on %s, by windows that face it', (_, def) => {
    const beams = sunbeams(build(def));
    for (const red of [true, false]) {
      const side = beams.filter(b => b.at[2] > ZED / 2 === red);
      expect(side.some(b => b.r === HALL_PANE.r)).toBe(true);
      expect(side.some(b => b.r !== HALL_PANE.r)).toBe(true);
    }
    for (const { at, axis, end, share } of beams) {
      // Inward and down, along the sun.
      expect((at[axis] - end[axis]) * def.sun.dir[axis]).toBeGreaterThan(0);
      expect(end[1]).toBeLessThan(at[1]);
      expect(end[1]).toBeGreaterThan(-1e-6);
      expect(share).toBeGreaterThan(0.5);
    }
  });

  it.each(maps)('stays in its room on %s, its whole breadth', (_, def) => {
    const s = def.sun.dir;
    for (const { at, axis, r, box } of sunbeams(build(def))) {
      const [cz, red] = at[2] > ZED / 2 ? [CZ, true] : [ZED - CZ, false];
      if (r !== HALL_PANE.r) {
        const m = MODULES.find(m => at[0] > m.min[0] && at[0] < m.max[0])!;
        const [z0, z1] = red ? [m.min[2], m.max[2]] : [ZED - m.max[2], ZED - m.min[2]];
        expect(box[0][0]).toBeGreaterThanOrEqual(m.min[0] + WALL - 1e-6);
        expect(box[1][0]).toBeLessThanOrEqual(m.max[0] - WALL + 1e-6);
        expect(box[0][2]).toBeGreaterThanOrEqual(z0 + WALL - 1e-6);
        expect(box[1][2]).toBeLessThanOrEqual(z1 - WALL + 1e-6);
        continue;
      }
      // The hall's: what goes past its walls ends between them and the dome's drum, which hides it.
      for (let a = 0; a < 12; a++) {
        const rim = [...at];
        rim[2 - axis] += r * Math.cos((a * Math.PI) / 6);
        rim[1] += r * Math.sin((a * Math.PI) / 6);
        for (let t = 0; t < 60; t += 0.1) {
          const q = rim.map((v, k) => v - s[k] * t);
          if (q.every((v, k) => v >= box[0][k] - 1e-6 && v <= box[1][k] + 1e-6)) {
            expect(Math.hypot(q[0] - CX, q[2] - cz)).toBeLessThan(R);
          }
        }
      }
    }
  });
});
