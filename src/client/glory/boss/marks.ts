// A boss as his killer's move meets him (docs/WEAPON.md): his own act moves him, on bones of his own, so a
// move is told four places on him as he was last drawn, in the runner's joints it names: the belly
// (SPINE), the chest (CHEST), the face (HEAD) and the hold on his head (NECK). Pure, no DOM.
import { DREAD_GIRTH } from '../../../shared/boss/dread/data';
import type { PlayerState } from '../../../shared/types';
import { isDictator } from '../../dictator/state';
import { dreadKit } from '../../dread/kit';
import { frame } from '../../gait/maths';
import { kazeKit } from '../../kaze/kit';
import { add } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { IDENTITY, JOINT as J, JOINTS, axis, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Runner } from '../../soldier/types';
import { DICTATOR, JARL } from './places';
import type { Places } from './places';

/** One of the four who are executed in acts of their own, and live through it before their last bar. */
export const isBoss = (p: PlayerState): boolean =>
  !!p.giant || !!p.dread || !!p.kaze || isDictator(p.id);

/** What a move touches of him: as the joints of a foe (steel.ts Foe). */
export interface Marks {
  pos: Vec3[];
  rot: Quat[];
}

const placed = (s: Marks, w: Places): Marks => {
  const pos: Vec3[] = Array.from({ length: JOINTS }, () => s.pos[0]);
  const rot: Quat[] = Array.from({ length: JOINTS }, () => IDENTITY);
  for (const [j, { on, at }] of [
    [J.SPINE, w.belly],
    [J.CHEST, w.chest],
    [J.HEAD, w.face],
    [J.NECK, w.grip],
    [J.ARM_L, w.shoulders[0]],
    [J.ARM_R, w.shoulders[1]],
  ] as const) {
    pos[j] = add(s.pos[on], turn(s.rot[on], at));
    rot[j] = s.rot[on];
  }
  // Its own frame there: x out of him, y along him.
  rot[J.NECK] = mul(rot[J.NECK], frame(w.grip.out, w.grip.along.map(c => -c) as Vec3));
  return { pos, rot };
};

/** The marks of the boss of `r` as he was last drawn; none for anyone else, or before he was. */
export const marksOf = (r: Runner | undefined): Marks | undefined => {
  if (!r) {
    return undefined;
  }
  const { p, s, machine, goddess } = r;
  const at: Vec3 = [p.x, p.y, p.z];
  if (machine) {
    const { solve, places } = dreadKit;
    return solve && places && placed(solve(machine.pose, at, p.yaw), places);
  }
  if (goddess) {
    const { solve, places } = kazeKit;
    return solve && places && placed(solve(goddess.pose, at, p.yaw), places);
  }
  return s && isBoss(p) ? placed(s, r.giant ? JARL : DICTATOR) : undefined;
};

/** The prow hangs back of where the host stops him: he steps in under it by this, metres. */
const IN = 0.2;

/** Where a man's feet would be for his killer to be as far from him as the host stops him from `foe`, a machine's girth nearer. */
export const nearer = (by: PlayerState, foe: PlayerState): Pick<PlayerState, 'x' | 'y' | 'z'> => {
  const [dx, dz] = [by.x - foe.x, by.z - foe.z];
  const u = foe.dread ? (DREAD_GIRTH - IN) / (Math.hypot(dx, dz) || 1) : 0;
  return { x: foe.x + dx * u, y: foe.y, z: foe.z + dz * u };
};

/** Where they would be on a boss on his knees at the feet `o`, his killer's way to him `yaw`: until he is drawn. */
export const standIn = ({ o, yaw }: { o: Vec3; yaw: number }): Marks => {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  const back = axis([0, 1, 0], yaw + Math.PI);
  const pos: Vec3[] = Array.from({ length: JOINTS }, () => o);
  for (const [j, [s, a, u]] of STAND_IN) {
    pos[j] = [o[0] + c * s - n * a, o[1] + u, o[2] - n * s - c * a];
  }
  return { pos, rot: pos.map(() => back) };
};
/** Across, ahead and up from his feet, metres. */
const STAND_IN: readonly (readonly [number, Vec3])[] = [
  [J.SPINE, [0, -0.15, 0.85]],
  [J.CHEST, [0, -0.18, 1.12]],
  [J.HEAD, [0, -0.3, 1.5]],
  [J.NECK, [-0.13, -0.15, 1.55]],
  // He faces his killer: his left is at his killer's right.
  [J.ARM_L, [0.24, -0.16, 1.32]],
  [J.ARM_R, [-0.24, -0.16, 1.32]],
];
