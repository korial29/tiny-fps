// Seraphfall's spine and the far-off body (docs/SERAPH.md): the vertebrae a runner climbs from the
// sword's guard, and what nobody touches: the spine under the back and on toward the tail, the
// pelvis, the legs trailing behind, the arms hanging before the head.
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { PLUME_EDGE } from './constants';
import { plume } from './feather';
import { ball, blend, rbox, rnd, tube } from './mesh';
import { bony, old } from './rib';

/** A vertebra a runner climbs: a block of bone, a wing of bone out of each side under its ledge. */
export const vertebra = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  rbox(o, lo, hi, { r: 0.25, paint: (q, edge) => blend(bony(q), PLUME_EDGE, edge * 0.7) });
  const x = (lo[0] + hi[0]) / 2;
  for (const z of [lo[2] - 0.5, hi[2] + 0.5]) {
    ball(o, [x, hi[1] - 1.5, z], [0.55, 0.7, 1], 5, q => bony(q, 0.85));
  }
};

/** A limb's bone from `a` to `b`: thick at both ends, a knuckle on each. */
const limb = (o: number[], a: Vec3, b: Vec3, r: number, sag = 0, big = false) => {
  // A leg's or a finger's bones stay coarse; an arm's, over the Chains, swells smoothly into its knuckles.
  const n = big ? 8 : 6;
  const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const t = i / n;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * Math.sin(Math.PI * t),
      a[2] + (b[2] - a[2]) * t,
    ];
  });
  tube(
    o,
    path,
    i => [r * (0.74 + 0.42 * Math.abs(1 - (2 * i) / n) ** 4)],
    big ? 10 : 8,
    q => old(q),
  );
  ball(o, b, [r * 1.3, r * 1.3, r * 1.3], big ? 6 : 4, q => old(q, 1.05));
};

/**
 * The body on the centre line, drawn only: the spine under the back (seen from the ribcage), then
 * out past the back's tail end to the pelvis, each vertebra a body, a fin and two wings.
 */
export const spine = (o: number[], mid: number, [x0, x1]: number[], high: number) => {
  for (let x = x0 + 1.5; x < x1; x += 2.6) {
    ball(o, [x, high - 1.6, mid], [1.05, 1, 1.5], 4, q => bony(q, 0.7));
  }
  let k = 0;
  for (let x = x0 - 2.4; x > 5; x -= 2.7, k++) {
    const y = high - 1.4 - 0.28 * k;
    const s = 1 + 0.03 * k;
    ball(o, [x, y, mid], [1.1 * s, 1.15 * s, 1.5 * s], 5, q => old(q));
    // Its spine stands through the small of the back, a ridge seen from afar.
    ball(o, [x - 0.3, y + 1.9 * s, mid], [0.9, 1.6, 0.35], 4, q => old(q, 1.1));
    for (const d of [-1, 1]) {
      const from: Vec3 = [x, y, mid + d * 1.2 * s];
      tube(
        o,
        [from, [x - 0.2, y - 0.2, mid + d * 2.4 * s], [x - 0.5, y - 0.7, mid + d * 3.3 * s]],
        i => [0.5 - 0.17 * i, 0.38 - 0.1 * i],
        6,
        q => old(q),
      );
    }
  }
  // The pelvis: the sacrum and the two blades of the hips.
  ball(o, [3, high - 5, mid], [3.4, 2, 3], 6, q => old(q));
  for (const d of [-1, 1]) {
    ball(o, [3.5, high - 5.4, mid + d * 6], [4.6, 3.4, 1.5], 7, q => old(q), [
      [1, 0, 0],
      [0, 0.94, d * 0.34],
      [0, -d * 0.34, 0.94],
    ]);
  }
};

/** The shroud, drawn only: long feathers off the hips, trailing past the tail over the legs. */
export const shroud = (o: number[], mid: number, high: number) => {
  for (let i = -4; i <= 4; i++) {
    plume(
      o,
      [5, high - 4.6 - 0.25 * Math.abs(i), mid + i * 2.4],
      [-1, -0.16, i * 0.085],
      44 - 2.2 * Math.abs(i) + 3 * rnd(i, 9),
      4.2,
      i * 0.1,
      0.34,
      16,
      true,
      500 + i,
    );
  }
};

/** Red's leg and arm, drawn only: the leg trails past the tail and hangs, the arm hangs before the head. */
export const limbs = (o: number[], mid: number, shoulder: Vec3) => {
  const hip: Vec3 = [1, 15.5, mid + 6.5];
  const knee: Vec3 = [-21, 8, mid + 9.5];
  const ankle: Vec3 = [-33, -12, mid + 8];
  ball(o, hip, [2, 2, 2], 4, q => old(q, 1.05));
  limb(o, hip, knee, 1.5, 1);
  limb(o, knee, ankle, 1.15);
  limb(o, ankle, [-39, -16, mid + 8.5], 0.7);
  const elbow: Vec3 = [70, -4, mid + 19];
  const wrist: Vec3 = [88, -13, mid + 13];
  limb(o, shoulder, elbow, 1.25, 0, true);
  limb(o, elbow, wrist, 1, 0, true);
  for (let f = -1; f <= 1; f++) {
    limb(o, wrist, [91.5 + (f ? 0 : 0.6), -19.5, mid + 13 + f * 1.5], 0.36);
  }
};
