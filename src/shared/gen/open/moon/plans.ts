// The plan Tranquility's open maps have besides every setting's (../plan.ts), and what the moon makes
// of any plan's openings: craters where a light well was, rilles with wandering banks where a canal
// was. Whole cells still: the parapets, the bots' mesh and the grid read them as any other opening. No
// DOM, no Node API.
import type { Draw } from '../../random';
import { BASE_IN } from '../data';
import { alone, near, rounded, wandering } from '../shores';
import type { Kind, Plan, Ramp, Rect, Shape } from '../types';
import { BANK, LET_IN, MARE, PEAK, ROUND } from './data';

export const PLANS: Partial<Record<Kind, Plan>> = {
  // Flat: a great crater on each half, a second and a small one across from
  // it, and the widest open ground of all between them.
  mare: (d, hw, hl) => {
    const { great, second, least } = MARE;
    const at = (k: { x: readonly [number, number]; z: readonly [number, number] }, s: 1 | -1) =>
      [s * d.int(k.x), d.int(k.z)] as const;
    const round = ([x, z]: readonly [number, number], r: readonly [number, number]): Rect => {
      const [u, v] = [d.int(r), d.int(r)];
      return [x - u, z - v, x + u, z + v];
    };
    return {
      base: [0, hl - BASE_IN],
      voids: [
        round(at(great, -1), great.r),
        round(at(second, 1), second.r),
        round(at(least, 1), least.r),
      ],
      decks: [],
      ramps: [],
      bridges: [],
      avenues: [
        [-7, 24, 7, hl - 34],
        [-hw + 4, 4, -hw + 14, hl - 26],
        [hw - 18, 34, hw - 8, hl - 26],
      ],
      plazas: [[-18, -14, 18, 14]],
      a: [hw - 15, d.int([18, 24])],
    };
  },
};

/** The ramp with its head LET_IN farther. */
const eased = ({ q: [x0, z0, x1, z1], way }: Ramp): Ramp => {
  const [x, z] = way[0] === 'x' ? [LET_IN, 0] : [0, LET_IN];
  return { way, q: way[1] === '+' ? [x0, z0, x1 + x, z1 + z] : [x0 - x, z0 - z, x1, z1] };
};

/** The plan with the moon's openings: round where one stands alone on the ground, wandering where bridges cross it; the outline's own notches as they are; its ramps eased. */
export const carve = (d: Draw, s: Shape): Shape => {
  return {
    ...s,
    ramps: s.ramps.map(eased),
    // A large crater's peak in its middle, over a head: it cuts the long views there.
    stacks: s.voids
      .filter(q => alone(s, q))
      .flatMap(([x0, z0, x1, z1]): Rect[] => {
        const wide = Math.min(x1 - x0, z1 - z0);
        const h = wide >= PEAK.great ? PEAK.half[1] : PEAK.half[0];
        const [x, z] = [Math.round((x0 + x1) / 2), Math.round((z0 + z1) / 2)];
        return wide < PEAK.from ? [] : [[x - h, z - h, x + h, z + h]];
      }),
    voids: s.voids.flatMap(q => {
      const over = s.bridges.filter(b => near(b, q));
      if (over.length) {
        return wandering(d, q, BANK, x =>
          over.some(b => Math.min(Math.abs(b[0] - x), Math.abs(b[2] - x)) <= BANK.calm),
        );
      }
      return alone(s, q) ? rounded(q, ROUND) : [q];
    }),
  };
};
