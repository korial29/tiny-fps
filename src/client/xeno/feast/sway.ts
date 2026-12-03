// The fists' execution's killer's own small motions, over his blows (pummel.ts): his weight from one
// leg to the other, the knock of each blow back through him, his arms thrown out in the bound, a hand
// that slips on the head it holds and grips again, a fist shaken off after it.
import type { Vec3 } from '../../mesh';
import { EXEC } from '../../../shared/constants/health';
import { PUMMEL } from './constants';
import { drift, ring, swell, tremble } from './flex';
import { along, num } from './helpers';

const [, c0, home, held] = PUMMEL.GUT;
const [, raised, poised, smash] = PUMMEL.SMASH;
const { ON } = PUMMEL.LEAP;

/** After the kill each foot steps back under him, the right one first, catching him: from a tick to another. */
export const STRIDE = [
  [106, 117],
  [smash + 5, 103],
];

/** His hips across from the middle of his feet and ahead, metres: [tick, [across, ahead]]. */
const WEIGHT: [number, number[]][] = [
  [ON, [0, 0]],
  [27, [0.035, -0.03]],
  [c0, [0.04, -0.045]],
  [home, [-0.03, 0.05]],
  [held, [-0.035, 0.04]],
  [52, [0.01, -0.01]],
  [60, [-0.035, 0.025]],
  [raised, [0.03, -0.04]],
  [poised, [0.035, -0.05]],
  [smash, [-0.04, 0.05]],
  [smash + 7, [-0.05, 0.09]],
  [smash + 18, [0.02, 0]],
  [EXEC.TICKS + 30, [0, 0]],
];

/** His weight on tick `e`: the hips across, ahead and down (metres), the trunk's bend, tip and twist (radians). */
export const weighing = (e: number, v: number) => {
  const still = swell(e, held, 52, smash - 8, smash - 1);
  // The hips are under way before the blow.
  const [side, on] = along(WEIGHT, e + 2, (a, b, u) => [num(a[0], b[0], u), num(a[1], b[1], u)]);
  return {
    side: side + 0.012 * still * drift(e, v, 1),
    on,
    dip: 0.025 * ring(e, held + 4, 18) + 0.03 * swell(e, smash, smash + 6, smash + 8, smash + 20),
    bend:
      0.08 * ring(e, ON + 1, 14) -
      0.09 * ring(e, home, 14) -
      0.06 * ring(e, raised - 3, 14) +
      0.04 * still * drift(e, v, 2) +
      0.12 * ring(e, smash, 24),
    tip:
      -0.5 * side +
      0.05 * still * drift(e, v, 3) +
      // Pulled down to the side of the hand that slips.
      0.07 * swell(e, 63, 66, 67, 73),
    twist:
      -0.16 * ring(e, home, 16, 1.5) +
      0.12 * ring(e, raised - 2, 14) -
      0.16 * ring(e, smash, 24, 1.5),
  };
};

/** His head's own nod, radians up: jolted by his landing and by each blow, a breath before the last. */
export const nodding = (e: number, v: number): number =>
  -0.1 * ring(e, ON + 1, 14) -
  0.22 * ring(e, home, 16) -
  0.3 * ring(e, smash, 22) +
  0.1 * swell(e, raised, poised - 1, poised, smash - 3) -
  // His eyes go down with his victim.
  0.15 * swell(e, home + 2, held + 2, smash, smash + 14) +
  0.03 * drift(e, v, 4) * swell(e, held, 52, smash - 8, smash - 1);

/** Where his right and left hands are off their keys on tick `e`: across, ahead and up, metres. */
export const hands = (e: number, v: number): [Vec3, Vec3] => {
  const sum = (list: [number, number, number, number][]): Vec3 =>
    [1, 2, 3].map(i => list.reduce((a, k) => a + k[0] * k[i], 0)) as Vec3;
  const shake = tremble(e, v);
  const late = 1.5 * v;
  return [
    sum([
      // In the air: both arms thrown up off the push, then this one back.
      [swell(e, 2, 7, 8, 14), 0.06, 0.1, 0.16],
      [swell(e, 9, 15, 16, 23), 0.12, -0.22, 0.1],
      // Cocked: drawn back further, as a spring.
      [swell(e, 24, 29, 30, home), 0.02, -0.07, -0.02],
      // In his belly: it digs in and turns, then comes out by the side.
      [swell(e, home, home + 4, held - 3, held), 0.012 * shake, 0.02, 0.012],
      [swell(e, held, held + 4, held + 5, held + 11), 0.1, -0.06, -0.1],
      // Over his shoulder: it goes past, hangs there shaking, and back once more before it falls.
      // Up past his own head, not across his face; and down the same way.
      [swell(e, 58, 65, 67, raised), 0.17, -0.02, 0],
      [swell(e, poised, smash - 3, smash - 2, smash), 0.14, 0.04, 0],
      // The elbow bent.
      [swell(e, raised - 8, raised - 1, poised, smash - 1), 0.05, -0.05, -0.13],
      [ring(e, raised - 1, 12), 0.02, -0.07, -0.02],
      [swell(e, raised, poised, poised + 2, smash - 1), 0.012 * shake, 0.008 * shake, 0.01 * shake],
      [swell(e, poised - 3, poised + 1, poised + 2, smash - 1), 0.03, -0.08, -0.03],
      // After it, shaken off.
      [ring(e, smash + 10, 18, 2.5), 0.09, 0.02, 0.05],
    ]),
    sum([
      [swell(e, 2, 7, 8, 13), -0.08, 0.08, 0.14],
      [swell(e, 8, 14, 16, 25), -0.2, 0.02, -0.08],
      // Flung back as the other one goes in.
      [swell(e, c0 - 1, home + 1, home + 3, held + 8), -0.06, -0.14, -0.12],
      // It slips off the side of the head, and grips again.
      [swell(e, 62 + late, 65 + late, 65.5 + late, 69 + late), -0.06, 0.02, -0.07],
      [ring(e, 69 + late, 74 - 69 - late + 3), 0, 0.012, -0.012],
      // Nothing under it any more.
      [swell(e, smash + 1, smash + 7, smash + 8, smash + 18), -0.12, 0.02, -0.16],
    ]),
  ];
};
