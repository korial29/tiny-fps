// A guard's pose with the halberd in one hand or in two (data/halberd.ts HOLDS): the arms alone, laid on its
// shaft over whatever pose he is in: as the harness poses him, and as he fights (move.ts).
import { inv } from '../body/constants';
import { wield } from '../body/wield';
import { basis, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solve } from '../rig';
import type { Pose } from '../rig';
import { FREE, HOLDS } from './data/halberd';

/** The pose `from` with his hands on the halberd, held as `hold` says, or with it at `moved`. */
export const held =
  (hold: 1 | 2, moved?: { at: Vec3; up: Vec3 }) =>
  (from: Pose): Pose => {
    const { left, right } = HOLDS[hold];
    const { at, up } = moved ?? HOLDS[hold];
    const q: Pose = { ...from, rot: from.rot.slice() };
    const s = solve(q);
    const [r, , f] = basis(from.yaw, 0);
    const floor = Math.min(s.pos[J.FOOT_L][1], s.pos[J.FOOT_R][1]) - 0.06;
    const way = (v: readonly number[]): Vec3 => [
      r[0] * v[0] + f[0] * v[2],
      v[1],
      r[2] * v[0] + f[2] * v[2],
    ];
    const g = unit(way(up));
    const o = way(at);
    const grip: Vec3 = [s.pos[0][0] + o[0], floor + o[1], s.pos[0][2] + o[2]];
    wield(q, s, J.ARM_L, grip, g, way([-0.7, -1, -0.3]));
    if (right !== undefined) {
      const rear = grip.map((v, i) => v + g[i] * (right - left)) as Vec3;
      wield(q, s, J.ARM_R, rear, g, way([0.8, -0.8, -0.5]));
    } else {
      // At his side, off the hip's lames.
      const [out, bend] = FREE;
      const down = mul(axis([0, 1, 0], from.yaw), axis([0, 0, 1], out));
      q.rot[J.ARM_R] = mul(inv(solve(q).rot[J.CLAVICLE_R]), down);
      q.rot[J.FOREARM_R] = axis([1, 0, 0], bend);
      q.rot[J.HAND_R] = [0, 0, 0, 1];
    }
    return q;
  };
/** How closed each hand is on it, the left first. */
export const curlsOf = (hold: 1 | 2): [number, number] => [...HOLDS[hold].curls];
