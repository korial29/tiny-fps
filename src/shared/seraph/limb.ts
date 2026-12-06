// Seraphfall's limbs, red's (docs/SERAPH.md): the two long bones that hold the wing's feathers, the
// arm on the head's side of the lanes and the spar on the tail's. Each is walked along its top, over
// short boxes a few centimetres apart in height: one smooth bone is drawn over them (client/seraph/limb.ts).
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import type { Piece, Vec3 } from './constants';
import { PERCH, WING } from './frame';

/** How far either side of a limb's middle its boxes go. */
export const LIMB_HALF = 0.8;

/** The middle of a limb's top, from the body out: the arm's shoulder, elbow, wrist and hand; the spar's two ends. */
export const ARM: Vec3[] = [
  [63, 15, WING.root - 0.5],
  [75, 13.8, 131],
  [78, 12.8, 160],
  [66.5, 12, WING.tip - 0.5],
];
export const SPAR: Vec3[] = [
  [PERCH.x[0] - 0.8, 9.3, 113],
  [PERCH.x[0] - 0.8, 10.8, 172],
];

/**
 * How the bone drawn over a limb (client/seraph/limb.ts) swells at a point of its path: `joint` is
 * how much at the arm's or the spar's joints, half that at its ends, fading over `reach` metres
 * along it. Its flank stands LIMB_FLANK out from its middle where it does not swell, under its top.
 */
export const SWELL = { arm: 0.2, spar: 0.2, reach: 2.6 };
export const LIMB_FLANK = 1.34;
/**
 * The widest a limb's box gets at a joint: as far out as the bone's top is still flat within SKIN
 * (fit.test.ts); its round swells on past it, under the top.
 */
const LIMB_WIDE = 1.05;
/** How far past each end of the path the end boxes run on: where the bone's closing round is still under SKIN of their top. */
export const LIMB_END = 0.75;

/** The swell `far` metres along from a point of the path, at an end of the limb or not. */
export const swell = (joint: number, far: number, end: boolean) =>
  1 + joint * (end ? 0.5 : 1) * Math.exp(-((far / SWELL.reach) ** 2));

/**
 * A limb's boxes, `cuts` of them from each point to the next: no step of more than 0.6 m sideways
 * nor 0.2 m up. Each is wider where the bone swells, and the first and last run on past the path's
 * ends where the bone does, by `ends`.
 */
const limb = (path: Vec3[], cuts: number[], joint: number, ends: number[]): Piece[] =>
  cuts.flatMap((n, k) => {
    const [a, b] = [path[k], path[k + 1]];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const last = k == cuts.length - 1;
    return Array.from({ length: n }, (_, i): Piece => {
      const at = (d: number, t: number) => a[d] + ((b[d] - a[d]) * t) / n;
      const [x, top] = [at(0, i + 0.5), at(1, i + 0.5)];
      // The widest the bone is over this box: at its end nearer a point of the path.
      const near = i + 0.5 < n / 2 ? i : i + 1;
      const far = (Math.min(near, n - near) / n) * len;
      const end = (near < n / 2 && k == 0) || (near >= n / 2 && last);
      const half = Math.min(LIMB_WIDE, LIMB_HALF + LIMB_FLANK * (swell(joint, far, end) - 1));
      const z0 = at(2, i) - (k == 0 && i == 0 ? ends[0] : 0);
      const z1 = at(2, i + 1) + (last && i == n - 1 ? ends[1] : 0);
      return piece('limb', x - half, top - 1, z0, x + half, top, z1, 'z');
    });
  });

// The arm's hand runs on to the wing tip, over the perch's corner, and no further (seraph.test.ts).
export const ARM_BOXES = limb(ARM, [20, 5, 19], SWELL.arm, [LIMB_END, WING.tip - ARM[3][2]]);
export const SPAR_BOXES = limb(SPAR, [10], SWELL.spar, [LIMB_END, LIMB_END]);

/** No chain holds on a limb: the ninja's would cross the lanes by it. */
export const limbs = (): Brush[] =>
  [...ARM_BOXES, ...SPAR_BOXES].map(p => ({ ...brushOf(p), slick: true }));
