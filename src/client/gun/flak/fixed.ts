// The flak shotgun's fixed part: the action and its standing breech, the bar its barrels hang on, the trigger guard and triggers.
import type { Out } from '../../verts';
import { breech } from './breech';
import { ACTION } from './constants';
import type { Paint } from '../loft';
import { brushed, dark, polish } from './paint';
import { B, bezier, grow, rbox, rev, skin, sweep, through } from './shape';
import { stock, tongues } from './stock';

/** The trigger guard's line, in Blender (y, z), from the action back to the stock. */
const GUARD = [
  [0, 0.0175],
  [-0.02, 0.0165],
  [-0.031, 0.004],
  [-0.043, -0.017],
  [-0.063, -0.027],
  [-0.086, -0.023],
  [-0.103, -0.009],
  [-0.113, 0.004],
  [-0.12, 0.009],
];
const TRIGGERS = [
  [
    [-0.046, 0.018],
    [-0.049, 0.007],
    [-0.047, -0.002],
    [-0.042, -0.005],
  ],
  [
    [-0.064, 0.018],
    [-0.067, 0.006],
    [-0.065, -0.004],
    [-0.06, -0.007],
  ],
];

/**
 * The action, forged: a squircle section (exponent ACTION.e: flat sides, corners rounded all
 * along, no plane meeting another at an edge), its two ends rounded off over ACTION.r in `m` rings
 * to a small flat face, brushed along the gun.
 */
const action = (out: Out, lod: number, paint: Paint) => {
  const { y, z, l, a, b, r, e } = ACTION;
  const m = lod > 1 ? 2 : 1;
  const ring = (j: number, end: number, s: number) => {
    const f = (j / m) * (Math.PI / 2);
    return [end + s * r * (1 - Math.cos(f)), a - r * (1 - Math.sin(f)), b - r * (1 - Math.sin(f))];
  };
  const ends = Array.from({ length: m + 1 }, (_, j) => j);
  skin(
    out,
    rev(
      0,
      [
        [y - l, 0],
        ...ends.map(j => ring(j, y - l, 1)),
        ...ends.reverse().map(j => ring(j, y + l, -1)),
        [y + l, 0],
      ],
      lod > 1 ? 16 : 10,
      z,
      e,
    ),
    paint,
  );
};

/**
 * The bar from the action forward to the hinge, which the barrels hang on: shut, it lies in the
 * fore-end's wood; broken open, it holds them to the gun. Its end is rounded about the pin.
 */
const bar = (out: Out, close: boolean) => {
  const [z, a, b] = [0.0335, 0.0145, 0.0085];
  const rows = [
    [-0.004, a, b],
    [0.036, a, b],
    [0.0445, a, b * 0.3],
    [0.0447, 0],
  ];
  skin(out, rev(0, rows, close ? 6 : 4, z, 0.6), polish);
};

const fixed: number[][] = [];
/**
 * The flak shotgun (the user's Blender blockout, 2026-12-01): a side-by-side sawed-off double
 * barrel. This is its fixed part: the polished action with rounded edges, the standing breech over it
 * (breech.ts), the steel trigger guard and the two dark triggers, the walnut stock and its domed
 * rubber butt pad. The barrels are flakBarrels(). `lod` 0 far, 1 near, 2 close (with the engraving).
 */
export const flak = (lod: number): number[] => {
  if (fixed[lod]) {
    return fixed[lod];
  }
  const out: number[] = [];
  const close = lod > 1;
  const steel = brushed(0, 0.04 - 0.025);
  if (lod) {
    action(out, lod, steel);
    bar(out, close);
    breech(out, lod);
  } else {
    // Far: the action and its fences as one box.
    skin(out, rbox(0, 0.0508, -0.078, 0.003, 0.036, 0.0338, 0.012, 0, 0), steel);
  }
  // The guard's line: through its points close and near, four pieces far; an oval section.
  const guard = lod ? through(GUARD, close ? 2 : 1) : [0, 3, 6, 8].map(i => GUARD[i]);
  skin(
    out,
    sweep(
      guard.map(([y, z]) => B(0, y, z)),
      [1, 0, 0],
      0.0042,
      0.0028,
      lod ? 4 : 3,
      1,
    ),
    polish,
  );
  if (lod) {
    for (const t of TRIGGERS) {
      const pts = bezier(t, close ? 3 : 2).map(([y, z]) => B(0, y, z));
      skin(out, sweep(pts, [1, 0, 0], 0.002, 0.0011, close ? 4 : 3, 0.8, 0.0008), dark);
    }
  }
  if (close) {
    tongues(out);
  }
  stock(out, close ? 8 : lod ? 4 : 3, close ? 12 : lod ? 6 : 4, close ? 3 : 1);
  grow(out);
  return (fixed[lod] = out);
};
