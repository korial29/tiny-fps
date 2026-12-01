// The flak shotgun's fixed part: the action, its fences, the top strap and lever, the trigger guard and triggers, and the stock.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import type { Out } from '../../verts';
import { ACTION, BARREL_R, BARREL_X, BARREL_Z } from './constants';
import { engraving } from './engrave';
import type { Paint } from '../loft';
import { brushed, dark, grained, polish, rubber } from './paint';
import { B, at, bezier, cross, grow, rbox, rev, section, skin, sweep, through } from './shape';

/** The stock's side, in Blender (y, z): its top line from the wrist back to the butt, its bottom line, and the butt pad's two edges. */
const TOP = [
  [-0.068, 0.079],
  [-0.09, 0.0745],
  [-0.115, 0.068],
  [-0.1429, 0.0497],
  [-0.165, 0.0311],
  [-0.1871, 0.0125],
  [-0.203, -0.001],
];
const BOTTOM = [
  [-0.076, 0.02],
  [-0.1, 0.0185],
  [-0.112, 0.0135],
  [-0.125, 0.007],
  [-0.1334, -0.0039],
  [-0.1511, -0.0187],
  [-0.1688, -0.0335],
  [-0.183, -0.0452],
  [-0.1903, -0.0444],
];
/** The stock's half width, and how square its section is (1 an ellipse): its edges well rounded. */
const [STOCK_W, STOCK_E] = [0.019, 0.84];
/** The radius the butt pad's edge is rounded to, and so how thick the pad stands off the wood. */
const BUTT_R = 0.007;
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

/** The point a fraction `t` of the way along the polyline `pl` (by length). */
const along = (pl: number[][], t: number): number[] => {
  const ls = pl.slice(1).map((p, i) => Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]));
  let d = t * ls.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ls.length; i++) {
    if (d <= ls[i] || i == ls.length - 1) {
      const k = Math.min(d / ls[i], 1);
      return [0, 1].map(j => pl[i][j] + (pl[i + 1][j] - pl[i][j]) * k);
    }
    d -= ls[i];
  }
  return pl[pl.length - 1];
};
/** A ring of the stock across from the point `t` along `top` to the one along `bottom`, `w` its half width. */
const across = (top: number[][], bottom: number[][], t: number, w: number, n: number): Vec3[] => {
  const [a, b] = [along(top, t), along(bottom, t)].map(([y, z]) => B(0, y, z));
  const h: Vec3 = [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2, (a[2] - b[2]) / 2];
  const c: Vec3 = [b[0] + h[0], b[1] + h[1], b[2] + h[2]];
  return section(c, [1, 0, 0], unit(h), w, Math.hypot(...h), n, STOCK_E);
};

/**
 * The walnut stock, its side profile dropping back from the wrist at 40 degrees, extruded and
 * well rounded at its edges, its grain along it, its front rounded off over the action; the
 * black rubber pad a thin cap on the butt, its edge rounded so that the wood runs into it smooth.
 */
const stock = (out: Out, s: number, n: number, pad: number) => {
  const body = Array.from({ length: s }, (_, i) => across(TOP, BOTTOM, i / (s - 1), STOCK_W, n));
  // Its front, over the action's back, rounded off forward into a point like the pad behind.
  const r0 = body[0];
  const c0 = r0.reduce<Vec3>(
    (m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n],
    [0, 0, 0],
  );
  const nose = (k: number, d: number) =>
    r0.map((p): Vec3 => [
      c0[0] + (p[0] - c0[0]) * k,
      c0[1] + (p[1] - c0[1]) * k,
      c0[2] + (p[2] - c0[2]) * k - d,
    ]);
  const rings = [
    [nose(0, 0.009)[0]],
    ...(n > 6 ? [nose(0.55, 0.0075)] : []),
    nose(0.86, 0.0045),
    ...body,
  ];
  skin(out, rings, grained(B(0, -0.135, 0.035), [0, -0.643, 0.766], [0, 0.766, 0.643]), true, true);
  // The pad: a thin cap of black rubber on the butt, out of the wood's last ring along the butt's
  // outward normal; its edge a quarter round of BUTT_R (`pad` rings), its plate flat.
  const [t, b] = [TOP[TOP.length - 1], BOTTOM[BOTTOM.length - 1]].map(([y, z]) => B(0, y, z));
  const h = unit([t[0] - b[0], t[1] - b[1], t[2] - b[2]]);
  const half = Math.hypot(t[0] - b[0], t[1] - b[1], t[2] - b[2]) / 2;
  const mid: Vec3 = [(t[0] + b[0]) / 2, (t[1] + b[1]) / 2, (t[2] + b[2]) / 2];
  const N = unit(cross([1, 0, 0], h));
  const cap = (a: number): Vec3[] => {
    const [o, d] = [BUTT_R * Math.sin(a), BUTT_R * (1 - Math.cos(a))];
    return section(at(mid, [N, o]), [1, 0, 0], h, STOCK_W - d, half - d, n, STOCK_E);
  };
  const edge = Array.from({ length: pad }, (_, i) => cap(((i + 1) / (pad + 1)) * (Math.PI / 2)));
  skin(out, [body[body.length - 1], ...edge, [at(mid, [N, BUTT_R])]], rubber, true, true);
};

