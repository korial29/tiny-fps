// The Krigare's chest: planks bound in alloy.
import type { Vec3 } from '../../../mesh';
import { patch } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { strip, turned } from '../walls';
import { forged, line } from './alloy';

/** A chest of planks in iron: straps, corner plates, a lock; its lid round. */
export const trunk = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const wood: Ink = { ...s.of('wood', 0.8 + 0.2 * chance(...at)), to };
  const iron = forged(s, 1.15, to);
  const e = Math.min(0.32, b * 0.5);
  const y = h - e;
  slab(wood, [-a + 0.02, 0, -b + 0.02], [a - 0.02, y, b - 0.02], 0.03);
  const over: [number, number][] = [
    [-b, y - 0.04],
    [-b, y + e * 0.35],
    [-b * 0.62, y + e * 0.85],
    [0, h],
    [b * 0.62, y + e * 0.85],
    [b, y + e * 0.35],
    [b, y - 0.04],
  ];
  // The lid: a barrel along x, closed at its ends.
  const arch = (k: Ink, x0: number, x1: number, off: number) => {
    for (let i = 0; i + 1 < over.length; i++) {
      const [[z0, y0], [z1, y1]] = [over[i], over[i + 1]];
      const g = Math.hypot(z1 - z0, y1 - y0);
      const n: Vec3 = [0, (z1 - z0) / g, (y0 - y1) / g];
      const v = (x: number, z: number, q: number) =>
        [[x, q + n[1] * off, z + n[2] * off] as Vec3, n, x, z + q] as const;
      patch(k, [v(x0, z0, y0), v(x1, z0, y0), v(x1, z1, y1), v(x0, z1, y1)]);
    }
  };
  arch(wood, -a, a, 0);
  for (const q of [-1, 1]) {
    const mid: Vec3 = [q * a, y, 0];
    for (let i = 0; i + 1 < over.length; i++) {
      const v = ([z, u]: readonly number[]) =>
        [[q * a, u, z] as Vec3, [q, 0, 0] as Vec3, z, u] as const;
      patch(wood, [[mid, [q, 0, 0], 0, y], v(over[i]), v(over[i + 1]), v(over[i + 1])]);
    }
  }
  const n = Math.max(2, Math.round(l / 0.9));
  for (let i = 0; i <= n; i++) {
    const x = -a + 0.12 + ((l - 0.24) * i) / n;
    arch(iron, x - 0.05, x + 0.05, 0.012);
    for (const q of [-1, 1]) {
      const k: Ink = { ...iron, to: turned(to, q, b) };
      strip(k, [q * x - 0.05, 0.02], [q * x + 0.05, y - 0.02], 0.008);
    }
  }
  for (const q of [-1, 1]) {
    const k: Ink = { ...iron, to: turned(to, q, b) };
    // A line in each of its bays.
    for (let i = 0; i < n; i++) {
      const x = -a + 0.12 + ((l - 0.24) * (i + 0.5)) / n;
      line(
        s,
        turned(to, q, b),
        [
          [x - 0.18, y * 0.5],
          [x + 0.18, y * 0.5],
        ],
        -0.012,
        0.03,
      );
    }
    strip(k, [-a, 0.02], [a, 0.12], 0.014);
    strip(k, [-a, y - 0.12], [a, y - 0.03], 0.014);
    slab(k, [-0.1, y - 0.24, 0], [0.1, y + 0.02, 0.04], 0.015);
  }
};
