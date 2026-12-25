// What the Jarl's den is made of (docs/JARL.md): trunks, skulls, round shields and stretched hides,
// into the vertices hulk/common.ts draws (setO()). Curved pieces have smooth normals; a texture lies
// along the plane each face is nearest, not each corner, so that it is not smeared round a trunk.
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import { basis, dress, place, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import { frames, section, skin } from '../shape/sweep';
import { cross, face, ink, o, off, sub, tex, unit } from '../hulk/common';
import type { Mat, V } from '../hulk/types';
import { BLOOD, BONE, HORN, PELTS, PITCH, SOCKET } from './data';

/** Bark, a cut end and a sharpened point, burnt wood. */
export const bark = (k: number): Mat => tex(TEX.WOOD, k, 0.7, true);
export const CUT = ink([0.6, 0.47, 0.3]);
export const CHAR = ink([0.05, 0.042, 0.036]);
export const IVORY = ink(BONE);
export const ROPE = ink([0.4, 0.33, 0.22]);

/** A vertex with the normal `n`, its texture on the plane the face `f` is nearest, `du` along it. */
const vert = (p: V, n: V, f: V, m: Mat, k: number, du: number) => {
  if (m.l < 0) {
    o.push(p[0], p[1], p[2], n[0], n[1], n[2], m.c[0] * k, m.c[1] * k, m.l, m.c[2] * k);
    return;
  }
  const [u, v] =
    Math.abs(f[1]) > 0.7 ? [p[0], p[2]] : Math.abs(f[0]) > 0.7 ? [p[2], p[1]] : [p[0], p[1]];
  const [a, b] = m.r ? [v, u] : [u, v];
  const light = Math.min(m.c[0] * k, 1.99) + 2 * (m.t ?? 0);
  o.push(p[0], p[1], p[2], n[0], n[1], n[2], (a + du) * m.s, (b + 0.37 * du) * m.s, m.l, light);
};

export interface Trunk {
  /** Its sides; its point past `b`, metres (none: cut flat); the light at its foot and at its head; its own number. */
  n?: number;
  tip?: number;
  k?: readonly [number, number];
  s?: number;
  /** The point's material. */
  end?: Mat;
}
/** A round trunk from a to b, of radius ra and rb, a little uneven round it. */
export const trunk = (a: V, b: V, ra: number, rb: number, m: Mat, t: Trunk = {}) => {
  const { n = 8, tip = 0, k = [0.75, 1], s = 0, end = CUT } = t;
  const d = unit(sub(b, a));
  const x = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const y = cross(x, d);
  const way = (i: number) => {
    const w = (2 * Math.PI * (i % n)) / n + 0.7 * s;
    return off(off([0, 0, 0], x, Math.cos(w)), y, Math.sin(w));
  };
  const at = (c: V, r: number, i: number) =>
    off(c, way(i), r * (0.93 + 0.14 * hash(i % n, s, 301)));
  const point = off(b, d, tip);
  for (let i = 0; i < n; i++) {
    const [u, v] = [way(i), way(i + 1)];
    const f = unit(off(u, v));
    const [p, q, r, e] = [at(a, ra, i), at(a, ra, i + 1), at(b, rb, i + 1), at(b, rb, i)];
    for (const [c, nr, l] of [
      [p, u, k[0]],
      [r, v, k[1]],
      [q, v, k[0]],
      [p, u, k[0]],
      [e, u, k[1]],
      [r, v, k[1]],
    ] as [V, V, number][]) {
      vert(c, nr, f, m, l, 5 * hash(s, 2, 303));
    }
    face(tip ? [e, r, point] : [b, e, r], end, a, tip ? [0.8, 0.8, 1.1] : 1);
    if (!tip) {
      face([a, p, q], end, b, 0.8);
    }
  }
};

/** A curved tapering tube through `path`, its radii `r`, painted `rgb`, darker or lighter to its tip. */
const tube = (out: number[], path: Vec3[], r: readonly number[], rgb: number[], tip: number) => {
  const last = path.length - 1;
  const rings = frames(path, [0, 1, 0], false, [1, 0, 0]).map(([, side, up], i) =>
    section(path[i], side, up, r[i], r[i], 6),
  );
  let from = out.length;
  skin(out, [...rings, [path[last]]], () => [rgb[0], rgb[1], -1, rgb[2]], true, true);
  for (; from < out.length; from += 10) {
    const p = [out[from], out[from + 1], out[from + 2]];
    const far = Math.hypot(...p.map((v, i) => v - path[0][i]));
    const all = Math.hypot(...path[last].map((v, i) => v - path[0][i]));
    const l = 1 + (tip - 1) * Math.min(far / all, 1);
    [out[from + 6], out[from + 7], out[from + 9]] = rgb.map(c => c * l);
  }
};

/** Skull rings: z (its face at -z), y, half width, half height. */
type Ring = readonly [number, number, number, number];
const bone = (p: Vec3, n: Vec3): number[] => {
  const k = (0.62 + 0.38 * Math.max(n[1], -0.2)) * (0.9 + 0.2 * hash(p[0] * 40, p[2] * 40, 7));
  return [BONE[0] * k, BONE[1] * k, -1, BONE[2] * k];
};
const braincase = (out: number[], rings: readonly Ring[], n: number) =>
  skin(
    out,
    rings.map(([z, y, a, b]) => section([0, y, z], [1, 0, 0], [0, 1, 0], a, b, n)),
    bone,
  );
/** A dark hollow: an uneven patch at `c` facing `n`, `w` by `h`, a hair proud. */
const hollow = (out: number[], c: Vec3, n: V, w: number, h: number) => {
  const f = unit(n);
  const x = unit(cross([0, 1, 0], f));
  const y = cross(f, x);
  const at = (i: number): V => {
    const a = (2 * Math.PI * i) / 6 + 0.5;
    return off(off(c, x, w * Math.cos(a)), y, h * Math.sin(a) * (Math.sin(a) > 0 ? 0.8 : 1.1));
  };
  for (let i = 0; i < 6; i++) {
    for (const p of [c, at(i), at(i + 1)] as V[]) {
      out.push(p[0], p[1], p[2], f[0], f[1], f[2], SOCKET[0], SOCKET[1], -1, SOCKET[2]);
    }
  }
};
/** A tooth: a three-sided spike from `c` down by `l`. */
const tooth = (out: number[], c: V, l: number, r: number) => {
  const tip = [c[0], c[1] - l, c[2] - 0.2 * l];
  const at = (i: number) => {
    const a = (2 * Math.PI * i) / 3;
    return [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)];
  };
  for (let i = 0; i < 3; i++) {
    const [p, q] = [at(i), at(i + 1)];
    const n = unit([p[0] + q[0] - 2 * c[0], 0.2 * r, p[2] + q[2] - 2 * c[2]]);
    for (const v of [p, tip, q]) {
      out.push(v[0], v[1], v[2], n[0], n[1], n[2], BONE[0], BONE[1], -1, BONE[2]);
    }
  }
};

