// What the lorry's parts share: its inks, flat plates with round corners, sheets drawn along it.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { patch, roundBox } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import { sheet } from '../../../shape/sheet';
import type { Ink } from '../../../yard/kit';
import { COAT } from '../../stuff';
import type { Stuff } from '../../stuff';

/** Cloth and rubber: matt, one plain colour, the shape does the work. One texel of the seats' cloth, never its motif. */
export const plain = () => [0.51, 0.51] as [number, number];

export const inks = (s: Stuff, to: Ink['to']) => ({
  paint: s.of('olive', 1.15, COAT, to),
  /** Its edges, rubbed paler. */
  worn: s.of('olive', 1.65, COAT, to),
  scraped: s.of('iron', 0.9, COAT, to),
  dark: s.of('soot', 1.2, COAT, to),
  gap: s.of('soot', 0.5, COAT, to),
  steel: s.of('iron', 1.1, TEX.STEEL, to),
  glass: s.of('iron', 0.35, TEX.GLASS, to),
  rubber: s.of('soot', 1.5, TEX.FABRIC, to),
  canvas: s.of('sack', 0.98, TEX.FABRIC, to),
  shade: s.of('sack', 0.78, TEX.FABRIC, to),
  hem: s.of('sack', 1.2, TEX.FABRIC, to),
  rope: s.of('sack', 1.5, TEX.FABRIC, to),
  wood: s.of('wood', 1.1, TEX.WOOD, to),
  mud: s.of('earth', 0.95, TEX.FABRIC, to),
  red: s.of('rust', 1.6, COAT, to),
});
export type Inks = ReturnType<typeof inks>;

/** A flat plate with round corners `r`, `w` by `h`, set along `u` and up from the middle of its foot `o`, facing n; `n0` pieces to a corner. */
export const plate = (
  k: Ink,
  o: Vec3,
  u: Vec3,
  n: Vec3,
  w: number,
  h: number,
  r = 0.07,
  n0 = 2,
) => {
  const plan = roundBox(-w / 2, w / 2, 0, h, r, n0).slice(0, -1);
  const v = ([a, b]: Rim) =>
    [[o[0] + u[0] * a, o[1] + b, o[2] + u[2] * a] as Vec3, n, a, b] as const;
  for (let i = 1; i + 1 < plan.length; i += 2) {
    patch(k, [v(plan[0]), v(plan[i]), v(plan[i + 1]), v(plan[Math.min(i + 2, plan.length - 1)])]);
  }
};

/** A board or a strap on a side: its face and its edges, from x0 to x1 and y0 to y1, standing `d` out of z; without `ends`, no edge at its top and foot. */
export const board = (
  k: Ink,
  place: (x: number, y: number, z: number) => Vec3,
  [x0, x1, y0, y1]: readonly number[],
  z: number,
  d: number,
  uv?: (x: number, y: number) => [number, number],
  ends = true,
) => {
  const c = Math.min(0.012, d);
  const [p, q] = [place(0, 0, 0), place(0, 0, 1)];
  const out = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as Vec3;
  const face = [
    [x0 + c, y0 + c],
    [x1 - c, y0 + c],
    [x1 - c, y1 - c],
    [x0 + c, y1 - c],
  ];
  const foot = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const t = uv ?? ((x: number, y: number): [number, number] => [x, y]);
  patch(
    k,
    face.map(([x, y]) => [place(x, y, z + d), out, ...t(x, y)] as const),
  );
  const along = place(1, 0, 0);
  const e = [along[0] - p[0], along[1] - p[1], along[2] - p[2]];
  for (const [i, side] of [
    [0, [0, -1]],
    [1, [1, 0]],
    [2, [0, 1]],
    [3, [-1, 0]],
  ] as const) {
    if (!ends && i % 2 === 0) {
      continue;
    }
    const j = (i + 1) % 4;
    const n = [e[0] * side[0], side[1], e[2] * side[0]] as Vec3;
    patch(k, [
      [place(foot[i][0], foot[i][1], z), n, ...t(...(face[i] as [number, number]))],
      [place(foot[j][0], foot[j][1], z), n, ...t(...(face[j] as [number, number]))],
      [place(face[j][0], face[j][1], z + d), n, ...t(...(face[j] as [number, number]))],
      [place(face[i][0], face[i][1], z + d), n, ...t(...(face[i] as [number, number]))],
    ]);
  }
};

/** A piece turned round an axle across the lorry at (x, y): [radius, z] pairs from its inner edge out, on the side e. */
export const turned = (
  k: Ink,
  x: number,
  y: number,
  e: number,
  profile: readonly (readonly [number, number])[],
  n: number,
  uv?: () => [number, number],
) =>
  sheet(
    k,
    n,
    profile.length - 1,
    (i, j) => {
      const a = (2 * Math.PI * i) / n;
      const [r, z] = profile[j];
      return [x + r * Math.cos(a), y + r * Math.sin(a), e * z];
    },
    { flip: e < 0, uv },
  );
