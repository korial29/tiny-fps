// The radio post's equipment (shared/beachhead/gear.ts): the sets on a folding table, a generator,
// jerrycans, and the cables from them to the aerials (mast.ts).
import { GEAR } from '../../../../shared/beachhead/gear';
import { gy } from '../../../../shared/beachhead/ground';
import type { Vec3 } from '../../../mesh';
import { flat } from '../../paint';
import { plank } from '../kit';
import { CRATE, PAINTS } from './data';
import { block, cable, casing, hung, moved, pole, stand, turned, type At } from './kit';
import type { Steps } from '../../../render/detail/steps';

const knob = (o: Steps, at: At, x: number, y: number, z: number, r: number) =>
  turned(
    o,
    at(x, y, z),
    at(x, y, z + 0.028),
    [
      [0, r],
      [0.8, r],
      [1, 0.8 * r],
    ],
    flat(PAINTS.dark),
    8,
  );

/** A radio set `w` m wide on the table: its case, the recessed face, dial, knobs, handles. */
const set = (o: Steps, at: At, w: number, h: number, rgb: number[]) => {
  block(o, at, [-w / 2, 0, -0.2], [w / 2, h, 0.15], flat(rgb), 0.02);
  block(
    o,
    at,
    [-w / 2 + 0.03, 0.03, 0.14],
    [w / 2 - 0.03, h - 0.03, 0.162],
    flat(PAINTS.dark),
    0.006,
  );
  block(
    o,
    at,
    [-w / 2 + 0.06, h * 0.52, 0.16],
    [w * 0.1, h * 0.8, 0.17],
    flat([0.1, 0.13, 0.1]),
    0.004,
  );
  for (const k of [0, 1, 2]) {
    knob(o, at, -w / 2 + 0.09 + k * 0.085, h * 0.28, 0.16, 0.022);
  }
  knob(o, at, w * 0.3, h * 0.5, 0.16, 0.045);
  for (const x of [-w / 2 + 0.014, w / 2 - 0.014]) {
    cable(
      o,
      [at(x, h * 0.2, 0.15), at(x, h * 0.24, 0.19), at(x, h * 0.76, 0.19), at(x, h * 0.8, 0.15)],
      0.009,
      PAINTS.steel,
      5,
    );
  }
};
const radios = (o: Steps) => {
  const at = stand(GEAR.radios);
  const [w, d] = GEAR.radios.half;
  for (let i = 0; i < 4; i++) {
    const z = -d + 0.1 + i * 0.2;
    plank(o, at(-w, 0.78, z), at(w, 0.78, z), [0, 0, 1], 0.097, 0.018, CRATE.light, 100 + i);
  }
  for (const x of [-w + 0.12, w - 0.12]) {
    for (const s of [-1, 1]) {
      pole(o, at(x, -0.05, s * (d - 0.05)), at(x, 0.76, -s * (d - 0.08)), 0.02, PAINTS.steel, 6);
    }
    pole(o, at(x, 0.36, -0.03), at(x, 0.36, 0.03), 0.03, PAINTS.dark, 6);
  }
  pole(o, at(-w + 0.12, 0.36, 0), at(w - 0.12, 0.36, 0), 0.014, PAINTS.steel, 5);
  // Its batteries' cases under it.
  casing(o, at, [-0.62, -0.32, 0.02, 0.18], 0, 0.42, PAINTS.olive);
  casing(o, at, [0.08, -0.32, 0.6, 0.12], 0, 0.36, PAINTS.sand);
  set(o, moved(at, -0.62, 0.8, -0.16), 0.6, 0.36, PAINTS.olive);
  set(o, moved(at, -0.02, 0.8, -0.17), 0.5, 0.24, PAINTS.sand);
  set(o, moved(at, -0.02, 1.045, -0.17), 0.46, 0.17, PAINTS.olive);
  // A rugged computer open beside them, dark; a handset off its hook; papers.
  block(
    o,
    moved(at, 0.62, 0.8, 0.02),
    [-0.2, 0, -0.13],
    [0.2, 0.035, 0.15],
    flat(PAINTS.dark),
    0.01,
  );
  const lid = moved(at, 0.62, 0.835, -0.12);
  plate(o, lid, 0.2, 0.27, 0.09);
  cable(
    o,
    [at(-0.3, 0.83, 0.2), at(-0.22, 0.845, 0.23), at(-0.13, 0.83, 0.26)],
    0.02,
    PAINTS.dark,
    6,
  );
  cable(
    o,
    [at(-0.13, 0.82, 0.26), at(0.0, 0.81, 0.31), at(0.12, 0.81, 0.2), at(0.05, 0.86, 0.0)],
    0.007,
    PAINTS.cable,
    4,
  );
  block(
    o,
    moved(at, 0.98, 0.798, 0.08),
    [-0.1, 0, -0.15],
    [0.09, 0.008, 0.14],
    flat(PAINTS.linen),
    0,
  );
};
/** The computer's lid, leaning back: a panel with its dark screen. */
const plate = (o: Steps, at: At, w: number, h: number, back: number) => {
  const p = (u: number, v: number, q: number): Vec3 => at(u, v * h + q * 0.3, -v * back + q);
  pane(o, p(-w, 0.5, 0), p(w, 0.5, 0), h / 2, 0.012, PAINTS.dark);
  pane(
    o,
    p(-w + 0.03, 0.52, 0.013),
    p(w - 0.03, 0.52, 0.013),
    h / 2 - 0.03,
    0.003,
    [0.06, 0.08, 0.075],
  );
};
/** A thin panel from `a` to `b`, `h` m up and down it, leaning as the lid does. */
const pane = (o: Steps, a: Vec3, b: Vec3, h: number, t: number, rgb: number[]) =>
  block(
    o,
    (x, y, z) => [a[0] + (b[0] - a[0]) * x, a[1] + y - z * 0.3, a[2] + z - y * 0.33],
    [0, -h, -t],
    [1, h, t],
    flat(rgb),
    0,
  );

