import { describe, expect, it } from 'vitest';
import { load } from '../pose/report/run';
import { beast } from '../skin/pose';
import { WRIST_FLAT } from '../skin/data/arm';

/**
 * The xeno's wrists are flat and tapered, wider (thumb's way, z at rest) than deep (the back of
 * the hand's way, x), not round balls (the user, 2026-12-15: "les poignets du xeno ressemblent à
 * des boules").
 */
describe('the xeno wrist', () => {
  it('is at least 1.3 times as wide as deep over its last rings, near and close', async () => {
    await load();
    expect(WRIST_FLAT).toBeGreaterThanOrEqual(1.3);
    for (const lod of [1, 3]) {
      const v = beast(lod).v;
      /** The right sleeve's vertices, hanging at its side (x 0.17-0.3, no tail or thigh). */
      const arm: number[][] = [];
      for (let i = 0; i < v.length; i += 6) {
        if (
          v[i] > 0.17 &&
          v[i] < 0.3 &&
          Math.abs(v[i + 2]) < 0.08 &&
          v[i + 1] > 0.7 &&
          v[i + 1] < 1
        ) {
          arm.push([v[i], v[i + 1], v[i + 2]]);
        }
      }
      // Its rings, by the millimetre; the lowest full one is the sleeve's end, under the cuff
      // where the hand goes on (a lone vertex lower is a spur's or a cap's point).
      const rings = new Map<number, number[][]>();
      for (const p of arm) {
        const k = Math.round(p[1] * 1000);
        rings.set(k, [...(rings.get(k) ?? []), p]);
      }
      const all = [...rings].filter(([, r]) => r.length >= 8).sort((a, b) => a[0] - b[0]);
      // The wrist: its rings 1 to 4 cm over the sleeve's end.
      const full = all.filter(([k]) => k >= all[0][0] + 8 && k <= all[0][0] + 40);
      expect(full.length, `lod ${lod}: rings`).toBeGreaterThanOrEqual(2);
      for (const [k, r] of full) {
        const deep = Math.max(...r.map(p => p[0])) - Math.min(...r.map(p => p[0]));
        const wide = Math.max(...r.map(p => p[2])) - Math.min(...r.map(p => p[2]));
        expect(wide / deep, `lod ${lod}, ring at ${k} mm`).toBeGreaterThanOrEqual(1.3);
      }
    }
  });
});