/** A horned beast's skull, 1.1 m long, its foot at y 0, looking down -z. */
const BEAST = (() => {
  const out: number[] = [];
  braincase(
    out,
    [
      [0.46, 0.32, 0, 0],
      [0.42, 0.33, 0.16, 0.13],
      [0.26, 0.35, 0.29, 0.24],
      [0.04, 0.34, 0.32, 0.25],
      [-0.12, 0.29, 0.25, 0.2],
      [-0.34, 0.22, 0.16, 0.14],
      [-0.54, 0.17, 0.13, 0.11],
      [-0.64, 0.15, 0.08, 0.07],
      [-0.66, 0.15, 0, 0],
    ],
    10,
  );
  for (const s of [-1, 1]) {
    hollow(out, [s * 0.235, 0.36, -0.13], [s * 0.72, 0.25, -0.65], 0.115, 0.105);
    hollow(out, [s * 0.075, 0.245, -0.585], [s * 0.4, 0.5, -0.77], 0.035, 0.055);
    // The brow over each socket, then the horn: out, up and forward.
    tube(
      out,
      [
        [s * 0.06, 0.5, -0.16],
        [s * 0.2, 0.5, -0.15],
        [s * 0.32, 0.42, -0.06],
      ],
      [0.045, 0.06, 0.035],
      BONE,
      0.9,
    );
    tube(
      out,
      [
        [s * 0.22, 0.45, 0.12],
        [s * 0.46, 0.55, 0.15],
        [s * 0.7, 0.75, 0.1],
        [s * 0.78, 1.0, -0.04],
        [s * 0.7, 1.2, -0.16],
      ],
      [0.1, 0.09, 0.068, 0.042, 0.012],
      HORN,
      2.6,
    );
    [-0.2, -0.32, -0.43, -0.54].forEach((z, i) =>
      tooth(out, [s * (0.16 - 0.02 * i), 0.13, z], i === 3 ? 0.17 : 0.09, i === 3 ? 0.035 : 0.028),
    );
  }
  return out;
})();

