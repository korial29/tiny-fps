// The bunker's rooms dressed (the user, 2026-11-29), drawn only on the concrete of its brushes
// (shared/beach/bunker.ts): an institutional paint of the seventies, olive below and cream above
// a yellow line, fluorescent tubes, pipes under the corridor's ceiling; the dormitory's bunks in
// coloured blankets and its lockers; the armoury's racks of rifles and its crates.
import { BUNKER, CEIL, ZED } from '../../shared/beach';
import { rounded as slab } from './round';
import type { Out } from '../station/kit';
import { bar } from '../station/kit';

const MID = ZED / 2;
const OLIVE = [0.27, 0.33, 0.24];
const CREAM = [0.66, 0.62, 0.5];
const LINE = [0.75, 0.58, 0.12];
const TUBE = [1.8, 1.8, 1.55];
const HOUSING = [0.55, 0.55, 0.52];
const STEEL = [0.32, 0.33, 0.33];
const PIPE = [0.38, 0.22, 0.12];
const MATTRESS = [0.58, 0.55, 0.45];
/** The blankets, a colour a bunk: orange, teal, mustard, brown, brick and avocado. */
const BLANKETS = [
  [0.62, 0.25, 0.07],
  [0.08, 0.32, 0.33],
  [0.62, 0.48, 0.1],
  [0.3, 0.18, 0.09],
  [0.5, 0.14, 0.08],
  [0.33, 0.38, 0.12],
];
const LOCKERS = [
  [0.2, 0.32, 0.45],
  [0.52, 0.18, 0.1],
  [0.25, 0.36, 0.2],
  [0.6, 0.45, 0.12],
];
const WOOD = [0.36, 0.24, 0.13];
const GUN = [0.08, 0.08, 0.09];
const STOCK = [0.3, 0.17, 0.08];
const CRATE = [0.25, 0.29, 0.16];

/** Paint on a wall facing +z (s = 1) or -z at z, x0 to x1, from the floor y: olive, the line, cream. */
const paintZ = (o: Out, x0: number, x1: number, z: number, s: number, y: number) => {
  const f = z + s * 0.01;
  const [a, b] = s > 0 ? [z, f] : [f, z];
  slab(o, [x0, y, a], [x1, y + 1.2, b], OLIVE);
  slab(o, [x0, y + 1.2, a], [x1, y + 1.3, b], LINE);
  slab(o, [x0, y + 1.3, a], [x1, CEIL, b], CREAM);
};
/** The same on a wall facing +x (s = 1) or -x at x, z0 to z1. */
const paintX = (o: Out, z0: number, z1: number, x: number, s: number, y: number) => {
  const f = x + s * 0.01;
  const [a, b] = s > 0 ? [x, f] : [f, x];
  slab(o, [a, y, z0], [b, y + 1.2, z1], OLIVE);
  slab(o, [a, y + 1.2, z0], [b, y + 1.3, z1], LINE);
  slab(o, [a, y + 1.3, z0], [b, CEIL, z1], CREAM);
};

/** A fluorescent tube along x or z (`along`), its housing, its middle at (x, z) under the ceiling. */
const tube = (o: Out, x: number, z: number, along: 'x' | 'z', len = 1.2) => {
  const [dx, dz] = along === 'x' ? [len / 2, 0.12] : [0.12, len / 2];
  slab(
    o,
    [x - dx - 0.03, CEIL - 0.08, z - dz - 0.03],
    [x + dx + 0.03, CEIL, z + dz + 0.03],
    HOUSING,
  );
  slab(o, [x - dx, CEIL - 0.13, z - dz * 0.5], [x + dx, CEIL - 0.08, z + dz * 0.5], TUBE, -2);
};

/** A bunk at x0 (its length along x, 2 m), its back against the wall at z = w, s toward the room. */
const bunk = (o: Out, x0: number, w: number, s: number, k: number) => {
  const { FLOOR } = BUNKER;
  const [z0, z1] = [w - s * 0.05, w - s * 0.95].sort((a, b) => a - b);
  for (const x of [x0, x0 + 2]) {
    for (const z of [z0, z1]) {
      slab(o, [x - 0.03, FLOOR, z - 0.03], [x + 0.03, FLOOR + 2, z + 0.03], STEEL);
    }
  }
  for (const [y, c] of [
    [FLOOR + 0.35, BLANKETS[k % 6]],
    [FLOOR + 1.45, BLANKETS[(k + 3) % 6]],
  ] as [number, number[]][]) {
    slab(o, [x0, y - 0.05, z0], [x0 + 2, y, z1], STEEL);
    slab(o, [x0 + 0.02, y, z0 + 0.02], [x0 + 1.98, y + 0.14, z1 - 0.02], MATTRESS);
    // The blanket over the foot end, the pillow at the head.
    slab(o, [x0 + 0.6, y + 0.14, z0 + 0.01], [x0 + 1.99, y + 0.19, z1 - 0.01], c);
    slab(o, [x0 + 0.08, y + 0.14, z0 + 0.15], [x0 + 0.5, y + 0.24, z1 - 0.15], CREAM);
  }
};

