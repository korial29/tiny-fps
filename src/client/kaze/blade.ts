// Kazehime's blades of wind (boss/kaze/gales.ts), one mesh a kind that has a size of its own, as large as the
// rule's: their foot's middle at the origin, running to -z. The wheel's ring grows as it runs: an effect's.
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { CRESCENTS, FEATHERS, GALE } from '../../shared/boss/kaze/data';
import { clamp } from '../../shared/maths/clamp';
import { steps, weave } from './cloth';
import { ICE, PALE } from './data/paint';

/** Half its width and its height, by kind. */
const SIZE: Readonly<Record<number, readonly [half: number, high: number]>> = {
  [GALE.FLAT]: [CRESCENTS.flat.half, CRESCENTS.flat.h],
  [GALE.EDGE]: [CRESCENTS.edge.half, CRESCENTS.edge.h],
  [GALE.FAN]: [FEATHERS.half, FEATHERS.h],
};
export const BLADES = [GALE.FLAT, GALE.EDGE, GALE.FAN] as const;

/** A sharp crescent along `way`, its horns drawn back `back` metres, `w` half as deep, `t` half as thick; a band of light along its edge. */
const sickle = (
  out: number[],
  n: number,
  sides: number,
  long: number,
  at: (s: number) => Vec3,
  thickWay: Vec3,
  back: number,
  w: number,
  t: number,
  k: number,
) =>
  weave(
    {
      f: (u, v) => {
        const s = v * 2 - 1;
        const p = at(s * long);
        const full = Math.cos((s * Math.PI) / 2) ** 0.8;
        const a = u * TAU;
        // Its edge ahead is a line, its back round.
        const deep = Math.cos(a) * w * full;
        const thick = Math.sin(a) * t * full * (0.55 - 0.45 * Math.cos(a));
        return [p[0] + thickWay[0] * thick, p[1] + thickWay[1] * thick, p[2] + back * s * s - deep];
      },
      us: steps(0, 1, sides),
      vs: steps(0, 1, n),
      away: () => [0.3, 1, -0.2],
      dye: u => {
        const e = clamp((Math.cos(u * TAU) - 0.1) / 0.9, 0, 1);
        return ICE.map((v, i) => (v * 0.45 + (PALE[i] * 1.1 - v * 0.45) * e) * k);
      },
      layer: -2,
      closed: true,
    },
    () => out,
  );

export const blade = (kind: number, q: number): number[] => {
  const out: number[] = [];
  const [half, h] = SIZE[kind];
  const [n, sides] = [[8, 18, 30][q], [4, 6, 10][q]];
  const flat = kind === GALE.FLAT;
  const line =
    (lift: number, k: number, z: number) =>
    (s: number): Vec3 =>
      flat ? [s * k, h * 0.5 + lift, z] : [lift, h * 0.5 + s * k, z];
  const way: Vec3 = flat ? [0, 1, 0] : [1, 0, 0];
  const long = flat ? half : h / 2;
  const back = long * 0.62;
  sickle(
    out,
    n,
    sides,
    long,
    line(0, 1, -back * 0.35),
    way,
    back,
    flat ? 0.2 : 0.17,
    flat ? 0.055 : 0.05,
    1,
  );
  // What it drags after it: thinner, shorter crescents, one to each side.
  for (const [lift, k, z] of q
    ? ([
        [0.13, 0.78, 0.16],
        [-0.12, 0.62, 0.3],
      ] as const)
    : ([[0.1, 0.72, 0.2]] as const)) {
    const l = flat ? lift : lift * Math.min(1, half * 3);
    sickle(
      out,
      n,
      Math.min(sides, 6),
      long * k,
      line(l, 1, z - back * 0.35),
      way,
      back * k,
      0.06,
      0.02,
      0.6,
    );
  }
  return out;
};
