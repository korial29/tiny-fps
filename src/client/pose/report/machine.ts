// pose-report's and motion-report's word on the Dreadnought (dread/), a machine on joints of its own: its
// ranges (dread/data/joints.ts), its feet where they stand, nothing of it through the floor, and the chains
// and sides whose stiffness is judged.
import { angles } from '../../dread/acts/legs';
import { FOOT } from '../../dread/acts/data';
import type { Machine } from '../../dread/acts/machine';
import { JOINT as J, JOINTS } from '../../dread/data/joints';
import { carried, solveDread } from '../../dread/pose';
import type { Posed } from '../../dread/pose';
import type { Vec3 } from '../../mesh';
import { IDENTITY } from '../../rig';
import type { PlayerState } from '../../../shared/types';
import { outOf } from './limits';
import type { Violation } from './limits';

/** How far a planted foot may move between two frames, and be off the floor, metres; how far a turn may pass its range, degrees. */
export const SOLES = { slides: 0.004, off: 0.02, slack: 0.5 } as const;

export const solved = (g: Machine, p: PlayerState): Posed =>
  solveDread(g.pose, [p.x, p.y, p.z], p.yaw);

/** The points of it that may meet the floor: the joint each rides on, and its place as it stands. */
const LOWEST: readonly (readonly [string, number, Vec3])[] = [
  ['muzzle', J.SPIN, [1.36, 1.78, -1.55]],
  ['gun', J.ELBOW_R, [1.4, 1.37, 0.4]],
  ['pelvis', J.PELVIS, [0, 1.3, 0]],
  ['wrist', J.WRIST, [-1.33, 1.05, -0.2]],
  ['tip A', J.TIP_A, [-1.33, 0.62, -0.93]],
  ['tip B', J.TIP_B, [-1.6, 0.53, -0.5]],
  ['tip C', J.TIP_C, [-1.06, 0.53, -0.5]],
];

/** What is out of range in a frame of it; `was` its feet a frame ago, when they were down. */
export const machined = (
  g: Machine,
  p: PlayerState,
  s: Posed,
  was: (Vec3[] | undefined)[],
): Violation[] => {
  const out: Violation[] = [];
  const put = (v?: Violation) => void (v && out.push(v));
  JOINTS.forEach(({ name, range, hinge }, j) => {
    const q = g.pose.rot[j] ?? IDENTITY;
    if (hinge && range.hinge) {
      const n = Math.hypot(...hinge);
      const along = (q[0] * hinge[0] + q[1] * hinge[1] + q[2] * hinge[2]) / n;
      const by = (2 * Math.atan2(along, q[3]) * 180) / Math.PI;
      put(
        outOf(
          name,
          'hinge',
          by > 180 ? by - 360 : by,
          [range.hinge[0] - SOLES.slack, range.hinge[1] + SOLES.slack],
          'deg',
        ),
      );
      return;
    }
    if (j === J.SPIN) {
      return;
    }
    const at = angles(q);
    (['x', 'y', 'z'] as const).forEach((a, i) => {
      // Its legs walk round under the ring: the pelvis has no bound there.
      const lim =
        a === 'y' && name.startsWith('ankle')
          ? [-3, 3]
          : (range[a] ?? (j === J.PELVIS ? undefined : [0, 0]));
      if (lim) {
        put(outOf(name, a, at[i], [lim[0] - SOLES.slack, lim[1] + SOLES.slack], 'deg'));
      }
    });
  });
  g.walk.feet.forEach((f, i) => {
    const side = i ? 'L' : 'R';
    const ankle = i ? J.ANKLE_L : J.ANKLE_R;
    const x = i ? -0.62 : 0.62;
    const ends = [-FOOT.toe, FOOT.heel].map(z => carried(s, ankle, [x, 0, z - 0.02]));
    const low = Math.min(...ends.map(e => e[1])) - p.y;
    put(outOf(`foot ${side}`, 'sinks', low, [-SOLES.off, Infinity], 'm'));
    if (f.u < 1 || g.raised) {
      was[i] = undefined;
      return;
    }
    put(outOf(`foot ${side}`, 'floats', low, [-1, SOLES.off], 'm'));
    // Its toes or its heel, whichever bears on the floor, stay where they were.
    const old = was[i];
    if (old) {
      const moved = ends.map((e, n) =>
        e[1] - p.y > SOLES.off ? Infinity : Math.hypot(e[0] - old[n][0], e[2] - old[n][2]),
      );
      put(outOf(`foot ${side}`, 'slides', Math.min(...moved), [0, SOLES.slides], 'm'));
    }
    was[i] = ends;
  });
  for (const [name, j, at] of LOWEST) {
    put(outOf(name, 'sinks', carried(s, j, at)[1] - p.y, [-0.05, Infinity], 'm'));
  }
  return out;
};

/** Its joints as motion-report names them, and the parent of each. */
export const NAMED = { names: JOINTS.map(j => j.name), parents: JOINTS.map(j => j.parent) };
/**
 * The chains and the sides judged. Not the legs as chains: a foot flat on the floor shuts the loop, so that an
 * ankle always answers its knee exactly; nor as sides, since both legs then fold as the pelvis goes down.
 * Not the barrels, whose turning is one frequency by design. And one act seen once goes and comes back once:
 * a joint of a machine, with no breath or sway laid over it, is `periodic` only from the third time round.
 */
export const JUDGED = {
  chains: [
    ['pelvis', 'hull', 'head'],
    ['shoulder R', 'elbow R'],
    ['shoulder L', 'elbow L', 'wrist'],
    ['finger A', 'tip A'],
    ['finger A', 'finger B', 'finger C'],
    ['rack R', 'door R'],
    ['rack L', 'door L'],
  ],
  sides: [
    ['shoulder R', 'shoulder L'],
    ['rack R', 'rack L'],
    ['door R', 'door L'],
    ['vent R', 'vent L'],
  ] as [string, string][],
  skip: ['spin'],
  cycles: 3,
};
