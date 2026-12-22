// The barbed wire on the landing's clifftop (the user, 2026-12-22: "put barbed wire so that the
// attackers do not get into the bunker too easily"). Round each bunker a strip along either flank,
// from the cliffs' lip to behind its back wall, turned in across the back and stopped `mouth` m
// short of the passage's line (4 m wide: a marine's sprint jump clears 2.5 m of it): the defenders come down the passage from the trench straight to the
// gun, an attacker has to go all the way round to the trench and in by the same mouth. Where a side
// climb arrives a strip bars the clifftop from the beach's end, open toward the bunker; where the
// middle one does, two strips from either bunker's wire overlap, a lane to walk between them. No
// DOM, no Node API.
import type { WireRun } from '../assault/types';
import { LIP_Y, lipX } from './cliff';
import { BUNKERS, FRAME, type Vec3 } from './frame';
import { gy } from './ground';

/**
 * A strip's half width and height; how far along z from a bunker's middle its flank strips run, the
 * x of the strip across its back, and the half width of the mouth left there; where the strips by
 * the climbs run across x (the side ones, the middle's two) and where their free ends are along z.
 */
export const WIRE = {
  half: 2,
  high: 1.1,
  flank: 10,
  back: 115,
  mouth: 3.7,
  side: { x: 108.5, z: 18 },
  middle: [
    { x: 108.5, z: 64 },
    { x: 115, z: 56 },
  ],
};

/** Metres the ground may leave a run's line by before the run is split there: the wire lies on it. */
const BEND = 0.3;

/** The floor the wire lies on: the rock's lip where the relief under it still climbs inside the cliff. */
const floor = (x: number, z: number) => Math.max(LIP_Y, gy(x, z));

/** A strip from (x0, z0) to (x1, z1), split where the ground bends off the line between its ends. */
const run = (x0: number, z0: number, x1: number, z1: number): WireRun[] => {
  const [a, b]: Vec3[] = [
    [x0, floor(x0, z0), z0],
    [x1, floor(x1, z1), z1],
  ];
  const n = Math.ceil(Math.abs(x1 - x0) + Math.abs(z1 - z0));
  let [worst, at] = [BEND, 0];
  for (let k = 1; k < n; k++) {
    const t = k / n;
    const d = Math.abs(floor(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) - a[1] - (b[1] - a[1]) * t);
    if (d > worst) {
      [worst, at] = [d, t];
    }
  }
  if (!at) {
    return [{ a, b, half: WIRE.half, high: WIRE.high }];
  }
  const [xm, zm] = [x0 + (x1 - x0) * at, z0 + (z1 - z0) * at];
  return [...run(x0, z0, xm, zm), ...run(xm, zm, x1, z1)];
};

/** Where a flank strip starts: at the lip's furthest out over the strip's width, so that nobody walks round its end. */
const edge = (z: number) =>
  Math.min(...[-1, -0.5, 0, 0.5, 1].map(t => lipX(z + t * WIRE.half))) + 0.2;

const [SOUTH, NORTH] = BUNKERS.map(([, z]) => z);
/** The gap left between two strips' lines so that they meet at their edges. */
const EDGE = WIRE.flank + WIRE.half;

export const WIRES: WireRun[] = [
  ...BUNKERS.flatMap(([, bz]) =>
    [-1, 1].flatMap(s => {
      const z = bz + s * WIRE.flank;
      return [
        ...run(edge(z), z, WIRE.back + WIRE.half, z),
        ...run(WIRE.back, z - s * WIRE.half, WIRE.back, bz + s * WIRE.mouth),
      ];
    }),
  ),
  ...run(WIRE.side.x, -1, WIRE.side.x, WIRE.side.z),
  ...run(WIRE.side.x, FRAME.wide + 1, WIRE.side.x, FRAME.wide - WIRE.side.z),
  ...run(WIRE.middle[0].x, SOUTH + EDGE, WIRE.middle[0].x, WIRE.middle[0].z),
  ...run(WIRE.middle[1].x, NORTH - EDGE, WIRE.middle[1].x, WIRE.middle[1].z),
];

/** Whether (x, z) is in a strip of wire, `m` m round it. */
export const inWire = (x: number, z: number, m = 0): boolean =>
  WIRES.some(({ a, b, half }) => {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz);
    const along = ((x - a[0]) * dx + (z - a[2]) * dz) / l;
    const across = Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / l;
    return along > -m && along < l + m && across < half + m;
  });
