// Turned pieces and the wheel: tyre, rim, spokes, drum.
import type { Vec3 } from '../../mesh';
import { sheet } from '../../shape/sheet';
import type { Ink } from '../../yard/kit';
import { facet } from '../../yard/kit';
import { TYRE } from './data';

/** A turned piece round the axis x at (x, y, z): its profile [radius, out along x], `s` the side it faces. */
export const turned = (
  k: Ink,
  [x, y, z]: Vec3,
  s: number,
  profile: readonly (readonly [number, number])[],
  sides = 20,
) =>
  sheet(
    k,
    sides,
    profile.length - 1,
    (i, j) => {
      const a = (2 * Math.PI * i) / sides;
      const [r, o] = profile[j];
      return [x + s * o, y + r * Math.cos(a), z + r * Math.sin(a)];
    },
    { flip: s < 0 },
  );

/** A wheel outside the plane x: the tyre (none once burnt), its rim with spokes, a dark drum behind them. */
export const wheel = (
  tyre: Ink | undefined,
  rim: Ink,
  dark: Ink,
  at: Vec3,
  s: number,
  r: number,
  level = 0,
) => {
  const sides = [20, 12, 7][level];
  const w = TYRE / 2;
  const q = r * 0.66;
  if (tyre) {
    turned(
      tyre,
      at,
      s,
      [
        [q, -w],
        [r - 0.03, -w],
        [r, -w + 0.03],
        [r, w - 0.035],
        [r - 0.03, w - 0.004],
        [q + 0.02, w],
        [q, w - 0.02],
      ],
      sides,
    );
  }
  if (level) {
    turned(
      rim,
      at,
      s,
      [
        [q, w - 0.02],
        [q * 0.8, w - 0.03],
        [0, w - 0.05],
      ],
      sides,
    );
    return;
  }
  turned(rim, at, s, [
    [q, -w + 0.01],
    [q + 0.012, w - 0.03],
    [q + 0.012, w - 0.008],
    [q - 0.014, w - 0.014],
    [q - 0.03, w - 0.07],
  ]);
  turned(dark, at, s, [
    [q - 0.02, w - 0.09],
    [0, w - 0.1],
  ]);
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    const on = (e: number, b: number, o: number): Vec3 => [
      at[0] + s * o,
      at[1] + e * Math.cos(a) - b * Math.sin(a),
      at[2] + e * Math.sin(a) + b * Math.cos(a),
    ];
    const face: Vec3[] = [
      on(0.03, -0.035, w - 0.015),
      on(0.03, 0.035, w - 0.015),
      on(q - 0.02, 0.022, w - 0.03),
      on(q - 0.02, -0.022, w - 0.03),
    ];
    const back = face.map(([x, y, z]): Vec3 => [x - s * 0.035, y, z]);
    const mid: Vec3 = on(q / 2, 0, w - 0.04);
    facet(rim, face, mid);
    for (const [u, v] of [
      [0, 3],
      [1, 2],
    ]) {
      facet(rim, [face[u], face[v], back[v], back[u]], mid);
    }
  }
  turned(
    rim,
    at,
    s,
    [
      [0.055, w - 0.04],
      [0.05, w - 0.006],
      [0.03, w + 0.002],
      [0, w + 0.004],
    ],
    10,
  );
};
