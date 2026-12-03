import { BUNKER } from '../../../shared/beach';
import type { Vec3 } from '../../mesh';
import { bar } from '../../station/kit';
import type { Out } from '../../station/kit';
import {
  BEIGE,
  BROWN,
  CREAM,
  DARK,
  hash,
  MID,
  ORANGE,
  RED,
  sl,
  STEEL,
  TEAL,
  WHITE,
  WOOD,
  YELLOW,
} from './constants';
import { chair, shelves, table } from './furniture';

/** The computer room. */
export const computer = (o: Out) => {
  const { ROOM, LOW, W } = BUNKER;
  const [r0, r1, rz] = ROOM;
  const y = LOW;
  const [s0, s1] = [MID - rz, MID + rz];
  // The kitchen corner, north-west: a counter with its cupboards, a sink, a hot plate and a kettle,
  // cupboards on the wall over it, a cream refrigerator at its end.
  const [ka, kb] = [r0 + 1.6, r0 + 4.4];
  sl(o, [ka, y, s1 - 0.6], [kb, y + 0.88, s1], CREAM);
  sl(o, [ka, y + 0.88, s1 - 0.62], [kb, y + 0.92, s1], [0.55, 0.42, 0.2]);
  for (let k = 0; k < 4; k++) {
    const x = ka + 0.05 + 0.7 * k;
    sl(o, [x, y + 0.1, s1 - 0.605], [x + 0.6, y + 0.8, s1 - 0.6], BEIGE);
    sl(o, [x + 0.25, y + 0.65, s1 - 0.62], [x + 0.35, y + 0.68, s1 - 0.605], STEEL);
    sl(o, [x, y + 1.5, s1 - 0.35], [x + 0.65, y + 2.2, s1], CREAM);
    sl(o, [x + 0.28, y + 1.55, s1 - 0.37], [x + 0.37, y + 1.58, s1 - 0.35], STEEL);
  }
  sl(o, [ka + 0.8, y + 0.9, s1 - 0.5], [ka + 1.4, y + 0.93, s1 - 0.1], STEEL);
  sl(o, [ka + 0.85, y + 0.88, s1 - 0.45], [ka + 1.35, y + 0.931, s1 - 0.15], DARK);
  bar(o, [ka + 1.1, y + 0.92, s1 - 0.08], [ka + 1.1, y + 1.2, s1 - 0.08], 0.015, STEEL);
  bar(o, [ka + 1.1, y + 1.2, s1 - 0.08], [ka + 1.1, y + 1.2, s1 - 0.25], 0.015, STEEL);
  sl(o, [ka + 1.9, y + 0.92, s1 - 0.5], [ka + 2.5, y + 0.97, s1 - 0.1], DARK);
  bar(o, [ka + 2.05, y + 0.97, s1 - 0.3], [ka + 2.05, y + 0.98, s1 - 0.3], 0.1, RED);
  bar(o, [ka + 2.05, y + 0.98, s1 - 0.3], [ka + 2.05, y + 1.15, s1 - 0.3], 0.07, STEEL);
  sl(o, [kb, y, s1 - 0.75], [kb + 0.8, y + 1.75, s1], WHITE);
  sl(o, [kb + 0.05, y + 1.1, s1 - 0.76], [kb + 0.75, y + 1.12, s1 - 0.75], STEEL);
  bar(o, [kb + 0.7, y + 1.2, s1 - 0.78], [kb + 0.7, y + 1.55, s1 - 0.78], 0.015, STEEL);
  // A pantry along the south wall: shelves of tins and boxes, plain labelled.
  const south = (u: number, d: number, yy: number): Vec3 => [u, yy, s0 + d];
  shelves(o, south, ka, kb + 0.6, y, 2.1, 5, (put, yy, k) => {
    for (let b = 0; b < 14; b++) {
      if (hash(b, k + 11) < 0.2) {
        continue;
      }
      const x = ka + 0.08 + 0.24 * b;
      const box = hash(b + 7, k) < 0.35;
      const c = box ? [WHITE, YELLOW, ORANGE][b % 3] : [0.6, 0.6, 0.58];
      put(x, x + 0.18, 0.08, 0.26, yy, yy + (box ? 0.3 : 0.16), c);
      if (!box) {
        put(x - 0.002, x + 0.182, 0.078, 0.262, yy + 0.04, yy + 0.12, WHITE);
      }
    }
  });
  // A sofa against the north wall, its cushions; a low table before it with magazines.
  const [fa, fb] = [r0 + 5.6, r0 + 7.8];
  sl(o, [fa, y, s1 - 0.85], [fb, y + 0.42, s1], BROWN);
  sl(o, [fa, y + 0.42, s1 - 0.25], [fb, y + 0.9, s1], BROWN);
  for (const x of [fa - 0.15, fb]) {
    sl(o, [x, y, s1 - 0.85], [x + 0.15, y + 0.62, s1], BROWN);
  }
  for (let k = 0; k < 3; k++) {
    const x = fa + 0.05 + 0.7 * k;
    sl(o, [x, y + 0.42, s1 - 0.8], [x + 0.65, y + 0.52, s1 - 0.26], ORANGE);
  }
  table(o, [fa + 0.4, s1 - 1.9, fb - 0.4, s1 - 1.3], y, 0.42, WOOD);
  sl(o, [fa + 0.6, y + 0.42, s1 - 1.8], [fa + 0.9, y + 0.425, s1 - 1.55], TEAL);
  sl(o, [fa + 1.0, y + 0.42, s1 - 1.75], [fa + 1.3, y + 0.427, s1 - 1.45], RED);
  // A second desk on the south side: a typewriter, a printer and its paper, a lamp, a chair.
  const [da, db] = [r0 + 5.4, r0 + 7.6];
  table(o, [da, s0 + 0.1, db, s0 + 0.85], y, 0.76, [0.36, 0.38, 0.36]);
  sl(o, [da + 0.2, y + 0.76, s0 + 0.3], [da + 0.65, y + 0.88, s0 + 0.65], [0.25, 0.3, 0.28]);
  sl(o, [da + 0.25, y + 0.88, s0 + 0.3], [da + 0.6, y + 0.95, s0 + 0.4], DARK);
  sl(o, [da + 1.0, y + 0.76, s0 + 0.15], [da + 1.6, y + 1.0, s0 + 0.6], BEIGE);
  sl(o, [da + 1.1, y + 1.0, s0 + 0.2], [da + 1.5, y + 1.25, s0 + 0.22], WHITE);
  sl(o, [da + 1.1, y + 0.76, s0 + 0.6], [da + 1.5, y + 0.8, s0 + 0.85], WHITE);
  bar(o, [db - 0.25, y + 0.76, s0 + 0.3], [db - 0.25, y + 1.15, s0 + 0.3], 0.012, STEEL);
  sl(o, [db - 0.38, y + 1.1, s0 + 0.25], [db - 0.12, y + 1.2, s0 + 0.5], [0.15, 0.3, 0.2]);
  chair(o, (da + db) / 2 - 0.4, s0 + 1.2, y, 0, 1, [0.2, 0.22, 0.25]);
  // A swivel chair at the console, out from its desk.
  const cx = r1 - 3.0;
  const cz = MID + 1.4;
  // Its column from the floor to the seat (the user, 2026-11-30): a hub on the floor, the gas
  // spring's dark sleeve and its steel rod, on a star of five legs, each on a caster.
  bar(o, [cx, y + 0.06, cz], [cx, y + 0.13, cz], 0.05, DARK);
  bar(o, [cx, y + 0.13, cz], [cx, y + 0.33, cz], 0.032, DARK);
  bar(o, [cx, y + 0.33, cz], [cx, y + 0.46, cz], 0.02, STEEL);
  for (let k = 0; k < 5; k++) {
    const a = 0.3 + (2 * Math.PI * k) / 5;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    bar(
      o,
      [cx + 0.04 * ux, y + 0.1, cz + 0.04 * uz],
      [cx + 0.3 * ux, y + 0.07, cz + 0.3 * uz],
      0.018,
      DARK,
    );
    const [wx, wz] = [cx + 0.29 * ux, cz + 0.29 * uz];
    bar(o, [wx, y + 0.07, wz], [wx, y + 0.045, wz], 0.008, STEEL);
    bar(
      o,
      [wx - 0.02 * uz, y + 0.025, wz + 0.02 * ux],
      [wx + 0.02 * uz, y + 0.025, wz - 0.02 * ux],
      0.025,
      DARK,
    );
  }
  sl(o, [cx - 0.24, y + 0.45, cz - 0.24], [cx + 0.24, y + 0.55, cz + 0.24], [0.3, 0.12, 0.08]);
  sl(o, [cx - 0.3, y + 0.55, cz - 0.24], [cx - 0.22, y + 1.05, cz + 0.24], [0.3, 0.12, 0.08]);
  // Filing cabinets on the west wall, either side of the way in, and a coffee mug on the console.
  for (const z of [s0 + 0.4, MID + W + 0.6, s1 - 2.6]) {
    for (let k = 0; k < 2; k++) {
      const z0 = z + 0.5 * k;
      sl(o, [r0, y, z0], [r0 + 0.6, y + 1.3, z0 + 0.48], [0.45, 0.47, 0.44]);
      for (let d = 0; d < 4; d++) {
        const yy = y + 0.12 + 0.3 * d;
        sl(o, [r0 + 0.6, yy, z0 + 0.04], [r0 + 0.605, yy + 0.25, z0 + 0.44], [0.4, 0.42, 0.4]);
        sl(o, [r0 + 0.605, yy + 0.17, z0 + 0.18], [r0 + 0.625, yy + 0.2, z0 + 0.3], STEEL);
      }
    }
  }
  // A map of the island on the west wall over them: sea, the island's green, red pins.
  const [ma, mb] = [MID + W + 0.4, MID + W + 2.4];
  sl(o, [r0, y + 1.5, ma], [r0 + 0.012, y + 2.7, mb], [0.2, 0.35, 0.45]);
  sl(o, [r0 + 0.012, y + 1.75, ma + 0.4], [r0 + 0.016, y + 2.4, mb - 0.5], [0.4, 0.48, 0.25]);
  sl(o, [r0 + 0.016, y + 1.95, ma + 0.7], [r0 + 0.02, y + 2.2, mb - 0.8], [0.3, 0.38, 0.2]);
  for (let k = 0; k < 6; k++) {
    const [z, yy] = [ma + 0.5 + 1.1 * hash(k, 1), y + 1.8 + 0.55 * hash(k, 2)];
    sl(o, [r0 + 0.016, yy, z], [r0 + 0.045, yy + 0.03, z + 0.03], RED);
  }
  // Cables from the console's desk to the cabinets, laid along the floor.
  for (const [k, c] of [DARK, [0.25, 0.25, 0.27], DARK].entries()) {
    const z = MID - 0.6 + 0.6 * k;
    bar(o, [r1 - 2.2, y + 0.015, z], [r1 - 0.7, y + 0.015, z], 0.015, c);
  }
  // Two benches of equipment either side of the way from the steps to the console: radio sets
  // with their dials and lamps, an oscilloscope's green trace, a reel-to-reel recorder, stools.
  for (const sd of [-1, 1]) {
    const [za, zb] = [MID + sd * 3, MID + sd * 3.9].sort((a, b) => a - b);
    const [xa, xb] = [r0 + 3.4, r0 + 6.6];
    table(o, [xa, za, xb, zb], y, 0.8, [0.36, 0.38, 0.36]);
    sl(o, [xa + 0.05, y + 0.15, za + 0.05], [xb - 0.05, y + 0.18, zb - 0.05], STEEL);
    const back = sd > 0 ? zb - 0.05 : za + 0.05;
    const face = sd > 0 ? za + 0.25 : zb - 0.25;
    for (let k = 0; k < 3; k++) {
      const x = xa + 0.15 + 1.0 * k;
      const h = [0.45, 0.32, 0.4][k];
      sl(o, [x, y + 0.8, back], [x + 0.8, y + 0.8 + h, face], k === 1 ? BEIGE : [0.2, 0.22, 0.2]);
      const fz = face - sd * 0.006;
      if (k === 1) {
        // The oscilloscope: its round-cornered screen, a lit trace.
        sl(o, [x + 0.1, y + 0.88, face], [x + 0.45, y + 1.08, fz], DARK);
        for (let t = 0; t < 10; t++) {
          const tx = x + 0.12 + 0.031 * t;
          const ty = y + 0.97 + 0.05 * Math.sin(t * 1.3);
          sl(o, [tx, ty, fz], [tx + 0.03, ty + 0.012, fz - sd * 0.002], [0.3, 1.6, 0.5], -2);
        }
      } else {
        // A radio set: two dials, a row of switches, a lamp lit or not.
        for (const dx of [0.2, 0.55]) {
          bar(
            o,
            [x + dx, y + 0.8 + h * 0.6, face],
            [x + dx, y + 0.8 + h * 0.6, fz - sd * 0.03],
            0.07,
            [0.75, 0.72, 0.6],
          );
        }
        for (let w = 0; w < 6; w++) {
          const wx = x + 0.1 + 0.11 * w;
          sl(o, [wx, y + 0.86, face], [wx + 0.05, y + 0.92, fz - sd * 0.02], w % 2 ? STEEL : DARK);
        }
        const lit = hash(k, sd) > 0.3;
        sl(
          o,
          [x + 0.7, y + 0.8 + h - 0.1, face],
          [x + 0.75, y + 0.8 + h - 0.05, fz - sd * 0.01],
          lit ? [1.6, 0.4, 0.1] : DARK,
          lit ? -2 : -1,
        );
      }
    }
    // A reel-to-reel recorder at the end, its two reels.
    const rx = xb - 0.5;
    sl(o, [rx - 0.35, y + 0.8, back], [rx + 0.35, y + 0.9, face], [0.5, 0.48, 0.42]);
    for (const dx of [-0.17, 0.17]) {
      bar(
        o,
        [rx + dx, y + 0.9, (back + face) / 2],
        [rx + dx, y + 0.92, (back + face) / 2],
        0.13,
        DARK,
      );
    }
    // Headphones and a microphone on the bench.
    bar(
      o,
      [xa + 2.4, y + 0.8, face - sd * 0.05],
      [xa + 2.4, y + 1.05, face - sd * 0.05],
      0.012,
      STEEL,
    );
    sl(o, [xa + 2.37, y + 1.05, face - sd * 0.08], [xa + 2.43, y + 1.12, face - sd * 0.02], DARK);
    for (const dx of [0, 0.9, 1.8]) {
      const [sx, sz] = [xa + 0.6 + dx, (sd > 0 ? za : zb) - sd * 0.45];
      bar(o, [sx, y, sz], [sx, y + 0.6, sz], 0.02, STEEL);
      bar(o, [sx, y + 0.6, sz], [sx, y + 0.64, sz], 0.17, [0.3, 0.12, 0.08]);
    }
  }
  // A clock and a calendar on the north wall, a fan on the south desk.
  sl(o, [r0 + 9.0, y + 2.6, s1 - 0.02], [r0 + 9.4, y + 3.0, s1], WHITE);
  sl(o, [r0 + 9.18, y + 2.8, s1 - 0.03], [r0 + 9.22, y + 2.95, s1 - 0.02], DARK);
  sl(o, [r0 + 8.5, y + 1.3, s1 - 0.01], [r0 + 8.9, y + 1.9, s1], WHITE);
  sl(o, [r0 + 8.5, y + 1.75, s1 - 0.012], [r0 + 8.9, y + 1.9, s1 - 0.01], RED);
  // A drain in the floor.
  sl(o, [r0 + 4.6, y, MID - 0.15], [r0 + 4.9, y + 0.006, MID + 0.15], DARK);
};
