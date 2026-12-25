import { expect, it } from 'vitest';
import { bend } from '../armor/bell/bend';
import type { Bend } from '../armor/bell/bend';
import { bent } from './bent';
import { HANG } from './data/pads';

it('bends each distinct corner once, every corner of the piece as bend() does', () => {
  // Two triangles on an edge, of two shades: four places, six corners.
  const at = [
    [0.02, 0.05, -0.04],
    [0.09, 0.02, -0.04],
    [0.09, 0.01, 0.05],
    [0.02, 0.05, 0.05],
  ];
  const m = [0, 1, 2, 0, 2, 3].flatMap((i, c) => [...at[i], 0, 0.8, 0.6, c < 3 ? 1 : 0.7]);
  const e: Bend = { axis: [0, 0.6, 0.8], angle: 0.9, side: -1, lag: [0.01, 0, -0.02], hang: HANG };
  for (const press of [undefined, 0.02]) {
    const [b, k] = bent(m, -1, { ...e, press });
    expect(new Set(k).size).toBe(4);
    k.forEach((o, i) => {
      const [x, y, z, nx, ny, nz] = m.slice(i * 7);
      const want = bend([-x, y, z], [-nx, ny, nz], { ...e, press }).flat();
      expect([...b.subarray(o, o + 6)]).toEqual(want);
    });
  }
});
