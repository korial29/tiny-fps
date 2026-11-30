import { STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';

import { room } from '../verts';
import type { Out } from '../verts';
import { sized } from './constants';
import { DISC_BLADE, hunter } from './model';

/** The thrown disc and the disc in hand, times the hip's (the user, 2026-11-23: bigger). */
export const DISC_SCALE = 1.5;
/** The throwing disc in its own frame, per level of detail: discVertices(). */
export const cross = (u: Vec3, v: Vec3): Vec3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];
export const discBuilt: Partial<Record<0 | 1 | 2, number[]>> = {};
/** Triangles of one blade, and of the bronze collar the model puts after it (model.ts panel()). */
const bladeTriangles = (lod: 0 | 1 | 2) => 6 * DISC_BLADE.steps[lod];
const COLLAR_TRIANGLES = 8;
/** Where the six blades start in discVertices(lod), in numbers: the hub and the collars come before. */
export const discBladesAt = (lod: 0 | 1 | 2) =>
  discVertices(lod).length - 6 * bladeTriangles(lod) * 3 * STRIDE;

/**
 * The hip's throwing disc (the model's 'Flying disc' without its belt clip) in its own frame: the
 * hub at the origin, the disc in the x-y plane and its face along +z, DISC_SCALE times as big. The thrown disc and the disc
 * in hand are drawn with it (the user, 2026-11-23: the armour's disc).
 */
export const discVertices = (lod: 0 | 1 | 2): number[] => {
  const cached = discBuilt[lod];
  if (cached) {
    return cached;
  }
  const src = hunter(lod)['Flying disc'];
  // The sculpted disc's axes (discPoint()), through the model's stretch, made orthonormal.
  const a = unit(sized([0.89, 0, -0.456]));
  const n0 = sized([-0.456, 0, -0.89]);
  const b = unit(cross(n0, a));
  const n = unit(cross(a, b));
  const mean = (list: number[]) => {
    const c = [0, 0, 0];
    for (let i = 0; i < list.length; i += STRIDE) {
      [0, 1, 2].forEach(k => (c[k] += list[i + k] * (STRIDE / list.length)));
    }
    return c;
  };
  const off = (c: number[], i: number) =>
    Math.abs((src[i] - c[0]) * n[0] + (src[i + 1] - c[1]) * n[1] + (src[i + 2] - c[2]) * n[2]);
  // The clip reaches off the disc's plane: every triangle that does is dropped.
  const rough = mean(src);
  const kept: number[] = [];
  for (let t = 0; t < src.length; t += 3 * STRIDE) {
    if ([0, 1, 2].every(k => off(rough, t + k * STRIDE) < 0.03)) {
      kept.push(...src.slice(t, t + 3 * STRIDE));
    }
  }
  const c = mean(kept);
  // The model ends the part with six blades, each followed by its collar. The blades are moved
  // last, after every collar, so that drawDisc() can fold them alone (discBladesAt()).
  const [bladeSize, collarSize] = [bladeTriangles(lod), COLLAR_TRIANGLES].map(t => t * 3 * STRIDE);
  const tail = kept.length - 6 * (bladeSize + collarSize);
  const order: [number, number][] = [[0, tail]];
  const blades: [number, number][] = [];
  for (let j = 0; j < 6; j++) {
    const from = tail + j * (bladeSize + collarSize);
    blades.push([from, from + bladeSize]);
    order.push([from + bladeSize, from + bladeSize + collarSize]);
  }
  const out: number[] = [];
  const dot = (v: number[], w: number[]) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
  for (const [from, to] of [...order, ...blades]) {
    for (let i = from; i < to; i += STRIDE) {
      const p = [0, 1, 2].map(k => kept[i + k] - c[k]);
      const m = kept.slice(i + 3, i + 6);
      out.push(...[a, b, n].map(w => dot(p, w) * DISC_SCALE), dot(m, a), dot(m, b), dot(m, n));
      out.push(...kept.slice(i + 6, i + STRIDE));
    }
  }
  return (discBuilt[lod] = out);
};

/**
 * The disc taken off the armour (the user, 2026-11-30: the hand takes it at his hip, the arm comes
 * up, and only then it unfolds): the hand goes down to the hip until `grab` seconds, where the
 * disc leaves the belt for the hand, and is up at the hold at `up`.
 */
