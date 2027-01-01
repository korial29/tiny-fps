// How far the killer leans in on a boss, as the others see it: the keys are fitted on the Jarl, and a boss
// who kneels lower, or stands off, would be out of his arm's reach.
import { clamp } from '../../../shared/maths/clamp';
import { add, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Stage } from '../figure';

/** Share of a straight arm it may reach with, and how far the hips go at most, metres. */
const [STRAIGHT, MOST] = [0.97, 0.34];

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

/** What the hips are moved by on the stage for the limbs sent to `to` by `share` (the last of it leans him, a hand on its way does not) to get there from `pos`. */
export const nearing = (
  pos: readonly Vec3[],
  sent: readonly { limb: number; to: Vec3; share: number }[],
  { yaw }: Stage,
): Vec3 => {
  let by: Vec3 = [0, 0, 0];
  for (const { limb, to, share } of sent) {
    const long = dist(pos[limb], pos[limb + 1]) + dist(pos[limb + 1], pos[limb + 2]);
    const from = add(pos[limb], by);
    const far = dist(from, to);
    by = add(
      by,
      mix(
        [0, 0, 0],
        sub(to, from),
        (share ** 4 * clamp(far - long * STRAIGHT, 0, MOST)) / (far || 1),
      ),
    );
  }
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  // Across, ahead, up: as Figure.hips.
  return [c * by[0] - n * by[2], -n * by[0] - c * by[2], by[1]];
};
