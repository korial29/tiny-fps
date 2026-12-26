// The Dreadnought's head, sunk between its shoulders, and the missile racks on them.
import type { Vec3 } from '../mesh';
import { armour, hideOf, hull } from './barrel';
import { bar, bolts, decal, drum, flat, oblong, plate } from './forge';
import { by, sized, twin } from './bench';
import type { Build } from './bench';
import { JOINT as J } from './data/joints';
import { BROW, HEAD, JAW, RACK } from './data/hull';
import { COBALT, GUNMETAL, IRON, SLATE, PALE, RED, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { hazard } from './marks';

export const head: Build = b => {
  const o = b.on(J.HEAD);
  const hide = hideOf(HEAD);
  hull(o, HEAD, by(b, 10, 20, 30), by(b, 3, 7, 12), metal(IRON, b));
  armour(o, hide, BROW, sized(b, 0.07), coat(COBALT, b, 7));
  armour(o, hide, JAW, sized(b, 0.055), coat(SLATE, b, 7));
  armour(
    o,
    hide,
    [
      [80, 3.1],
      [280, 3.1],
      [280, 3.42],
      [80, 3.42],
    ],
    sized(b, 0.05),
    coat(SLATE, b, 8),
  );
  if (b.q) {
    // A sight on its right temple, a mast on its left.
    bar(
      o,
      [0.3, 3.42, -0.3],
      [0, 0, -1],
      [0, 1, 0],
      [
        [0.05, 0.05, 0],
        [0.055, 0.055, 0.03],
        [0.055, 0.055, 0.28],
        [0.04, 0.04, 0.33],
      ],
      0.02,
      metal(GUNMETAL, b, true),
    );
    drum(
      o,
      [-0.27, 3.36, -0.24],
      [-0.1, 1, 0.12],
      [
        [0.022, 0],
        [0.018, 0.16],
        [0.008, 0.18],
        [0.005, 0.5],
      ],
      by(b, 4, 6, 8),
      metal(STEEL, b),
    );
  }
};

const rackR: Build = b => {
  const [o, d] = [b.on(J.RACK_R), b.on(J.DOOR_R)];
  const { at, box, tubes, r, door } = RACK;
  const z: Vec3 = [0, 0, -1];
  const up: Vec3 = [0, 1, 0];
  bar(o, at as unknown as Vec3, z, up, box, 0.06, metal(IRON, b));
  const mouth = at[2] - box[box.length - 1][2];
  const face = flat([at[0], at[1], mouth], z, up);
  const cell = (k: number) => oblong(2 * k, 2 * k, k * 0.58);
  if (b.q) {
    for (const [u, v] of tubes) {
      // u goes to the right of who faces it: the rack's left.
      const c = face(u, v, 0);
      drum(
        o,
        c,
        z,
        [
          [r * 1.15, 0],
          [r * 1.15, 0.02],
          [r * 0.9, 0.003],
        ],
        by(b, 5, 5, 9),
        metal(GUNMETAL, b),
        [0, 1],
      );
      drum(
        o,
        c,
        z,
        [
          [r * 0.6, 0],
          [r * 0.55, 0.012],
          [0.004, 0.045],
        ],
        by(b, 4, 6, 9),
        coat(RED, b, 2),
        [0, 0],
      );
    }
  } else {
    decal(
      o,
      face,
      tubes.map(([u, v]) => cell(r).map(([x, y]) => [x + u, y + v] as const)),
      0.01,
      coat(RED, b, 2),
    );
  }
  const mid = at[2] - 0.47;
  const size = sized(b, 0.045);
  for (const s of [1, -1]) {
    const side = flat([at[0] + s * 0.235, at[1], mid - 0.09], [s, 0, 0], up);
    plate(o, side, oblong(0.46, 0.4, 0.07), size, coat(COBALT, b, 5));
    if (b.q > 1) {
      bolts(
        o,
        side,
        oblong(0.36, 0.3, 0.02).filter((_, i) => !(i & 1)),
        0.016,
        0.045,
        metal(STEEL, b),
      );
    }
  }
  plate(
    o,
    flat([at[0], at[1] + 0.262, mid - 0.09], up, z),
    oblong(0.36, 0.46, 0.07),
    { ...size, thick: 0.035 },
    coat(SLATE, b, 5),
  );
  // Its back: a plate and the vents of its motors.
  const rear = flat([at[0], at[1] - 0.01, at[2] - 0.03], [0, 0.12, 1], up);
  plate(o, rear, oblong(0.33, 0.36, 0.06), { ...size, thick: 0.05 }, coat(COBALT, b, 5));
  for (const u of b.q > 1 ? [-0.075, 0.075] : []) {
    drum(
      o,
      rear(u, 0, 0.045),
      [0, 0.12, 1],
      [
        [0.055, 0],
        [0.055, 0.04],
        [0.042, 0.04],
        [0.036, 0.01],
      ],
      by(b, 5, 7, 11),
      metal(GUNMETAL, b, true),
      [0, 1],
    );
  }
  // The cradle it tips on.
  bar(
    o,
    [at[0], 3.4, 0.36],
    z,
    up,
    [
      [0.16, 0.05, 0],
      [0.18, 0.07, 0.06],
      [0.18, 0.07, 0.46],
      [0.14, 0.04, 0.54],
    ],
    0.03,
    metal(GUNMETAL, b, true),
  );
  const lid = flat([at[0], at[1], mouth - 0.02], z, up);
  plate(d, lid, oblong(door[0], door[1], 0.05), sized(b, 0.045, true), coat(COBALT, b, 5));
  if (b.q) {
    hazard(d, (u, v, h) => lid(u, v - 0.17, h), 0.34, 0.09, 4, 0.049, b);
  }
  // The caps of its six cells, over the hazard line: it reads as a launcher shut.
  for (const [u, v] of [
    [-0.13, 0.15],
    [0, 0.15],
    [0.13, 0.15],
    [-0.13, 0.01],
    [0, 0.01],
    [0.13, 0.01],
  ]) {
    if (b.q) {
      drum(
        d,
        lid(u, v, 0.04),
        z,
        [
          [0.056, 0],
          [0.056, 0.022],
          [0.043, 0.026],
        ],
        by(b, 6, 6, 9),
        metal(PALE, b),
        [0, 0],
      );
      drum(
        d,
        lid(u, v, 0.04),
        z,
        [
          [0.043, 0.02],
          [0.03, 0.032],
        ],
        by(b, 5, 6, 9),
        coat(RED, b, 2),
        [0, 1],
      );
    } else {
      [
        [0.056, PALE],
        [0.04, RED],
      ].forEach(([k, rgb], i) =>
        decal(
          d,
          (x, y, h) => lid(x + u, y + v, h),
          [cell(k as number)],
          0.05 + i * 0.006,
          metal(rgb as Vec3, b),
        ),
      );
    }
  }
  drum(
    d,
    [at[0] - 0.17, 3.965, mouth - 0.015],
    [1, 0, 0],
    [
      [0.026, 0],
      [0.026, 0.34],
    ],
    by(b, 5, 8, 12),
    metal(STEEL, b, true),
  );
};
export const racks: Build = twin(rackR, [
  [J.RACK_R, J.RACK_L],
  [J.DOOR_R, J.DOOR_L],
]);
