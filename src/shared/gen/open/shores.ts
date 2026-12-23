// How a setting draws the outline of a plan's openings (Setting.carve): round where one stands alone,
// its banks in and out where bridges cross it: the moon's craters and rilles (moon/plans.ts), Landfall's
// cenotes and rivers (beach/plans.ts). Whole cells still. No DOM, no Node API.
import type { Draw } from '../random';
import type { Rect, Shape } from './types';

/** A rounded outline: the rows of cells it steps by, how round it is (2 an ellipse, more squarer), its narrowest row's half-width. */
export interface Round {
  row: number;
  power: number;
  least: number;
}

/** Whether the footprints touch. */
export const near = ([x0, z0, x1, z1]: Rect, q: Rect): boolean =>
  x0 <= q[2] && x1 >= q[0] && z0 <= q[3] && z1 >= q[1];

/** Whether the opening `q` stands alone on the ground: off the map's edge, no bridge over it. */
export const alone = (s: Shape, q: Rect): boolean =>
  q[0] > -s.hw && q[2] < s.hw && q[1] > -s.hl && q[3] < s.hl && !s.bridges.some(b => near(b, q));

/** The rectangle as rows of a rounded one, stepping in at both ends. */
export const rounded = ([x0, z0, x1, z1]: Rect, { row, power, least }: Round): Rect[] => {
  const [w, l] = [x1 - x0, z1 - z0];
  const out: Rect[] = [];
  for (let z = z0; z < z1; z += row) {
    const end = Math.min(z1, z + row);
    const t = Math.abs(((z + end) / 2 - z0) / (l / 2) - 1);
    const half = (w / 2) * (1 - t ** power) ** (1 / power);
    const cut = Math.round(w / 2 - Math.max(half, least));
    const last = out.at(-1);
    if (last && last[0] === x0 + cut) {
      last[3] = end;
    } else {
      out.push([x0 + cut, z, x1 - cut, end]);
    }
  }
  return out;
};

/** The canal's stretch with its banks in and out by a metre or two, straight at each end that `calm` says is a bridge's. */
export const wandering = (
  d: Draw,
  [x0, z0, x1, z1]: Rect,
  { run, most }: { run: number; most: number },
  calm: (x: number) => boolean,
): Rect[] => {
  const out: Rect[] = [];
  const n = Math.max(1, Math.floor((x1 - x0) / run));
  let [a, b] = [0, 0];
  for (let i = 0; i < n; i++) {
    const [x, end] = [i, i + 1].map(k => x0 + Math.round(((x1 - x0) * k) / n));
    const still = calm(x) || calm(end);
    const step = (v: number) =>
      still ? 0 : Math.max(0, Math.min(most, v + d.int([-1, 1]) + (v ? 0 : 1)));
    [a, b] = [step(a), step(b)];
    out.push([x, z0 + a, end, z1 - b]);
  }
  return out;
};
