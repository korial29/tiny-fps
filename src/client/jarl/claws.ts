// The Jarl's hands, open or closed, and his two claw gauntlets of the rage (docs/JARL.md): a steel plate over the
// back of each fist and three long straight blades past the knuckles, edged with red energy (blades.ts). In the hand joint's frame.
import { GILT, STRIDE, add, cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { hand } from '../body/glove';
import { shell } from '../dictator/surface';
import { ease } from '../shape/ease';
import { tube } from '../shape/sweep';
import { BLADES, CURLS, GAUNTLET } from './data/claws';
import { BRONZE, DARK, EDGE, HIDE, IRON, METAL } from './data/paint';
import { HAND } from './data/rest';
import { scratch } from '../verts';
import type { Tailor } from './skin';
import { cellsOf, worn } from './wrap';
import { downAt, section } from './edges';

/** The hands closed `curls` (right, left; body/glove.ts hand()), the one `only` (0, 1) or both: bare hide, short claws, HAND times a man's. */
const pair = (curls: number[], only?: number) => (t: Tailor, lod: number) => {
  if (!lod) {
    // Far off, a fist is a knot of hide.
    for (const s of only === undefined ? [1, -1] : [only ? -1 : 1]) {
      const o: number[] = [];
      tube(
        o,
        [0.02, -0.04, -0.11, -0.16].map((y): Vec3 => [-0.01 * s, y, 0]),
        i => [[0.045, 0.062, 0.062, 0.02][i], [0.035, 0.045, 0.045, 0.015][i]],
        6,
        () => HIDE,
        [0, 0, 1],
      );
      t.own(o, s > 0 ? J.HAND_R : J.HAND_L);
    }
    return;
  }
  curls.forEach((curl, i) => {
    if (only !== undefined && i !== only) {
      return;
    }
    const s = i ? -1 : 1;
    const tint = HIDE;
    // Into a Verts, never a plain array: hand() carries the own hands every frame, and one array through
    // it slowed that loop for the whole fight (V8), some 5 ms a frame (2027-01-01, docs/PERFORMANCE.md rule 10).
    const o = scratch(v => {
      hand(
        v, [0, 0, 0], [0, -1, 0], [s, 0, 0], [0, 0, -1], curl, tint,
        0, 0, undefined, tint, 0, lod < 3, false, 'short',
      ); // prettier-ignore
      return v.slice(0, v.length);
    });
    for (let k = 0; k < o.length; k += STRIDE) {
      for (let c = 0; c < 3; c++) {
        o[k + c] *= HAND;
      }
    }
    t.own(o, i ? J.HAND_L : J.HAND_R);
  });
};
/** The hand `i` (0 right, 1 left) round a haft; open. */
export const onHaft = (i: number) => pair(CURLS.haft, i);
export const openHand = (i: number) => pair(CURLS.open, i);
export const fists = pair(CURLS.fist);

/** One straight blade of steel from `y0` down to its point, its flat across z, its back out. */
const blade = (o: number[], z: number, s: number, lod: number) => {
  const { x } = BLADES;
  const rows = lod > 2 ? [0, 0.08, 0.35, 0.62, 0.8, 0.92, 1] : [0, 0.5, 0.8, 1];
  /** Its section at `t`: the back, the two shoulders of the grind, the lip its edge of energy comes out of. */
  const at = (t: number): Vec3[] => {
    const y = downAt(t);
    const { back, lip, w } = section(t);
    const mid = lip + (back - lip) * 0.4;
    return [
      [s * back, y, z],
      [s * mid, y, z + w],
      [s * lip, y, z],
      [s * mid, y, z - w],
    ];
  };
  const mids = rows.map(at);
  for (let i = 1; i < mids.length; i++) {
    for (let k = 0; k < 4; k++) {
      const q = [mids[i - 1][k], mids[i - 1][(k + 1) % 4], mids[i][(k + 1) % 4], mids[i][k]];
      const c = add(q[0], add(q[1], add(q[2], q[3]))).map(v => v / 4) as Vec3;
      let n = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
      if (n[0] * (c[0] - s * (x + 0.012)) + n[2] * (c[2] - z) < 0) {
        n = n.map(v => -v) as Vec3;
      }
      const rgb = k === 1 || k === 2 ? EDGE : mix(IRON, EDGE, 0.35);
      for (const p of [q[0], q[1], q[2], q[0], q[2], q[3]]) {
        o.push(...p, ...n, rgb[0], rgb[1], METAL, rgb[2]);
      }
    }
  }
};

/** The gauntlets on both fists. */
export const gauntlets = (t: Tailor, lod: number) => {
  for (const s of [1, -1]) {
    const o: number[] = [];
    const { y, z, x, bow } = GAUNTLET;
    // The plate over the back of the hand, from the wrist to past the knuckles.
    shell(
      o,
      (u, v) => {
        const c = (u - 0.5) * 2;
        const w = z[0] + (z[1] - z[0]) * ease(v * 1.6);
        const edge = ease(Math.min(v, 1 - v) / 0.12);
        return [
          s * (x[0] + (x[1] - x[0]) * ease(v * 1.4) - bow * c ** 2 - 0.01 * (1 - edge)),
          y[0] + (y[1] - y[0]) * v,
          -c * w,
        ];
      },
      cellsOf(12, lod),
      cellsOf(9, lod),
      0.012,
      (u, v) => (v > 0.88 || v < 0.08 ? [BRONZE, GILT] : worn(0.09)(u, v)),
      () => [DARK, -1],
      () => [EDGE, METAL],
      s < 0,
    );
    for (const at of BLADES.z) {
      blade(o, at, s, lod);
      // Its root clasped on the plate.
      tube(
        o,
        [0.02, 0, -0.1, -0.12].map((d): Vec3 => [s * BLADES.x, BLADES.from + d, at]),
        i => [i % 3 ? 0.0165 : 0.008, i % 3 ? BLADES.tall * 0.62 : 0.012],
        lod > 2 ? 10 : 6,
        () => BRONZE,
        [0, 0, 1],
        false,
        GILT,
      );
    }
    t.own(o, s > 0 ? J.HAND_R : J.HAND_L);
  }
};
