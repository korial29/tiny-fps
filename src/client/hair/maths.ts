import { clamp } from '../../shared/maths/clamp';
import { ease as smooth, span } from '../shape/ease';

// The kit's clamp(), under the name the hair's pieces take from here.
export { clamp };
/** 0 below a, 1 above b, eased between (the kit's ease() over span()). */
export const ease = (a: number, b: number, v: number) => smooth(span(v, a, b));
/** A curve through [x, y] points, eased between them. */
export const curve = (pts: number[][], x: number) => {
  const k = pts.findIndex(p => p[0] >= x);
  const [a, b] = [pts[Math.max(k - 1, 0)], pts[k < 0 ? pts.length - 1 : k]];
  return a[1] + (b[1] - a[1]) * ease(0, 1, (x - a[0]) / (b[0] - a[0] || 1));
};
