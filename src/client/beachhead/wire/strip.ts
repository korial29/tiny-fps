// Where the barbed wire holds a body (shared/assault/wire.ts wireAt(): within `half` m of a run's line, its
// ends round, and under `high` m over it), as its drawing reads it: each place of a strip, the ground
// there, and the strips' edges.
import { wireAt } from '../../../shared/assault/wire';
import type { WireRun } from '../../../shared/assault/types';
import { hornBack, LIP_Y, lipX } from '../../../shared/beachhead/cliff';
import { gy } from '../../../shared/beachhead/ground';
import { offFloor, spoilAt } from '../trench/field';
import { FENCE, LEAST } from './data';

/** A place in the wire: on the map, the ground there, and the wire's top. */
export interface Spot {
  x: number;
  z: number;
  y: number;
  top: number;
}

/** A run's length, and the place `d` m along it and `c` m across. */
export const along = ({ a, b }: WireRun): [l: number, at: (d: number, c: number) => number[]] => {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const l = Math.hypot(dx, dz);
  return [
    l,
    (d, c) => [
      a[0] + (dx * d + dz * c) / l,
      a[2] + (dz * d - dx * c) / l,
      a[1] + (b[1] - a[1]) * Math.min(Math.max(d / l, 0), 1),
    ],
  ];
};

/** The wire at (x, z) over a run whose line is at y `line`; nothing in a trench, in a bank of earth, in the cliffs' horns or off their lip. */
export const spotAt = (r: WireRun, [x, z, line]: number[]): Spot | undefined => {
  const top = line + r.high;
  if (offFloor(x, z) < 0.25 || x < Math.max(hornBack(z), lipX(z)) + 0.15) {
    return undefined;
  }
  const y = Math.max(gy(x, z), LIP_Y, spoilAt(x, z)[0]);
  return top - y > LEAST ? { x, z, y, top } : undefined;
};

/** Whether another of `runs` holds a body at the place, further in than its edge: one before `r` alone if `before`. */
export const inOther = (
  runs: readonly WireRun[],
  r: WireRun,
  [x, z, line]: number[],
  m: number,
  before = false,
): boolean => {
  const others = runs.filter((q, i) => q !== r && (!before || i < runs.indexOf(r)));
  const world = { def: { assault: { wires: others } } } as unknown as Parameters<typeof wireAt>[0];
  return !!wireAt(world, { x, y: line + 0.05, z }, m);
};

/**
 * How far across the run `r` its wire starts to hold on the side `s`, each of `n` steps along it: at its edge, or
 * in from it where a bank buries it or a trench's wall cuts it, evened out; nothing where hardly any is left.
 */
const sideOf = (r: WireRun, s: number, n: number): (number | undefined)[] => {
  const [l, at] = along(r);
  const R = r.half - FENCE.inset;
  const first = Array.from({ length: n }, (_, k) => {
    for (let c = R; c > FENCE.narrow - R; c -= 0.1) {
      if (spotAt(r, at((l * k) / n, s * c))) {
        return c;
      }
    }
    return undefined;
  });
  return first.map((c, k) => {
    const by = first.slice(Math.max(k - 4, 0), k + 5).filter(v => v !== undefined);
    // Never out over the bank again.
    return c === undefined ? c : s * Math.min(c, by.reduce((a, b) => a + b, 0) / by.length);
  });
};

/** Metres between two places along an edge. */
export const STEP = 0.2;
/** The edges of all the strips, in stretches of places STEP m apart or so, broken where one strip runs into another and where no wire is. */
export const edges = (runs: readonly WireRun[]): Spot[][] => {
  const out: Spot[][] = [];
  for (const r of runs) {
    const [l, at] = along(r);
    const R = r.half - FENCE.inset;
    const round: [number, number | undefined][] = [];
    const n = Math.ceil(l / STEP);
    const [left, right] = [sideOf(r, 1, n), sideOf(r, -1, n)];
    const turn = Math.ceil((Math.PI * R) / STEP);
    for (let k = 0; k < n; k++) {
      round.push([(l * k) / n, left[k]]);
    }
    for (let k = 0; k < turn; k++) {
      const t = (Math.PI * k) / turn;
      round.push([l + R * Math.sin(t), R * Math.cos(t)]);
    }
    for (let k = 0; k < n; k++) {
      round.push([l - (l * k) / n, k ? right[n - k] : -R]);
    }
    for (let k = 0; k < turn; k++) {
      const t = (Math.PI * k) / turn;
      round.push([-R * Math.sin(t), -R * Math.cos(t)]);
    }
    const spots = round.map(([d, c]) => {
      if (c === undefined) {
        return undefined;
      }
      const p = at(d, c);
      return inOther(runs, r, p, -1.5 * FENCE.inset) ? undefined : spotAt(r, p);
    });
    // Start after a break, if there is one, so that no stretch is cut in two.
    const from = spots.findIndex(s => !s) + 1;
    let run: Spot[] = [];
    const close = () => {
      if (run.length > 2) {
        out.push(run);
      }
      run = [];
    };
    for (let k = 0; k <= spots.length; k++) {
      const s = k < spots.length || !from ? spots[(k + from) % spots.length] : undefined;
      const last = run[run.length - 1];
      // A step in the edge is no place for a tape.
      if (s && last && Math.hypot(s.x - last.x, s.z - last.z) > 3 * STEP) {
        close();
      }
      if (s) {
        run.push(s);
      }
      if (!s || k === spots.length) {
        close();
      }
    }
  }
  return out;
};
