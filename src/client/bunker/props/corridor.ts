import { BUNKER, CEIL, STEP } from '../../../shared/beach';
import { bar } from '../../station/kit';
import type { Out } from '../../station/kit';
import { BEIGE, CREAM, DARK, MID, OLIVE, RED, sl, STEEL, TEAL, YELLOW } from './constants';

/** The corridor and the stair. */
export const corridor = (o: Out) => {
  const { HATCH, W, STAIR, SIDE, DOOR, ROOM, FLOOR, ROOF } = BUNKER;
  const [dx, rise] = STEP;
  // The handrails down the shaft, on brackets, either wall.
  for (const s of [-1, 1]) {
    const z = MID + s * (W - 0.09);
    const y = (x: number) => ROOF - ((x - HATCH[0]) / dx) * rise + 0.95;
    bar(o, [HATCH[0] + 1, y(HATCH[0] + 1), z], [STAIR, FLOOR + 0.95, z], 0.03, STEEL);
    for (let x = HATCH[0] + 1.3; x < STAIR; x += 1.5) {
      sl(o, [x - 0.02, y(x) - 0.08, z - s * 0.01], [x + 0.02, y(x), MID + s * W], STEEL);
    }
  }
  // The doorways' concrete lintels, an open steel door against the corridor's wall at each, and
  // a plate over it: yellow the dormitory's, red the armoury's.
  for (const s of [-1, 1]) {
    const [za, zb] = [MID + s * W, MID + s * SIDE[2]].sort((a, b) => a - b);
    sl(o, [DOOR[0], FLOOR + 2.15, za], [DOOR[1], CEIL, zb], CREAM);
    // Each jamb 3 cm proud of the doorway's concrete side, the rest in the wall: flush with it,
    // the steel and the concrete fought, nothing culled and no depth bias between them.
    for (const x of [DOOR[0] - 0.05, DOOR[1] - 0.03]) {
      sl(o, [x, FLOOR, za - 0.02], [x + 0.08, FLOOR + 2.15, zb + 0.02], STEEL);
    }
    sl(
      o,
      [DOOR[0] - 0.08, FLOOR + 2.1, za - 0.02],
      [DOOR[1] + 0.08, FLOOR + 2.18, zb + 0.02],
      STEEL,
    );
    const zf = MID + s * (W - 0.07);
    const [fa, fb] = [zf, MID + s * (W - 0.01)].sort((a, b) => a - b);
    sl(o, [DOOR[1] + 0.1, FLOOR + 0.02, fa], [DOOR[1] + 1.65, FLOOR + 2.1, fb], OLIVE);
    for (const y of [FLOOR + 0.5, FLOOR + 1.6]) {
      sl(o, [DOOR[1] + 0.15, y, fa - 0.02], [DOOR[1] + 1.6, y + 0.06, fb + 0.02], STEEL);
    }
    bar(
      o,
      [DOOR[1] + 1.45, FLOOR + 1.0, zf - s * 0.02],
      [DOOR[1] + 1.45, FLOOR + 1.2, zf - s * 0.02],
      0.025,
      STEEL,
    );
    const zc = MID + s * W;
    sl(
      o,
      [DOOR[0] + 0.3, FLOOR + 2.25, zc],
      [DOOR[1] - 0.3, FLOOR + 2.45, zc - s * 0.015],
      s > 0 ? YELLOW : RED,
    );
  }
  // A kick plate along the walls, dark, and cable trays under the ceiling with their cables.
  for (const s of [-1, 1]) {
    const z = MID + s * (W - 0.015);
    for (const [a, b] of [
      [STAIR, DOOR[0]],
      [DOOR[1], ROOM[0]],
    ]) {
      sl(
        o,
        [a, FLOOR, Math.min(z, z + s * 0.015)],
        [b, FLOOR + 0.12, Math.max(z, z + s * 0.015)],
        DARK,
      );
    }
    const zt = MID + s * (W - 0.35);
    sl(o, [HATCH[1], CEIL - 0.32, zt - 0.15], [ROOM[0], CEIL - 0.3, zt + 0.15], STEEL);
    for (const [k, c] of [RED, YELLOW, DARK, TEAL].entries()) {
      bar(
        o,
        [HATCH[1], CEIL - 0.28, zt - 0.1 + 0.065 * k],
        [ROOM[0], CEIL - 0.28, zt - 0.1 + 0.065 * k],
        0.02,
        c,
      );
    }
    for (let x = HATCH[1] + 1; x < ROOM[0]; x += 2) {
      sl(o, [x - 0.02, CEIL - 0.3, zt - 0.16], [x + 0.02, CEIL, zt - 0.12], STEEL);
    }
  }
  // An extinguisher by the stair's foot, a fire hose reel, and a vent in the ceiling every 5 m.
  const ze = MID - W + 0.12;
  bar(o, [STAIR + 0.4, FLOOR + 0.5, ze], [STAIR + 0.4, FLOOR + 1.05, ze], 0.08, RED);
  bar(o, [STAIR + 0.4, FLOOR + 1.05, ze], [STAIR + 0.4, FLOOR + 1.15, ze], 0.03, DARK);
  sl(o, [STAIR + 0.3, FLOOR + 0.85, MID - W], [STAIR + 0.5, FLOOR + 0.9, ze - 0.06], STEEL);
  sl(o, [STAIR + 0.9, FLOOR + 1.1, MID - W], [STAIR + 1.6, FLOOR + 1.8, MID - W + 0.06], RED);
  bar(
    o,
    [STAIR + 1.25, FLOOR + 1.45, MID - W + 0.07],
    [STAIR + 1.25, FLOOR + 1.45, MID - W + 0.25],
    0.28,
    [0.55, 0.12, 0.08],
  );
  for (let x = STAIR + 4; x < ROOM[0] - 1; x += 4) {
    sl(o, [x - 0.3, CEIL - 0.02, MID - 0.3], [x + 0.3, CEIL, MID + 0.3], STEEL);
    for (let k = 0; k < 5; k++) {
      const z = MID - 0.24 + 0.12 * k;
      sl(o, [x - 0.26, CEIL - 0.025, z - 0.02], [x + 0.26, CEIL - 0.02, z + 0.02], DARK);
    }
  }
  // An electrical panel on the north wall: a grey cabinet, its breakers, a conduit up to the
  // tray, a warning plate; a wall telephone further on.
  const zp = MID + W;
  const px = SIDE[1] - 1.5;
  sl(o, [px, FLOOR + 1.0, zp - 0.18], [px + 0.9, FLOOR + 2.1, zp], [0.42, 0.44, 0.42]);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 6; j++) {
      const [x, y] = [px + 0.15 + 0.35 * i, FLOOR + 1.2 + 0.13 * j];
      sl(o, [x, y, zp - 0.2], [x + 0.25, y + 0.07, zp - 0.18], j % 3 ? DARK : RED);
    }
  }
  sl(o, [px + 0.3, FLOOR + 1.85, zp - 0.19], [px + 0.6, FLOOR + 2.0, zp - 0.18], YELLOW);
  bar(o, [px + 0.45, FLOOR + 2.1, zp - 0.08], [px + 0.45, CEIL - 0.3, zp - 0.08], 0.03, STEEL);
  const tx = SIDE[1] + 2.5;
  sl(o, [tx, FLOOR + 1.3, zp - 0.1], [tx + 0.22, FLOOR + 1.65, zp], BEIGE);
  sl(o, [tx + 0.03, FLOOR + 1.45, zp - 0.16], [tx + 0.19, FLOOR + 1.6, zp - 0.1], DARK);
  // Yellow and black chevrons on the floor where the steps go down to the computer room.
  for (let k = 0; k < 10; k++) {
    const z = MID - W + 0.4 * k;
    sl(o, [ROOM[0] - 0.25, FLOOR, z], [ROOM[0], FLOOR + 0.006, z + 0.4], k % 2 ? DARK : YELLOW);
  }
};
