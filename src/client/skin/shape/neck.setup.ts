// What the tests of a turned head (neck.test.ts) measure on the posed skin: the jaw's and the neck's
// triangles against the joints that carry them, the neck's width, and how far it stands past the jaw.
import { JOINT as J, axis, mul, rest, solve, turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Vec3 } from '../../mesh';
import { add, cross, dot, sub } from '../../mesh';
import { KIND } from '../../face/features';
import { BINDS, D, Q, body, skin } from '../pose';
import { female, jaw, jawed, palette } from '../head';

const DEG = Math.PI / 180;
/** The neck's share of the head's turn from the chest, the landing's leader's (assault/leader/pose.ts). */
const SHARE = 0.44;

/** The jaw's angle under the ear, radians from the front: behind it the head goes on into the nape. */
export const JAW_END = 1.75;

/** A head turned `yaw` from the chest, `up` and `tilt`ed, degrees, the neck taking its share. */
export const turned = (yaw: number, up = 0, tilt = 0, build = 0) => {
  const q = mul(
    axis([0, 1, 0], yaw * DEG),
    mul(axis([1, 0, 0], up * DEG), axis([0, 0, 1], tilt * DEG)),
  );
  const half = 2 * Math.acos(Math.min(q[3], 1));
  const s = Math.sin(half / 2) || 1;
  const neck = axis([q[0] / s, q[1] / s, q[2] / s], half * SHARE);
  const p = rest([0, 0, 0], 0, build);
  p.rot[J.NECK] = neck;
  p.rot[J.HEAD] = mul([-neck[0], -neck[1], -neck[2], neck[3]], q);
  return p;
};

/** The man's rest mesh of a skin (the woman's keeps his as `u`): where the jaw's line is written. */
const plan = (s: ReturnType<typeof body>) => s.u ?? s.v;
/** A rest vertex's angle from the front, and how much of it is the face's (head()'s blend at the jaw). */
export const faceOf = (s: ReturnType<typeof body>, i: number, fem = 0) => {
  const [x, y, z] = plan(s).subarray(i * 6, i * 6 + 3);
  const aq = Math.atan2(Math.abs(x), -z);
  female(fem);
  const [[line], { w }] = [jaw(aq), jawed(aq, y)];
  female(0);
  return { aq, y, line, w };
};

/** How much of vertex `i` the joint `j` carries. */
export const on = (s: ReturnType<typeof body>, i: number, j: number) =>
  (s.j[2 * i] == j ? 1 - s.w[i] : 0) + (s.j[2 * i + 1] == j ? s.w[i] : 0);

/**
 * The measures of the jaw and neck of the skin `lod` of `build` in the pose turned() gives: triangles folded over (`flips`)
 * and the worst one's cosine, the most one is stretched, the neck's least width against its rest, how far it stands `past`
 * the jaw (metres, under 0 inside it, -1 when none of it is near), and how far the face is off the head it is on (`lag`).
 */
