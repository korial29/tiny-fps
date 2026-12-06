// Bevelled brushes: the city's buildings, crates and ledges drawn with their open edges chamfered,
// so that a corner catches the light as a thin bright or dark line instead of ending razor sharp.
// Drawn only: the chamfer shaves the inside of the brush, the physics keeps the box (map.ts). An
// edge another brush touches is left square, so that walls joined to their neighbours stay seamless.
import { TEX } from '../../shared/types';
import type { Brush, World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { quadTris } from '../render/prims/quad';

/** The largest chamfer, metres: a building's corner. */
export const CHAMFER = 0.5;
/** The chamfer as a share of a brush's smallest size: a crate's or a ledge's is smaller. */
const SHARE = 0.1;
/** Below this the chamfer is not drawn, metres: a sub-pixel strip is triangles for nothing (paint pads). */
const LEAST = 0.04;
/** How close two faces must be to count as touching, metres. */
export const EPS = 1e-3;

/** The chamfer of a brush: CHAMFER, or SHARE of its smallest size; 0 under LEAST. */
export const chamferOf = ({ min, max }: Pick<Brush, 'min' | 'max'>) => {
  const c = Math.min(CHAMFER, SHARE * Math.min(max[0] - min[0], max[1] - min[1], max[2] - min[2]));
  return c < LEAST ? 0 : c;
};

/** The y spans of the line at fixed values `at` on axes `fix` that the brushes `others` touch or cross, clipped to `lo` to `hi` on `along`. */
export const touching = (
  others: Brush[],
  fix: [number, number],
  at: [number, number],
  along: number,
  lo: number,
  hi: number,
): [number, number][] =>
  others
    .filter(
      c =>
        fix.every((a, i) => c.min[a] <= at[i] + EPS && c.max[a] >= at[i] - EPS) &&
        c.min[along] < hi - EPS &&
        c.max[along] > lo + EPS,
    )
    .map(c => [Math.max(lo, c.min[along]), Math.min(hi, c.max[along])]);

/** The four sides of a footprint, in order round it: z0 (x rising), x1, z1, x0. Their axis and value. */
const SIDES: [axis: 0 | 2, hi: 0 | 1][] = [
  [2, 0],
  [0, 1],
  [2, 1],
  [0, 0],
];

/** The footprint's corners in the order of SIDES: side j runs from corner j to corner j + 1. */
const cornersOf = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

/**
 * The outline of a brush at some height, eight points round it ([x, z]): the footprint inset by
 * `inset[j]` on side j, its corner i cut by `cut[i]` (two points on the corner when it is not cut).
 */
const outline = (b: Brush, inset: number[], cut: number[]): [number, number][] => {
  const [x0, z0, x1, z1] = [
    b.min[0] + inset[3],
    b.min[2] + inset[0],
    b.max[0] - inset[1],
    b.max[2] - inset[2],
  ];
  const cs = cornersOf(x0, z0, x1, z1);
  return cs.flatMap((c, i) => {
    const [prev, next] = [cs[(i + 3) % 4], cs[(i + 1) % 4]];
    const toward = (o: [number, number]): [number, number] => {
      const d = Math.hypot(o[0] - c[0], o[1] - c[1]) || 1;
      return [c[0] + ((o[0] - c[0]) * cut[i]) / d, c[1] + ((o[1] - c[1]) * cut[i]) / d];
    };
    return [toward(prev), toward(next)];
  });
};

type Out = number[];

/** Pushes the triangle a, b, c (each [position, u, v]) with the normal n, unless it has no area. */
const tri = (out: Out, ps: [Vec3, number, number][], n: Vec3, tex: number, w: number) => {
  const [[a], [b], [c]] = ps;
  const e: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const f: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  if (Math.hypot(...x) < 1e-7) {
    return;
  }
  for (const [p, u, v] of ps) {
    out.push(...p, ...n, u, v, tex, w);
  }
};

/** The unit normal of the quad a b c d facing away from `inside`. */
const normalOf = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, inside: Vec3): Vec3 => {
  const [e, f] = [
    [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    [d[0] - b[0], d[1] - b[1], d[2] - b[2]],
  ];
  let n: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = Math.hypot(...n) || 1;
  n = n.map(v => v / l) as Vec3;
  const m = [0, 1, 2].map(i => (a[i] + b[i] + c[i] + d[i]) / 4 - inside[i]);
  return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? (n.map(v => -v) as Vec3) : n;
};

/** Pushes the quad a b c d (in order round it), its texture coordinates `uv`. */
const quad = (
  out: Out,
  q: [Vec3, Vec3, Vec3, Vec3],
  uv: [number, number][],
  inside: Vec3,
  tex: number,
  w: number,
) => {
  const n = normalOf(...q, inside);
  const p = q.map((v, i): [Vec3, number, number] => [v, ...uv[i]]);
  quadTris(p, (a, b, c) => tri(out, [a, b, c], n, tex, w));
};

/** Pushes a flat outline at height y, facing up or down, its texture coordinates x and z. */
const lid = (
  out: Out,
  ring: [number, number][],
  y: number,
  up: boolean,
  tex: number,
  w: number,
) => {
  const pts = ring.filter(
    (p, i) =>
      Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) >
      1e-6,
  );
  const n: Vec3 = [0, up ? 1 : -1, 0];
  const at = (p: [number, number]): [Vec3, number, number] => [[p[0], y, p[1]], p[0], p[1]];
  for (let i = 1; i + 1 < pts.length; i++) {
    tri(out, [at(pts[0]), at(pts[i]), at(pts[i + 1])], n, tex, w);
  }
};

