// On the Hyoko ship's back: the spine in two steps with its light and its stroke of paint, the two round thrusters
// over the portal and the sensors' hood between them, which bears the emblem.
import type { Vec3 } from '../../mesh';
import { lathed, paired } from '../../caves/ship/kit';
import { piece } from '../../emblem/emit';
import {
  BLACK,
  CYAN,
  CYAN_DEEP,
  FROST,
  INK,
  LAMP,
  SLATE,
  SNOW,
  SPINE,
  STEEL,
  THRUST,
} from './data';
import { bar, cut } from '../lathe';
import { box, drawn } from '../solid';
import type { Quad } from '../solid';
import { eye, flat, shell } from './shell';

const BACK: Vec3 = [0, 0, 1];

export const back = (out: number[], lod: number, paint: number[]) => {
  const { low, high, stripe } = SPINE;
  const fine = lod > 2;
  const bevel = fine ? 0.035 : 0;
  if (lod) {
    drawn(out, low.at, 'x', -low.x, low.x, SLATE, { bevel, but: [2] });
  }
  drawn(out, high.at, 'x', -high.x, high.x, lod ? SNOW : SLATE, { bevel, but: [2] });
  const top = high.at[2][1] + 0.006;
  const [z0, z1] = stripe.z;
  const line: Quad = [
    [-stripe.x, top, z1],
    [stripe.x, top, z1],
    [stripe.x, top, z0],
    [-stripe.x, top, z0],
  ];
  if (!lod) {
    flat(out, line, [0, 0, 1], paint);
    return;
  }
  shell(out, line, paint, { from: [0, 0, 1], t: 0.02, lod, seed: 471 });
  // The same stroke down its raked front.
  const [, foot, brow] = high.at;
  const at = (t: number, x: number): Vec3 => [
    x,
    foot[1] + (brow[1] - foot[1]) * t + 0.01,
    foot[0] + (brow[0] - foot[0]) * t - 0.01,
  ];
  const rake: Quad = [
    at(0.12, -stripe.x),
    at(0.12, stripe.x),
    at(0.9, stripe.x),
    at(0.9, -stripe.x),
  ];
  flat(out, rake, [0, 3, 2], paint);
  hood(out, lod);
  paired(out, o => {
    // The light along the step.
    const side: Quad = [
      [high.x + 0.012, 3.685, 3.7],
      [high.x + 0.012, 3.685, -0.5],
      [high.x + 0.012, 3.72, -0.5],
      [high.x + 0.012, 3.72, 3.7],
    ];
    flat(o, side, [0, 3.7, 1], CYAN, -2);
    thruster(o, lod);
    if (fine) {
      close(o);
    }
  });
};

const thruster = (o: number[], lod: number) => {
  const { x, y, r, z } = THRUST;
  const fine = lod > 2;
  const n = fine ? 16 : 8;
  const c: Vec3 = [x, y, z[0]];
  const long = z[1] - z[0];
  const body = [
    [r * 0.45, -0.34],
    [r * 0.95, 0],
    [r, 0.5],
    [r, long - 0.12],
    [r * 0.88, long],
    [r * 0.7, long],
    [r * 0.62, long - 0.14],
  ] as const;
  cut(o, fine ? body : body.slice(1), n, c, BACK, k => {
    const own = fine ? k : k + 1;
    return [SLATE, INK, SNOW, STEEL, STEEL, BLACK][own];
  });
  // Its flame's seat.
  const mouth: Vec3 = [x, y, z[1] - (fine ? 0.12 : 0.02)];
  eye(o, mouth, BACK, r * 0.64, n);
  // The saddle it sits in.
  box(o, [x, 3.42, (z[0] + z[1]) / 2 + 0.2], [0.13, 0.08, long / 2 - 0.35], SLATE, { but: [0, 1] });
  if (!fine) {
    return;
  }
  bar(o, [x, y, mouth[2]], [x, y, z[1] - 0.03], [0.05, 0.02], 8, BLACK, 'b');
  for (const d of [0.62, 0.95, long - 0.2]) {
    const hoop = [
      [r + 0.012, d],
      [r + 0.012, d + 0.05],
    ] as const;
    lathed(o, hoop, n, c, BACK, { rgb: d > 1 ? CYAN_DEEP : SLATE, l: d > 1 ? -2 : -1 });
  }
};

/** The hood that ends the spine between the thrusters: flat behind, for the emblem; its lamps look down the ramp. */
const hood = (out: number[], lod: number) => {
  const fine = lod > 2;
  const at = [
    [3.9, 3.4],
    [4.575, 3.4],
    [4.575, 3.87],
    [4.45, 3.93],
    [3.9, 3.78],
  ] as const;
  drawn(out, at, 'x', -0.4, 0.4, SNOW, { bevel: fine ? 0.03 : 0, but: [2, 6] });
  paired(out, o => {
    const z = 4.577;
    const lamp = (x: number, h: number, d: number): Vec3[] => [
      [0.31 - x, 3.63 - h, z + d],
      [0.31 + x, 3.63 - h, z + d],
      [0.31 + x, 3.63 + h, z + d],
      [0.31 - x, 3.63 + h, z + d],
    ];
    piece(o, lamp(0.045, 0.17, 0), BACK, BLACK);
    piece(o, lamp(0.025, 0.14, 0.004), BACK, LAMP, -2);
  });
};

/** Seen close: the spine's vents, its small hatches, two folded aerials along the roof. */
const close = (o: number[]) => {
  const { low, high } = SPINE;
  for (let k = 0; k < 5; k++) {
    const z = 0.6 + k * 0.62;
    const at = (d: number): Quad => [
      [high.x + d, 3.77, z + 0.2],
      [high.x + d, 3.77, z - 0.2],
      [high.x + d, 3.89, z - 0.16],
      [high.x + d, 3.89, z + 0.16],
    ];
    flat(o, at(0.004), [0, 3.8, z], k % 2 ? FROST : BLACK);
    if (k % 2 === 0) {
      for (const h of [3.8, 3.83, 3.86]) {
        box(o, [high.x + 0.012, h, z], [0.012, 0.007, 0.16], SLATE, { foot: 1, but: [2, 4, 5] });
      }
    }
  }
  bar(o, [low.x + 0.06, 3.47, 2.3], [low.x + 0.06, 3.5, -0.6], [0.028, 0.012], 6, STEEL, true);
  box(o, [low.x + 0.06, 3.45, 2.32], [0.05, 0.05, 0.09], SLATE, { bevel: 0.018 });
};