/** A man's skull with its jaw, 0.27 m high, its foot at y 0, looking down -z. */
const MAN = (() => {
  const out: number[] = [];
  braincase(
    out,
    [
      [0.12, 0.17, 0, 0],
      [0.1, 0.17, 0.055, 0.055],
      [0.03, 0.175, 0.092, 0.092],
      [-0.05, 0.17, 0.088, 0.09],
      [-0.1, 0.155, 0.066, 0.075],
      [-0.115, 0.15, 0, 0],
    ],
    8,
  );
  braincase(
    out,
    [
      [0.0, 0.05, 0, 0],
      [-0.02, 0.05, 0.055, 0.045],
      [-0.09, 0.045, 0.05, 0.045],
      [-0.12, 0.045, 0, 0],
    ],
    6,
  );
  for (const s of [-1, 1]) {
    hollow(out, [s * 0.036, 0.16, -0.112], [s * 0.25, 0.05, -1], 0.025, 0.026);
  }
  hollow(out, [0, 0.115, -0.112], [0, 0, -1], 0.012, 0.02);
  hollow(out, [0, 0.062, -0.121], [0, 0, -1], 0.036, 0.008);
  return out;
})();

/** A skull at `at` (its foot), looking along the yaw (a player's) and the pitch, `k` times its size. */
export const beast = (at: V, yaw: number, pitch: number, k: number, roll = 0) =>
  place(o, BEAST, at as Vec3, basis(yaw, pitch, roll), [0, 0, 0], k);
export const man = (at: V, yaw: number, pitch: number, k: number, roll = 0) =>
  place(o, MAN, at as Vec3, basis(yaw, pitch, roll), [0, 0, 0], k);

/** A round shield's rim and boss, turned; its painted quarters are flat. */
const RIM = dress(
  smooth(
    [
      [0.47, 0],
      [0.51, 0.015],
      [0.51, 0.055],
      [0.46, 0.07],
    ],
    16,
  ),
  [0.13, 0.125, 0.13],
);
const BOSS = dress(
  smooth(
    [
      [0.17, 0.03],
      [0.15, 0.09],
      [0.09, 0.14],
      [0, 0.155],
    ],
    10,
  ),
  [0.2, 0.19, 0.19],
);
/** A round shield, 1 m across, its middle at `at`, its face along the yaw, leaning back by `pitch`: painted in eighths. */
export const shield = (at: V, yaw: number, pitch: number, s: number) => {
  const [r, u, f] = basis(yaw, pitch);
  place(o, RIM, at as Vec3, [r, u, f], [0, 0, 0], 1);
  place(o, BOSS, at as Vec3, [r, u, f], [0, 0, 0], 1);
  const back = off(at, f, -1);
  const [paint, field] = s % 3 === 1 ? [BONE, PITCH] : [BLOOD, PITCH];
  const parts = s % 2 ? 4 : 8;
  const p = (i: number, d: number, out: number) => {
    const a = (2 * Math.PI * i) / 16 + 0.3 * s;
    return off(off(off(at, r, d * Math.cos(a)), u, d * Math.sin(a)), f, out);
  };
  for (let i = 0; i < 16; i++) {
    const m = ink(Math.floor((i * parts) / 16) % 2 ? field : paint, 0.85 + 0.3 * hash(i, s, 305));
    face(
      [p(i, 0.12, 0.06), p(i, 0.48, 0.045), p(i + 1, 0.48, 0.045), p(i + 1, 0.12, 0.06)],
      m,
      back,
    );
  }
};