/**
 * The fences: each barrel's tube carried back behind the breech face over the action, closed in a
 * dome that sinks (`m` rings), `n` sides, brushed round the barrel's axis.
 */
const fences = (out: Out, n: number, m: number) => {
  for (const s of [-1, 1]) {
    const dome = Array.from({ length: m }, (_, j) => {
      const a = ((j + 1) / m) * (Math.PI / 2);
      return [
        -0.028 - 0.05 * Math.cos(a),
        BARREL_R * Math.sin(a),
        BARREL_R * Math.sin(a),
        BARREL_Z - 0.012 * Math.cos(a),
      ];
    });
    skin(
      out,
      rev(
        s * BARREL_X,
        [[-0.078, 0, 0, BARREL_Z - 0.012], ...dome, [-0.0005, BARREL_R], [0, 0]],
        n,
      ),
      brushed(s * BARREL_X, BARREL_Z - 0.025, s),
    );
  }
};

/** The top lever, dark: its boss on the strap and the arm swept from it toward the right and back to a thumb pad. */
const lever = (out: Out, lod: number) => {
  const z = 0.0838;
  const arm = [
    [0, -0.046],
    [0.009, -0.0515],
    [0.016, -0.06],
    [0.0205, -0.072],
    [0.0225, -0.084],
    [0.023, -0.09],
  ].map(([x, y]) => B(x, y, z));
  const wide = [0.0055, 0.005, 0.0042, 0.0032, 0.0029, 0.0055];
  const pick = lod > 1 ? [0, 1, 3, 4, 5] : [0, 3, 5];
  const n = 4;
  skin(
    out,
    sweep(
      pick.map(i => arm[i]),
      [0, 1, 0],
      0.0016,
      pick.map(i => wide[i]),
      n,
      0.75,
      0.002,
    ),
    dark,
  );
  if (lod > 1) {
    // The boss, a low dome on the strap.
    const r = [0.0065, 0.0065, 0.0045];
    skin(
      out,
      sweep(
        [0.0795, 0.0842, 0.0857].map(z => B(0, -0.046, z)),
        [1, 0, 0],
        r,
        r,
        6,
        1,
        0.0002,
      ),
      dark,
    );
    // The safety slide on the strap, behind the lever.
    skin(
      out,
      sweep(
        [B(0, -0.102, 0.0822), B(0, -0.094, 0.0822)],
        [1, 0, 0],
        0.0028,
        0.0014,
        4,
        0.6,
        0.0012,
      ),
      dark,
    );
  }
};

/**
 * The action, forged: a squircle section (exponent ACTION.e: flat sides, corners rounded all
 * along, no plane meeting another at an edge), its two ends rounded off over ACTION.r in `m` rings
 * to a small flat face, brushed along the gun.
 */
const action = (out: Out, lod: number, paint: Paint) => {
  const { y, z, l, a, b, r, e } = ACTION;
  const m = lod > 1 ? 3 : 1;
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

const fixed: number[][] = [];
/**
 * The flak shotgun (the user's Blender blockout, 2026-12-01): a side-by-side sawed-off double
 * barrel. This is its fixed part: the brushed action with rounded edges, the two fences that
 * carry the barrels' tubes back over it, the top strap with the dark top lever and safety, the
 * steel trigger guard and the two dark triggers, the walnut stock and its domed rubber butt pad.
 * The barrels are flakBarrels(). `lod` 0 far, 1 near, 2 close (with the engraving).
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
    fences(out, close ? 12 : 6, close ? 4 : 2);
    skin(
      out,
      rbox(0, 0.074, -0.11, -0.04, 0.008, 0.007, 0.003, close ? 1 : 0, 0),
      brushed(0, 0.049),
    );
    lever(out, lod);
    if (close) {
      engraving(out, 'fences');
      engraving(out, 'action');
    }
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
      close ? 5 : lod ? 4 : 3,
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
  stock(out, close ? 8 : lod ? 4 : 3, close ? 12 : lod ? 6 : 4, close ? 3 : 1);
  grow(out);
  return (fixed[lod] = out);
};
