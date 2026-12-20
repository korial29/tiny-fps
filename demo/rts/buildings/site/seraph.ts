// The tactics' rules on Seraphfall (the Seraphfall lot, 2026-12-20, the main session): its buildings stand on
// stone, the seraph's body or Hell's crust of basalt (seraph/hell.ts), never on a chain or a stair
// of iron, and on the crust away from the river of lava along the centre line. The hand-made body
// and the generated lanes have no floor broad enough for the relay and the helipad off the routes'
// legs: A and C stand in Hell, under open sky, B on the body over the river. Pure, no DOM
// (site.seraph.test.ts).
import { ashore, navOf } from '../../../../src/shared/nav';
import { MID, METAL } from '../../../../src/shared/seraph/constants';
import { LEVEL } from '../../../../src/shared/seraph/frame';
import { RIVER } from '../../../../src/shared/seraph/hell';
import { atPoint } from '../../../../src/shared/world';
import type { World } from '../../../../src/shared/world';
import { ZONE_R } from '../../data';
import { openAt } from '../../zone';
import { AIM } from './data';
import { floorAt, level } from './ground';
import type { Keep } from './search';

type Vec3 = [number, number, number];

/**
 * Metres a building's pivot on the crust keeps from the river's bank: past its envelope's reach
 * (the helipad's, 7 m from its pivot) and a squad's spread round its point.
 */
export const BANK = 12;
/**
 * Metres of open sky round a building's pivot on the crust (zone.ts openAt()): nothing of the body
 * over its envelope, nor the chains that hang under the wing, and a way down for the dropship.
 */
export const OPEN_R = 9;

/** The brush whose top is the floor at `h` over (x, z). */
const topAt = (w: World, x: number, z: number, h: number) =>
  atPoint(w, x, z)
    .map(k => w.def.brushes[k])
    .find(
      b =>
        Math.abs(b.max[1] - h) < 1e-6 &&
        b.min[0] <= x &&
        x <= b.max[0] &&
        b.min[2] <= z &&
        z <= b.max[2],
    );

/** Seraphfall's floors a building may stand on: stone, not a chain's iron; on the crust, BANK off the river. */
export const seraphKeep: Keep = (w, x, z, h) => {
  const b = topAt(w, x, z, h);
  if (!b || b.top === METAL) {
    return false;
  }
  return (
    h > LEVEL.crust + 1e-6 || (Math.abs(z - MID) >= RIVER + BANK && openAt(w, x, h, z, OPEN_R))
  );
};

/**
 * A variant whose middle has no room for the generator (its lanes' legs over the back and the
 * sternum): its bare points (points.ts pointsOf()) as the buildings' would stand, A on the crust
 * under open sky AIM of the way from red's base, ZONE_R of level floor round it, where the ship of
 * a drop on the pad (C) sets down (dropship/land.ts); C its mirror; B on the centre line over the
 * river, nearest the bases' x, POINT_SPAN of level stone round it (not a block of the nave's
 * cover). Metres searched from each aim, and the step.
 */
export const [POINT_SPAN, SPOT_FAR, SPOT_STEP] = [2, 30, 0.5];

/** The spots round `aim` (x, z) out to SPOT_FAR, nearest first (x then z on ties). */
const round = ([ax, az]: [number, number], line: boolean): [number, number][] => {
  const n = Math.round(SPOT_FAR / SPOT_STEP);
  const out: [number, number][] = [];
  for (let i = -n; i <= n; i++) {
    for (let j = line ? 0 : -n; j <= (line ? 0 : n); j++) {
      out.push([ax + i * SPOT_STEP, az + j * SPOT_STEP]);
    }
  }
  const d = ([x, z]: [number, number]) => Math.hypot(x - ax, z - az);
  return out.sort((p, q) => d(p) - d(q) || p[0] - q[0] || p[1] - q[1]);
};

/** The first of `spots` on stone `seraphKeep()` holds, `r` of level floor round it, on the nav. */
const firstOn = (w: World, spots: [number, number][], r: number, open: boolean) => {
  const nav = navOf(w);
  for (const [x, z] of spots) {
    const h = floorAt(w, x, z);
    if (!Number.isFinite(h) || !seraphKeep(w, x, z, h) || (open && h > LEVEL.crust + 1e-6)) {
      continue;
    }
    if (!level(w, [[x - r, h, z - r], [x + r, h, z + r]], h) || (open && !openAt(w, x, h, z, r))) {
      continue;
    }
    const on = ashore(nav, w, [x, h, z]);
    if (on && Math.hypot(on[0] - x, on[2] - z) < 0.25 && Math.abs(on[1] - h) < 0.1) {
      return [x, h, z] as Vec3;
    }
  }
  return undefined;
};

/** Seraphfall's bare points (A, B, C), none elsewhere or where one finds no floor. */
export const seraphSpots = (map: string, w: World): Vec3[] | undefined => {
  if (map !== 'seraphfall') {
    return undefined;
  }
  const [red, blue] = w.def.teams.map(t => t.base);
  const length = red[2] + blue[2];
  const a = firstOn(w, round([red[0], red[2] + (blue[2] - red[2]) * AIM], false), ZONE_R, true);
  const b = firstOn(w, round([red[0], length / 2], true), POINT_SPAN, false);
  return a && b ? [a, b, [a[0], a[1], length - a[2]]] : undefined;
};

/** The floors `map`'s buildings may stand on (search.ts siteOf() `keep`): any but on Seraphfall. */
export const keepOf = (map: string): Keep | undefined =>
  map === 'seraphfall' ? seraphKeep : undefined;
