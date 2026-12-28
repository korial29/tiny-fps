// The curtain wall's stretches between its openings and its drums, along its middle line: for its boxes
// (layout.ts) and for what the client dresses it with (client/fort/curtain.ts).
import { CRACKED, DRUMS, GATE, LOFT, WALL } from './data';

/** A stretch along x or z, its middle line at `c` on the other axis, from `a` to `b`, over `y`. */
export interface Stretch {
  along: 'x' | 'z';
  c: number;
  a: number;
  b: number;
  y: number;
}

const { half, out: W } = WALL;
/** The wall's middle line. */
const M = (half + W) / 2;
const RUNS: Stretch[] = [
  { along: 'x', c: -M, a: -W, b: W, y: 0 },
  { along: 'x', c: M, a: -W, b: GATE.x0, y: 0 },
  { along: 'x', c: M, a: GATE.x0, b: GATE.x1, y: GATE.lintel },
  { along: 'x', c: M, a: GATE.x1, b: W, y: 0 },
  { along: 'z', c: -M, a: -half, b: LOFT.z0, y: 0 },
  { along: 'z', c: -M, a: LOFT.z1, b: half, y: 0 },
  { along: 'z', c: M, a: -half, b: CRACKED.z0, y: 0 },
  { along: 'z', c: M, a: CRACKED.z0, b: CRACKED.z1, y: CRACKED.top },
  { along: 'z', c: M, a: CRACKED.z1, b: half, y: 0 },
];

export const STRETCHES: Stretch[] = RUNS.flatMap(run => {
  const { r, at } = DRUMS;
  const own = at
    .filter(d => !d.half && (run.along === 'x' ? d.z : d.x) === run.c)
    .map(d => (run.along === 'x' ? d.x : d.z))
    .sort((p, q) => p - q);
  const out: Stretch[] = [];
  let { a } = run;
  for (const d of [...own, Infinity]) {
    const b = Math.min(run.b, d - r);
    if (b > a) {
      out.push({ ...run, a, b });
    }
    a = Math.max(a, d + r);
  }
  return out;
});
