// The plans of the open maps: each draws where the lanes run, what is raised and where the floor
// opens on the street, for one side; the half turn about the middle gives the other's. Metres from
// the middle, red's end at +z. No setting's own. No DOM, no Node API.
import type { Draw } from '../random';
import { BASE_IN, HALF_L, HALF_W, POOL_OUT, RAMP_L } from './data';
import type { Kind, Plan, Rect, Shape } from './types';

/** A deck against the left edge, a ramp up to it from each end, the lane beside it. */
const terrace = (d: Draw, hw: number, z0: number, z1: number, wide: number) => {
  const x1 = -hw + wide;
  // As wide as a narrow deck, else with room for a way between it and the map's edge.
  const r = wide < 23 ? wide : d.int([14, 15]);
  return {
    decks: [[-hw, z0, x1, z1]] as Rect[],
    ramps: [
      { q: [x1 - r, z1, x1, z1 + RAMP_L] as Rect, way: 'z-' as const },
      { q: [x1 - r, z0 - RAMP_L, x1, z0] as Rect, way: 'z+' as const },
    ],
  };
};

/** Every setting's plans. */
const PLANS: Partial<Record<Kind, Plan>> = {
  // Three avenues between two rows of light wells, a terrace along each side's left one.
  boulevards: (d, hw, hl) => {
    const [x0, x1] = [d.int([20, 23]), d.int([34, 36])];
    const [a, b] = [d.int([12, 16]), d.int([34, 38])];
    const c = b + d.int([16, 20]);
    const z0 = d.int([37, 41]);
    return {
      base: [0, hl - BASE_IN],
      voids: [
        [-x1, a, -x0, b],
        [x0, a + 2, x1, b],
        [-x1, c, -x0, c + d.int([12, 15])],
        [x0, c, x1, c + d.int([12, 15])],
      ],
      ...terrace(d, hw, z0, z0 + 28, hw - x1 - 13),
      bridges: [],
      avenues: [
        [-7, 24, 7, hl - 34],
        [-x1 - 12, 0, -x1 - 2, hl - 30],
        [x1 + 2, 0, x1 + 12, hl - 30],
        [-x1 - 2, b + 2, x1 + 2, c - 2],
      ],
      plazas: [[-19, -20, 19, 20]],
      a: [-hw + 14, d.int([2, 8])],
    };
  },
  // A raised plaza in the middle, a ramp up each of its sides, the ring avenue round it.
  crown: (d, hw, hl) => {
    const [px, pz] = [d.int([26, 29]), d.int([19, 22])];
    const [r, s] = [d.int([14, 18]), d.int([-6, 2])];
    const [x0, x1] = [d.int([19, 22]), d.int([40, 44])];
    const z0 = pz + RAMP_L + d.int([5, 8]);
    return {
      base: [0, hl - BASE_IN],
      voids: [
        [-x1, z0, -x0, z0 + d.int([14, 17])],
        [x0, z0, x1, z0 + d.int([14, 17])],
      ],
      decks: [[-px, -pz, px, pz]],
      ramps: [
        { q: [s, pz, s + r, pz + RAMP_L], way: 'z-' },
        { q: [-px - RAMP_L, -8, -px, 8], way: 'x+' },
      ],
      bridges: [],
      avenues: [
        [-7, z0 + 8, 7, hl - 34],
        [-x1 - 12, z0 - 2, -x1 - 2, hl - 30],
        [x1 + 2, z0 - 2, x1 + 12, hl - 30],
        [-x1 - 2, z0 + 19, x1 + 2, z0 + 29],
      ],
      plazas: [[-hw + 2, pz + 3, hw - 2, z0 - 3]],
      a: [-hw + 14, d.int([27, 31])],
    };
  },
  // The flags at opposite corners, a long terrace down each side's other flank.
  diagonal: (d, hw, hl) => {
    const bx = d.int([22, 30]);
    const z0 = d.int([14, 18]);
    const [x, z] = [d.int([-20, -16]), d.int([24, 28])];
    return {
      base: [bx, hl - BASE_IN],
      voids: [
        [x, z, x + d.int([18, 22]), z + d.int([18, 22])],
        [-hw, hl - d.int([20, 26]), -hw + d.int([22, 30]), hl],
      ],
      ...terrace(d, hw, z0, z0 + d.int([32, 36]), d.int([28, 32])),
      bridges: [],
      avenues: [
        [bx - 14, 50, bx, hl - 34],
        [x - 14, -4, x - 3, hl - 40],
        [x - 3, 50, bx - 14, 60],
      ],
      plazas: [[-22, -16, 22, 16]],
      a: [hw - 14, d.int([18, 24])],
    };
  },
  // Flat: a canal across each side, wide bridges over it, an island between the two.
  canals: (d, hw, hl) => {
    const [z0, deep] = [d.int([27, 31]), d.int([11, 13])];
    const z1 = z0 + deep;
    const mid = d.int([9, 12]);
    const s = d.int([-8, 8]);
    const [b0, b1] = [d.int([15, 17]), d.int([15, 17])];
    const [l, r] = [-hw + d.int([10, 14]), hw - d.int([10, 14])];
    return {
      base: [0, hl - BASE_IN],
      voids: [
        [-hw, z0, l, z1],
        [l + b0, z0, s - mid, z1],
        [s + mid, z0, r - b1, z1],
        [r, z0, hw, z1],
      ],
      decks: [],
      ramps: [],
      bridges: [
        [l, z0, l + b0, z1],
        [s - mid, z0, s + mid, z1],
        [r - b1, z0, r, z1],
      ],
      avenues: [
        [s - 7, z1, s + 7, hl - 34],
        [l + 1, z1, l + b0 - 1, hl - 30],
        [r - b1 + 1, z1, r - 1, hl - 30],
      ],
      plazas: [[-hw + 30, -20, hw - 30, 20]],
      a: [-hw + 15, d.int([2, 12])],
    };
  },
  // Flat: courts opened in the roof in staggered rows, the widest spaces of all between them.
  courts: (d, hw, hl) => {
    const x = d.int([26, 30]);
    const [w, l] = [d.int([14, 18]), d.int([16, 20])];
    const z = d.int([36, 40]);
    const e = d.int([12, 16]);
    return {
      base: [0, hl - BASE_IN],
      voids: [
        [-x - w, z, -x, z + l],
        [x - 4, z - 8, x - 4 + w, z - 8 + l],
        [hw - e, 4, hw, 4 + d.int([22, 28])],
        [-9, z - 6, 9, z + 8],
      ],
      decks: [],
      ramps: [],
      bridges: [],
      avenues: [
        [-x + 2, 24, -11, hl - 34],
        [11, 24, x - 6, hl - 34],
        [-hw + 2, z + l + 2, hw - 2, z + l + 12],
      ],
      plazas: [[-24, -22, 24, 22]],
      a: [-hw + 15, d.int([10, 18])],
    };
  },
};

