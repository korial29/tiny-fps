// The rusted grate across the sewer's tunnel: bars in a frame, let into its walls; a blow leans it, the next one
// has it down on the tunnel's floor, drawn only.
import type { Weak } from '../../../shared/infiltration/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/rounded';
import { slab } from '../../yard/kit';
import { chance } from '../stuff';
import type { Stuff } from '../stuff';
import { tilted } from '../tilted';

const BARS = 8;
/** The bars' middle lines across the tunnel. */
export const barsAt = ({ min, max }: Weak): number[] =>
  Array.from({ length: BARS }, (_, i) => min[2] + ((max[2] - min[2]) * (i + 0.5)) / BARS);
export const BAR_R = 0.026;

/** The grate about the middle of its foot, its bars to +y, `bent` how far they are pushed in. */
const made = (s: Stuff, weak: Weak, at: Vec3, lean: number, bent: number) => {
  const { min, max } = weak;
  const h = max[1] - min[1];
  const c = (min[2] + max[2]) / 2;
  const [rust, old] = [
    tilted(s.part('grate', 'rust', 0.85), at, 0, lean),
    tilted(s.part('plate', 'rust', 0.6, TEX.STEEL), at, 0, lean),
  ];
  barsAt(weak).forEach((z, i) => {
    const b = bent * (0.4 + chance(i, 3, 83)) * (1 - Math.abs(2 * i + 1 - BARS) / BARS);
    tube(
      rust,
      [
        [0, 0.02, z - c],
        [b * 0.8, h * 0.3, z - c],
        [b, h * 0.55, z - c],
        [0, h - 0.02, z - c],
      ],
      BAR_R,
      6,
    );
  });
  const w = (max[2] - min[2]) / 2;
  for (const y of [0.1, h * 0.5, h - 0.14]) {
    slab(old, [-0.045, y - 0.035, -w], [-0.015, y + 0.035, w], 0.01);
  }
  s.dress.weak?.grate?.(rust, h, w);
  // Its lock's plate.
  slab(old, [-0.075, h * 0.5 - 0.1, w - 0.3], [0.03, h * 0.5 + 0.1, w - 0.12], 0.02);
};

/** The sockets in the tunnel's walls: they stay. */
const sockets = (s: Stuff, { min, max }: Weak) => {
  const x = (min[0] + max[0]) / 2;
  const h = max[1] - min[1];
  for (const y of [0.1, h * 0.5]) {
    for (const [z, way] of [
      [min[2], 1],
      [max[2], -1],
    ]) {
      const [a, b] = [z, z + way * 0.06];
      slab(
        s.part('plate', 'rust', 0.55, TEX.STEEL),
        [x - 0.12, min[1] + y - 0.08, Math.min(a, b)],
        [x + 0.12, min[1] + y + 0.08, Math.max(a, b)],
        0.015,
      );
    }
  }
};

/** Up, `n` blows taken. */
export const barred = (s: Stuff, weak: Weak, n: number) => {
  sockets(s, weak);
  made(
    s,
    weak,
    [(weak.min[0] + weak.max[0]) / 2, weak.min[1], (weak.min[2] + weak.max[2]) / 2],
    -0.09 * n,
    0.12 * n,
  );
};

/** Down on the floor behind, its foot where it stood. */
export const downed = (s: Stuff, weak: Weak) => {
  sockets(s, weak);
  const { min, max } = weak;
  made(s, weak, [max[0] + 0.05, min[1] + 0.075, (min[2] + max[2]) / 2 + 0.06], -1.545, 0.05);
};
