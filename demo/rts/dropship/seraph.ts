// The dropship's way in and out on Seraphfall (the Seraphfall lot, 2026-12-20): the ship comes in
// from FLIGHT.APPROACH metres back and FLIGHT.HIGH up, and leaves ahead and up (flight.ts), through
// a map that hangs in the air: the body's floors, the chains that rise from it to Heaven and, on a
// generated variant, the bodies drawn in the void. land.ts dropLanding() weighs each landing it
// tries with flightToll(): one whose flight passes through any of them is taken last. Highline's
// and Tranquility's are weighed as before (no toll). Pure, no DOM (land.seraph.test.ts).
import { GATE, HOLD, RINGS, RISE } from '../../../src/shared/seraph/route';
import { bodyBox } from '../../../src/shared/gen/seraph/bodies';
import { MAPS } from '../../../src/shared/maps';
import { MID, ZED } from '../../../src/shared/seraph/constants';
import { LEVEL } from '../../../src/shared/seraph/frame';
import { near, ownOf } from '../../../src/shared/world';
import type { World, WorldDef } from '../../../src/shared/world';
import { FLIGHT } from './data';
import { poseAt } from './flight';

type Vec3 = [number, number, number];
type Box = { min: number[]; max: number[] };

/**
 * Metres the hull's middle keeps from what it flies by: any brush, a body drawn in the void
 * (SHIP_R, about the hull's half length and its pods), the axis of a chain to Heaven (CHAIN_R: its
 * great links are 7.6 m across, seraph/chain.ts heaven()); how high over its floor the middle
 * rides; the seconds between two samples of the flight; the toll of a flight that hits.
 */
export const [SHIP_R, CHAIN_R, MIDDLE_UP, SAMPLE, TOLL] = [5, 9, 1.5, 0.1, 20];
/** A brush this tall is a bound of the map (seraph/level.ts, gen/seraph/index.ts SKY), drawn by nothing. */
const BOUND_H = 80;

/** The hand-made map's chains to Heaven (client/seraph/index.ts): the hold, the arm's two, both halves, and the spine's. */
const HAND: Vec3[] = [
  ...[HOLD, ...RINGS].flatMap((a): Vec3[] => [
    [a[0], a[1], a[2]],
    [a[0], a[1], ZED - a[2]],
  ]),
  [9, LEVEL.high - 1.5, MID],
];

interface Drawn {
  chains: [Vec3, Vec3][];
  bodies: Box[];
}
const drawnOf = new WeakMap<WorldDef, Drawn>();

/** What `def` draws that no brush stands for: its chains to Heaven, as segments, and its bodies. */
const drawn = (def: WorldDef): Drawn => {
  let d = drawnOf.get(def);
  if (!d) {
    const own = ownOf(def);
    const anchors = own === MAPS.seraphfall ? HAND : (own.remains?.chains ?? []);
    const chains = anchors.map((a): [Vec3, Vec3] => {
      const v = [GATE[0] - a[0], GATE[1] - a[1], GATE[2] - a[2]];
      const k = (RISE - a[1]) / v[1];
      return [a, [a[0] + v[0] * k, RISE, a[2] + v[2] * k]];
    });
    const bodies = (own.remains?.bodies ?? []).flatMap(b => {
      const box = bodyBox(b);
      return [
        box,
        {
          min: [box.min[0], box.min[1], ZED - box.max[2]],
          max: [box.max[0], box.max[1], ZED - box.min[2]],
        },
      ];
    });
    drawnOf.set(def, (d = { chains, bodies }));
  }
  return d;
};

/** Whether `def` is Seraphfall's, hand-made or generated (its remains), or built on it. */
export const isSeraph = (def: WorldDef): boolean => {
  const own = ownOf(def);
  return own === MAPS.seraphfall || !!own.remains;
};

const boxOff = (p: Vec3, b: Box) =>
  Math.hypot(
    Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]),
    Math.max(b.min[1] - p[1], 0, p[1] - b.max[1]),
    Math.max(b.min[2] - p[2], 0, p[2] - b.max[2]),
  );

const segOff = (p: Vec3, [a, b]: [Vec3, Vec3]) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.max(
    0,
    Math.min(
      1,
      (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2),
    ),
  );
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
};

/** The flight's samples while the ship is HOVER or more over its spot (closer in, land.ts weighs its floor): ahead, up. */
const SAMPLES: [number, number][] = [];
for (let t = FLIGHT.IN; t <= FLIGHT.GONE + 1e-9; t += SAMPLE) {
  const p = poseAt(t);
  if (p && !(t > FLIGHT.SETTLE && t < FLIGHT.LIFT) && p.up >= FLIGHT.HOVER) {
    SAMPLES.push([p.ahead, p.up + MIDDLE_UP]);
  }
}

/** Where the hull's middle passes in flight for a landing at `at` heading `yaw`: in from far, and out. */
export const flightPath = (at: Vec3, yaw: number): Vec3[] => {
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  return SAMPLES.map(([ahead, up]): Vec3 => [at[0] + fx * ahead, at[1] + up, at[2] + fz * ahead]);
};

/**
 * The space the hull's middle may not enter on a world, as cells of CELL metres over the map and
 * the flights' reach round it (FLIGHT.APPROACH and its way out past each edge, up to TOP): each
 * brush (the bounds aside) and body grown by SHIP_R, each chain's axis by CHAIN_R. Built once a
 * world: a landing tried then costs a look-up a sample.
 */