export const neckAt = (lod: number, build: number, yaw: number, up = 0, tilt = 0) => {
  const s = body(lod, build);
  const solved = solve(turned(yaw, up, tilt, build));
  skin([], s, solved, palette([0.1, 0.8, 0.2]));
  const P = plan(s);
  const at = (V: ArrayLike<number>, i: number): Vec3 => [V[i * 6], V[i * 6 + 1], V[i * 6 + 2]];
  /** The jaw's and the neck's: the skin's own, from the collar to over the jaw's angle. */
  const band = (i: number) =>
    (s.g[i] == KIND.HEAD || s.g[i] == KIND.BODY) &&
    P[i * 6 + 1] > 1.53 &&
    P[i * 6 + 1] < 1.66 &&
    Math.abs(P[i * 6]) < 0.1;
  // Folds: a face turned over from where its corners' joints carry its rest normal.
  let flips = 0;
  let least = 1;
  let stretch = 1;
  for (let h = 0; h < s.t.length; h += 3) {
    const t = [s.t[h], s.t[h + 1], s.t[h + 2]];
    if (!t.every(band)) {
      continue;
    }
    const face = (V: ArrayLike<number>) => {
      const [a, b, c] = t.map(i => at(V, i));
      return cross(sub(b, a), sub(c, a));
    };
    const r: Quat = [0, 0, 0, 0];
    for (const i of t) {
      for (const [j, w] of [
        [s.j[2 * i], 1 - s.w[i]],
        [s.j[2 * i + 1], s.w[i]],
      ]) {
        for (let k = 0; k < 4; k++) {
          r[k] += D[j * 8 + k] * w;
        }
      }
    }
    const l = Math.hypot(...r);
    const n0 = face(s.v);
    const n = turn(r.map(v => v / l) as Quat, n0);
    const m = face(Q);
    const cos = dot(n, m) / (Math.hypot(...n) * Math.hypot(...m) || 1);
    flips += +(cos <= 0);
    least = Math.min(least, cos);
    stretch = Math.max(stretch, Math.hypot(...m) / Math.hypot(...n0));
  }
  // The neck's width: each ring's vertices with the one across it, under the chin's own rows.
  const rings = new Map<string, number[]>();
  for (let i = 0; i < s.w.length; i++) {
    const y = P[i * 6 + 1];
    if (band(i) && y > 1.545 && y < 1.5885 && faceOf(s, i, build).w < 0.02) {
      const key = y.toFixed(4);
      rings.set(key, [...(rings.get(key) ?? []), i]);
    }
  }
  let width = 9;
  for (const ring of rings.values()) {
    for (const i of ring) {
      const a = at(s.v, i);
      const over = ring.reduce((m, k) => {
        const score = (e: number) => {
          const b = at(s.v, e);
          const d = Math.hypot(b[0], b[2]) * Math.hypot(a[0], a[2]);
          return (a[0] * b[0] + a[2] * b[2]) / d;
        };
        return score(k) < score(m) ? k : m;
      });
      const b = at(s.v, over);
      if (a[0] * b[0] + a[2] * b[2] < -0.98 * Math.hypot(a[0], a[2]) * Math.hypot(b[0], b[2])) {
        const d = Math.hypot(...sub(at(Q, i), at(Q, over)));
        width = Math.min(width, d / Math.hypot(...sub(a, b)));
      }
    }
  }
  // In the head's own frame, how far the neck stands out of the jaw: past the head's surface at the
  // same angle and height, or past the jaw's edge within a centimetre under it.
  const back: Quat = [-solved.rot[4][0], -solved.rot[4][1], -solved.rot[4][2], solved.rot[4][3]];
  const o = BINDS[build][J.HEAD];
  const jawline: number[][] = [];
  const local = (i: number) => add(turn(back, sub(at(Q, i), solved.pos[J.HEAD])), o);
  for (let i = 0; i < s.w.length; i++) {
    const f = band(i) && faceOf(s, i, build);
    if (f && f.w >= 0.95 && f.y < f.line + 0.015) {
      const a = at(s.v, i);
      jawline.push([Math.atan2(a[0], -a[2]), a[1], Math.hypot(a[0], a[2])]);
    }
  }
  let past = -1;
  let lag = 0;
  for (let i = 0; i < s.w.length; i++) {
    const f = band(i) && faceOf(s, i, build);
    if (!f) {
      continue;
    }
    const p = local(i);
    if (f.w >= 0.95 && f.aq < JAW_END) {
      lag = Math.max(lag, Math.hypot(...sub(p, at(s.v, i))));
    }
    if (f.w > 0.05) {
      continue;
    }
    const a = Math.atan2(p[0], -p[2]);
    if (Math.abs(a) > 1.35) {
      continue;
    }
    // The jaw's edge over it: the lowest of the face's vertices about its angle.
    const close = jawline.filter(e => Math.abs(e[0] - a) < (lod == 1 ? 0.16 : 0.1));
    if (!close.length) {
      continue;
    }
    const low = close.reduce((m, e) => (e[1] < m[1] ? e : m));
    if (p[1] > low[1] - 0.01) {
      past = Math.max(past, Math.hypot(p[0], p[2]) - low[2]);
    }
  }
  return { flips, least, stretch, width, past, lag };
};
