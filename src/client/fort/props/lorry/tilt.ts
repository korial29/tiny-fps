// The lorry's tilt: canvas sagging between its hoops, folds at its hem, laced down to the drop sides, two
// curtains at its tail.
import type { Vec3 } from '../../../mesh';
import { patch, tube } from '../../../shape/rounded';
import { sheet } from '../../../shape/sheet';
import { BAYS, BED, SAG, STATIONS, TILT } from './data';
import { plain } from './kit';
import type { Inks } from './kit';

/** Its section from one hem over to the other. */
const ARCH = [...TILT.map(([z, y]) => [-z, y]), ...TILT.slice(0, -1).reverse()] as [
  number,
  number,
][];
const MID = TILT.length - 1;

export const tilt = (k: Inks, l: number, c: (i: number) => number) => {
  const [x0, x1] = [BED.x0 - 0.02, l - 0.04];
  const bay = (x1 - x0) / BAYS;
  const n = BAYS * STATIONS.length;
  const at = (i: number, j: number): Vec3 => {
    const [b, s] = [Math.floor(i / STATIONS.length), i % STATIONS.length];
    const f = i === n ? 0 : STATIONS[s];
    const [z, y] = ARCH[j];
    // 0 at a hem, 1 at the ridge: it hangs in on top, flaps in on the sides, and its hem lifts between its ropes.
    const up = 1 - Math.abs(j - MID) / MID;
    const deep = Math.sin(Math.PI * f) ** 0.7 * (0.7 + 0.6 * c(b * 5 + (j < MID ? 1 : 2)));
    const top = Math.max(0, up * 1.6 - 0.6);
    const inward = SAG.side * deep * (1 - top) * Math.min(1, up * 3 + 0.15);
    // A crease runs down from each hoop, one way then the other.
    const fold = 0.016 * Math.sin(i * 2.1 + j * 1.3 + 9 * c(b)) * (1 - top) * (f > 0 ? 1 : 0);
    return [
      x0 + (Math.min(b, BAYS) + f) * bay,
      y - SAG.top * deep * top + (up === 0 ? SAG.hem * deep : 0),
      z - Math.sign(z) * (inward + fold),
    ];
  };
  // Lit on one side of a hoop, dark on the other.
  const cell = (i: number) => [k.hem, k.canvas, k.canvas, k.shade][i % STATIONS.length];
  sheet(cell, n, ARCH.length - 1, at, { flip: true, uv: plain });
  // Its hems: along each side and round its tail.
  for (const j of [0, ARCH.length - 1]) {
    tube(
      k.hem,
      Array.from({ length: n / 2 + 1 }, (_, i) => at(2 * i, j)),
      0.024,
      3,
    );
  }
  tube(
    k.hem,
    ARCH.map((_, j) => at(n, j)),
    0.028,
    3,
  );
  // Its front end, plain; its rope, from the hem's eyelets down to the hooks on the sides.
  for (let j = 1; j < ARCH.length - 1; j += 2) {
    const v = (q: number) => {
      const [z, y] = ARCH[Math.min(q, ARCH.length - 1)];
      return [[x0 + 0.01, y, z] as Vec3, [-1, 0, 0] as Vec3, ...plain()] as const;
    };
    patch(k.canvas, [v(0), v(j), v(j + 1), v(j + 2)]);
  }
  for (const e of [-1, 1]) {
    tube(
      k.rope,
      Array.from({ length: 2 * BAYS + 1 }, (_, i): Vec3 => [
        x0 + 0.06 + ((x1 - x0 - 0.12) * i) / (2 * BAYS),
        i % 2 ? 1.27 : 1.47,
        e * (i % 2 ? 1.282 : 1.3),
      ]),
      0.013,
      3,
    );
  }
  curtains(k, x1);
};

/** Two curtains from the last hoop over the tailgate, pleated, parted at their foot on the dark inside. */
const curtains = (k: Inks, x: number) => {
  const [w, foot] = [1.24, 1.36];
  const top = (z: number) => {
    const i = Math.max(
      1,
      TILT.findIndex(([q]) => q <= Math.abs(z)),
    );
    const [[a, ya], [b, yb]] = [TILT[i - 1], TILT[i]];
    return ya + ((yb - ya) * (a - Math.abs(z))) / (a - b) - 0.02;
  };
  // The dark inside.
  sheet(k.gap, 2, 1, (i, j) => [x - 0.02, j ? 2.4 : 1.4, (i - 1) * 0.4], { flip: true });
  for (const e of [-1, 1]) {
    sheet(
      k.canvas,
      8,
      2,
      (i, j) => {
        const [u, t] = [i / 8, j / 2];
        // From the slit out to the corner; the slit opens downward.
        const slit = 0.015 + (e > 0 ? 0.2 : 0.1) * (1 - t) ** 1.5;
        const z = slit + (w - slit) * u;
        const y = foot + (top(z) - foot) * t;
        return [x + 0.02 + 0.03 * (1 - t * 0.8) * Math.sin(i * 2.2 + e + 0.6 * t), y, e * z];
      },
      { flip: e > 0, uv: plain },
    );
    tube(
      k.hem,
      Array.from({ length: 3 }, (_, j): Vec3 => {
        const t = j / 2;
        const z = 0.015 + (e > 0 ? 0.2 : 0.1) * (1 - t) ** 1.5;
        return [x + 0.03, foot + (top(z) - foot) * t, e * z];
      }),
      0.02,
      3,
    );
  }
};
