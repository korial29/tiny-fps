// The barbed wire (shared/beachhead/wires.ts), a placeholder until its model: a coil along each
// strip over the ground, posts leaning out of it.
import type { WireRun } from '../../shared/assault/types';
import { gy } from '../../shared/beachhead/ground';
import type { Vec3 } from '../mesh';
import { tube } from '../shape/sweep';

/** Metres along a strip between two turns of the coil and between two posts, the points of a turn. */
const [TURN, POST, POINTS] = [0.6, 3, 9];
const [STEEL, RUST]: Vec3[] = [
  [0.34, 0.33, 0.32],
  [0.3, 0.2, 0.14],
];

export const wires = (runs: readonly WireRun[]): number[] => {
  const o: number[] = [];
  for (const { a, b, half, high } of runs) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.hypot(dx, dz);
    const at = (d: number, across: number, up: number): Vec3 => {
      const [x, z] = [a[0] + (dx * d + dz * across) / l, a[2] + (dz * d - dx * across) / l];
      return [x, gy(x, z) + up, z];
    };
    const n = Math.round((l / TURN) * POINTS);
    const coil = Array.from({ length: n + 1 }, (_, k) => {
      const t = (2 * Math.PI * k) / POINTS;
      return at((l * k) / n, half * 0.8 * Math.cos(t), high * (0.5 + 0.5 * Math.sin(t)));
    });
    tube(
      o,
      coil,
      () => [0.02],
      3,
      () => STEEL,
    );
    for (let d = 0.3; d < l; d += POST) {
      for (const s of [-1, 1]) {
        const post = [at(d, s * half * 0.5, -0.3), at(d, s * half * 0.85, high + 0.15)];
        tube(
          o,
          post,
          () => [0.045],
          5,
          () => RUST,
          [1, 0, 0],
        );
      }
    }
  }
  return o;
};
