// The stream of the RIVER part: a sheet of water over its bed, worked out once at load, and the fall that feeds it
// out of the west wall. Each point carries how deep it is, how far from the stone it meets (the foam) and which way
// the water runs there: a flow from the fall to where it runs out, round the stepping stones. Drawn by STREAM_GLSL
// (water.ts) in the renderer's `sea` pass, as Landfall's lagoon.
import { spanAt } from '../../../shared/caves/layout';
import { CELL } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import { FALL, RIVER, STREAM } from './data';

const { level, fall, out: sink } = RIVER;
const [X0, Z0] = [RIVER.x[0], RIVER.z[0]];
const [NX, NZ] = [(RIVER.x[1] - X0) / CELL + 1, (RIVER.z[1] - Z0) / CELL + 1];

/** Metres of water over the floor at (x, z), 0 in the rock. */
const depthAt = (x: number, z: number) => {
  const s = spanAt(x, level, z);
  return s ? Math.max(0, level - s[0]) : 0;
};
/** Metres to the nearest stone at the water's level, 1.2 at most. */
const offStone = (x: number, z: number) => {
  for (let r = 0.1; r < 1.2; r += 0.1) {
    for (let a = 0; a < 12; a++) {
      const e = (a * Math.PI) / 6;
      if (!depthAt(x + r * Math.cos(e), z + r * Math.sin(e))) {
        return r;
      }
    }
  }
  return 1.2;
};

/** The fall's place on the west wall at the height `y`: the last air going west at `z`. */
const wallAt = (y: number, z: number) => {
  let x: number = -20;
  while (x > X0 && spanAt(x - 0.1, y, z)) {
    x -= 0.1;
  }
  return x;
};

export function* streamOf(
  light: (p: Vec3, n: Vec3) => number,
): Generator<undefined, number[], undefined> {
  const at = (i: number, j: number) => j * NX + i;
  const spot = (i: number, j: number) => [X0 + i * CELL, Z0 + j * CELL] as const;
  const deep = Float32Array.from({ length: NX * NZ }, (_, k) =>
    depthAt(...spot(k % NX, Math.floor(k / NX))),
  );
  yield;
  // The water's push: highest under the fall, lowest where it runs out, even between with no way through the stone.
  const foot: [number, number] = [wallAt(level, fall.z) + 0.5, fall.z];
  const push = new Float32Array(NX * NZ).fill(0.5);
  const fixed = (k: number) => {
    const [x, z] = spot(k % NX, Math.floor(k / NX));
    return Math.hypot(x - foot[0], z - foot[1]) < 1
      ? 1
      : Math.hypot(x - sink[0], z - sink[1]) < 1.2
        ? 0
        : undefined;
  };
  const held = Array.from(push, (_, k) => fixed(k));
  for (let pass = 0; pass < 700; pass++) {
    for (let j = 1; j + 1 < NZ; j++) {
      for (let i = 1; i + 1 < NX; i++) {
        const k = at(i, j);
        if (!deep[k]) {
          continue;
        }
        let [sum, n] = [0, 0];
        for (const o of [k - 1, k + 1, k - NX, k + NX]) {
          if (deep[o]) {
            sum += push[o];
            n++;
          }
        }
        push[k] = held[k] ?? (n ? push[k] + 1.6 * (sum / n - push[k]) : push[k]);
      }
    }
    if (pass % 100 === 99) {
      yield;
    }
  }
  /** Which way it runs at a point of the grid, and how fast (0 to 1). */
  const run = (i: number, j: number): [number, number] => {
    const k = at(i, j);
    const slope = (a: number, b: number) =>
      (deep[a] ? push[a] : push[k]) - (deep[b] ? push[b] : push[k]);
    if (!deep[k] || i < 1 || j < 1 || i > NX - 2 || j > NZ - 2) {
      return [0, 0];
    }
    const [x, z] = [slope(k - 1, k + 1), slope(k - NX, k + NX)];
    const l = Math.hypot(x, z);
    const fast = l / (l + 0.02);
    return l ? [(x / l) * fast, (z / l) * fast] : [0, 0];
  };
  const out: number[] = [];
  const corner = Array.from({ length: NX * NZ }, (_, k) => {
    const [i, j] = [k % NX, Math.floor(k / NX)];
    const [x, z] = spot(i, j);
    const wet =
      deep[k] || deep[k - 1] || deep[k + 1] || deep[k - NX] || deep[k + NX] || deep[k - NX - 1];
    if (!wet) {
      return undefined;
    }
    const [vx, vz] = run(i, j);
    const l = Math.min(1.9, light([x, level, z], [0, 1, 0]));
    return [x, level, z, vx, 1, vz, deep[k], deep[k] ? offStone(x, z) : 0, STREAM, l];
  });
  yield;
  for (let j = 0; j + 1 < NZ; j++) {
    for (let i = 0; i + 1 < NX; i++) {
      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      if (q.some(k => deep[k]) && q.every(k => corner[k])) {
        for (const e of [0, 1, 2, 0, 2, 3]) {
          out.push(...corner[q[e]]!);
        }
      }
    }
  }
  // The fall: a sheet from a crack in the wall, thrown a little out, its foot in the pool.
  const [AX, DN] = [8, 14];
  const rows = Array.from({ length: DN + 1 }, () => new Array<number[]>(AX + 1));
  for (let a = 0; a <= AX; a++) {
    const u = (a / AX) * 2 - 1;
    let x = wallAt(fall.top, fall.z + u * fall.half) - 0.5;
    for (let d = 0; d <= DN; d++) {
      const t = d / DN;
      const y = fall.top + (level - fall.top) * t;
      // Its sides come and go as the rock parts it, wider to its foot.
      const ragged = 0.24 * Math.sin(5.1 * t + 2 * Math.sign(u)) + 0.13 * Math.sin(13 * t + 4 * u);
      const z = fall.z + u * fall.half * (0.8 + 0.55 * t + ragged * Math.abs(u));
      x = Math.max(x + (d ? 0.03 : 0), wallAt(y, z) + (d ? 0.16 : -0.5));
      rows[d][a] = [
        ...[x + 0.12 * (1 - u * u), y, z],
        ...[0.94, 0.1, 0.33 * u],
        ...[u, FALL + t, STREAM, Math.min(1.9, light([x + 0.3, y, z], [1, 0, 0]))],
      ];
    }
  }
  for (let d = 0; d < DN; d++) {
    for (let a = 0; a < AX; a++) {
      const q = [rows[d][a], rows[d + 1][a], rows[d + 1][a + 1], rows[d][a + 1]];
      for (const e of [0, 1, 2, 0, 2, 3]) {
        out.push(...q[e]);
      }
    }
  }
  return out;
}
