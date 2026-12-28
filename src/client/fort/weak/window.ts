// The loft's window: a steel frame, its bars and its panes; broken, the frame with its teeth of glass, and the
// panes on the cornice and on the loft's floor, drawn only.
import type { Weak } from '../../../shared/infiltration/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { patch } from '../../shape/rounded';
import { facet, slab } from '../../yard/kit';
import { chance } from '../stuff';
import type { Stuff } from '../stuff';

/** The frame's width, and where the panes stand in the wall's thickness. */
const W = 0.07;
const DEEP = 0.16;
/** The bars across: one up its middle, two level. */
export const barsOf = (
  { min, max }: Weak,
  n: { z: number; y: number } = { z: 1, y: 2 },
): { z: number[]; y: number[] } => {
  const cut = (k: number, a: number) =>
    Array.from({ length: k }, (_, i) => min[a] + ((max[a] - min[a]) * (i + 1)) / (k + 1));
  return { z: cut(n.z, 2), y: cut(n.y, 1) };
};

const frame = (s: Stuff, weak: Weak, whole: boolean) => {
  const { min, max } = weak;
  const [x0, x1] = [min[0] + DEEP - 0.04, min[0] + DEEP + 0.04];
  const own = s.dress.weak?.window;
  const k = s.part('frame', 'iron', 0.8, TEX.STEEL);
  slab(k, [x0, min[1], min[2]], [x1, min[1] + W, max[2]], 0.012);
  slab(k, [x0, max[1] - W, min[2]], [x1, max[1], max[2]], 0.012);
  slab(k, [x0, min[1], min[2]], [x1, max[1], min[2] + W], 0.012);
  slab(k, [x0, min[1], max[2] - W], [x1, max[1], max[2]], 0.012);
  // Its stone sill, a hand out over the cornice.
  slab(
    s.of('bunker', 1.05),
    [min[0] - 0.1, min[1] - 0.12, min[2] - 0.14],
    [min[0] + 0.03, min[1] + 0.02, max[2] + 0.14],
    0.03,
  );
  const { z, y } = barsOf(weak, own);
  const t = own?.t ?? 0.022;
  own?.more?.(s, weak);
  if (whole) {
    z.forEach(c => slab(k, [x0, min[1], c - t], [x1, max[1], c + t], 0.008));
    y.forEach(c => slab(k, [x0, c - t, min[2]], [x1, c + t, max[2]], 0.008));
  } else {
    // What is left of the bars.
    slab(k, [x0, max[1] - 0.34, z[0] - t], [x1, max[1], z[0] + t], 0.008);
    slab(k, [x0, y[0] - t, min[2]], [x1, y[0] + t, min[2] + 0.2], 0.008);
  }
};

export const glazed = (s: Stuff, weak: Weak) => {
  frame(s, weak, true);
  const { min, max } = weak;
  const x = min[0] + DEEP;
  for (const way of [-1, 1]) {
    const at = (y: number, z: number) =>
      [[x + way * 0.006, y, z] as Vec3, [way, 0, 0] as Vec3, z, y] as const;
    patch(s.part('pane', 'soot', 0.8, TEX.GLASS), [
      at(min[1], min[2]),
      at(min[1], max[2]),
      at(max[1], max[2]),
      at(max[1], min[2]),
    ]);
  }
};

export const broken = (s: Stuff, weak: Weak) => {
  frame(s, weak, false);
  const { min, max } = weak;
  const x = min[0] + DEEP;
  const glass = s.part('shard', 'iron', 1.6, TEX.GLASS);
  /** A splinter on both its sides. */
  const shard = (a: Vec3, b: Vec3, c: Vec3, n: Vec3) => {
    for (const e of [1, -1]) {
      facet(glass, [a, b, c], [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3 + e * n[i]) as Vec3);
    }
  };
  // Teeth all round the frame.
  const [w, h] = [max[2] - min[2] - 2 * W, max[1] - min[1] - 2 * W];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const q = (k: number) => chance(i, k, 73);
    const d = ((i + q(1) * 0.6) / n) * 2 * (w + h);
    const l = 0.05 + 0.15 * q(2) ** 2;
    const a = 0.05 + 0.05 * q(3);
    const [side, t] =
      d < w ? [0, d] : d < w + h ? [1, d - w] : d < 2 * w + h ? [2, d - w - h] : [3, d - 2 * w - h];
    const P = (u: number, v: number): Vec3 => {
      const [u0, v0] = [min[2] + W, min[1] + W];
      return [
        x,
        side === 1 || side === 3 ? v0 + Math.min(h, u) : side ? max[1] - W - v : v0 + v,
        side === 0 || side === 2 ? u0 + Math.min(w, u) : side === 1 ? max[2] - W - v : u0 + v,
      ];
    };
    shard(P(t, 0), P(t + 2 * a, 0), P(t + a * (0.4 + q(4)), l), [1, 0, 0]);
  }
  // On the cornice outside, and on the loft's floor.
  for (let i = 0; i < 30; i++) {
    const q = (k: number) => chance(i, k, 79);
    const out = i < 7;
    const [X, Y] = out
      ? [min[0] - 0.45 + 0.4 * q(1), min[1] - 0.385]
      : [min[0] + 1.05 + 1.3 * q(1) ** 1.5, 4.012];
    const Z = min[2] + (max[2] - min[2]) * q(2);
    const r = 0.04 + 0.08 * q(3);
    const a = 6 * q(4);
    const p = (e: number, k: number): Vec3 => [
      X + k * r * Math.cos(a + e),
      Y + 0.01 * k,
      Z + k * r * Math.sin(a + e),
    ];
    shard(p(0, 1), p(2, 0.8), p(4, 1.2), [0, 1, 0]);
  }
};