export const KINDS = Object.keys(PLANS) as Kind[];

/** The plans a setting draws from: every setting's, then its `own`. */
export const kindsOf = (own: Partial<Record<Kind, Plan>> = {}): Kind[] => [
  ...KINDS,
  ...(Object.keys(own) as Kind[]),
];

const flipX = ([x0, z0, x1, z1]: Rect): Rect => [-x1, z0, -x0, z1];

/** The plan drawn, of `kind` when asked, a setting's `own` plans among them: the corners behind the flag cut too, turned left for right one time in two. */
export const planOf = (
  d: Draw,
  own: Partial<Record<Kind, Plan>> = {},
  kind: Kind = d.pick(kindsOf(own)),
): Shape => {
  const [hw, hl] = [d.int(HALF_W), d.int(HALF_L)];
  const p = (own[kind] ?? PLANS[kind])!(d, hw, hl);
  const corner = (s: 1 | -1): Rect[] => {
    const [w, l] = [d.int([10, 22]), d.int([10, 20])];
    const room = hw - s * p.base[0] - POOL_OUT;
    const x = Math.min(w, room);
    return x < 6 ? [] : [s > 0 ? [hw - x, hl - l, hw, hl] : [-hw, hl - l, -hw + x, hl]];
  };
  const s: Shape = {
    ...p,
    kind,
    hw,
    hl,
    voids: [...p.voids, ...corner(1), ...corner(-1)],
    plazas: [...p.plazas, [p.base[0] - 15, p.base[1] - 11, p.base[0] + 15, p.base[1] + 17]],
  };
  if (d.chance(0.5)) {
    return s;
  }
  const f = (l: Rect[]) => l.map(flipX);
  return {
    ...s,
    base: [-s.base[0], s.base[1]],
    voids: f(s.voids),
    ...(s.stacks && { stacks: f(s.stacks) }),
    decks: f(s.decks),
    ramps: s.ramps.map(r => ({
      q: flipX(r.q),
      way: r.way === 'x+' ? 'x-' : r.way === 'x-' ? 'x+' : r.way,
    })),
    bridges: f(s.bridges),
    avenues: f(s.avenues),
    plazas: f(s.plazas),
    a: [-s.a[0], s.a[1]],
  };
};
