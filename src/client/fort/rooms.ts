// The fort's rooms, drawn only: their floors over the yard's ground, their ceilings, joists and all, in the
// lamps' glow (a lamp's cone goes down, and the night's sky light is next to none up there), and what hangs on
// their walls: maps, boards, shelves, pipes.
import { BARRACKS, HQ, LOFT, MESS, RADIO, SHED, SHELTER } from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { frame, laid, lampBox, slab } from '../yard/kit';
import { chance } from './stuff';
import type { Stuff } from './stuff';

/** A room between its walls, its ceiling, and its floor's texture when it stands on the yard's ground. */
export interface Room {
  x: [number, number];
  z: [number, number];
  ceil: number;
  floor?: 'wood' | 'tile';
}

const inner = (
  { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number },
  t: number,
): Pick<Room, 'x' | 'z'> => ({ x: [x0 + t, x1 - t], z: [z0 + t, z1 - t] });

const ROOMS: Room[] = [
  { ...inner(BARRACKS, 0.4), ceil: BARRACKS.ceil, floor: 'wood' },
  { ...inner(RADIO, 0.4), ceil: RADIO.ceil, floor: 'tile' },
  { ...inner(MESS, 0.4), ceil: MESS.ceil, floor: 'tile' },
  { ...inner(HQ, 0.5), ceil: HQ.ceil, floor: 'tile' },
  { ...inner(HQ, 0.5), ceil: HQ.ceil2 },
  { ...inner(LOFT, 0.4), ceil: LOFT.ceil },
  { ...inner(SHELTER, SHELTER.thick), ceil: SHELTER.ceil, floor: 'tile' },
  // The motor pool's roof, open on its sides.
  { ...inner(SHED, 0.35), ceil: SHED.under },
];
/** The stair's well: no ceiling over its foot, seen from above and from below. */
const WELL = { x: HQ.stair.x, z0: HQ.stair.z - HQ.stair.n * HQ.stair.tread, z1: HQ.stair.z };

/** A ceiling's glow by its lamps, its joists', unlit: a warm dusk, never a lamp's own. */
const CEILING: Vec3 = [0.085, 0.062, 0.04];
const JOIST: Vec3 = [0.045, 0.034, 0.024];

const floors = (s: Stuff, { x: [x0, x1], z: [z0, z1], floor }: Room) => {
  if (floor) {
    const k = floor === 'wood' ? s.of('room', 0.9) : s.of('bunker', 0.8, TEX.TILE);
    // In strips, one light then one a little less, so that no tile's run shows over the room.
    const n = Math.round((z1 - z0) / 1.5);
    for (let i = 0; i < n; i++) {
      const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      laid(
        { ...k, w: k.w - 0.12 * chance(x0, i) },
        [
          [x0, a],
          [x1, a],
          [x1, b],
          [x0, b],
        ],
        0.02,
      );
    }
  }
};

const ceilings = (
  out: number[],
  { x: [x0, x1], z: [z0, z1], ceil }: Room,
  { ceiling, joist, every, deep } = { ceiling: CEILING, joist: JOIST, every: 1.6, deep: 0.14 },
) => {
  /** A panel, cut round the stair's well. */
  const panel = (a0: number, a1: number, b0: number, b1: number, y: number, t: number, c: Vec3) => {
    if (a1 - a0 > 0.01 && b1 - b0 > 0.01) {
      lampBox(out, [a0, y - t, b0], [a1, y - 0.004, b1], c);
    }
  };
  const holed = ceil === HQ.ceil && x1 > WELL.x;
  if (holed) {
    panel(x0, WELL.x, z0, z1, ceil, 0.012, ceiling);
    panel(WELL.x, x1, z0, WELL.z0, ceil, 0.012, ceiling);
    panel(WELL.x, x1, WELL.z1, z1, ceil, 0.012, ceiling);
  } else {
    panel(x0, x1, z0, z1, ceil, 0.012, ceiling);
  }
  const n = Math.round((z1 - z0) / every);
  for (let i = 1; i < n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    const end = holed && z > WELL.z0 - 0.1 && z < WELL.z1 + 0.1 ? WELL.x : x1;
    panel(x0, end, z - 0.07, z + 0.07, ceil, deep, joist);
  }
};

