// A butterfly some 11 cm across. It faces -z; its wings lie level, the vertex shader beats them.
import type { Vec3 } from '../../mesh';
import { PART, fan, limb } from './tube';

/** The wings' ground, which takes the copy's colour, a little darker by the body, and their black edge. */
const FIELD: Vec3 = [1, 1, 1];
const ROOT: Vec3 = [0.55, 0.55, 0.55];
const EDGE: Vec3 = [0.02, 0.02, 0.025];
const BODY: Vec3 = [0.09, 0.07, 0.06];

/** Each wing's outline from its root round, x out and z back, metres. */
const FORE = [
  [0.004, -0.012],
  [0.03, -0.034],
  [0.055, -0.038],
  [0.058, -0.022],
  [0.045, 0],
  [0.03, 0.008],
  [0.004, 0.004],
] as const;
const HIND = [
  [0.004, 0],
  [0.032, 0.004],
  [0.042, 0.018],
  [0.034, 0.036],
  [0.018, 0.04],
  [0.004, 0.018],
] as const;

export const butterfly = (): number[] => {
  const o: number[] = [];
  limb(o, PART.BUG, [
    { a: [0, 0.001, -0.021], r: 0.0015, c: BODY },
    { a: [0, 0.001, -0.016], r: 0.0045, c: BODY },
    { a: [0, 0, -0.004], r: 0.0055, c: BODY },
    { a: [0, -0.003, 0.028], r: 0.001, c: BODY },
  ]);
  for (const s of [1, -1]) {
    for (const [line, u] of [
      [FORE, 1],
      [HIND, 0],
    ] as const) {
      const n = line.length;
      const [mx, mz] = [0, 1].map(i => line.reduce((a, p) => a + p[i], 0) / n);
      const at = (x: number, z: number, c: Vec3) => ({ a: [s * x, 0, z] as Vec3, u, c });
      /** The ground's edge: drawn in from the outline, but at the body. */
      const inner = line.map(([x, z]) =>
        x < 0.01 ? at(x, z, ROOT) : at(mx + (x - mx) * 0.86, mz + (z - mz) * 0.86, FIELD),
      );
      const outer = line.map(([x, z]) => at(x, z, x < 0.01 ? ROOT : EDGE));
      fan(o, PART.SAIL, [at(mx, mz, FIELD), ...inner, inner[0]]);
      for (let i = 0; i + 1 < n; i++) {
        const black = outer.map(p => ({ ...p, c: EDGE }));
        fan(o, PART.SAIL, [
          { ...inner[i], c: EDGE },
          black[i],
          black[i + 1],
          { ...inner[i + 1], c: EDGE },
        ]);
      }
    }
  }
  return o;
};
