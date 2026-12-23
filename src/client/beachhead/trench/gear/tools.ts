// The small things of the rounds, flat against their walls, which stop nobody: shovels and a pick, coils of cable,
// rolled stretchers, a lantern unlit, a water bag.
import { gy } from '../../../../shared/beachhead/ground';
import { ROUNDS } from '../../../../shared/beachhead/trenches';
import type { Vec3 } from '../../../mesh';
import { section } from '../../../shape/sweep';
import { flat } from '../../paint';
import { bar } from '../kit';
import { PAINTS } from './data';
import { cable, pole, turned, type At } from './kit';
import type { Steps } from '../../../render/detail/steps';

/** On the wall of round `k` at the angle `a` (from +x toward +z): along it, up from its floor, out from it. */
const wall = (k: number, a: number): At => {
  const { at, r } = ROUNDS[k];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const y0 = gy(at[0] + (r - 0.3) * c, at[1] + (r - 0.3) * s);
  return (x, y, z) => [
    at[0] + (r - 0.02 - z) * c - x * s,
    y0 + y,
    at[1] + (r - 0.02 - z) * s + x * c,
  ];
};
const shovel = (o: Steps, at: At, x: number) => {
  const t = (y: number, dx = 0): Vec3 => at(x + dx + 0.06 * y, y, 0.24 - 0.13 * y);
  pole(o, t(0.36), t(1.22), 0.017, PAINTS.sand, 6);
  pole(o, t(1.22, -0.07), t(1.22, 0.07), 0.016, PAINTS.dark, 6);
  const [a, b] = [t(0.03), t(0.4)];
  const n = at(0, 0, 1).map((v, k) => v - at(0, 0, 0)[k]) as Vec3;
  const side: Vec3 = [-n[2], 0, n[0]];
  bar(o, a, b, side, 0.1, 0.008, flat(PAINTS.drab), 0);
};
const coil = (o: Steps, at: At, x: number, y: number, r: number, rgb: number[]) => {
  const [c, u, v] = [at(x, y, 0.09), at(1, 0, 0), at(0, 0, 0)];
  const X = u.map((q, k) => q - v[k]) as Vec3;
  for (const k of [0, 1, 2]) {
    const l = section(c, X, [0, 1, 0], r - 0.025 * k, r - 0.02 * k, 14).map((p, i): Vec3 => [
      p[0],
      p[1] - 0.01 * Math.sin(3 * i + k),
      p[2],
    ]);
    cable(o, [...l, l[0]], 0.016, rgb, 5);
  }
  pole(o, at(x, y + r - 0.02, 0), at(x, y + r - 0.02, 0.15), 0.014, PAINTS.steel, 5);
};
/** A rolled stretcher stood on its poles' ends. */
const roll = (o: Steps, at: At, x: number) => {
  for (const d of [-0.05, 0.05]) {
    pole(o, at(x + d, 0, 0.24), at(x + d + 0.05, 1.95, 0.09), 0.02, PAINTS.sand, 6);
  }
  turned(
    o,
    at(x, 0.2, 0.225),
    at(x + 0.05, 1.75, 0.1),
    [
      [0, 0.06],
      [0.03, 0.09],
      [0.97, 0.09],
      [1, 0.06],
    ],
    flat(PAINTS.canvas),
    9,
  );
  for (const y of [0.55, 1.35]) {
    turned(
      o,
      at(x + 0.01, y, 0.2 - 0.03 * y),
      at(x + 0.012, y + 0.06, 0.195 - 0.03 * y),
      [
        [0, 0.098],
        [1, 0.098],
      ],
      flat(PAINTS.dark),
      9,
    );
  }
};

export const tools = (o: Steps) => {
  // The mortar pit, south-west and north-east of its middle.
  shovel(o, wall(0, 4.0), 0);
  shovel(o, wall(0, 4.0), 0.3);
  coil(o, wall(0, 0.55), 0, 1.3, 0.17, PAINTS.rope);
  // The dump.
  coil(o, wall(1, 5.35), 0, 1.35, 0.18, PAINTS.rope);
  shovel(o, wall(1, 0.15), 0);
  // The radio post: cable on its hooks.
  coil(o, wall(2, 5.75), 0, 1.35, 0.2, PAINTS.cable);
  coil(o, wall(2, 5.62), 0, 1.25, 0.16, PAINTS.cable);
  coil(o, wall(2, 3.02), 0, 1.35, 0.19, PAINTS.dark);
  // The gun: shovels for its spades.
  shovel(o, wall(3, 5.75), 0);
  shovel(o, wall(3, 5.75), 0.35);
  coil(o, wall(3, 3.25), 0, 1.3, 0.2, PAINTS.rope);
  // The aid post.
  roll(o, wall(4, 0.02), 0);
  roll(o, wall(4, 0.02), 0.32);
};
