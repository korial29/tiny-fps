// The ninja's breastplate and back plate edged in steel (the user, 2026-12-06: their edges read as
// a paint cut-out on the suit, the back plate a flat shape): a raised rolled rim along each plate's
// outline, lighter at its roll as the shoulder pads' lames (pads.ts) and in their forged steel, a few
// domed rivets inside it close up, and a low ridge down the back plate's spine. Laid on the plate's
// pieces as cooking() cuts them, each corner a point of the piece's skin triangle set off as the
// plate is, so they move with it.
import { FORGED, cross as cross3, dot as dot3, sub as sub3, unit as unit3 } from '../mesh';
import type { Skin } from '../skin/lofts';
import { body } from '../skin/pose';
import { TURN } from './types';
import type { Corner, Moulded } from './types';
import { PAD } from './regions/colours';
import type { Region } from './regions/types';
import { BITS, LIMITS, angle } from './clip';
import { BREAST, OWN } from './details';
import { LIP, RIVET, ROWS } from './lip';
import {
  LIMITS_ALIKE,
  LIMITS_APART,
  RIDGE_FROM,
  RIDGE_OVER,
  RIVET_INNER,
  RIVET_SHADE,
  RIVET_SLOPE,
  RIVET_TOP,
  RIVET_TOP_SHADE,
  RIVET_TOP_SLOPE,
} from './data/plates';
import { RIM } from '../ninja/data/pads';

/** The ridge down the back plate's spine: its half width and height (m), lower toward the plate's edges, its shade. */
export const SPINE = { w: 0.009, h: 0.003, shade: 1.45 };
/** Its profile across, from one side to the other: [share of the half width, of the height, slope]. */
const RIDGE: [number, number, number][] = [
  [-1, 0, -0.5],
  [0, 1, 0],
  [1, 0, 0.5],
];

/** A row of corners across a band: its corners, how high over the plate (each or all), and its tilt (rest vectors, the way each normal leans). */
type Row = [Corner[], number | number[], number[][]];

type Add = (
  cs: Corner[],
  offs: number[],
  swell: Region['swell'],
  col: number[],
  layer: number,
  wall: number,
  k: number,
  moulded?: Moulded[],
) => void;

// mesh.ts's vector maths, on the corners' plain arrays of three (typed as such, not as Vec3).
type V = (p: number[], q: number[]) => number[];
const [sub, cross] = [sub3, cross3] as unknown as V[];
const dot = dot3 as unknown as (p: number[], q: number[]) => number;
const unit = unit3 as unknown as (p: number[]) => number[];
const shade = (s: number) => PAD.map(c => Math.min(c * s, 1));

/**
 * The rims, rivets and ridge of the skin `s` (the man's rest mesh the regions are written on),
 * `fine` or not (rivets close up only): a function cooking() calls on each piece of a plate it
 * cut, after its walls. Nothing on the far skin.
 */
