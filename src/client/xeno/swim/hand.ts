// The xenomorph's own hands as it swims (swim.ts), in the view's frame as body/pose.ts places them.
// No DOM.
import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import type { Swim } from './swim';

/**
 * Where the right hand is (right, up, forward from the eye, metres; mirrored for the left with
 * `sd` -1) as the xenomorph swims: pinned back along its flank, under the view, swayed a little by
 * the wave; treading water, sculling forward and out in turn at the bottom of the view.
 */
export const swimHand = ({ wave, share }: Pick<Swim, 'wave' | 'share'>, sd: number): Vec3 => {
  const u = TAU * (wave.ph + (sd > 0 ? 0.5 : 0));
  const sway = 0.03 * wave.amp * Math.sin(TAU * wave.ph - 1.1);
  const pinned: Vec3 = [0.3 + sd * sway, -0.54, 0.2 + 0.02 * Math.sin(u)];
  const scull: Vec3 = [
    0.3 + 0.07 * Math.sin(u),
    -0.42 + 0.05 * Math.cos(u),
    0.36 + 0.08 * Math.sin(u + TAU / 4),
  ];
  return [0, 1, 2].map(i => scull[i] + (pinned[i] - scull[i]) * share) as Vec3;
};
