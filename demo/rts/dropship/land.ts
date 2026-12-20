// Where a drop's ship sets down: BEHIND metres from the squad's landing spot, its ramp toward the
// spot so that the squad's spread (tactics.ts land(), unchanged) lies at the ramp's foot. It turns
// round the spot from the enemy's way (its nose toward them) until its skids and the ramp's lip all
// find a level floor: a roof's edge or a building does not take it.
import type { Vec3 } from '../../../src/client/mesh';
import { floorAt } from '../../../src/shared/physics/collision';
import type { World } from '../../../src/shared/world';
import {
  BEHIND,
  HULL,
  LEVEL_TO,
  POD_R,
  PODS,
  RAMP_L,
  RAMP_Z,
  SKID_X,
  SKID_Z0,
  SKID_Z1,
} from './data';

/** Model-space points that must stand on the floor: the skids' ends, and the ramp's lip a little lower. */
const FEET: [number, number][] = [
  [-SKID_X, SKID_Z0],
  [SKID_X, SKID_Z0],
  [-SKID_X, SKID_Z1],
  [SKID_X, SKID_Z1],
  [-SKID_X, 0],
  [SKID_X, 0],
];
const LIP: [number, number] = [0, RAMP_Z + RAMP_L * 0.9];
/** Points under the nose, the pods and the wings' roots that nothing may stand up into (a parapet, a box). */
const CLEAR: [number, number][] = [
  [0, HULL[HULL.length - 1][0]],
  ...PODS.flatMap(([x, z]): [number, number][] => [
    [-x, z],
    [x, z],
    [-x - POD_R * 0.8, z],
    [x + POD_R * 0.8, z],
  ]),
];
/** The headings tried, from the enemy's way out to either side by turns. */
const TURNS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8].map(k => (k * Math.PI) / 8);

/** The ship's middle on the ground and its yaw (0 faces -z) for a drop of `team` at `spot`. */
export const shipLanding = (w: World, spot: Vec3, team: number): { at: Vec3; yaw: number } => {
  const [mine, theirs] = [w.def.teams[team].base, w.def.teams[1 - team].base];
  const toward = Math.atan2(-(theirs[0] - mine[0]), -(theirs[2] - mine[2]));
  const reach = spot[1] + 1.5;
  const place = (yaw: number) => {
    // The nose's way (yaw 0 faces -z) and the right.
    const [fx, fz, rx, rz] = [-Math.sin(yaw), -Math.cos(yaw), Math.cos(yaw), -Math.sin(yaw)];
    const [cx, cz] = [spot[0] + fx * BEHIND, spot[2] + fz * BEHIND];
    const floor = ([x, z]: [number, number]) =>
      floorAt(w, cx + rx * x - fx * z, cz + rz * x - fz * z, reach);
    const feet = FEET.map(floor);
    const y = Math.max(...feet);
    const level =
      Number.isFinite(y) &&
      feet.every(f => y - f < LEVEL_TO) &&
      Math.abs(floor(LIP) - y) < 3 * LEVEL_TO &&
      CLEAR.every(p => !(floor(p) > y + LEVEL_TO));
    return { at: [cx, y, cz] as Vec3, yaw, level };
  };
  for (const turn of TURNS) {
    const p = place(toward + turn);
    if (p.level) {
      return { at: p.at, yaw: p.yaw };
    }
  }
  // Nowhere level: on the spot itself, nose to the enemy.
  return { at: [spot[0], spot[1], spot[2]], yaw: toward };
};