const generator = (o: Steps) => {
  const at = stand(GEAR.generator);
  const [w, d] = GEAR.generator.half;
  const { olive, drab, steel, dark } = PAINTS;
  // The tube frame round it, two hoops and their ties.
  for (const x of [-w + 0.03, w - 0.03]) {
    cable(
      o,
      [
        at(x, 0.02, -d + 0.1),
        at(x, 0.02, d - 0.1),
        at(x, 0.1, d - 0.02),
        at(x, 0.74, d - 0.02),
        at(x, 0.85, d - 0.12),
        at(x, 0.85, -d + 0.12),
        at(x, 0.74, -d + 0.02),
        at(x, 0.1, -d + 0.02),
        at(x, 0.02, -d + 0.1),
      ],
      0.024,
      steel,
      6,
    );
  }
  for (const [y, z] of [
    [0.85, -d + 0.14],
    [0.85, d - 0.14],
    [0.03, -d + 0.12],
    [0.03, d - 0.12],
  ]) {
    pole(o, at(-w + 0.03, y, z), at(w - 0.03, y, z), 0.022, steel, 6);
  }
  block(o, at, [-w + 0.07, 0.09, -d + 0.09], [w - 0.07, 0.5, d - 0.09], flat(drab), 0.03, true);
  // The tank over it, its cap; the panel toward the round's middle; the exhaust and the cooling slats.
  block(o, at, [-w + 0.06, 0.53, -d + 0.1], [w - 0.06, 0.8, d - 0.16], flat(olive), 0.07, true);
  turned(
    o,
    at(0, 0.79, 0.1),
    at(0, 0.85, 0.1),
    [
      [0, 0.06],
      [0.8, 0.06],
      [1, 0.045],
    ],
    flat(dark),
    10,
  );
  block(o, at, [-w + 0.045, 0.16, -0.02], [-w + 0.075, 0.46, 0.4], flat(dark), 0.005, true);
  for (const z of [0.07, 0.19, 0.31]) {
    turned(
      o,
      at(-w + 0.05, 0.27, z),
      at(-w + 0.025, 0.27, z),
      [
        [0, 0.036],
        [1, 0.03],
      ],
      flat(steel),
      8,
    );
  }
  for (let k = 0; k < 6; k++) {
    const y = 0.17 + 0.05 * k;
    block(o, at, [-w + 0.055, y, -0.42], [-w + 0.075, y + 0.025, -0.1], flat(dark), 0, true);
  }
  pole(o, at(0.12, 0.4, -d + 0.1), at(0.12, 0.42, -d + 0.0), 0.05, dark, 8);
};

