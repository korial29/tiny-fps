// The bow of the xenomorph's upright segment, shared by the ankle's arch (ankle.ts) and the
// metatarsal (foot.ts) so the two stay one line.
import { SHANK_BOW, SHANK_LEN } from './data/foot';

/** How far the segment's middle line sits off its straight line, on the foot joint's y, at its z. */
export const shankBow = (z: number) =>
  -SHANK_BOW * Math.sin(Math.PI * Math.min(Math.max(-z / SHANK_LEN, 0), 1));
