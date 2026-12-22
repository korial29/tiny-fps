// The plan Seraphfall's open maps have besides every setting's (../plan.ts): isles of the
// sanctuary's floor in the lake of lava, joined by wide bridges and nothing else. No DOM, no Node API.
import { BASE_IN } from '../data';
import type { Kind, Plan, Rect } from '../types';
import { ISLES } from './data';

export const PLANS: Partial<Record<Kind, Plan>> = {
  // Flat: a great isle in the middle between two long ones, each side's shore over a river of lava:
  // three bridges to a shore, one between the great isle and each of the others.
  isles: (d, hw, hl) => {
    const c = d.int(ISLES.isle);
    const e = c + d.int(ISLES.chasm);
    const z0 = d.int(ISLES.bank);
    const z1 = z0 + d.int(ISLES.river);
    const m = d.int(ISLES.middle);
    const s = d.int([-6, 6]);
    const [b0, b1] = [d.int(ISLES.side), d.int(ISLES.side)];
    const [l, r] = [-hw + d.int([8, 14]), hw - d.int([8, 14])];
    const x = ISLES.across;
    return {
      base: [0, hl - BASE_IN],
      voids: [
        [-hw, z0, l, z1],
        [l + b0, z0, s - m, z1],
        [s + m, z0, r - b1, z1],
        [r, z0, hw, z1],
        [-e, x, -c, z0],
        [c, x, e, z0],
      ],
      // Stacks of basalt out of the lava: over a river's open length the eye ran the whole map.
      stacks: [
        [-hw + 1, z0 + 2, l - 2, z1 - 2],
        [r + 2, z0 + 2, hw - 1, z1 - 2],
        [-e + 2, x + 4, -c - 2, z0 - 5],
        [c + 2, x + 4, e - 2, z0 - 5],
        ...[(l + b0 + s - m) / 2, (r - b1 + s + m) / 2]
          .map(Math.round)
          .map((v): Rect => [v - 5, z0 + 2, v + 5, z1 - 2]),
      ],
      decks: [],
      ramps: [],
      bridges: [
        [l, z0, l + b0, z1],
        [s - m, z0, s + m, z1],
        [r - b1, z0, r, z1],
        [-e, 0, -c, x],
        [c, 0, e, x],
      ],
      avenues: [
        [s - 7, z1, s + 7, hl - 34],
        [l + 1, z1, l + b0 - 1, hl - 30],
        [r - b1 + 1, z1, r - 1, hl - 30],
        [s - 7, 24, s + 7, z0],
      ],
      plazas: [[-c + 4, -18, c - 4, 18]],
      a: [-hw + 15, d.int([0, 8])],
    };
  },
};
