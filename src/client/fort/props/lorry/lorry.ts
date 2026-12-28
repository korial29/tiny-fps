// The fort's lorries, one drawing for the six (the user, 2026-12-28): an army lorry, bonnet and round wings,
// cab, planked bed under a laced canvas tilt, six wheels, mud low down on it.
import type { Prop } from '../../../../shared/fort/data';
import type { Vec3 } from '../../../mesh';
import { patch } from '../../../shape/rounded';
import type { Vert } from '../../../shape/rounded';
import { sheet } from '../../../shape/sheet';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { pieceOf } from '../piece';
import type { Piece } from '../piece';
import { bed } from './bed';
import { cab } from './cab';
import { AXLES, CAB, DOOR } from './data';
import { inks, plain } from './kit';
import type { Inks } from './kit';
import { tilt } from './tilt';
import { wheel } from './wheel';

/** Mud up a side from y0, its top ragged: from x0 to x1 on the plane z. */
const splash = (
  k: Inks,
  c: (i: number) => number,
  [x0, x1]: readonly [number, number],
  [y0, h]: readonly [number, number],
  z: number,
  n = 6,
) =>
  sheet(
    k.mud,
    n,
    1,
    (i, j) => [x0 + ((x1 - x0) * i) / n, y0 + (j ? h * (0.35 + 0.65 * c(i + 40)) : 0), z],
    { flip: z < 0, uv: plain },
  );

/** Paint scraped off: small slanted chips on a side, [x, y, length, across]. */
const SCRAPES = [
  [2.02, 1.2, 0.13, 1.14],
  [1.5, 0.92, 0.09, 1.14],
  [1.98, 0.8, 0.07, 1.14],
  [2.25, 0.98, 0.1, 1.124],
  [1.02, 1.3, 0.12, 0.566],
  [0.5, 0.96, 0.16, 0.566],
] as const;
const scrape = (k: Inks, e: number, [x, y, l, z]: (typeof SCRAPES)[number]) => {
  const v = (a: number, b: number) => [[x + a, y + b, e * z], [0, 0, e], a, b] as Vert;
  patch(k.scraped, [v(-l / 2, -0.02), v(l * 0.2, -0.026), v(l / 2, 0.024), v(-l * 0.1, 0.012)]);
};

export const truck = (_: number[], s: Stuff, { l, to, at }: Piece) => {
  // Its parts are measured from its bumper, the box from its middle.
  const k = inks(s, ([x, y, z]: Vec3) => to([x - l / 2, y, z]));
  const c = (i: number) => chance(at[0], at[1], i);
  cab(k);
  bed(k, l);
  tilt(k, l, c);
  for (const e of [-1, 1]) {
    AXLES.forEach((x, i) => wheel(k, x, 1.24, e, c(i + 3 * e + 20) * 2));
    SCRAPES.forEach(q => scrape(k, e, q));
    // The bed's sill behind the wheels.
    splash(k, i => c(i + 9 * e), [3.7, 5.8], [0.88, 0.12], e * 1.232, 6);
    splash(
      k,
      i => c(i + 7 * e),
      [DOOR.x - DOOR.w / 2 + 0.06, DOOR.x + DOOR.w / 2 - 0.06],
      [0.7, 0.2],
      e * (CAB.half + 0.02),
    );
  }
};

/** A lorry's door for its holder's emblem: the emblem's middle, which way it faces, its radius. */
export const doorsOf = (p: Prop): { at: Vec3; out: Vec3; r: number }[] => {
  const { l, to } = pieceOf(p);
  const o = to([0, 0, 0]);
  return [-1, 1].map(e => {
    const n = to([0, 0, e]);
    return {
      at: to([DOOR.x - 0.02 - l / 2, DOOR.crest, e * (CAB.half + 0.024)]),
      out: [n[0] - o[0], 0, n[2] - o[2]],
      r: DOOR.r,
    };
  });
};
