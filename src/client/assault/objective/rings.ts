// The ring on the ground round the landing's summit once at stake (Point.ringed): the zone the host counts
// (HoldZone.r), laid on the floor under it, in the colour of who holds it. Each is built once for a
// point and a colour, then copied with its pulse, as the control mode's (flag/flag.ts zoneRing()).
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { HOLD } from '../../../shared/zone/data';
import { CONTESTED, pulse, tri } from '../../flag/flag';
import type { Vec3 } from '../../mesh';
import { quadTris } from '../../render/prims/quad';
import type { Out } from '../../verts';
import { FLOOR, RING } from './data';
import type { Point } from '.';

/** The ring's quads on the floor, in `rgb`; none where there is no floor near the zone's height. */
export const layRing = (
  floor: (x: number, z: number) => number | undefined,
  [x, , z]: Vec3,
  r: number,
  rgb: number[],
): number[] => {
  const out: number[] = [];
  const rows = Array.from({ length: RING.sides + 1 }, (_, i) => {
    const a = (i * 2 * Math.PI) / RING.sides;
    return [r - RING.wide, r].map((d): Vec3 | undefined => {
      const [px, pz] = [x + d * Math.cos(a), z + d * Math.sin(a)];
      const y = floor(px, pz);
      return y === undefined ? undefined : [px, y + RING.up, pz];
    });
  });
  for (let i = 0; i < RING.sides; i++) {
    const [[a, b], [d, c]] = [rows[i], rows[i + 1]];
    if (a && b && c && d) {
      quadTris([a, d, c, b], (p, q, s) => tri(out, p, q, s, rgb));
    }
  }
  return out;
};

/** The rings built, by point and colour: the summit's, in three colours. */
const built = new Map<string, Float64Array>();
const KEPT = 3;

/** The rings of `points` into `out`, `t` the clock in seconds; `team` gives a team's colour. */
export const pointRings = (
  out: Out,
  world: World,
  points: readonly Point[],
  team: (t: number) => number[],
  t: number,
) => {
  for (const { zone, holder, ringed } of points) {
    if (!ringed) {
      continue;
    }
    const key = `${holder},${zone.at.join()},${zone.r}`;
    let v = built.get(key);
    if (!v) {
      const top = zone.at[1] + FLOOR.over;
      const deep = FLOOR.over + FLOOR.under;
      const floor = (x: number, z: number) => {
        const d = ray(world, [x, top, z], [0, -1, 0], deep);
        // None in a wall either: the ray sets out inside it.
        return d > 0 && d < deep ? top - d : undefined;
      };
      const rgb = holder === HOLD.CONTESTED ? CONTESTED : team(holder);
      v = Float64Array.from(layRing(floor, zone.at, zone.r, rgb));
      if (built.size >= KEPT) {
        built.clear();
      }
      built.set(key, v);
    }
    pulse(out, v, t, holder === HOLD.CONTESTED);
  }
};