export const rimming = (s: Skin, fine: boolean, add: Add) => {
  const { t } = s;
  const v = s.u ?? s.v;
  /** The rivets laid, once each: a piece's edge shares its ends with its neighbours'. */
  const laid = new Set<string>();
  // None far away: the far skin's coarse outline, a few pixels; only its plates (Draw's lod 0).
  const far = s.t === body(0, s.b ?? 0).t;

  return (
    poly: Corner[],
    region: Region,
    g: number,
    k: number,
    off: (c: Corner) => number,
    mould?: (c: Corner, k: number) => Moulded,
    /** The skin triangle's corners whose normals are turned (TURN bits, cooking()). */
    turned = 0,
  ) => {
    if (far) {
      return;
    }
    const { stuff } = region;
    const own = OWN | (stuff?.paint ? BREAST : 0);
    const V = [0, 1, 2].map(q => [0, 1, 2].map(j => v[t[k * 3 + q] * 6 + j]));
    const [e1, e2] = [sub(V[1], V[0]), sub(V[2], V[0])];
    const face = unit(cross(e1, e2));
    const [g11, g12, g22] = [dot(e1, e1), dot(e1, e2), dot(e2, e2)];
    const det = g11 * g22 - g12 * g12;
    /** A rest direction flattened on the skin triangle's plane, unit. */
    const flat = (d: number[]) =>
      unit(
        sub(
          d,
          face.map(x => x * dot(d, face)),
        ),
      );
    /** The corner `c` moved by `d` at rest, along the skin triangle's plane: its weights carried on past the triangle's edges if need be. */
    const moved = (c: Corner, d: number[]): Corner => {
      const [r1, r2] = [dot(d, e1), dot(d, e2)];
      const a = (r1 * g22 - r2 * g12) / det;
      const b = (r2 * g11 - r1 * g12) / det;
      const p = [0, 1, 2].map(j => c[j] + e1[j] * a + e2[j] * b);
      return [...p, c[3] - a - b, c[4] + a, c[5] + b, c[6], c[7], c[8], 0];
    };
    /** The rest normal armor() makes at the corner `c` (shared() in wear.ts), unit. */
    const interp = (c: Corner) => {
      const n = [0, 0, 0];
      for (let q = 0; q < 3; q++) {
        const turn = turned & (TURN << q);
        const w = turn ? -c[3 + q] : c[3 + q];
        // The build's own skin, as drawn.
        const o = t[k * 3 + q] * 6 + 3;
        n[0] += s.v[o] * w;
        n[1] += turn ? 0 : s.v[o + 1] * w;
        n[2] += s.v[o + 2] * w;
      }
      return unit(n);
    };
    /** Its offset off the skin and its normal's tilt and rest normal, as the plate's there. */
    const lay = (c: Corner): Moulded => {
      if (mould) {
        return mould(c, k);
      }
      return [off(c), 0, 0, 0, ...unit([c[6], c[7], c[8]])];
    };
    /** Emits the quads between rows of corners (Row), `cols` one per band, wound to face out. */
    const band = (rs: Row[], cols: number[][]) => {
      const ms = rs.map(([cs, h, tilt]) =>
        cs.map((c, i): [number, Moulded] => {
          const m = lay(c);
          const d = m[0] + (typeof h == 'number' ? h : h[i]);
          // The normal it should have at rest: the plate's, leaning by the tilt.
          const want = unit([0, 1, 2].map(j => m[4 + j] - m[1 + j] + tilt[i][j]));
          // Tilted from the normal armor() makes of the skin's at its weights, as it makes it.
          const o = interp(c);
          return [d, [d, o[0] - want[0], o[1] - want[1], o[2] - want[2], ...o]];
        }),
      );
      for (let r = 0; r + 1 < rs.length; r++) {
        for (let i = 0; i + 1 < rs[r][0].length; i++) {
          const [a, b, c, d] = [rs[r][0][i], rs[r][0][i + 1], rs[r + 1][0][i + 1], rs[r + 1][0][i]];
          const [ma, mb, mc, md] = [ms[r][i], ms[r][i + 1], ms[r + 1][i + 1], ms[r + 1][i]];
          // Wound as the skin: its normal out of the body.
          const n = a != b ? cross(sub(b, a), sub(d, a)) : cross(sub(c, b), sub(d, b));
          const out = dot(n, face) >= 0;
          const tri = (cs: Corner[], m: [number, Moulded][]) => {
            const [o, w] = out
              ? [cs, m]
              : [
                  [cs[0], cs[2], cs[1]],
                  [m[0], m[2], m[1]],
                ];
            add(
              o,
              w.map(x => x[0]),
              undefined,
              cols[r],
              stuff && stuff.sheen === undefined ? -1 : FORGED,
              own,
              k,
              w.map(x => x[1]),
            );
          };
          if (a != b) {
            tri([a, b, c], [ma, mb, mc]);
          }
          if (c != d) {
            tri([a, c, d], [ma, mc, md]);
          }
        }
      }
    };

    const limits = LIMITS[g];
    /** Limit `i`'s way into the plate at the corner `c`, flat on the triangle, unit. */
    const grad = (i: number, c: Corner) => {
      const e = 1e-3;
      const f = limits[i];
      const at = (dx: number, dy: number, dz: number) => {
        const q = c.slice();
        [q[0], q[1], q[2]] = [c[0] + dx, c[1] + dy, c[2] + dz];
        return f(q);
      };
      return flat([
        at(e, 0, 0) - at(-e, 0, 0),
        at(0, e, 0) - at(0, -e, 0),
        at(0, 0, e) - at(0, 0, -e),
      ]);
    };
    /**
     * The way in at a corner of the outline on limit `i`, as long as it must be to come `1` in from
     * the edge: at the plate's own corners (two limits), mitred, so the two rims meet on a line.
     */
    const inward = (i: number, c: Corner) => {
      const n = grad(i, c);
      const other = [0, 1, 2, 3, 4].find(j => j != i && c[BITS] & (1 << j) && j < limits.length);
      if (other === undefined) {
        return n;
      }
      const m = grad(other, c);
      const cs = dot(n, m);
      if (cs > LIMITS_ALIKE || cs < LIMITS_APART) {
        return n;
      }
      // d.n = d.m = 1: along their sum, its length so.
      const s = unit([n[0] + m[0], n[1] + m[1], n[2] + m[2]]);
      const l = Math.min(1 / Math.max(dot(s, n), 1e-3), 3);
      return s.map(x => x * l);
    };
    const tilts = (ins: number[][], tan: number) => ins.map(d => unit(d).map(x => -x * tan));

    // The rim along each of the piece's edges on a limit the region rims.
    for (let i = 0; i < poly.length; i++) {
      const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
      const common = p[BITS] & q[BITS];
      const lim = (region.rim ?? []).find(j => common & (1 << j));
      if (lim === undefined) {
        continue;
      }
      const ins = [inward(lim, p), inward(lim, q)];
      band(
        ROWS.map(([u, h, tan]) => [
          [p, q].map((c, j) =>
            u
              ? moved(
                  c,
                  ins[j].map(x => x * u * LIP.w),
                )
              : c,
          ),
          h * LIP.h,
          tilts(ins, tan),
        ]),
        ROWS.slice(1).map(r =>
          stuff ? stuff.rgb.map(v => v * r[3] * (stuff.crest ?? 1)) : shade(r[3]),
        ),
      );
      if (!fine || !region.rivets) {
        continue;
      }
      // Rivets: at the plate's corners, and along its top and bottom every RIVET.step degrees.
      const along = (c: Corner) => angle(region, c[0], c[2]);
      const spots: [Corner, string][] = [];
      for (const c of [p, q]) {
        const bits = c[BITS] & ((1 << limits.length) - 1);
        if (bits & (bits - 1)) {
          spots.push([c, `${g} ${bits} ${Math.sign(c[0])}`]);
        }
      }
      if (lim < 2) {
        const [ap, aq] = [along(p), along(q)];
        const n = (x: number) => Math.floor((Math.abs(x) - RIVET.from) / RIVET.step);
        if (Math.sign(ap) == Math.sign(aq) && n(ap) != n(aq)) {
          const step = Math.max(n(ap), n(aq));
          const at = RIVET.from + step * RIVET.step;
          if (step >= 0) {
            const f = (at - Math.abs(ap)) / (Math.abs(aq) - Math.abs(ap));
            spots.push([p.map((x, j) => x + (q[j] - x) * f), `${g} ${lim} ${at} ${Math.sign(ap)}`]);
          }
        }
      }
      for (const [c, key] of spots) {
        if (laid.has(key)) {
          continue;
        }
        laid.add(key);
        const into = c === p || c === q ? inward(lim, c) : grad(lim, c);
        const mid = moved(
          c,
          into.map(x => x * RIVET.in),
        );
        const n = unit(into);
        const e = unit(cross(face, n));
        const ring = (r: number) =>
          Array.from({ length: RIVET.sides + 1 }, (_, j) => {
            const a = (j / RIVET.sides) * Math.PI * 2;
            return [0, 1, 2].map(x => (e[x] * Math.cos(a) + n[x] * Math.sin(a)) * r);
          });
        const [outer, inner] = [ring(RIVET.r), ring(RIVET.r * RIVET_INNER)];
        const dome = (ds: number[][], h: number, tan: number): Row => [
          ds.map(d => moved(mid, d)),
          h,
          ds.map(d => unit(d).map(x => x * tan)),
        ];
        const top = moved(mid, [0, 0, 0]);
        band(
          [
            dome(outer, 0, RIVET_SLOPE),
            dome(inner, RIVET.h * RIVET_TOP, RIVET_TOP_SLOPE),
            [outer.map(() => top), RIVET.h, outer.map(() => [0, 0, 0])],
          ],
          [shade(RIM * RIVET_SHADE), shade(RIM * RIVET_TOP_SHADE)],
        );
      }
    }

    // The ridge down the back plate's spine, where the piece crosses the middle line.
    if (region.spine) {
      const cut: Corner[] = [];
      for (let i = 0; i < poly.length; i++) {
        const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
        if (p[0] >= 0 != q[0] >= 0) {
          const f = p[0] / (p[0] - q[0]);
          cut.push(p.map((x, j) => x + (q[j] - x) * f));
        }
      }
      if (cut.length == 2 && Math.abs(cut[0][1] - cut[1][1]) > 1e-5) {
        const side = flat([1, 0, 0]);
        // Lower where it runs into the rim at the plate's top and bottom.
        const low = cut.map(c => {
          const room = Math.min(limits[0](c), limits[1](c));
          return Math.min(Math.max((room - LIP.w * RIDGE_FROM) / (LIP.w * RIDGE_OVER), 0), 1);
        });
        band(
          RIDGE.map(([u, h, tan]) => [
            cut.map(c =>
              u
                ? moved(
                    c,
                    side.map(x => x * u * SPINE.w),
                  )
                : c,
            ),
            low.map(l => l * h * SPINE.h),
            cut.map(() => side.map(x => x * tan)),
          ]),
          RIDGE.slice(1).map(() => shade(SPINE.shade)),
        );
      }
    }
  };
};