export const DISC_DRAW = { grab: 0.12, up: 0.4 };
/** How far down at the hip the hand is `t` seconds after the disc was chosen: 0 at the hold, 1 on the belt. */
export const discReach = (t: number) => {
  const smooth = (k: number) => k * k * (3 - 2 * k);
  const clamp = (k: number) => Math.min(1, Math.max(0, k));
  return t < DISC_DRAW.grab
    ? smooth(clamp(t / DISC_DRAW.grab))
    : 1 - smooth(clamp((t - DISC_DRAW.grab) / (DISC_DRAW.up - DISC_DRAW.grab)));
};
/** Where the own hand is at the hip from its hold, in camera space (right, up, ahead), metres. */
export const DISC_HIP: Vec3 = [-0.02, -0.38, -0.22];
/**
 * The blades unfolding once the disc is up (the user, 2026-11-30: quickly, with a slicing sound;
 * then a little slower, and after the arm has come up; SOUND.HUNTER_DISC_OPEN timed on it):
 * folded until `at` seconds, then out in `over` seconds.
 */
export const DISC_OPEN = { at: DISC_DRAW.up, over: 0.24 };
/**
 * How far out the blades are `t` seconds after the disc came to hand: 0 folded, 1 open. They snap
 * a little past their stops (up to 1.05) and settle.
 */
export const discOpen = (t: number) => {
  const left = 1 - Math.min(1, Math.max(0, (t - DISC_OPEN.at) / DISC_OPEN.over));
  return 1 - left * left * (1 + 2.2 * (left - 1));
};
/**
 * The blades `open` (discOpen()) of the way out, as a turn about the hub and a scale from it: the
 * [cosine, sine, scale]. Folded, each tip is drawn in to the hub's rim; on the way its tip follows
 * the blade's own curve (DISC_BLADE), as a hooked blade sliding out of its slot.
 */
export const discFold = (open: number): [number, number, number] => {
  const { root, reach, sweep, bend } = DISC_BLADE;
  // Where the tip is along the blade's curve (folded, at the rim: 0.05 m from the hub), the
  // scale that brings it to that radius and the turn that brings it to that angle.
  const folded = (0.05 - root) / reach;
  const u = open + folded * (1 - open);
  // The disc's own frame is mirrored from the model's (discVertices()' b is down): the turn too.
  const phi = sweep * (1 - u ** bend);
  return [Math.cos(phi), Math.sin(phi), (root + reach * u) / (root + reach)];
};

/**
 * The disc's hub from the hand's grip (gun.ts grip()), metres: forward along the fingers, and down
 * under the palm (against gun.ts axes()' right, the back of the hand).
 */
export const DISC_HOLD: readonly [number, number] = [-0.005, 0.022];
/** The own hand holding the disc, moved from the gun's place in camera space (right, up, ahead), metres. */
export const DISC_RAISE: Vec3 = [-0.03, 0.06, 0.06];
/** The own hand holding the disc: how far its fingers lean ahead of straight up (a slope). */
export const DISC_TILT = 2;
/** The fingers on the disc fanned out this many times an open hand's (the user, 2026-11-23). */
export const DISC_SPREAD = 5.5;
/** How far the fingers bend over the disc's edge in all, radians, over their three joints (the user, 2026-11-23). */
export const DISC_HOOK = 1.4;
/** How far the fingers close over the disc (hand()'s curl): little, long over its hub (the user, 2026-11-23). */
export const DISC_CURL = 0.05;

/**
 * The armour's disc in a hand (the user, 2026-11-23: the disc in hand is the one on his hip):
 * centred `at`, its plane along `x` and `y` and its face along `n`, all unit; its blades `open`
 * of the way out (discOpen()).
 */
export const drawDisc = (
  out: Out,
  at: Vec3,
  x: Vec3,
  y: Vec3,
  n: Vec3,
  lod: 0 | 1 | 2 = 1,
  open = 1,
) => {
  const v = discVertices(lod);
  const blades = open == 1 ? v.length : discBladesAt(lod);
  const [c, s, size] = discFold(open);
  const store = room(out, v.length);
  let w = out.length;
  for (let i = 0; i < v.length; i += STRIDE) {
    let [px, py, pz, nx, ny] = [v[i], v[i + 1], v[i + 2], v[i + 3], v[i + 4]];
    if (i >= blades) {
      [px, py, pz] = [(px * c - py * s) * size, (px * s + py * c) * size, pz * size];
      [nx, ny] = [nx * c - ny * s, nx * s + ny * c];
    }
    const nz = v[i + 5];
    for (let k = 0; k < 3; k++) {
      store[w + k] = at[k] + px * x[k] + py * y[k] + pz * n[k];
      store[w + 3 + k] = nx * x[k] + ny * y[k] + nz * n[k];
    }
    for (let k = 6; k < STRIDE; k++) {
      store[w + k] = v[i + k];
    }
    w += STRIDE;
  }
  out.length = w;
};