/** Five jerrycans in a row, one lying across them. */
const cans = (o: Steps) => {
  const at = stand(GEAR.cans);
  for (let i = 0; i < 5; i++) {
    const c = moved(at, 0.01 * (i % 2), 0, -0.4 + 0.2 * i);
    const rgb = i % 3 === 1 ? PAINTS.sand : PAINTS.olive;
    block(o, c, [-0.17, 0, -0.08], [0.17, 0.41, 0.08], flat(rgb), 0.035);
    for (const s of [-1, 1]) {
      pole(
        o,
        c(-0.11, 0.08, s * 0.08),
        c(0.11, 0.32, s * 0.08),
        0.012,
        rgb.map(v => v * 0.8),
        4,
      );
      pole(
        o,
        c(0.11, 0.08, s * 0.08),
        c(-0.11, 0.32, s * 0.08),
        0.012,
        rgb.map(v => v * 0.8),
        4,
      );
    }
    for (const z of [-0.045, 0, 0.045]) {
      cable(
        o,
        [c(-0.09, 0.4, z), c(-0.07, 0.465, z), c(0.06, 0.465, z), c(0.08, 0.4, z)],
        0.011,
        rgb,
        4,
      );
    }
    turned(
      o,
      c(0.13, 0.39, 0),
      c(0.155, 0.47, 0),
      [
        [0, 0.035],
        [1, 0.03],
      ],
      flat(PAINTS.dark),
      7,
    );
  }
};

/** The cables on the ground: from the generator to the sets, from the sets to the mast and the dish. */
export const cables = (o: Steps) => {
  const ground = (pts: [number, number][]) => pts.map(([x, z]): Vec3 => [x, gy(x, z) + 0.045, z]);
  const table = stand(GEAR.radios);
  const { mast: m, dish: d } = GEAR;
  cable(
    o,
    [
      stand(GEAR.generator)(-0.38, 0.27, 0.07),
      ...ground([
        [135.68, 82.4],
        [135.55, 81.7],
        [135.62, 81.1],
        [135.35, 80.7],
      ]),
      table(0.95, 0.5, -0.3),
      table(0.4, 0.84, -0.36),
    ],
    0.016,
    PAINTS.cable,
  );
  cable(
    o,
    [
      ...hung(table(-0.6, 1.1, -0.38), stand(m)(0.06, 0.95, 0), 0.25),
      stand(m)(0.06, 3, 0.02),
      stand(m)(0.05, 5.4, 0),
    ],
    0.012,
    PAINTS.cable,
  );
  cable(
    o,
    [
      stand(d)(0, 0.56, 0.05),
      ...ground([
        [134.35, 86.35],
        [135.1, 86.1],
        [135.9, 85.3],
        [136.55, 84.2],
        [136.6, 83.2],
      ]),
      stand(GEAR.generator)(0.2, 0.3, 0.58),
    ],
    0.012,
    PAINTS.cable,
  );
};

/** The radio post's large pieces but its aerials (mast.ts). */
export const radio = (o: Steps) => {
  for (const piece of [radios, generator, cans]) {
    piece(o);
  }
};
