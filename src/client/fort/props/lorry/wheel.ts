// A lorry's wheel: a matt tyre with coarse lugs, a painted dish set in it, its hub and its nuts.
import type { Vec3 } from '../../../mesh';
import { patch } from '../../../shape/rounded';
import { WHEEL } from './data';
import { plain, turned } from './kit';
import type { Inks } from './kit';

/** The wheel at x on the side e, its outer face at `z` from the middle, turned by `a`. */
export const wheel = (k: Inks, x: number, z: number, e: number, a: number) => {
  const { r, w, lug, lugs, rim } = WHEEL;
  const y = r;
  const base = r - lug;
  turned(
    k.rubber,
    x,
    y,
    e,
    [
      [base, z - w],
      [base, z - 0.04],
      [rim + 0.03, z - 0.005],
    ],
    10,
    plain,
  );
  turned(
    k.paint,
    x,
    y,
    e,
    [
      [rim + 0.035, z],
      [rim - 0.03, z - 0.1],
      [0.13, z - 0.075],
    ],
    9,
  );
  turned(
    k.worn,
    x,
    y,
    e,
    [
      [0.135, z - 0.08],
      [0.08, z - 0.02],
      [0, z - 0.012],
    ],
    6,
  );
  const at = (q: number, t: number, d: number): Vec3 => [
    x + q * Math.cos(t),
    y + q * Math.sin(t),
    e * d,
  ];
  // Shut on its inner side, seen from under the lorry's far side.
  const back = (i: number) =>
    [at(base, (i * Math.PI) / 4, z - w + 0.01), [0, 0, -e] as Vec3, ...plain()] as const;
  for (const i of [1, 3, 5]) {
    patch(k.rubber, [back(0), back(i), back(i + 1), back(i + 2)]);
  }
  // The lugs: bars across the tread, over its shoulder.
  for (let i = 0; i < lugs; i++) {
    const t = a + (2 * Math.PI * i) / lugs;
    // None is seen at the top, under the wing or the bed.
    if (Math.sin(t) > 0.85) {
      continue;
    }
    const [h, lean] = [(0.3 * 2 * Math.PI) / lugs, 0.1];
    const n: Vec3 = [Math.cos(t), Math.sin(t), 0];
    const v = (q: number, s: number, d: number, m: Vec3) =>
      [at(q, t + s * h + (d < z - 0.1 ? lean : 0), d), m, ...plain()] as const;
    const [i0, o0] = [z - w + 0.02, z - 0.02];
    patch(k.rubber, [v(r, -1, i0, n), v(r, 1, i0, n), v(r, 1, o0, n), v(r, -1, o0, n)]);
    const f: Vec3 = [n[0] * 0.3, n[1] * 0.3, e];
    patch(k.rubber, [
      v(r, -1, o0, f),
      v(r, 1, o0, f),
      v(base - 0.07, 1, z + 0.008, f),
      v(base - 0.07, -1, z + 0.008, f),
    ]);
    for (const s of [-1, 1]) {
      const m: Vec3 = [-n[1] * s, n[0] * s, 0];
      patch(k.rubber, [
        v(r, s, i0, m),
        v(r, s, o0, m),
        v(base - 0.01, s, o0, m),
        v(base - 0.01, s, i0, m),
      ]);
    }
  }
  // Its nuts, on the dish.
  for (let i = 0; i < 5; i++) {
    const t = a + (i * 2 * Math.PI) / 5;
    const c = 0.028;
    const p = at(0.175, t, z - 0.065);
    patch(
      k.steel,
      [
        [-c, 0],
        [0, -c],
        [c, 0],
        [0, c],
      ].map(([u, h]) => [[p[0] + u, p[1] + h, p[2]] as Vec3, [0, 0, e] as Vec3, u, h] as const),
    );
  }
};
