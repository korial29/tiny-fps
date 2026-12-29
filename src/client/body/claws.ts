// The xeno's own hands (the user, 2026-12-22: its fingers moved in small jerks at rest). A hand is
// some 4 ms to build, so the own grip moves in steps (grip-steps.ts): an eighth of a fist at a time,
// a jump of up to 32 degrees at a claw's tip on a hand that is always in sight. These are built
// once at a few curls instead, then blended each frame, each digit at a curl of its own: smooth, and
// no hand built in a match. Every curl gives the same vertices in the same order.
import { LIMB } from '../../shared/types';
import { CHITIN_X } from '../xeno/data/common';
import { GUARD_FAN } from '../xeno/swipe/data';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { JOINT as J, turn as spin } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';
import { CLAW_KEYS, CLAW_MASK } from './data/claws';
import { CLAW_HAND, RAKE } from './fingers';
import { grown } from './glove';
import { shape } from './hand-shape';
import type { Solved } from './types';

const DIGITS = 5;
const KEYS = CLAW_KEYS.length;
/** A point no digit moves, and one several do (`mix`). */
const [STILL, MIXED] = [-1, DIGITS];

interface Blend {
  /** The points: each place and normal met once, however many corners share it. */
  n: number;
  /** Each vertex's point, and its colour and layer. */
  of: Uint16Array;
  look: Float32Array;
  /** The digit that moves each point (STILL, MIXED), and each digit's share of the mixed ones. */
  by: Int8Array;
  share: Float64Array;
  /** Place and normal, six numbers a point, KEYS times over: at rest's fan, then at GUARD_FAN. */
  fans: [Float64Array, Float64Array];
}
let blend: Blend | undefined;

const build = (curl: number, fan: number, each?: number[]) =>
  grown(
    shape(
      curl,
      CHITIN_X,
      0,
      0,
      undefined,
      CHITIN_X,
      0,
      false,
      false,
      true,
      fan,
      0,
      0,
      undefined,
      each,
    ),
    CLAW_HAND,
    true,
  ).v;

const blended = (): Blend => {
  if (blend) {
    return blend;
  }
  const keys = [1, GUARD_FAN].map(fan => CLAW_KEYS.map(c => build(c, fan)));
  const all = keys.flat();
  const [rest, bent] = CLAW_MASK;
  const base = build(rest, 1);
  // Each digit's share of a vertex: how far it moves it, closed alone.
  const alone = Array.from({ length: DIGITS }, (_, d) =>
    build(
      rest,
      1,
      Array.from({ length: DIGITS }, (__, i) => (i == d ? bent : rest)),
    ),
  );
  const count = base.length / 10;
  const of = new Uint16Array(count);
  const look = new Float32Array(count * 4);
  const first: number[] = [];
  const seen = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const o = i * 10;
    // The same place and normal at two curls is the same point at all of them.
    const key = `${all[1].slice(o, o + 6)} ${all[KEYS + 2].slice(o, o + 6)}`;
    let at = seen.get(key);
    if (at === undefined) {
      seen.set(key, (at = first.length));
      first.push(o);
    }
    of[i] = at;
    look.set([base[o + 6], base[o + 7], base[o + 9], base[o + 8]], i * 4);
  }
  const n = first.length;
  const by = new Int8Array(n);
  const share = new Float64Array(n * DIGITS);
  first.forEach((o, i) => {
    const far = alone.map(v =>
      Math.hypot(v[o] - base[o], v[o + 1] - base[o + 1], v[o + 2] - base[o + 2]),
    );
    const sum = far.reduce((a, b) => a + b, 0);
    const most = far.indexOf(Math.max(...far));
    by[i] = sum < 1e-9 ? STILL : far[most] > 0.999 * sum ? most : MIXED;
    far.forEach((x, d) => (share[i * DIGITS + d] = sum < 1e-9 ? 0 : x / sum));
  });
  const packed = (set: Float64Array[]) => {
    const out = new Float64Array(n * 6 * KEYS);
    first.forEach((o, i) =>
      set.forEach((v, k) => out.set(v.subarray(o, o + 6), (i * KEYS + k) * 6)),
    );
    return out;
  };
  return (blend = { n, of, look, by, share, fans: [packed(keys[0]), packed(keys[1])] });
};

/** Builds what the own claws are blended from, at the renderer's warm-up (render/shots.ts warmSteps()). */
export const warmClaws = (): void => void blended();

/** Each digit's weight on each key, a fan after the other; one point's; the points in the world. */
const W = new Float64Array((DIGITS + 1) * KEYS);
let world = new Float64Array(0);

