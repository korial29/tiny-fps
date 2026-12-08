// The bony keels at the back of the leg's joints (the user, 2026-12-08, after the reference
// sculpt): a sharp crest with a flat face to either side, growing out of the skin and fading back
// into it. Numbers in data/keel.ts.
import { sheet } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { archBack } from './ankle';
import { on } from './common';
import { CHITIN_X } from './data/common';
import { META_DOWN } from './data/foot';
import { HEEL_KEEL, KEEL_LODS, KEEL_SINK, KNEE_KEEL, KNOT_KEEL } from './data/keel';
import { KNEE_HOOK, KNEE_SPUR, KNEE_SPUR_AT, KNEE_SPUR_WAY, META_CORD, META_R } from './data/limbs';
import { along } from './foot';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (p: Vec3, d: Vec3, k: number): Vec3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

/**
 * A keel on a joint at `at` turned `q`: through the skin's points `pts` (its frame), standing out
 * along `ups`, its crest `h` proud of the skin and its foot `w` to either side, sunk `sink`
 * under it. Flat shaded: each face one normal, so its crest reads as an edge.
 */
export const keel = (
  out: Out,
  at: Vec3,
  q: Quat,
  pts: Vec3[],
  ups: Vec3[],
  h: number[],
  w: number[],
  sink = KEEL_SINK,
) => {
  const rows = pts.map((p, i): Spot[] => {
    const t = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
    const u = unit(plus(ups[i], t, -dot(ups[i], t)));
    const a = unit(cross(t, u));
    const crest = plus(p, u, h[i]);
    const [l, r] = [plus(plus(p, a, w[i]), u, -sink), plus(plus(p, a, -w[i]), u, -sink)];
    /** The face from the crest down to `foot`, its normal toward `side`. */
    const facing = (foot: Vec3, side: number): Vec3 => {
      const m = unit(cross(t, sub(crest, foot)));
      return dot(m, a) * side < 0 ? (m.map(v => -v) as Vec3) : m;
    };
    const [ml, mr] = [facing(l, 1), facing(r, -1)];
    return (
      [
        [l, ml],
        [crest, ml],
        [crest, mr],
        [r, mr],
      ] as Spot[]
    ).map(([v, m]): Spot => [on(at, q, v), turn(q, m)]);
  });
  sheet(rows, CHITIN_X, -1, out);
};

/** The rows of `rows` kept at `lod`. */
const kept = (rows: number[][], lod: number) => (lod < 2 ? KEEL_LODS[lod].map(i => rows[i]) : rows);

/**
 * The knee's blade (KNEE_KEEL): a web down the front edge of the knee's spur, on the thigh joint, the
 * spur's own line (spur() in limbs.ts) its foot, so it bends with the spur whatever the knee does.
 */
export const kneeKeel = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const rows = kept(KNEE_KEEL, lod);
  const d = unit(KNEE_SPUR_WAY);
  const [len, r] = KNEE_SPUR;
  const pts = rows.map(([k]) => {
    const p = plus(KNEE_SPUR_AT, d, len * k);
    return [p[0], p[1] - KNEE_HOOK * k * k, p[2]] as Vec3;
  });
  /** The spur's radius `k` along it, as spur() tapers it. */
  const girth = (k: number) => r * (1 - k) ** 0.85;
  keel(
    out,
    at,
    q,
    pts,
    rows.map((): Vec3 => [0, 0, -1]),
    rows.map(([k, h]) => girth(k) + h),
    rows.map(([k, , w]) => Math.max(girth(k) * w, 0.001)),
    0,
  );
};

/**
 * The keels down the back of the standing segment, on the foot joint: one from under the heel's
 * spur along the ankle's arch (HEEL_KEEL), one over the heel's knot on the cord behind the bone
 * (KNOT_KEEL).
 */
export const footKeels = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const back: Vec3 = [0, -1, 0];
  const heel = kept(HEEL_KEEL, lod);
  keel(
    out,
    at,
    q,
    heel.map(([t]) => archBack(t)),
    heel.map(() => back),
    heel.map(r => r[1]),
    heel.map(r => r[2]),
  );
  const knot = kept(KNOT_KEEL, lod);
  // The cord's back: its middle as metatarsal() lays it, then its radius, both eased along it.
  const cord = (k: number) => {
    const f = Math.min(Math.max((k - 0.5) / 0.35, 0), 1);
    const sunk = (0.75 * META_DOWN[2] + (0.7 * META_DOWN[3] - 0.75 * META_DOWN[2]) * f) * META_R;
    return along(k, -sunk - (META_CORD[1] + (META_CORD[2] - META_CORD[1]) * f));
  };
  keel(
    out,
    at,
    q,
    knot.map(([k]) => cord(k)),
    knot.map(() => back),
    knot.map(r => r[1]),
    knot.map(r => r[2]),
  );
};
