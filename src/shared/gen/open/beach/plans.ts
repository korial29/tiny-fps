// The plan Landfall's open maps have besides every setting's (../plan.ts), and what the island makes of
// any plan's openings: cenotes where a light well was, rivers with wandering banks where a canal was,
// bays where the map's side was notched. Whole cells still: the walls, the bots' mesh and the grid read
// them as any other opening. No DOM, no Node API.
import type { Draw } from '../../random';
import { BASE_IN } from '../data';
import { alone, near, rounded, wandering } from '../shores';
import type { Kind, Plan, Rect, Shape } from '../types';
import { BANK, BAYS, ISLET, ROUND } from './data';

export const PLANS: Partial<Record<Kind, Plan>> = {
  // Flat: a great bay bites into each half from opposite sides, so the dry land runs in an S from flag
  // to flag, two cenotes on its broad side.
  bays: (d, hw, hl) => {
    const [reach, from, long] = [d.int(BAYS.reach), d.int(BAYS.from), d.int(BAYS.long)];
    const round = ({ x, z, r }: (typeof BAYS)['near' | 'far']): Rect => {
      const [u, v, a, b] = [d.int(x), d.int(z), d.int(r), d.int(r)];
      return [u - a, v - b, u + a, v + b];
    };
    return {
      base: [0, hl - BASE_IN],
      voids: [[-hw, from, -hw + reach, from + long], round(BAYS.near), round(BAYS.far)],
      decks: [],
      ramps: [],
      bridges: [],
      avenues: [
        [-hw + reach + 3, 22, -hw + reach + 13, hl - 30],
        [hw - 18, 34, hw - 8, hl - 26],
      ],
      plazas: [[-20, -15, 20, 15]],
      a: [hw - 15, d.int([16, 22])],
    };
  },
};

/** Whether `q` is let in from the map's left or right side, clear of its corners. */
const bay = (s: Shape, [x0, z0, x1, z1]: Rect) =>
  (x0 <= -s.hw || x1 >= s.hw) && z0 > -s.hl && z1 < s.hl;

/** A bay: half of a rounded opening twice as wide. */
const inlet = (s: Shape, [x0, z0, x1, z1]: Rect): Rect[] => {
  const w = x1 - x0;
  const left = x0 <= -s.hw;
  return rounded(left ? [x0 - w, z0, x1, z1] : [x0, z0, x1 + w, z1], ROUND).map(
    ([a, b, c, e]): Rect => (left ? [x0, b, c, e] : [a, b, x1, e]),
  );
};

/** The plan with the island's openings. */
export const carve = (d: Draw, s: Shape): Shape => {
  const over = (q: Rect) => s.bridges.filter(b => near(b, q));
  return {
    ...s,
    // An islet in a wide water's middle, over a head: it cuts the long views there.
    stacks: s.voids
      .filter(q => alone(s, q) || (bay(s, q) && !over(q).length))
      .flatMap(([x0, z0, x1, z1]): Rect[] => {
        const wide = Math.min(x1 - x0, z1 - z0);
        const h = wide >= ISLET.great ? ISLET.half[1] : ISLET.half[0];
        const [x, z] = [Math.round((x0 + x1) / 2), Math.round((z0 + z1) / 2)];
        return wide < ISLET.from ? [] : [[x - h, z - h, x + h, z + h]];
      }),
    voids: s.voids.flatMap(q => {
      const bridges = over(q);
      if (bridges.length) {
        return wandering(d, q, BANK, x =>
          bridges.some(b => Math.min(Math.abs(b[0] - x), Math.abs(b[2] - x)) <= BANK.calm),
        );
      }
      return alone(s, q) ? rounded(q, ROUND) : bay(s, q) ? inlet(s, q) : [q];
    }),
  };
};
