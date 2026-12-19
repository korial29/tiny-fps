// The Dictator's throne (phase 1, THRONE in data.ts): round the feet's point of the runner seated on
// it, in his frame (-z ahead). A dark lacquered plinth under a crimson cushion, a tall back with a
// crimson panel in a gilt frame, gilt armrests ending in balls, and his sun on the back's top,
// behind his head as a halo. Rounded boxes (bunker/round.ts): no square edge.
import { GILT, WEAVE, place, solid } from '../mesh';
import type { Vec3 } from '../mesh';
import { rounded } from '../bunker/round';
import { COLOR, THRONE } from './data';
import { sun } from './regalia';

const LACQUER = [0.05, 0.022, 0.022];

/** The throne at a level of detail, made round its feet's point. */
export const throne = (lod: number): number[] => {
  const o: number[] = [];
  const T = THRONE;
  const [w, f, b, s, fr] = [T.w, T.front, T.back, T.seat, T.frame];
  // The plinth, its gilt foot, and the cushion on it.
  rounded(o, [-w, 0, f], [w, s - 0.07, b], LACQUER);
  rounded(o, [-w - 0.02, 0, f - 0.02], [w + 0.02, 0.06, b + 0.02], COLOR.gold, GILT);
  rounded(o, [-w + 0.05, s - 0.09, f + 0.01], [w - 0.05, s, b - 0.01], COLOR.crimson, WEAVE);
  // The back: its lacquered body, the crimson panel on its front, the gilt frame round the panel.
  const [z0, z1] = [b - 0.02, b + T.deep];
  rounded(o, [-w, s - 0.1, z0], [w, T.top, z1], LACQUER);
  rounded(o, [-w + fr, s, z0 - 0.025], [w - fr, T.top - fr, z0 + 0.01], COLOR.crimson, WEAVE);
  for (const x of [-1, 1]) {
    rounded(
      o,
      [x * w - fr, s - 0.05, z0 - 0.035],
      [x * w + fr, T.top, z0 + 0.03],
      COLOR.gold,
      GILT,
    );
  }
  rounded(o, [-w, T.top - fr, z0 - 0.035], [w, T.top + 0.01, z0 + 0.03], COLOR.gold, GILT);
  rounded(o, [-w, s - 0.01, z0 - 0.035], [w, s + 0.025, z0 + 0.03], COLOR.gold, GILT);
  // The armrests on their posts, a gilt ball at each front.
  const [ax0, ax1, ay, az] = T.arm;
  for (const x of [-1, 1]) {
    const [lo, hi] = [x * ax0, x * ax1].sort((p, q) => p - q);
    rounded(o, [lo, ay - 0.05, az], [hi, ay, z0], LACQUER);
    rounded(o, [lo - 0.004, ay - 0.012, az], [hi + 0.004, ay + 0.004, z0], COLOR.gold, GILT);
    rounded(o, [lo + 0.02, s - 0.08, az + 0.02], [hi - 0.02, ay - 0.04, az + 0.08], LACQUER);
    const ball: Vec3 = [(x * (ax0 + ax1)) / 2, ay - 0.01, az - 0.01];
    const at = o.length;
    place(
      o,
      solid(Math.min(lod, 2), 0, [0.042]),
      ball,
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [0, 0, 0],
      1,
      COLOR.gold,
    );
    for (let i = at + 8; i < o.length; i += 10) {
      o[i] = GILT;
    }
  }
  // His sun over the back's top, a halo behind his head.
  const [sy, sr, sR, sn] = T.sun;
  sun(o, [0, sy, z0 - 0.01], sr, sR, sn, lod);
  return o;
};
