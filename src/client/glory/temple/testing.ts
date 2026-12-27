// The stab played whole for its test and for tuning (glory/testing.ts), and what its test measures.
import { add, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { KIN, eyesOf, outsideOf } from '../testing';
import type { FoeRole, Shot } from '../testing';
import { STEEL } from './data/touch';
import { TEMPLE } from './temple';

export { FOES } from '../testing';
const BOUT = { move: TEMPLE, near: 0.85, hunter: true };
/** In his killer's eyes. */
export const eyes = (role: FoeRole, hits?: number, until?: number) =>
  eyesOf(BOUT, role, hits, until);
/** As the others see it. */
export const outside = (role: FoeRole, hits?: number, until?: number) =>
  outsideOf(BOUT, role, hits, until);

/** Half the width of his skull at the temples, metres. */
export const HALF = { marine: 0.08, hunter: 0.16, xeno: 0.09 } as const;

/** How the blades cross his skull: how far off each temple they pass, and how far past the far one the points are. */
export const crossing = ({ his, blades }: Shot, role: FoeRole) => {
  const [o, q] = [his.pos[J.HEAD], his.rot[J.HEAD]];
  const spot = STEEL!.at[KIN[role]];
  const temple = (s: number) => add(o, turn(q, [s * HALF[role], spot[1], spot[2]])) as Vec3;
  const across = turn(q, [1, 0, 0]);
  const [heel, point] = blades;
  const way = sub(point, heel);
  /** Off a temple, on the plane of it. */
  const off = (s: number) => {
    const t = temple(s);
    const u = dot(sub(t, heel), across) / dot(way, across);
    return Math.hypot(...sub(add(heel, way.map(v => v * u) as Vec3), t));
  };
  return { into: off(-1), out: off(1), past: dot(sub(point, temple(1)), unit(way)) };
};
/** Degrees his face is off the eye. */
export const facing = ({ his, view }: Shot, role: FoeRole) => {
  const [o, q] = [his.pos[J.HEAD], his.rot[J.HEAD]];
  const spot = STEEL!.at[KIN[role]];
  const to = unit(sub(view!.at, add(o, turn(q, [0, spot[1], spot[2]]))));
  return (Math.acos(Math.min(dot(turn(q, [0, 0, -1]), to), 1)) * 180) / Math.PI;
};
