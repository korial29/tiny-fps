// The radio post's aerials (shared/beachhead/gear.ts): the mast and its guys, the dish on its tripod.
import { GEAR, gearFloor } from '../../../../shared/beachhead/gear';
import { gy } from '../../../../shared/beachhead/ground';
import { basis, type Vec3 } from '../../../mesh';
import { lathe } from '../../../shape/lathe';
import { flat } from '../../paint';
import { always } from '../kit';
import { spoilAt } from '../field';
import { MAST, PAINTS } from './data';
import { block, cable, pole, stand, turned } from './kit';
import type { Steps } from '../../../render/detail/steps';

/** The telescopic mast on its tripod foot, its aerials, its guys to pins in the bank. */
export const mast = (o: Steps) => {
  const at = stand(GEAR.mast);
  const { steel, drab, olive, dark } = PAINTS;
  const h = MAST.high;
  const [r0, r1] = MAST.r;
  for (const [a, b, r] of [
    [0, 0.42, r0],
    [0.41, 0.74, (r0 + r1) / 2],
    [0.73, 1, r1],
  ]) {
    turned(
      o,
      at(0, a * h - 0.05, 0),
      at(0, b * h, 0),
      [
        [0, r],
        [0.96, r],
        [0.965, r + 0.014],
        [1, r + 0.014],
      ],
      flat(drab),
      9,
    );
  }
  turned(
    o,
    at(0, -0.04, 0),
    at(0, 0.05, 0),
    [
      [0, 0.13],
      [0.7, 0.12],
      [1, 0.07],
    ],
    flat(steel),
    10,
  );
  // Two crossed dipoles, a panel aerial, a whip.
  const top = h - 0.1;
  for (const [y, dx, dz] of [
    [top, 0.75, 0],
    [top - 0.55, 0, 0.75],
  ]) {
    pole(o, at(-dx, y, -dz), at(dx, y, dz), 0.016, steel, 6);
    for (const s of [-1, 1]) {
      pole(o, at(s * dx, y - 0.32, s * dz), at(s * dx, y + 0.32, s * dz), 0.013, steel, 6);
    }
  }
  block(o, at, [-0.2, top - 1.3, -0.1], [-0.13, top - 0.8, 0.1], flat(olive), 0.02);
  pole(o, at(0, h, 0), at(0, h + 1.1, 0), 0.009, dark, 5);
  const y0 = gearFloor(GEAR.mast);
  const ends: Vec3[] = [
    [-1.6, 0, -2.4],
    [1.9, 0, -2.2],
    [-2.3, 0, 2.4],
    [2.7, 0, 1.2],
  ];
  for (const [dx, , dz] of ends) {
    // Out past the wall: to the bank, never across the floor at a man's height.
    const k = MAST.guys / 1.55;
    const [x, z] = [GEAR.mast.at[0] + dx * k, GEAR.mast.at[1] + dz * k];
    const y = Math.max(spoilAt(x, z)[0], gy(x, z)) - y0;
    const end = at(dx * k, y, dz * k);
    cable(o, [at(0, 0.73 * h, 0), end], 0.008, PAINTS.rope, 3);
    pole(o, [end[0], end[1] - 0.15, end[2]], [end[0], end[1] + 0.12, end[2]], 0.02, steel, 5);
  }
};

export const dish = (o: Steps) => {
  const at = stand(GEAR.dish);
  const { steel, sand, dark, olive } = PAINTS;
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * Math.PI) / 3 + 0.5;
    pole(o, at(0, 0.6, 0), at(0.33 * Math.cos(a), 0, 0.33 * Math.sin(a)), 0.02, steel, 6);
  }
  block(o, at, [-0.09, 0.55, -0.09], [0.09, 0.78, 0.09], flat(olive), 0.02);
  // Open to the sky over the hill's back; seen from both sides.
  always(o, at(0, 0, 0), v =>
    lathe(
      v,
      [
        [0, -0.03],
        [0.2, 0.0],
        [0.34, 0.07],
        [0.42, 0.14],
        [0.425, 0.16],
        [0.34, 0.09],
        [0.2, 0.02],
        [0, -0.01],
      ],
      2,
      at(0, 0.88, 0),
      sand,
      -1,
      basis(-Math.PI / 2 - 0.5, 0.75),
      1,
      8,
    ),
  );
  const [fx, fy, fz] = [0.24, 1.18, 0.12];
  pole(o, at(0.02, 0.8, 0.02), at(fx, fy, fz), 0.012, steel, 5);
  turned(
    o,
    at(fx, fy, fz),
    at(fx - 0.05, fy - 0.06, fz - 0.03),
    [
      [0, 0.035],
      [1, 0.045],
    ],
    flat(dark),
    8,
  );
};