/** A rifle upright in a rack against the wall at z = w, facing s: barrel, receiver, stock. */
const rifle = (o: Out, x: number, w: number, s: number, y: number) => {
  const z = w - s * 0.12;
  slab(o, [x - 0.02, y + 0.75, z - 0.02], [x + 0.02, y + 1.45, z + 0.02], GUN);
  slab(o, [x - 0.035, y + 0.4, z - 0.05], [x + 0.035, y + 0.8, z + 0.05], GUN);
  slab(o, [x - 0.03, y + 0.45, z - 0.02], [x + 0.03, y + 0.55, z + 0.16 * -s], GUN);
  slab(o, [x - 0.04, y, z - 0.07], [x + 0.04, y + 0.42, z + 0.07], STOCK);
};

export const rooms = (o: Out) => {
  const { HATCH, W, STAIR, SIDE, DOOR, ROOM, FLOOR, LOW } = BUNKER;
  // The corridor's walls, round the side rooms' doorways; the stair's stay bare concrete.
  for (const s of [-1, 1]) {
    const z = MID + s * W;
    paintZ(o, STAIR, DOOR[0], z, -s, FLOOR);
    paintZ(o, DOOR[1], ROOM[0], z, -s, FLOOR);
  }
  // The corridor's tubes, and the pipes under its ceiling.
  for (let x = STAIR + 2; x < ROOM[0]; x += 4) {
    tube(o, x, MID, 'x');
  }
  for (const [dz, r] of [
    [0.7, 0.06],
    [0.55, 0.035],
  ]) {
    bar(o, [HATCH[1], CEIL - 0.15, MID + dz], [ROOM[0], CEIL - 0.15, MID + dz], r, PIPE);
  }
  // The side rooms: the dormitory north, the armoury south.
  for (const s of [-1, 1]) {
    const [n, f] = [MID + s * SIDE[2], MID + s * SIDE[3]];
    paintZ(o, SIDE[0], DOOR[0], n, s, FLOOR);
    paintZ(o, DOOR[1], SIDE[1], n, s, FLOOR);
    paintZ(o, SIDE[0], SIDE[1], f, -s, FLOOR);
    paintX(o, Math.min(n, f), Math.max(n, f), SIDE[0], 1, FLOOR);
    paintX(o, Math.min(n, f), Math.max(n, f), SIDE[1], -1, FLOOR);
    const mx = (SIDE[0] + SIDE[1]) / 2;
    for (const dx of [-2.5, 2.5]) {
      tube(o, mx + dx, (n + f) / 2, 'z');
    }
    if (s > 0) {
      // Four bunks along the back wall, four lockers along the corridor's.
      for (let k = 0; k < 4; k++) {
        bunk(o, SIDE[0] + 0.4 + 2.6 * k, f, s, k);
      }
      for (let k = 0; k < 4; k++) {
        const x = SIDE[0] + 0.3 + 0.5 * k;
        slab(o, [x, FLOOR, n + 0.02], [x + 0.48, FLOOR + 1.9, n + 0.5], LOCKERS[k]);
        slab(o, [x + 0.05, FLOOR + 1.55, n + 0.5], [x + 0.43, FLOOR + 1.6, n + 0.51], STEEL);
      }
    } else {
      // The racks along the back wall, a rifle every 0.35 m, and crates stacked in the corners.
      for (const r0 of [SIDE[0] + 0.6, SIDE[0] + 6]) {
        slab(o, [r0, FLOOR + 0.1, f], [r0 + 4.2, FLOOR + 1.6, f + 0.06], WOOD);
        slab(o, [r0, FLOOR + 0.95, f + 0.06], [r0 + 4.2, FLOOR + 1.02, f + 0.2], WOOD);
        for (let k = 0; k < 11; k++) {
          rifle(o, r0 + 0.25 + 0.36 * k, f, s, FLOOR + 0.1);
        }
      }
      for (const [x, z, h] of [
        [SIDE[1] - 1.2, n - 0.9, 0],
        [SIDE[1] - 1.2, n - 0.9, 0.6],
        [SIDE[1] - 2.3, n - 0.9, 0],
        [SIDE[0] + 0.9, n - 0.9, 0],
      ]) {
        slab(o, [x - 0.5, FLOOR + h, z - 0.35], [x + 0.5, FLOOR + h + 0.58, z + 0.35], CRATE);
        slab(o, [x - 0.51, FLOOR + h + 0.25, z - 0.36], [x + 0.51, FLOOR + h + 0.3, z + 0.36], GUN);
      }
    }
  }
  // The computer room: its walls painted, two rows of tubes.
  const [r0, r1, rz] = ROOM;
  paintX(o, MID - rz, MID - W, r0, 1, LOW);
  paintX(o, MID + W, MID + rz, r0, 1, LOW);
  paintZ(o, r0, r1, MID - rz, 1, LOW);
  paintZ(o, r0, r1, MID + rz, -1, LOW);
  paintX(o, MID - rz, MID + rz, r1, -1, LOW);
  for (const dz of [-4, 4]) {
    for (const dx of [2.5, 5.5, 8.5]) {
      tube(o, r0 + dx, MID + dz, 'x');
    }
  }
};