/**
 * The faces of brush `bi` of `world`, its open edges chamfered (chamferOf()): the vertical corners
 * from the top of whatever touches them up, and the edges of the top. A bottom stays square: what
 * stands or hangs there (highline/supports.ts) meets a flat underside. The faces get the texture coordinates of level() (world metres), a top chamfer the top's
 * texture and coordinates, so the roof's coping runs over the edge; a face another brush covers
 * flush is left out, as in level().
 */
const carve = (out: Out, world: World, bi: number, others: Brush[], w: number) => {
  const b = world.def.brushes[bi];
  const c = chamferOf(b);
  const [bot, top] = [b.min[1], b.max[1]];
  const seen = bot > world.def.floor;
  const corners = cornersOf(b.min[0], b.min[2], b.max[0], b.max[2]);
  const sideAt = (j: number) => (SIDES[j][1] ? b.max : b.min)[SIDES[j][0]];
  // An edge of the top along side j is open when nothing touches it.
  const open = (j: number, y: number) => {
    const [a] = SIDES[j];
    const along = a == 0 ? 2 : 0;
    return (
      c > 0 &&
      touching(others, [a, 1], [sideAt(j), y], along, b.min[along], b.max[along]).length == 0
    );
  };
  const covers = (y: number, up: boolean) =>
    others.some(
      o =>
        (up ? o.min[1] : o.max[1]) == y &&
        o.min[0] <= b.min[0] &&
        o.max[0] >= b.max[0] &&
        o.min[2] <= b.min[2] &&
        o.max[2] >= b.max[2],
    );
  const topSeen = !covers(top, true);
  const botSeen = seen && !covers(bot, false);
  const tCut = SIDES.map((_, j) => (topSeen && open(j, top) ? c : 0));
  const ct = Math.max(...tCut);
  // The vertical corners: cut from the top of what touches them up to the top band.
  const from = corners.map(([x, z]) => {
    const t = touching(others, [0, 2], [x, z], 1, bot, top);
    const h = Math.max(bot, ...t.map(s => s[1]));
    return c > 0 && h <= top - ct - 2 * c ? h : Infinity;
  });
  const cutAt = (y: number) => from.map(h => (y >= h - EPS ? c : 0));
  const ys = [...new Set([bot, ...from.filter(h => h < Infinity), top - ct, top])].sort(
    (p, q) => p - q,
  );
  // The top's chamfer: the top's texture, or the side's concrete when the top is shiny (a steel
  // ledge), whose slope would catch the sun as a glaring line.
  const coping = b.top == TEX.CONCRETE || b.side != TEX.CONCRETE ? b.top : b.side;
  const inside: Vec3 = [(b.min[0] + b.max[0]) / 2, (bot + top) / 2, (b.min[2] + b.max[2]) / 2];
  const none = [0, 0, 0, 0];
  // The texture coordinates of a point on side j's face (level()'s: z, y facing x; x, y facing z), and of a corner's cut.
  const sideUv = (j: number, p: Vec3): [number, number] => [p[SIDES[j][0] == 0 ? 2 : 0], p[1]];
  // The cut at corner i runs on from side i's face: its far end is k√2 further along.
  const cutUv = (i: number, k: number, p: Vec3, q: Vec3): [number, number][] => {
    const a = SIDES[i][0] == 0 ? 2 : 0;
    const dir = Math.sign(corners[(i + 1) % 4][a == 0 ? 0 : 1] - corners[i][a == 0 ? 0 : 1]);
    return [
      [q[a] - dir * k * Math.SQRT2, p[1]],
      [q[a], q[1]],
    ];
  };
  // The ring at y with the given insets and cuts, as 3D points.
  const ring = (y: number, inset: number[], cut: number[]) =>
    outline(b, inset, cut).map(([x, z]): Vec3 => [x, y, z]);
  // A band between two rings: side j's quad between points 2j + 1 and 2j + 2, corner i's between 2i and 2i + 1.
  const band = (lo: Vec3[], hi: Vec3[], ya: number, yb: number, chamfer: 'top' | 'side') => {
    for (let j = 0; j < 4; j++) {
      const [s, e] = [2 * j + 1, (2 * j + 2) % 8];
      const q: [Vec3, Vec3, Vec3, Vec3] = [lo[s], lo[e], hi[e], hi[s]];
      const slope = chamfer == 'top' && tCut[j] > 0;
      if (!slope && coveredSide(j, ya, yb, lo[s], lo[e])) {
        continue;
      }
      if (slope) {
        quad(
          out,
          q,
          q.map(p => [p[0], p[2]]),
          inside,
          coping,
          w,
        );
      } else {
        quad(
          out,
          q,
          q.map(p => sideUv(j, p)),
          inside,
          b.side,
          w,
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const [s, e] = [2 * i, 2 * i + 1];
      const k = Math.hypot(lo[e][0] - lo[s][0], lo[e][2] - lo[s][2]);
      const kh = Math.hypot(hi[e][0] - hi[s][0], hi[e][2] - hi[s][2]);
      if (k < 1e-6 && kh < 1e-6) {
        continue;
      }
      const q: [Vec3, Vec3, Vec3, Vec3] = [lo[s], lo[e], hi[e], hi[s]];
      if (chamfer == 'top' && Math.max(tCut[(i + 3) % 4], tCut[i]) > 0 && hi[s][1] == top) {
        quad(
          out,
          q,
          q.map(p => [p[0], p[2]]),
          inside,
          coping,
          w,
        );
      } else {
        const [u0, u1] = cutUv(i, k, lo[s], lo[e]);
        const [v0, v1] = cutUv(i, kh, hi[s], hi[e]);
        quad(out, q, [u0, u1, [v1[0], hi[e][1]], [v0[0], hi[s][1]]], inside, b.side, w);
      }
    }
  };
  // Side j's face between ya and yb, from p to q, is covered flush by another brush.
  const coveredSide = (j: number, ya: number, yb: number, p: Vec3, q: Vec3) => {
    const [a, hi] = SIDES[j];
    const o = a == 0 ? 2 : 0;
    const [s0, s1] = [Math.min(p[o], q[o]), Math.max(p[o], q[o])];
    return others.some(
      x =>
        (hi ? x.min[a] : x.max[a]) == sideAt(j) &&
        x.min[o] <= s0 &&
        x.max[o] >= s1 &&
        x.min[1] <= ya &&
        x.max[1] >= yb,
    );
  };
  // The straight bands (a cap where a corner's cut starts), then the top band.
  for (let k = 0; k + 1 < ys.length; k++) {
    const [ya, yb] = [ys[k], ys[k + 1]];
    if (yb > top - ct + EPS || yb - ya < EPS) {
      continue;
    }
    const cut = cutAt(ya);
    band(ring(ya, none, cut), ring(yb, none, cut), ya, yb, 'side');
    // Where a corner's cut starts, the square corner under it shows a small triangle of its top.
    if (ya > bot + EPS) {
      const under = cutAt(ya - 2 * EPS);
      cut.forEach((k, i) => {
        if (k > under[i]) {
          const [x, z] = corners[i];
          const r = outline(b, none, cut);
          lid(out, [[x, z], r[2 * i + 1], r[2 * i]], ya, true, b.side, w);
        }
      });
    }
  }
  if (ct > 0) {
    band(
      ring(top - ct, none, cutAt(top - ct)),
      ring(top, tCut, cutAt(top - ct)),
      top - ct,
      top,
      'top',
    );
  }
  if (topSeen) {
    lid(out, outline(b, tCut, cutAt(top - ct)), top, true, b.top, w);
  }
  if (botSeen) {
    lid(out, outline(b, none, cutAt(bot)), bot, false, b.side, w);
  }
};

/**
 * The first `n` brushes of `world` (the map's own, before the city's skyline) as level() draws
 * them, their open edges chamfered (carve()). Its tint packing is level()'s, over the shader's
 * palette `pal` (scene.ts palette()).
 */
export const bevel = (world: World, pal: Vec3[], n = world.def.brushes.length): number[] => {
  const out: number[] = [];
  const keys = pal.map(String);
  const live = world.def.brushes.filter(b => !b.ghost);
  world.def.brushes.slice(0, n).forEach((b, bi) => {
    if (b.ghost) {
      return;
    }
    const w = 1 + 2 * Math.max(0, keys.indexOf(`${b.tint}`));
    carve(
      out,
      world,
      bi,
      // Only a brush that touches this one's box can touch an edge or cover a face of it.
      live.filter(
        o =>
          o !== b && [0, 1, 2].every(a => o.min[a] <= b.max[a] + EPS && o.max[a] >= b.min[a] - EPS),
      ),
      w,
    );
  });
  return out;
};
