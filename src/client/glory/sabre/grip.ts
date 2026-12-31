// The marine's sabre in the right hand of a killer (types.ts Hilt.lean): how the hand closes round a hilt that points one way,
// its forearm coming from another, and where the blade is then, as gladius/ draws it. Pure, no DOM.
import { BLADE, SEAT } from '../../gladius/data';
import { S as SLANT, C } from '../../katana/constants';
import { frame } from '../../gait/maths';
import { add, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Quat, solve } from '../../rig';
import { along } from '../../shape/vec';

/** From the middle of the fist to the blade's point. */
export const SABRE_TIP = BLADE.base + BLADE.long;
/** How far the blade leans off the thumb's way, in line with a thrust, at a lean of 1: worn.ts leant(). */
const LEAN = Math.atan2(SLANT, C);

/** The hand round a hilt that points along `f`, leant by `lean`, its fingers as near the forearm's line `v` as it lets them. */
export const sabreHand = (f: Vec3, v: Vec3, lean: number): Quat => {
  const n = unit(sub(v, f.map(c => c * dot(v, f)) as Vec3));
  const [s, c] = [Math.sin(LEAN * lean), Math.cos(LEAN * lean)];
  const fingers = f.map((x, i) => s * x + c * n[i]) as Vec3;
  const thumb = f.map((x, i) => c * x - s * n[i]) as Vec3;
  return frame(cross(fingers, thumb), fingers);
};

/** The wrist of the hand `q` whose fist's middle is at `hold`. */
export const sabreWrist = (hold: Vec3, q: Quat): Vec3 =>
  sub(hold, turn(q, [-SEAT.palm, -SEAT.reach, 0]));

/** The blade of a solved body, from its root to its point, leant by `lean`. */
export const sabreEnds = (
  { pos, rot }: Pick<ReturnType<typeof solve>, 'pos' | 'rot'>,
  lean: number,
): [Vec3, Vec3] => {
  const q = rot[J.HAND_R];
  const fist = add(pos[J.HAND_R], turn(q, [-SEAT.palm, -SEAT.reach, 0]));
  const f = turn(q, [0, -Math.sin(LEAN * lean), -Math.cos(LEAN * lean)]);
  return [along(fist, f, BLADE.base), along(fist, f, SABRE_TIP)];
};
