// The xenomorph's tail posed by the vertex shader (docs/PERFORMANCE.md): swept on the CPU each
// frame (tail()), it took 70 % of a xenomorph's time, 3.4 ms for twelve close ones, and its
// vertices went to the GPU every frame. Its mesh is now built once, straight along +z, and a frame
// sends only a frame of reference per vertebra (dual quaternions, as the skin's joints): the shader
// (Sm 5) bends each vertex between the two frames its z lies between (kept in its red). The stinger, which follows
// the aim and not the curve, is a rigid piece of the store.
import { frame } from '../gait/maths';
import type { Vec3 } from '../mesh';
import { STRIDE, unit } from '../mesh';
import { Verts, room } from '../verts';
import { mul, rest, solve, turn } from '../rig';
import { ID, ORIGIN, mesh } from '../store';
import type { Mesh, Pieces } from '../store';
import type { PlayerState } from '../../shared/types';
import { BACK, BEAD, VERTEBRAE, along, backOf, bonesOf, curveOf } from './back';
import type { Curve } from './back';
import { SIDES } from './common';
import type { Solved } from './common';
import { HOOKED, blade, firstOf, shapeOf, stingOf, sweep } from './tail';
import type { Lash } from './tail';
import type { Wave } from './swim/wave';

/** The vertebrae from the root with a frame at each ring (bent()): there the curve turns hardest. */
export const DENSE = 2;
/** The most frames a tail is bent along (bent()): its first ring's, its first DENSE vertebrae's rings', its other vertebrae's ends; Sq's size in the shader. */
export const FRAMES = 36;

/** A tail's mesh straight along +z (store.ts), the length of a vertebra along it, and their count. */
export interface Straight {
  m: Mesh;
  z: number;
  n: number;
  /** Its length. */
  total: number;
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const straights: Straight[] = [];
/**
 * The tail at a level of detail, straight: the rest pose's curve laid along +z (its up +y), so each
 * ring, fin and process lies at the z of its place along the tail and keeps the rest pose's
 * radius there. Its first ring, the back's last bead's, is at the origin. Built once.
 */
export const straightOf = (lod: number): Straight =>
  (straights[lod] ??= (() => {
    const c = curveOf(bonesOf(solve(rest()), 0, 0, HOOKED, 0).slice(BACK.length - 3), 4);
    /** The rest curve laid straight, `k` times as long. */
    const straight = (k: number): Curve => ({
      dense: c.dense.map((b, i) => [[0, 0, c.len[i] * k], [0, 1, 0], b[2]]),
      len: c.len.map(l => l * k),
      total: c.total * k,
    });
    const first: [Vec3, Vec3, Vec3, number] = [ORIGIN, [0, 0, 1], [1, 0, 0], backOf(lod).r];
    const n = VERTEBRAE[lod] - backOf(lod).n;
    // Twice as long, its fins' chords twice as long (fin(): as long as a vertebra): the part of
    // each point that grows with the chord.
    const twice = new Verts();
    sweep(twice, straight(2), first, lod);
    const m = mesh(`xtail:${lod}`, o => {
      const owned: number[][] = [];
      sweep(o, straight(1), first, lod, (from, l) => owned.push([from, o.length, l]));
      // All of it is CHITIN_X, which the shader puts back, so its colour says how to bend it. Red:
      // the z it is bent at, a ring's own, but a fin's and a process's their vertebra's middle,
      // so they stand rigid on it as tail() draws them (bent at their own z, a fin's swept tip
      // went 15 to 25 cm astray); -1 the first ring's, the back's last bead's, which goes with the
      // pelvis alone (frame 0). Green and blue: a fin's chord's y and z, which the shader
      // stretches with the tail as tail() lengthens the fins (Draw.b's `k`).
      const a = room(o, 0);
      for (let k = 0; k < o.length; k += STRIDE) {
        [a[k + 6], a[k + 7], a[k + 9]] = [a[k + 2] > 0 ? a[k + 2] : -1, 0, 0];
      }
      for (const [from, to, l] of owned) {
        for (let k = from; k < to; k += STRIDE) {
          a[k + 6] = l;
          a[k + 7] = twice.a[k + 1] - a[k + 1];
          a[k + 9] = twice.a[k + 2] - a[k + 2] - l;
        }
      }
    });
    return { m, z: c.total / n, n, total: c.total };
  })());

/**
 * Writes into `d` at frame `i` the dual quaternion that carries the straight tail's frame at z
 * `z` (unturned) onto the ring at `c` facing `tan`, `side` across it, as ringTo() lays it.
 */
const put = (d: Float32Array, i: number, z: number, c: Vec3, tan: Vec3, side: Vec3) => {
  // ringTo()'s first axis, then its second: the straight tail's +y and +x.
  const a = unit(cross(tan, side));
  const q = frame(cross(a, tan), [-a[0], -a[1], -a[2]]);
  const t = turn(q, [0, 0, z]);
  d.set(q, i * 8);
  d.set(mul([(c[0] - t[0]) / 2, (c[1] - t[1]) / 2, (c[2] - t[2]) / 2, 0], q), i * 8 + 4);
};

/**
 * The tail as tail() draws it, into the store's `list`: its straight mesh with a frame per vertebra
 * from the pose, and its stinger (in the team's `color`) placed whole.
 */
export const bent = (
  list: Pieces,
  s: Solved,
  t: number,
  run: number,
  lash: Lash,
  color: number[],
  lod: number,
  fours = 0,
  look?: Pick<PlayerState, 'yaw' | 'pitch'>,
  swim?: Wave,
) => {
  const shaped = shapeOf(s, t, run, lash, fours, look, swim);
  const { curve } = shaped;
  const { m, z, n, total } = straightOf(lod);
  // Frame 0 the first ring's, on the pelvis; then one at each ring of the first DENSE vertebrae,
  // from the curve's start (which that ring does not lie on): there the curve comes down off the
  // back and turns up, nearly about, where the tail rises, and a blend across a vertebra went 8 to
  // 12 cm astray; then one at each other vertebra's end. The shader finds them by z (R[1].zw).
  const S = BEAD[lod].length;
  const knots = DENSE * S;
  const d = new Float32Array((n - DENSE + knots + 2) * 8);
  const [c0, t0, s0] = firstOf(s, lod);
  put(d, 0, 0, c0, t0, s0);
  for (let i = 0; i <= n - DENSE + knots; i++) {
    const v = i <= knots ? i / S : i - knots + DENSE;
    const [b, tan] = along(curve, (v / n) * curve.total);
    put(d, i + 1, v * z, b[0], tan, cross(b[1], tan));
  }
  list.push({ m, q: ID, t: ORIGIN, k: 1, b: { d, z, n, s: S, k: curve.total / total } });
  const [end, way, up] = stingOf(shaped);
  const sting = mesh(`xsting:${lod}:${color.join()}`, o =>
    blade(o, ORIGIN, [0, 0, 1], [0, 1, 0], color, SIDES[2][lod], lod),
  );
  // blade()'s back: the up off its way; its faces' way across.
  const k = up[0] * way[0] + up[1] * way[1] + up[2] * way[2];
  const back = unit([up[0] - way[0] * k, up[1] - way[1] * k, up[2] - way[2] * k]);
  list.push({ m: sting, q: frame(cross(back, way), [-back[0], -back[1], -back[2]]), t: end, k: 1 });
};