/** The weights of the keys at `curl` into W's row `d`: the cubic through all of them, smooth at each. */
const weigh = (curl: number, d: number) => {
  for (let k = 0; k < KEYS; k++) {
    let w = 1;
    for (let j = 0; j < KEYS; j++) {
      if (j != k) {
        w *= (curl - CLAW_KEYS[j]) / (CLAW_KEYS[k] - CLAW_KEYS[j]);
      }
    }
    W[d * KEYS + k] = w;
  }
};

/**
 * Both own hands of the xeno on the wrists of `s`, left then right: closed `curls` and what each
 * digit adds (`digits`, index to little then the thumb), up to RAKE; the right's claws fanned out
 * `splay` of the way to GUARD_FAN, as before (the left's never were). `off` is the LIMB of an arm burst.
 */
export const ownClaws = (
  out: Out,
  s: Solved,
  curls: readonly number[],
  digits: readonly (readonly number[])[],
  splay: number,
  off: number = LIMB.NONE,
) => {
  const { n, of, look, by, share, fans } = blended();
  if (world.length < n * 6) {
    world = new Float64Array(n * 6);
  }
  for (let i = 0; i < 2; i++) {
    if (off === (i ? LIMB.ARM_R : LIMB.ARM_L)) {
      continue;
    }
    const j = i ? J.HAND_R : J.HAND_L;
    const q = s.rot[j];
    const p = s.pos[j];
    const f = spin(q, [0, -1, 0]);
    const u = spin(q, [i * 2 - 1, 0, 0]);
    const th: Vec3 = spin(q, [0, 0, -1]);
    for (let d = 0; d < DIGITS; d++) {
      weigh(Math.min(Math.max(curls[i] + digits[i][d], 0), RAKE), d);
    }
    const fan = i ? splay : 0;
    // One fan's keys, or both on the way from one to the other.
    const a = fans[+(fan >= 1)];
    const b = fan > 0 && fan < 1 ? fans[1] : undefined;
    for (let v = 0; v < n; v++) {
      const at = v * KEYS * 6;
      let row = by[v] * KEYS;
      let x = 0;
      let y = 0;
      let z = 0;
      let l = 0;
      let m = 0;
      let o = 0;
      if (by[v] === STILL) {
        x = a[at];
        y = a[at + 1];
        z = a[at + 2];
        l = a[at + 3];
        m = a[at + 4];
        o = a[at + 5];
      } else {
        if (by[v] === MIXED) {
          row = MIXED * KEYS;
          for (let k = 0; k < KEYS; k++) {
            let w = 0;
            for (let d = 0; d < DIGITS; d++) {
              w += share[v * DIGITS + d] * W[d * KEYS + k];
            }
            W[row + k] = w;
          }
        }
        for (let k = 0; k < KEYS; k++) {
          const w = W[row + k];
          const c = at + k * 6;
          x += w * a[c];
          y += w * a[c + 1];
          z += w * a[c + 2];
          l += w * a[c + 3];
          m += w * a[c + 4];
          o += w * a[c + 5];
        }
      }
      if (b) {
        // Rare, a dash or a slide coming or going: the other fan's, the same way.
        let [bx, by_, bz, bl, bm, bo] = [0, 0, 0, 0, 0, 0];
        const still = by[v] === STILL;
        for (let k = 0; k < (still ? 1 : KEYS); k++) {
          const w = still ? 1 : W[row + k];
          const c = at + k * 6;
          bx += w * b[c];
          by_ += w * b[c + 1];
          bz += w * b[c + 2];
          bl += w * b[c + 3];
          bm += w * b[c + 4];
          bo += w * b[c + 5];
        }
        x += (bx - x) * fan;
        y += (by_ - y) * fan;
        z += (bz - z) * fan;
        l += (bl - l) * fan;
        m += (bm - m) * fan;
        o += (bo - o) * fan;
      }
      const e = v * 6;
      world[e] = p[0] + th[0] * x + u[0] * y + f[0] * z;
      world[e + 1] = p[1] + th[1] * x + u[1] * y + f[1] * z;
      world[e + 2] = p[2] + th[2] * x + u[2] * y + f[2] * z;
      world[e + 3] = th[0] * l + u[0] * m + f[0] * o;
      world[e + 4] = th[1] * l + u[1] * m + f[1] * o;
      world[e + 5] = th[2] * l + u[2] * m + f[2] * o;
    }
    let w = out.length;
    const dst = room(out, of.length * STRIDE);
    for (let v = 0; v < of.length; v++) {
      const e = of[v] * 6;
      const c = v * 4;
      dst[w] = world[e];
      dst[w + 1] = world[e + 1];
      dst[w + 2] = world[e + 2];
      dst[w + 3] = world[e + 3];
      dst[w + 4] = world[e + 4];
      dst[w + 5] = world[e + 5];
      dst[w + 6] = look[c];
      dst[w + 7] = look[c + 1];
      dst[w + 8] = look[c + 2];
      dst[w + 9] = look[c + 3];
      w += STRIDE;
    }
    out.length = w;
  }
};