/** Half a hide's outline, from its neck down one side to its tail, in half widths and half heights. */
const PELT = [
  [0.13, 1],
  [0.3, 0.78],
  [0.98, 0.95],
  [0.92, 0.66],
  [0.56, 0.48],
  [0.5, 0.05],
  [0.58, -0.4],
  [1, -0.72],
  [0.86, -0.96],
  [0.34, -0.72],
  [0.06, -1.02],
];
/**
 * A beast's hide laced in a frame of poles: its middle `c`, `x` along the wall, `n` out of it (both
 * unit and level), `w` by `h` metres. Its hem uneven, darker down its back.
 */
export const hide = (c: V, x: V, n: V, w: number, h: number, s: number) => {
  const at = (u: number, v: number, out = 0.07) =>
    off(off(off(c, x, (u * w) / 2), [0, 1, 0], (v * h) / 2), n, out);
  const leather = ink(PELTS[s % PELTS.length], 0.85 + 0.3 * hash(s, 1, 307));
  const back = off(c, n, -1);
  const loop = [...PELT, ...PELT.map(([u, v]) => [-u, v]).reverse()].map(([u, v], i) => [
    u * (0.93 + 0.12 * hash(i, s, 309)),
    v * (0.95 + 0.08 * hash(i, s, 311)),
  ]);
  // Fans round three points down its back, so that every part of the outline is seen from one.
  const spine = [0.55, -0.1, -0.62];
  const near = (v: number) =>
    spine.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), spine[0]);
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const [a, b] = [near(p[1]), near(q[1])];
    face([at(0, a, 0.09), at(p[0], p[1]), at(q[0], q[1])], leather, back, [0.6, 1.05, 1.05]);
    if (a !== b) {
      face([at(0, a, 0.09), at(0, b, 0.09), at(q[0], q[1])], leather, back, [0.6, 0.6, 1.05]);
    }
  });
  // The frame, its corners crossed, and the laces to it.
  const [W, H] = [1.12, 1.12];
  const pole = (a: V, b: V, k: number) =>
    trunk(a, b, 0.045, 0.035, bark(1.1), { n: 6, s: s * 7 + k });
  pole(at(-W, -H - 0.12, 0.06), at(-W * 0.97, H + 0.15, 0.06), 0);
  pole(at(W, -H - 0.12, 0.06), at(W * 0.98, H + 0.12, 0.06), 1);
  pole(at(-W - 0.12, H, 0.1), at(W + 0.14, H * 0.98, 0.1), 2);
  pole(at(-W - 0.1, -H, 0.1), at(W + 0.12, -H * 0.98, 0.1), 3);
  for (const [u, v] of [
    [0.98, 0.95],
    [1, -0.72],
    [0.5, 0.05],
  ]) {
    for (const e of [-1, 1]) {
      const [a, b] = [at(e * u * 0.95, v), at(e * W, v * 1.06, 0.1)];
      trunk(a, b, 0.012, 0.012, ROPE, { n: 3 });
    }
  }
};
