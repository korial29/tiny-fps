// Where the Seraphfall chains lead and what they pass through: shared, so that the tactics'
// dropship (src/shared/tactics/dropship/seraph.ts) keeps clear of them without the wing's meshes;
// the client draws the chains (src/client/seraph/index.ts) from the same numbers.
import { MID } from './constants';
import type { Vec3 } from './constants';
import { FRAME, WING } from './frame';
import { ARM } from './limb';

/** Where the seven chains lead: the Gate, the opening of light the sky draws far over the heart. */
export const GATE: Vec3 = [FRAME.chest, 400, MID];
/** The height a chain is drawn up to, metres: it thins into the haze well before the Gate. */
export const RISE = 120;
export const HOLD: Vec3 = [30.5, 19.5, WING.root + 7.5];

/** The point of a limb's top at z, along its path. */
export const along2 = (path: Vec3[], z: number): Vec3 => {
  const k = Math.max(
    1,
    path.findIndex(p => p[2] >= z),
  );
  const [a, b] = [path[k - 1], path[k]];
  const t = (z - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z];
};

/**
 * Where red's three chains to the Gate take the body: the arm past its wrist and past its elbow,
 * each through the great link round it (a runner goes through the link too), and the shoulder
 * blade, on the rib arch on the tail's side of the arcade (out of the routes' lines of sight).
 * Here since the Seraphfall lot (2026-12-20), with along2(): the tactics' dropship keeps clear of
 * them (src/shared/tactics/dropship/seraph.ts) without the wing's meshes.
 */
export const RINGS: Vec3[] = [167, 138].map(z => {
  const [x, top] = along2(ARM, z);
  return [x, top - 2.5, z];
});
