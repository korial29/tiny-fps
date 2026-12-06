// How the Hunter's wrist laser sits on his right bracer: a fairing cast with the body that runs
// down from both its flanks onto the bracer in a smooth fillet and slopes into it at both ends,
// two bronze straps right round the bracer and up the fillets into lugs on the body's flanks, and
// a conduit from the body's tail down into the bracer. In the right wrist's space (frame.ts). No DOM.
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bronze, graphite } from '../constants';
import { alloy } from '../model/constants';
import { blend, block, facing } from '../model/solids';
import { sweep } from '../model/surface';
import type { Model } from '../model/types';
import { BORE, at, section } from './frame';

/**
 * The own view's bracer (body/hunter.ts, measured) `y` up from the wrist, `a` radians round the
 * forearm from the back of the hand (-π/2 the thumb's side): a slight ellipse, wider across the
 * thumb, that swells toward the elbow. A runner's is no smaller, so what stands on this one sinks
 * a little into his and never floats.
 */
const cuff = (y: number, a: number): number => {
  const k = Math.min(1, Math.max(0, (y - 0.08) / 0.11));
  return (0.051 + 0.0105 * k * k * (3 - 2 * k)) * (1 - 0.08 * Math.cos(a) ** 2);
};
/** The point `lift` off the bracer at `y`, `a`. */
const onCuff = (y: number, a: number, lift: number): Vec3 => {
  const r = cuff(y, a) + lift;
  return [r * Math.cos(a), y, r * Math.sin(a)];
};

/** How far round the bracer (radians) the fillet's foot reaches beyond the flank's line. */
const FLARE = 0.3;
/** How far the fillet's foot sinks into the own view's bracer. */
const FOOT = 0.0012;

/**
 * The fillet on the body's flank `s` (1 toward the back of the hand, -1 toward the palm) at `y`:
 * a quadratic arc from its foot on the bracer (`v` 0) to the flank's low edge (`v` 1), whose
 * tangent runs along the flank there and along the bracer at its foot. `lift` off it outward.
 */
const fillet = (y: number, s: number, v: number, lift = 0): Vec3 => {
  const [, w, lo, , c] = section(y);
  const x = BORE[0] + s * w;
  // Where the flank's line comes down onto the bracer.
  let r = cuff(y, -Math.PI / 2);
  for (let i = 0; i < 2; i++) {
    r = cuff(y, Math.atan2(-Math.sqrt(r * r - x * x), x));
  }
  const corner: Vec3 = [x, y, -Math.sqrt(r * r - x * x)];
  const a = Math.atan2(corner[2], x) + s * FLARE;
  const foot = onCuff(y, a, -FOOT);
  const top: Vec3 = [x - s * 0.0004, y, BORE[2] - (lo + c)];
  const point = blend(blend(foot, corner, v), blend(corner, top, v), v);
  if (!lift) {
    return point;
  }
  // Outward: square to the arc in the section, away from the fairing's inside.
  const d = blend(sub2(corner, foot), sub2(top, corner), v);
  const n = [d[2], 0, -d[0]];
  const inside = [BORE[0] - point[0], 0, -0.03 - point[2]];
  const k = (n[0] * inside[0] + n[2] * inside[2] > 0 ? -lift : lift) / Math.hypot(n[0], n[2]);
  return [point[0] + n[0] * k, y, point[2] + n[2] * k];
};
const sub2 = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];

/**
 * Its whole section at `y`, `u` 0 to 1: up the palm's fillet from its foot, across inside the
 * body, and down the other fillet to its foot. `n` arc segments a fillet: `u` lands on its joints.
 */
const across = (y: number, u: number, n: number): Vec3 => {
  const i = u * (2 * n + 1);
  return i <= n
    ? fillet(y, -1, i / n)
    : i <= n + 1
      ? blend(fillet(y, -1, 1), fillet(y, 1, 1), i - n)
      : fillet(y, 1, (2 * n + 1 - i) / n);
};

/** Where the fairing runs full along the bracer (y up from the wrist), and how far its ends slope down. */
const [FROM, TO, SLOPE] = [0.034, 0.15, 0.02];

