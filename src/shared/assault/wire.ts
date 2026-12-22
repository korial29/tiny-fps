// The barbed wire round the bunkers (AssaultDef.wires, docs/ASSAULT.md "Barbed wire"; the user,
// 2026-12-22): which run a body is caught in, and the nearest way out of it. The step holds him to
// WIRE_SPEED (physics/move.ts), the same on the host and the client; the cuts are the host's
// (room/wire.ts); the bots' mesh leaves the strips out (nav/geometry.ts).
import { clamp } from '../maths/clamp';
import { len } from '../physics/maths';
import type { World } from '../world';
import { WIRE_BELOW } from './data';
import type { WireRun } from './types';

type Feet = { x: number; y: number; z: number };

/** Where (x, z) lies by the run's line: the offset from its nearest point, the metres to it, its ground. */
const beside = ({ a, b }: WireRun, x: number, z: number) => {
  const [ux, uz] = [b[0] - a[0], b[2] - a[2]];
  const t = clamp(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1), 0, 1);
  const [dx, dz] = [x - a[0] - t * ux, z - a[2] - t * uz];
  return { t, dx, dz, d: len(dx, dz), y: a[1] + t * (b[1] - a[1]) };
};

/** Whether feet at `y` are at the height of a run whose ground is at `g`: under `high` over it, WIRE_BELOW under it at most. */
export const wireHigh = (r: WireRun, y: number, g: number): boolean =>
  y < g + r.high && y >= g - WIRE_BELOW;

/** The run of `w`'s wire that catches feet `p`: within its `half` sideways, at its height. */
export const wireAt = (w: World, p: Feet): WireRun | undefined =>
  w.def.assault?.wires?.find(r => {
    const { d, y } = beside(r, p.x, p.z);
    return d <= r.half && wireHigh(r, p.y, y);
  });

/** The points `past` metres out of the run `r` on each side of it from `p`, the nearer side first; `p.y` kept. */
export const outOfWire = (
  r: WireRun,
  p: Feet,
  past: number,
): [x: number, y: number, z: number][] => {
  const [ux, uz] = [r.b[0] - r.a[0], r.b[2] - r.a[2]];
  const l = len(ux, uz) || 1;
  // The unit to the run's side, toward the body's own first.
  const [nx, nz] = [-uz / l, ux / l];
  const { t, dx, dz } = beside(r, p.x, p.z);
  const s = dx * nx + dz * nz < 0 ? -1 : 1;
  const out = r.half + past;
  return [s, -s].map(k => [r.a[0] + t * ux + nx * k * out, p.y, r.a[2] + t * uz + nz * k * out]);
};