const [CELL, REACH, FLOOR, TOP] = [2, 100, LEVEL.hell, 75];
interface Space {
  x0: number;
  z0: number;
  nx: number;
  ny: number;
  nz: number;
  full: Uint8Array;
}
const spaces = new WeakMap<World, Space>();

const spaceOf = (w: World): Space => {
  let s = spaces.get(w);
  if (s) {
    return s;
  }
  const xs = w.def.brushes.flatMap(b => [b.min[0], b.max[0]]);
  const zs = w.def.brushes.flatMap(b => [b.min[2], b.max[2]]);
  const [x0, z0] = [Math.min(...xs) - REACH, Math.min(...zs) - REACH];
  const nx = Math.ceil((Math.max(...xs) + REACH - x0) / CELL);
  const nz = Math.ceil((Math.max(...zs) + REACH - z0) / CELL);
  const ny = Math.ceil((TOP - FLOOR) / CELL);
  const full = new Uint8Array(nx * ny * nz);
  s = { x0, z0, nx, ny, nz, full };
  const idx = (i: number, j: number, k: number) => (j * nz + k) * nx + i;
  const cellOf = (v: number, o: number, n: number) =>
    Math.max(0, Math.min(n - 1, Math.floor((v - o) / CELL)));
  // A cell is full when its middle is within `r` of the box.
  const fill = (b: Box, r: number) => {
    const [i0, i1] = [cellOf(b.min[0] - r, x0, nx), cellOf(b.max[0] + r, x0, nx)];
    const [j0, j1] = [cellOf(b.min[1] - r, FLOOR, ny), cellOf(b.max[1] + r, FLOOR, ny)];
    const [k0, k1] = [cellOf(b.min[2] - r, z0, nz), cellOf(b.max[2] + r, z0, nz)];
    for (let j = j0; j <= j1; j++) {
      for (let k = k0; k <= k1; k++) {
        for (let i = i0; i <= i1; i++) {
          const p: Vec3 = [x0 + (i + 0.5) * CELL, FLOOR + (j + 0.5) * CELL, z0 + (k + 0.5) * CELL];
          if (boxOff(p, b) < r) {
            full[idx(i, j, k)] = 1;
          }
        }
      }
    }
  };
  for (const b of w.def.brushes) {
    if (b.max[1] - b.min[1] < BOUND_H) {
      fill(b, SHIP_R);
    }
  }
  const d = drawn(w.def);
  for (const b of d.bodies) {
    fill(b, SHIP_R);
  }
  for (const [a, b] of d.chains) {
    // The axis in steps of a cell, each a cube grown by CHAIN_R, cut to the sphere.
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / CELL);
    for (let m = 0; m <= n; m++) {
      const q = [0, 1, 2].map(c => a[c] + ((b[c] - a[c]) * m) / n);
      if (q[1] > TOP + CHAIN_R) {
        break;
      }
      fill({ min: q, max: q }, CHAIN_R);
    }
  }
  spaces.set(w, s);
  return s;
};

/** Whether the flight to `at` heading `yaw` on `w` passes through anything of the map (land.ts's toll). */
export const flightHits = (w: World, at: Vec3, yaw: number): boolean => {
  const { x0, z0, nx, ny, nz, full } = spaceOf(w);
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  for (const [ahead, up] of SAMPLES) {
    const i = Math.floor((at[0] + fx * ahead - x0) / CELL);
    const j = Math.floor((at[1] + up - FLOOR) / CELL);
    const k = Math.floor((at[2] + fz * ahead - z0) / CELL);
    if (i >= 0 && i < nx && j >= 0 && j < ny && k >= 0 && k < nz && full[(j * nz + k) * nx + i]) {
      return true;
    }
  }
  return false;
};

/**
 * The first thing the flight to `at` heading `yaw` passes through on `w`, measured exactly (the
 * tests' check of flightHits()), if any.
 */
export const flightHit = (w: World, at: Vec3, yaw: number): string | undefined => {
  const d = drawn(w.def);
  for (const p of flightPath(at, yaw)) {
    for (const k of near(w, p[0], p[2], SHIP_R)) {
      const b = w.def.brushes[k];
      if (b.max[1] - b.min[1] < BOUND_H && boxOff(p, b) < SHIP_R) {
        return `${p} by brush ${b.min} ${b.max}`;
      }
    }
    if (d.bodies.some(b => boxOff(p, b) < SHIP_R)) {
      return `${p} by a body`;
    }
    if (d.chains.some(c => segOff(p, c) < CHAIN_R)) {
      return `${p} by a chain`;
    }
  }
  return undefined;
};

/**
 * land.ts's tries (x, z, yaw) for a drop at `spot`, each with its toll: on Seraphfall those whose
 * flight passes through the map after all the others, TOLL each, the others in their order, weighed
 * as they come (land.ts stops at the first that fails nothing); elsewhere all in their order, none
 * tolled.
 */
export function* flightsFirst(
  w: World,
  spot: Vec3,
  tries: [number, number, number][],
): Generator<[number, number, number, number]> {
  const seraph = isSeraph(w.def);
  const hit: [number, number, number][] = [];
  for (const [x, z, yaw] of tries) {
    if (seraph && flightHits(w, [x, spot[1], z], yaw)) {
      hit.push([x, z, yaw]);
    } else {
      yield [x, z, yaw, 0];
    }
  }
  for (const [x, z, yaw] of hit) {
    yield [x, z, yaw, TOLL];
  }
}

/** Builds `w`'s space for the flights (flightHits()) ahead of the first drop, on Seraphfall alone. */
export const warmFlights = (w: World): void => {
  if (isSeraph(w.def)) {
    spaceOf(w);
  }
};
