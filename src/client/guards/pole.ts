// A pole arm with blades of energy as numbers, and the lines its steel (forge.ts) and its energy (laser/shape.ts) share.
import type { Vec3 } from '../mesh';
import { steps, through } from './way';

export type Rows = readonly (readonly number[])[];
/** One as numbers: what each is, data/halberd.ts says. */
export interface Pole {
  /** The metal of its collars, its butt and its lip. */
  trim: readonly number[];
  /** How many pieces long its blade is, close. */
  many: number;
  shaft: { from: number; to: number; r: number };
  grips: Rows;
  rings: Rows;
  butt: Rows;
  collars: readonly Rows[];
  housing: Rows;
  slots: { at: readonly number[]; tall: number; wide: number; out: number };
  point: Rows;
  cup: number;
  blade: Rows;
  edge: Rows;
  thick: number;
  ground: number;
  /** Its steel is red by its lip from so far out. */
  red: number;
  lip: { rows: readonly number[]; thick: number };
  seam: readonly number[];
  hook: readonly Rows[];
  horn: number;
}
export type Line = readonly (readonly number[])[];

/** The point's rows, four places each, its cup's first. */
export const pointRows = (H: Pole) =>
  H.point.map(([y, a, b]): Vec3[] => [
    [a, y, 0],
    [0, y, b],
    [-a, y, 0],
    [0, y, -b],
  ]);

/** The axe's lines at any row of its blade (Pole.blade), `m` pieces long. */
export const axeRows = (H: Pole, m = H.many) => {
  // From its neck out to the edge, as many places on each line.
  const rim = steps(0, H.edge.length - 1 - 1e-6, m).map(t => through(H.edge, t));
  /** A line from the blade's foot to its top, by its row's two ends, bowed out as the edge is. */
  const lines = H.blade.map(([x0, y0, x1, y1], i) =>
    rim.map(([x, y], j) => {
      const k = j / m;
      const w = i ? (i / (H.blade.length - 1)) ** 1.5 : 0;
      const [a, b] = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      return j === 0 || j === m ? [a, b] : [a + (x - H.ground - a) * w, b + (y - b) * w];
    }),
  );
  // The edge itself after them.
  lines.push(rim.map(p => [...p]));
  return (row: number): Line => {
    const i = Math.min(lines.length - 2, Math.floor(row));
    return lines[i].map((p, j) => p.map((v, d) => v + (lines[i + 1][j][d] - v) * (row - i)));
  };
};
/** The beak's lines from its socket to its tip: the lower, the middle and the upper. */
export const beakLines = (H: Pole): Line[] => {
  const [high, low] = H.hook;
  return [low, high.map(([x, y], i) => [(x + low[i][0]) / 2, (y + low[i][1]) / 2]), high];
};
