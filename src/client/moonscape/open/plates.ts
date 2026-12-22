// What men laid on the open Tranquility's ground, drawn: the squares' concrete, the raised pads' and the
// bridges' steel, their paint; the lights along the ways; the ships' pads and the jeeps' bays
// (gen/open/pools.ts).
import type { OpenDef } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { flat } from '../../open/kit';
import { vertex } from '../../shape/emit';
import { texLevel } from '../../shape/textured';
import { AMBER, BAY, BEACON, DARK, KERB, LIFT, ORANGE, PAD, WHITE } from './data';

const TAU = 2 * Math.PI;

/** The plates into `o`, each in its texture and its tint (`light` packs it, shape/textured.ts lightOf()); a square's edge in steel. */
export const plates = (o: number[], open: OpenDef, light: (tint?: Vec3) => number) => {
  for (const { q, h, top, tint, surf } of open.floors) {
    if (top === TEX.STONE) {
      continue;
    }
    const y = open.ground + h;
    texLevel(o, q[0], q[1], q[2], q[3], y, top, light(tint));
    if (surf === SURF.PLAZA) {
      const t = 0.35;
      const [a, b, c, d] = q;
      for (const s of [
        [a, b, c, b + t],
        [a, d - t, c, d],
        [a, b + t, a + t, d - t],
        [c - t, b + t, c, d - t],
      ]) {
        flat(o, s, y + 0.012, KERB, -1);
      }
    }
  }
};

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
const pad = (o: number[], [x, y, z]: readonly number[]) => {
  ring(o, [x, y + 0.018, z], PAD.r, PAD.r, () => DARK);
  ring(o, [x, y + LIFT + 0.01, z], PAD.r, 0.35, i => ((i >> 1) % 2 ? DARK : AMBER));
  for (const r of PAD.rings) {
    ring(o, [x, y + LIFT + 0.01, z], r, PAD.w, () => WHITE);
  }
  // The H across its middle.
  for (const q of [
    [-1.5, -1.9, -1.05, 1.9],
    [1.05, -1.9, 1.5, 1.9],
    [-1.05, -0.22, 1.05, 0.22],
  ]) {
    flat(o, [x + q[0], z + q[1], x + q[2], z + q[3]], y + LIFT + 0.01, WHITE, -1);
  }
  for (let i = 0; i < PAD.lamps; i++) {
    const a = ((i + 0.5) / PAD.lamps) * TAU;
    const [u, v] = [x + Math.cos(a) * 5.4, z + Math.sin(a) * 5.4];
    const s = 0.14;
    const rgb = i % 4 ? BEACON.rgb : [1.6, 0.45, 0.1];
    flat(o, [u - s, v - s, u + s, v + s], y + LIFT + 0.02, rgb, -2);
  }
};

/** The paint and the lights into `o`. */
export const marks = (o: number[], open: OpenDef) => {
  for (const { q, h, k } of open.marks) {
    const y = open.ground + h + LIFT;
    if (k === 'inlay') {
      flat(o, q, y, AMBER, -1);
    } else if (k === 'edge') {
      // A way on the bare ground has no line: a lamp sunk every few metres.
      const [w, l] = [q[2] - q[0], q[3] - q[1]];
      const long = Math.max(w, l);
      const n = Math.max(1, Math.round(long / BEACON.every));
      for (let i = 0; i < n; i++) {
        const s = (long * (i + 0.5)) / n;
        const [x, z] = w > l ? [q[0] + s, (q[1] + q[3]) / 2] : [(q[0] + q[2]) / 2, q[1] + s];
        const r = BEACON.half;
        flat(o, [x - 2 * r, z - 2 * r, x + 2 * r, z + 2 * r], y - 0.01, KERB, -1);
        flat(o, [x - r, z - r, x + r, z + r], y, BEACON.rgb, -2);
      }
    }
  }
  for (const { planes, cars } of open.pools) {
    for (const p of planes) {
      pad(o, p);
    }
    for (const [x, y, z] of cars) {
      const { w, l, t } = BAY;
      flat(o, [x - w, z - l, x + w, z + l], y + 0.018, DARK, -1);
      for (const q of [
        [x - w, z - l, x - w + t, z + l],
        [x + w - t, z - l, x + w, z + l],
        [x - w + t, z - l, x + w - t, z - l + t],
        [x - w + t, z + l - t, x + w - t, z + l],
      ]) {
        flat(o, q, y + LIFT + 0.01, ORANGE, -1);
      }
    }
  }
};
