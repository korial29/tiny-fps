// The motor pools of the open maps (gen/open/pools.ts), drawn: a ship's pad, its rings and its lamps, a
// jeep's bay, in a setting's own colours (Tranquility's, Landfall's).
import type { OpenDef } from '../../shared/gen/open/types';
import type { Vec3 } from '../mesh';
import { vertex } from '../shape/emit';
import { BAY, LIFT, PAD } from './data';
import { flat } from './kit';

const TAU = 2 * Math.PI;

/** A setting's colours: the pads' ground, their lines, a pad's edge, a bay's frame, the lamps' glow. */
export interface Coat {
  ground: Vec3;
  line: Vec3;
  edge: Vec3;
  bay: Vec3;
  lamp: Vec3;
}

/** A flat ring round (x, z), a colour a side by `rgb`. */
const ring = (
  o: number[],
  [x, y, z]: readonly number[],
  r: number,
  w: number,
  rgb: (i: number) => number[],
) => {
  const at = (i: number, s: number): Vec3 => {
    const a = (i / PAD.sides) * TAU;
    return [x + Math.cos(a) * s, y, z + Math.sin(a) * s];
  };
  for (let i = 0; i < PAD.sides; i++) {
    const c = [at(i, r - w), at(i + 1, r - w), at(i + 1, r), at(i, r)];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      vertex(o, c[k], [0, 1, 0], rgb(i), -1);
    }
  }
};

/** A ship's pad: a dark disc, its rings, its lamps. */
const pad = (o: number[], [x, y, z]: readonly number[], { ground, line, edge, lamp }: Coat) => {
  ring(o, [x, y + 0.018, z], PAD.r, PAD.r, () => ground);
  ring(o, [x, y + LIFT + 0.01, z], PAD.r, 0.35, i => ((i >> 1) % 2 ? ground : edge));
  for (const r of PAD.rings) {
    ring(o, [x, y + LIFT + 0.01, z], r, PAD.w, () => line);
  }
  // The H across its middle.
  for (const q of [
    [-1.5, -1.9, -1.05, 1.9],
    [1.05, -1.9, 1.5, 1.9],
    [-1.05, -0.22, 1.05, 0.22],
  ]) {
    flat(o, [x + q[0], z + q[1], x + q[2], z + q[3]], y + LIFT + 0.01, line, -1);
  }
  for (let i = 0; i < PAD.lamps; i++) {
    const a = ((i + 0.5) / PAD.lamps) * TAU;
    const [u, v] = [x + Math.cos(a) * 5.4, z + Math.sin(a) * 5.4];
    const s = 0.14;
    const rgb = i % 4 ? lamp : [1.6, 0.45, 0.1];
    flat(o, [u - s, v - s, u + s, v + s], y + LIFT + 0.02, rgb, -2);
  }
};

/** Every pad and bay into `o`. */
export const pads = (o: number[], open: OpenDef, coat: Coat) => {
  for (const { planes, cars } of open.pools) {
    for (const p of planes) {
      pad(o, p, coat);
    }
    for (const [x, y, z] of cars) {
      const { w, l, t } = BAY;
      flat(o, [x - w, z - l, x + w, z + l], y + 0.018, coat.ground, -1);
      for (const q of [
        [x - w, z - l, x - w + t, z + l],
        [x + w - t, z - l, x + w, z + l],
        [x - w + t, z - l, x + w - t, z - l + t],
        [x - w + t, z + l - t, x + w - t, z + l],
      ]) {
        flat(o, q, y + LIFT + 0.01, coat.bay, -1);
      }
    }
  }
};
