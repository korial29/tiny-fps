// Where a duel starts: two spots of the map in sight of each other, APART metres apart, with room
// for an army's line at each. Drawn from the seed alone.
import { ashore, navOf } from '../../src/shared/nav';
import type { Vec3 } from '../../src/shared/nav';
import { blocked } from '../../src/shared/tactics/cover';
import { EYE_UP } from '../../src/shared/tactics/data';
import { openAt } from '../../src/shared/tactics/zone';
import type { World } from '../../src/shared/world';
import { APART, FIELD, LINES, RING, STEEP, TRIES, UNEVEN } from './data';

/** Each side's fighters' places, squad by squad, and the yaw it faces the other with. */
export interface Side {
  squads: Vec3[][];
  yaw: number;
}

const eye = ([x, y, z]: Vec3): Vec3 => [x, y + EYE_UP, z];

/** An army's places round `at`, its line across the way to the other (`dx`, `dz`), or none without the room. */
const lineUp = (
  w: World,
  at: Vec3,
  [dx, dz]: readonly [number, number],
  line: number,
  sizes: readonly number[],
) => {
  const nav = navOf(w);
  const squads: Vec3[][] = [];
  for (const [n, size] of sizes.entries()) {
    const off = (n - (sizes.length - 1) / 2) * line;
    const squad: Vec3[] = [];
    for (let k = 0; k < size; k++) {
      const a = (2 * Math.PI * k) / size;
      const v: Vec3 = [
        at[0] - dz * off + RING * Math.cos(a),
        at[1],
        at[2] + dx * off + RING * Math.sin(a),
      ];
      const on = ashore(nav, w, v);
      if (
        !on ||
        Math.hypot(on[0] - v[0], on[2] - v[2]) > 0.1 ||
        Math.abs(on[1] - at[1]) > UNEVEN ||
        !openAt(w, on[0], on[1], on[2], 1)
      ) {
        return undefined;
      }
      squad.push(on);
    }
    squads.push(squad);
  }
  return squads;
};

/** The two sides' places on `w`, drawn with `random`, for squads of `sizes` fighters on each; none on a cramped map. */
export const placeOf = (
  w: World,
  random: () => number,
  sizes: readonly [readonly number[], readonly number[]],
): [Side, Side] | undefined => {
  const [a, b] = w.def.teams.map(t => t.base);
  const nav = navOf(w);
  for (let n = 0; n < TRIES * LINES.length; n++) {
    const line = LINES[Math.floor(n / TRIES)];
    const [r, turn, way] = [FIELD * Math.sqrt(random()), random(), random()].map((v, i) =>
      i ? v * 2 * Math.PI : v,
    );
    const [x, z] = [(a[0] + b[0]) / 2 + r * Math.cos(turn), (a[2] + b[2]) / 2 + r * Math.sin(turn)];
    const half = (APART[0] + random() * (APART[1] - APART[0])) / 2;
    const [dx, dz] = [Math.cos(way), Math.sin(way)];
    const ends = [-1, 1].map(s =>
      ashore(nav, w, [x + s * half * dx, (a[1] + b[1]) / 2, z + s * half * dz]),
    );
    const [p, q] = ends;
    if (!p || !q || Math.abs(p[1] - q[1]) > STEEP || blocked(w, eye(p), eye(q))) {
      continue;
    }
    // The second line runs the other way: the two are each other's half turn.
    const [one, two] = [
      lineUp(w, p, [dx, dz], line, sizes[0]),
      lineUp(w, q, [-dx, -dz], line, sizes[1]),
    ];
    if (one && two) {
      return [
        { squads: one, yaw: Math.atan2(-dx, -dz) },
        { squads: two, yaw: Math.atan2(dx, dz) },
      ];
    }
  }
  return undefined;
};