/** What hangs on a wall: a map, a board of notes, a shelf; at the wall's face, its back to it. */
export type Hanging = 'map' | 'notes' | 'shelf';
type Hung = [kind: Hanging, at: Vec3, yaw: number, width: number];
const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
const HUNG: Hung[] = [
  // The officer's office, the room before it.
  ['map', [11.6, 5.2, -30.5], S, 2.2],
  ['shelf', [16.8, 5.2, -30.5], S, 2],
  ['notes', [9.5, 5.3, -23.6], E, 1.4],
  ['shelf', [18, 5.2, -21.85], S, 2],
  ['notes', [28.5, 5.2, -16], W, 2],
  ['map', [25, 5.3, -21.85], S, 2],
  // The map room, the hall.
  ['map', [15, 1.8, -30.5], S, 3.4],
  ['notes', [19.85, 1.8, -29], W, 1.6],
  ['shelf', [16.6, 1.7, -22.15], N, 2],
  ['shelf', [25.6, 1.7, -21.85], S, 1.8],
  ['map', [28.5, 1.8, -14.8], W, 1.6],
  // The radio room and the store, the mess, the barracks, the shelter.
  ['map', [-27, 1.9, -18.6], S, 1.6],
  ['shelf', [-31, 1.8, -12.15], N, 2.4],
  ['shelf', [-33.6, 1.8, -7], E, 1.8],
  ['notes', [-9, 1.8, 4.4], S, 1.6],
  ['shelf', [-12.4, 1.7, 13.6], N, 2.6],
  ['notes', [-22.4, 1.8, 17], W, 1.6],
  ['shelf', [-31, 1.9, 19.6], N, 2.2],
  ['map', [-4, 1.8, -33.2], S, 1.8],
  // The loft.
  ['shelf', [-32.7, 5.6, 12], N, 1.8],
  ['shelf', [-32.5, 5.9, 8.4], S, 1.5],
];

const hang = (s: Stuff, [kind, at, yaw, w]: Hung) => {
  const to = frame(at, yaw);
  const own = s.dress.hung?.[kind];
  if (own) {
    own(s, to, w, at);
    return;
  }
  const a = w / 2;
  if (kind === 'shelf') {
    for (const y of [-0.3, 0.15]) {
      slab(s.of('wood', 1, TEX.WOOD, to), [-a, y, -0.24], [a, y + 0.04, 0], 0.01);
      const n = Math.floor(w / 0.2);
      for (let i = 0; i < n; i++) {
        const c = (k: number) => chance(at[0] + i, at[2] + y, k);
        if (c(0) < 0.75) {
          const x = -a + 0.04 + i * 0.2;
          slab(
            s.of(
              (['rust', 'olive', 'sack', 'iron'] as const)[Math.floor(4 * c(1))],
              1,
              TEX.PAINT,
              to,
            ),
            [x, y + 0.04, -0.2],
            [x + 0.1 + 0.07 * c(2), y + 0.2 + 0.14 * c(3), -0.03],
            0.012,
          );
        }
      }
    }
    return;
  }
  const h = kind === 'map' ? w * 0.3 : 0.45;
  slab(s.of('wood', 0.7, TEX.WOOD, to), [-a, -h, -0.05], [a, h, 0], 0.015);
  if (kind === 'map') {
    slab(
      s.of('sack', 1.3, TEX.PAINT, to),
      [-a + 0.06, -h + 0.06, -0.06],
      [a - 0.06, h - 0.06, -0.04],
      0.004,
    );
    // The land, its road, the pins.
    for (let i = 0; i < 7; i++) {
      const c = (k: number) => chance(at[0] + k, at[2], i);
      const [x, y] = [(c(1) - 0.5) * (w - 0.7), (c(2) - 0.5) * (2 * h - 0.4)];
      const [u, v] = [0.08 + 0.16 * c(3), 0.05 + 0.08 * c(4)];
      slab(
        s.of(i < 5 ? 'olive' : 'rust', 1.1, TEX.PAINT, to),
        [x - u, y - v, -0.066],
        [x + u, y + v, -0.058],
        0.003,
      );
    }
    return;
  }
  const n = Math.floor(w / 0.3);
  for (let i = 0; i < n; i++) {
    for (const r of [0, 1]) {
      const c = (k: number) => chance(at[0] + i, at[2] + r, k);
      const [x, y] = [-a + 0.17 + i * 0.3 + 0.04 * c(1), r * 0.4 - 0.38 + 0.05 * c(2)];
      slab(
        s.of('render', 0.9 + 0.3 * c(3), TEX.CONCRETE, to),
        [x - 0.1, y, -0.062],
        [x + 0.1, y + 0.2 + 0.08 * c(4), -0.048],
        0.003,
      );
    }
  }
};

export const rooms = (out: number[], s: Stuff) => {
  for (const r of ROOMS) {
    if (r.floor && s.dress.floor) {
      s.dress.floor(s, r);
    } else {
      floors(s, r);
    }
    ceilings(out, r, s.dress.glow);
  }
  HUNG.forEach(h => hang(s, h));
};
