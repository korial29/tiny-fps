// The plan Tranquility's open maps have besides every setting's (../plan.ts), and what the moon makes
// of any plan's openings: craters where a light well was, rilles with wandering banks where a canal
// was. Whole cells still: the parapets, the bots' mesh and the grid read them as any other opening. No
// DOM, no Node API.
import type { Draw } from '../../random';
import { BASE_IN } from '../data';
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

/** The rectangle as rows of a rounded one. */
const crater = ([x0, z0, x1, z1]: Rect): Rect[] => {
  const [w, l] = [x1 - x0, z1 - z0];
  const out: Rect[] = [];
  for (let z = z0; z < z1; z += ROUND.row) {
    const end = Math.min(z1, z + ROUND.row);
    const t = Math.abs(((z + end) / 2 - z0) / (l / 2) - 1);
    const half = (w / 2) * (1 - t ** ROUND.power) ** (1 / ROUND.power);
    const cut = Math.round(w / 2 - Math.max(half, ROUND.least));
    const last = out.at(-1);
    if (last && last[0] === x0 + cut) {
      last[3] = end;
    } else {
      out.push([x0 + cut, z, x1 - cut, end]);
    }
  }
  return out;
};

/** The canal's stretch with its banks in and out by a metre or two, straight at each end that `calm` says is a bridge's. */
const rille = (d: Draw, [x0, z0, x1, z1]: Rect, calm: (x: number) => boolean): Rect[] => {
  const out: Rect[] = [];
  const n = Math.max(1, Math.floor((x1 - x0) / BANK.run));
  let [a, b] = [0, 0];
  for (let i = 0; i < n; i++) {
    const [x, end] = [i, i + 1].map(k => x0 + Math.round(((x1 - x0) * k) / n));
    const still = calm(x) || calm(end);
    const step = (v: number) =>
      still ? 0 : Math.max(0, Math.min(BANK.most, v + d.int([-1, 1]) + (v ? 0 : 1)));
    [a, b] = [step(a), step(b)];
    out.push([x, z0 + a, end, z1 - b]);
  }
  return out;
};

/** The ramp with its head LET_IN farther. */
const eased = ({ q: [x0, z0, x1, z1], way }: Ramp): Ramp => {
  const [x, z] = way[0] === 'x' ? [LET_IN, 0] : [0, LET_IN];
  return { way, q: way[1] === '+' ? [x0, z0, x1 + x, z1 + z] : [x0 - x, z0 - z, x1, z1] };
};

/** The plan with the moon's openings: round where one stands alone on the ground, wandering where bridges cross it; the outline's own notches as they are; its ramps eased. */
export const carve = (d: Draw, s: Shape): Shape => {
  const near = ([x0, z0, x1, z1]: Rect, q: Rect) =>
    x0 <= q[2] && x1 >= q[0] && z0 <= q[3] && z1 >= q[1];
  const inside = (q: Rect) => q[0] > -s.hw && q[2] < s.hw && q[1] > -s.hl && q[3] < s.hl;
  const alone = (q: Rect) => inside(q) && !s.bridges.some(b => near(b, q));
  return {
    ...s,
    ramps: s.ramps.map(eased),
    // A large crater's peak in its middle, over a head: it cuts the long views there.
    stacks: s.voids.filter(alone).flatMap(([x0, z0, x1, z1]): Rect[] => {
      const wide = Math.min(x1 - x0, z1 - z0);
      const h = wide >= PEAK.great ? PEAK.half[1] : PEAK.half[0];
      const [x, z] = [Math.round((x0 + x1) / 2), Math.round((z0 + z1) / 2)];
      return wide < PEAK.from ? [] : [[x - h, z - h, x + h, z + h]];
    }),
    voids: s.voids.flatMap(q => {
      const over = s.bridges.filter(b => near(b, q));
      if (over.length) {
        return rille(d, q, x =>
          over.some(b => Math.min(Math.abs(b[0] - x), Math.abs(b[2] - x)) <= BANK.calm),
        );
      }
      return alone(q) ? crater(q) : [q];
    }),
  };
};
