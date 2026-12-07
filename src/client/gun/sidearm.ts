// The gun: a curved alien sidearm lofted from rings (violet metal, cyan glow), and the maths of the
// hand that holds it. Model space has the middle of the grip at the origin, x right, y up, the
// muzzle toward -z (like mesh.ts); place() carries it to the world. No DOM.

// The alien sidearm: its model, its marks and the circuit traced on its bulb.
import { blend } from '../shape/vec';
import { TAU } from '../../shared/physics';
import { STRIDE, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { ring, sgn, tube } from './loft';
import type { Paint } from './loft';
import { glow, metal, shade } from './paint';
import { details } from './plasma/details';
import { HULL_FAR, HULL_NEAR, satin } from './plasma/hull';
import { strip } from './plasma/strips';
import { grip, trigger } from './plasma/grip';
import { flat } from './rifle';
import {
  BACK,
  BULB,
  BULB_NEAR,
  CIRCUIT,
  FACE,
  FACE_LIFT,
  FACE_SIDES,
  GLOSS,
  HULL_SIDES_NEAR,
  MUZZLE,
  PAD,
  TRACE_LIFT,
  TRACE_PIECE,
  TRACE_W,
  BULB_AT,
  BULB_FROM,
  BULB_THIN,
  BULB_TO,
  BULB_WIDE,
  HULL_AT,
  HULL_FROM,
  HULL_TAPER,
  HULL_THIN,
  HULL_TO,
  HULL_WIDE,
  SIDES_FAR,
  SIDES_NEAR,
  SMALL_FAR,
  SMALL_NEAR,
  STEP_FAR,
  STEP_NEAR,
} from './data/sidearm';

// The names other folders import from here.
export { BACK, BULB, CIRCUIT, FACE, HUNTER_MUZZLE, MUZZLE, REAR, TILT } from './data/sidearm';

/** The normal of the pistol's cut back (data/sidearm.ts BACK). */
export const BACK_N = unit([0, 0.469, 0.883]);

export const built: number[][] = [];
/**
 * Cuts `out` (triangles) by the back face: what lies in front stays, what lies behind is laid on the
 * face, glossy black facing out of it (the user, 2026-11-09). A triangle across it is split along it, so the edge is clean.
 */
const cutBack = (out: number[]) => {
  const v = out.splice(0);
  const side = (i: number) => (v[i + 1] - BACK[1]) * BACK_N[1] + (v[i + 2] - BACK[2]) * BACK_N[2];
  /** The vertex at `i`, or between the ones at `i` and `j` where the face crosses. */
  const vert = (i: number, j = i) => {
    const [a, b] = [side(i), side(j)];
    const t = i == j ? 0 : a / (a - b);
    const x = v.slice(i, i + STRIDE).map((x, k) => x + (v[j + k] - x) * t);
    x.splice(3, 3, ...unit(x.slice(3, 6) as Vec3));
    return x;
  };
  /** On the face, black: the glow keeps its colour. */
  const flat = (x: number[]) => {
    const d = (x[1] - BACK[1]) * BACK_N[1] + (x[2] - BACK[2]) * BACK_N[2];
    return [
      x[0],
      x[1] - BACK_N[1] * d,
      x[2] - BACK_N[2] * d,
      ...BACK_N,
      ...(x[8] == -2 ? x.slice(6) : GLOSS),
    ];
  };
  const fan = (poly: number[][]) => {
    for (let k = 2; k < poly.length; k++) {
      out.push(...poly[0], ...poly[k - 1], ...poly[k]);
    }
  };
  for (let t = 0; t < v.length; t += 3 * STRIDE) {
    const ids = [t, t + STRIDE, t + 2 * STRIDE];
    const [front, back]: number[][][] = [[], []];
    ids.forEach((i, k) => {
      const j = ids[(k + 1) % 3];
      (side(i) > 0 ? back : front).push(vert(i));
      if (side(i) > 0 !== side(j) > 0) {
        const x = vert(i, j);
        front.push(x);
        back.push(x);
      }
    });
    fan(front);
    fan(back.map(flat));
  }
};
/**
 * The gun at a level of detail (0 far, 1 near), built once, in the vertex format of mesh.ts, after
 * the Halo plasma pistol: a smooth bulbous upper body tapering to a glowing emitter on its nose, a
 * chunky lower shell under the hand, a shaped grip and its trigger between them (plasma/), and
 * cyan strips along the sides.
 */
export const gun = (lod: number): number[] => {
  if (built[lod]) {
    return built[lod];
  }
  // The body and the hull have the most rings round, the top is a smooth curve.
  const [n, m] = lod ? [SIDES_NEAR, SMALL_NEAR] : [SIDES_FAR, SMALL_FAR];
  const out: number[] = [];
  // Near, the body in more sides round, so the cut of its back has a round edge.
  tube(out, BULB, lod ? BULB_NEAR : n, metal());
  // The hull in fewer sides round than the body but more rings along its curve (plasma/hull.ts).
  const hn = lod ? HULL_SIDES_NEAR : n;
  tube(out, lod ? HULL_NEAR : HULL_FAR, hn, satin);
  // The grip, sunk in the shell and the body, and the trigger in front of it.
  grip(out, lod);
  trigger(out, lod);
  // A strip of light along each side of the bulb, from in front of the flat back (which would
  // smear its end over it), and of the hull.
  const step = lod ? STEP_NEAR : STEP_FAR;
  strip(out, BULB, lod ? BULB_NEAR : n, BULB_FROM, BULB_TO, BULB_AT, step, !!lod, {
    wide: BULB_WIDE,
    thin: BULB_THIN,
  });
  // The hull's along its curve (data/sidearm.ts HULL_STRIP).
  strip(out, lod ? HULL_NEAR : HULL_FAR, hn, HULL_FROM, HULL_TO, HULL_AT, step, !!lod, {
    wide: HULL_WIDE,
    thin: HULL_THIN,
    taper: HULL_TAPER,
    satin: true,
  });
  // The emitter: a glowing cap on the tip of the nose.
  tube(
    out,
    [
      [0.198, 0.077, 0, 0],
      [0.2, 0.077, 0.011, 0.011],
      [0.207, 0.0757, 0.008, 0.008],
      [-MUZZLE[2], MUZZLE[1], 0, 0],
    ],
    m,
    glow,
  );
  if (lod) {
    details(out);
  }
  cutBack(out);
  // Over the cut a smooth glossy black outline, a hair out of it, so its polygon's corners don't show
  // (the user, 2026-11-09): a superellipse round [0, FACE[0]] up the face, FACE[1] and FACE[2] its half axes.
  const up: Vec3 = [0, BACK_N[2], -BACK_N[1]];
  const on = (a: number, b: number): Vec3 =>
    [a, ...[1, 2].map(k => BACK[k] + up[k] * b + BACK_N[k] * FACE_LIFT)] as Vec3;
  for (let k = 0; k < FACE_SIDES; k++) {
    for (const p of [
      on(0, FACE[0]),
      ...[k, k + 1].map(j =>
        on(
          FACE[1] * sgn(Math.cos((j * TAU) / FACE_SIDES)),
          FACE[0] + FACE[2] * sgn(Math.sin((j * TAU) / FACE_SIDES)),
        ),
      ),
    ]) {
      out.push(...p, ...BACK_N, ...GLOSS);
    }
  }
  if (lod) {
    circuits(out);
  }
  return (built[lod] = out);
};

/** Dark violet copper, lit by its normal, for the pistol's printed circuit (the user, 2026-11-09). */
const trace: Paint = (p, n) => shade([0.09, 0.025, 0.2], [0.24, 0.07, 0.48])(p, n);
/**
 * The body's surface `f` forward and `s` up round its side `x` (1 right, -1 left), `d` out of it:
 * between BULB's rings, at the angle round of `s` over the ring's mean half axis; and its normal.
 */
const onBulb = (f: number, s: number, x: number, d = TRACE_LIFT): Vec3[] => {
  const i = BULB.findIndex(r => r[0] > f) - 1;
  const t = (f - BULB[i][0]) / (BULB[i + 1][0] - BULB[i][0]);
  const R = (BULB[i][2] + BULB[i][3] + BULB[i + 1][2] + BULB[i + 1][3]) / 4;
  const k = (((x > 0 ? 0 : Math.PI) + (x * s) / R) * BULB_NEAR) / TAU;
  const p = (j: number, g: number) =>
    blend(ring(BULB, i, g, BULB_NEAR), ring(BULB, i + 1, g, BULB_NEAR), j) as Vec3;
  const c = p(t, k);
  const e = sub(p(t + 0.01, k), c);
  const w = sub(p(t, k + 0.01 * x), c);
  const n = unit(cross(e, w));
  // Outward, away from the body's middle.
  const o = n[0] * x > 0 ? n : (n.map(v => -v) as Vec3);
  return [c.map((v, j) => v + o[j] * d) as Vec3, o];
};

/** The printed circuit (CIRCUIT) on both flanks of the pistol's body. */
const circuits = (out: Out) => {
  for (const x of [-1, 1]) {
    /** A strip from `a` to `b` (forward, up round) `w` wide, in pieces of TRACE_PIECE at most. */
    const run = (a: number[], b: number[], w: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [((b[0] - a[0]) / l) * w, ((b[1] - a[1]) / l) * w];
      const k = Math.ceil(l / TRACE_PIECE);
      for (let i = 0; i < k; i++) {
        const [p, q] = [i / k, (i + 1) / k].map(t => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
        ]);
        // Squared ends: each piece reaches w past its ends, so the bends close.
        const [p0, q0] = [i ? p : [p[0] - ux, p[1] - uy], i < k - 1 ? q : [q[0] + ux, q[1] + uy]];
        const at = (o: number[], h: number) => onBulb(o[0] - uy * h, o[1] + ux * h, x)[0];
        flat(
          out,
          [at(p0, -1), at(q0, -1), at(q0, 1), at(p0, 1)],
          onBulb((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, x)[1],
          trace,
        );
      }
    };
    for (const t of CIRCUIT) {
      t.slice(1).forEach((q, i) => run(t[i], q, TRACE_W));
      for (const e of [t[0], t[t.length - 1]]) {
        run([e[0] - PAD, e[1]], [e[0] + PAD, e[1]], PAD);
      }
    }
  }
};