/** The fairing, `n` segments to a fillet. */
const fairing = (m: Model, n: number) => {
  const rows = [2, 2, 4][m.lod];
  for (const s of [-1, 1]) {
    facing(m, (u, v) => fillet(FROM + (TO - FROM) * v, s, u), n, rows, alloy, [
      BORE[0],
      (FROM + TO) / 2,
      -0.03,
    ]);
  }
  // Both ends slope down into the bracer, flat where they leave the fairing and where they land.
  for (const [end, way] of [
    [FROM, -1],
    [TO, 1],
  ]) {
    facing(
      m,
      (u, v) => {
        const p = across(end, u, n);
        const a = Math.atan2(p[2], p[0]);
        const y = end + way * SLOPE * v;
        const fall = 1 - v * v * (3 - 2 * v);
        const r = cuff(y, a) - FOOT + (Math.hypot(p[0], p[2]) - cuff(end, a) + FOOT) * fall;
        return [r * Math.cos(a), y, r * Math.sin(a)];
      },
      2 * n + 1,
      m.lod > 1 ? 3 : 2,
      alloy,
      [BORE[0], end - way * 0.03, -0.03],
    );
  }
};

/** A strap's width, how far it stands off what it lies on, and its edges' slope. */
const [STRAP, PROUD, EDGE] = [0.0105, 0.0034, 0.0011];
/** How much further it stands out halfway round, under the arm: a runner's bracer is thicker there. */
const FAR = 0.007;

/**
 * A bronze strap from `y` to `y` + STRAP: up the palm's fillet from the lug, right round the bracer
 * under the arm, and up the other fillet to the other lug; flat on top, its edges sloping into
 * what it lies on.
 */
const strap = (m: Model, y: number, n: number, arc: number) => {
  const cols = 2 * n + arc;
  const feet = [-1, 1].map(s => {
    const p = fillet(y, s, 0);
    return Math.atan2(p[2], p[0]);
  });
  // The long way round, from the palm's foot through the back of the hand's side (+x) and under.
  const a1 = feet[1] - 2 * Math.PI;
  const path = (yy: number, u: number, lift: number): Vec3 => {
    const i = u * cols;
    if (i <= n) {
      return fillet(yy, -1, 1 - i / n, lift);
    }
    if (i >= n + arc) {
      return fillet(yy, 1, (i - n - arc) / n, lift);
    }
    // Round the far side, which the own view never shows, it stands out over a runner's thicker bracer.
    const k = (i - n) / arc;
    return onCuff(yy, feet[0] + (a1 - feet[0]) * k, lift + FAR * Math.sin(Math.PI * k) ** 2);
  };
  const core: Vec3 = [0, y + STRAP / 2, 0];
  // Its section across: the edge up, the top, the edge down.
  const profile = [
    [0, -0.0015],
    [EDGE, PROUD],
    [STRAP - EDGE, PROUD],
    [STRAP, -0.0015],
  ];
  for (let k = 0; k < 3; k++) {
    const [[y0, h0], [y1, h1]] = [profile[k], profile[k + 1]];
    facing(m, (u, v) => path(y + y0 + (y1 - y0) * v, u, h0 + (h1 - h0) * v), cols, 1, bronze, core);
  }
  // The lugs on the flanks it runs up into.
  for (const s of [-1, 1]) {
    const [, w, lo, , c] = section(y + STRAP / 2);
    const t = -(y + STRAP / 2);
    const rect = (side: number, ht: number, hr: number): Vec3[] =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => at(t + i * ht, s * side, lo + c + 0.0035 + j * hr));
    block(
      m,
      rect(w - 0.002, STRAP / 2 + 0.001, 0.005),
      rect(w + 0.0026, STRAP / 2, 0.0039),
      bronze,
    );
  }
};

/** The conduit from the body's tail into the bracer toward the elbow. */
const conduit = (m: Model) => {
  const a = Math.atan2(BORE[2], BORE[0]);
  const path: Vec3[] = [
    at(-0.158, 0, -0.012),
    at(-0.172, 0, -0.0135),
    blend(at(-0.183, 0, -0.017), onCuff(0.183, a, 0.0045), 0.5),
    onCuff(0.193, a, 0.0032),
    onCuff(0.204, a, 0.0018),
    onCuff(0.214, a, -0.002),
  ];
  sweep(
    m,
    path,
    path.map(() => 0.0026),
    6,
    graphite,
    SHINE,
  );
  // Its bronze sleeve where it leaves the tail.
  sweep(m, [at(-0.169, 0, -0.013), at(-0.176, 0, -0.0145)], [0.0036, 0.0036], 6, bronze, SHINE);
};

/** The mount at level `lod` 1 or 2 (far off the body alone is drawn, down to the bracer). */
export const mount = (m: Model) => {
  const n = m.lod > 1 ? 3 : 2;
  fairing(m, n);
  for (const y of [0.042, 0.128]) {
    strap(m, y, n, m.lod > 1 ? 14 : 8);
  }
  if (m.lod > 1) {
    conduit(m);
  }
};
