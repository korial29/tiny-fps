// The light of the shell: what glows between the stones behind him, the star where one breaks; and GATHER's:
// motes and ribbons of light run in from the hall and swell there, calm, while a dial on the floor
// fills (the user, 2026-12-25: "you can shoot calmly when he recharges his energy, you see light
// gathering"); and the circle of the shove.
import { FLOAT, GATHER, GATHER_WARN, SHOVE_R, SHOVE_WIND } from '../../../shared/boss/acts';
import { hash } from '../../../shared/maths/hash';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { POINT, band, circle, point } from '../storm/write';
import { DIAL, FLOW, HEART, STAR } from './data';

type Point = readonly [number, number, number];

const HEART_C = circle(HEART.sides);
const RING = circle(36);
const DASH = circle(DIAL.n * 6);
const DARK = [0, 0, 0];

/** Each mote's and each ribbon's own way: its bearing, its height at the start, its phase, its turn. */
const ways = Array.from({ length: FLOW.n + FLOW.streams }, (_, i) => {
  const s = i - FLOW.n;
  return {
    yaw:
      s < 0
        ? 2 * Math.PI * hash(i, 1, 95)
        : ((s + 0.5 * hash(i, 1, 95)) * 2 * Math.PI) / FLOW.streams,
    y: FLOW.y[0] + (FLOW.y[1] - FLOW.y[0]) * hash(i, 2, 95) * (s < 0 ? 1 : 0.7),
    phase: hash(i, 3, 95),
    turn: FLOW.turn * (0.6 + 0.6 * hash(i, 4, 95)),
    far: FLOW.far * (0.6 + 0.4 * hash(i, 5, 95)),
  };
});

/** Where the last at() put its point. */
let [px, py, pz] = [0, 0, 0];
/** The point `u` of the way in of `i`, faster as it nears. */
const at = (i: number, u: number, o: Point) => {
  const w = ways[i];
  const left = 1 - u * u * 0.55 - u * 0.45;
  const r = FLOW.near + (w.far - FLOW.near) * left;
  const a = w.yaw + w.turn * (1 - left);
  px = o[0] - Math.sin(a) * r;
  pz = o[2] - Math.cos(a) * r;
  py = o[1] + FLOW.end + (w.y - FLOW.end) * left + 0.35 * Math.sin(u * 7 + i) * left;
};

/** Writes the ribbon from (ax, ay, az) to (px, py, pz), turned to the eye, `wa` and `wb` half as wide at its ends. */
const strip = (
  a: Floats,
  w: number,
  ax: number,
  ay: number,
  az: number,
  eye: Vec3,
  wa: number,
  wb: number,
  ca: readonly number[],
  cb: readonly number[],
  ka = 1,
  kb = 1,
): number => {
  const dx = px - ax;
  const dy = py - ay;
  const dz = pz - az;
  const ex = px - eye[0];
  const ey = py - eye[1];
  const ez = pz - eye[2];
  let sx = dy * ez - dz * ey;
  let sy = dz * ex - dx * ez;
  let sz = dx * ey - dy * ex;
  const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
  sx /= l;
  sy /= l;
  sz /= l;
  // At least one of the pixel mode's pixels wide (beams/floor.ts).
  const far = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const least = FLOOR.k * far;
  const thin = Math.min(1, (far / FLOW.clear) ** 2);
  wa *= thin;
  wb *= thin;
  const [ua, ub] = [wa ? Math.max(wa, least) : 0, wb ? Math.max(wb, least) : 0];
  w = point(a, w, ax - sx * ua, ay - sy * ua, az - sz * ua, ca, ka);
  w = point(a, w, ax + sx * ua, ay + sy * ua, az + sz * ua, ca, ka);
  w = point(a, w, px + sx * ub, py + sy * ub, pz + sz * ub, cb, kb);
  w = point(a, w, ax - sx * ua, ay - sy * ua, az - sz * ua, ca, ka);
  w = point(a, w, px + sx * ub, py + sy * ub, pz + sz * ub, cb, kb);
  return point(a, w, px - sx * ub, py - sy * ub, pz - sz * ub, cb, kb);
};

/** Appends the light running in, `t` ticks into GATHER: all of it in before the warning. */
export const drawFlow = (out: Out, t: number, o: Point, eye: Vec3): void => {
  const a = room(out, (FLOW.n * 6 + FLOW.streams * FLOW.parts * 6) * POINT);
  let w = out.length;
  const over = GATHER - GATHER_WARN;
  for (let i = 0; i < FLOW.n; i++) {
    const run = t / FLOW.run - ways[i].phase;
    const lap = Math.floor(run);
    // None starts that would not be in by the warning.
    if (lap < 0 || (lap + 1 + ways[i].phase) * FLOW.run > over + 6) {
      continue;
    }
    const u = run - lap;
    at(i, u, o);
    if ((px - eye[0]) ** 2 + (py - eye[1]) ** 2 + (pz - eye[2]) ** 2 < FLOW.off ** 2) {
      continue;
    }
    at(i, Math.max(0, u - FLOW.long * (0.5 + u)), o);
    const [x, y, z] = [px, py, pz];
    at(i, u, o);
    w = strip(a, w, x, y, z, eye, 0, FLOW.wide * Math.min(1, u * 6), FLOW.tail, FLOW.head);
  }
  // The ribbons: their heads run in first, their tails last, a swell of light down each on the way.
  for (let s = 0; s < FLOW.streams; s++) {
    const i = FLOW.n + s;
    const late = 40 * ways[i].phase;
    const head = Math.min(1, Math.max(0, (t - late) / 60));
    const tail = Math.min(1, Math.max(0, (t - over + 50 - late * 0.3) / 40));
    if (head <= tail) {
      continue;
    }
    at(i, tail, o);
    for (let j = 1; j <= FLOW.parts; j++) {
      const [x, y, z] = [px, py, pz];
      const u0 = tail + ((head - tail) * (j - 1)) / FLOW.parts;
      const u1 = tail + ((head - tail) * j) / FLOW.parts;
      at(i, u1, o);
      const [k0, k1] = [swell(u0, t, s), swell(u1, t, s)];
      const [w0, w1] = [FLOW.ribbon * (0.25 + u0) * k0, FLOW.ribbon * (0.25 + u1) * k1];
      w = strip(a, w, x, y, z, eye, j === 1 ? 0 : w0, w1, FLOW.tail, FLOW.tail, k0 * 1.3, k1 * 1.3);
    }
  }
  out.length = w;
};
const swell = (u: number, t: number, s: number): number =>
  0.55 + 0.45 * Math.sin(u * 9 - t * 0.13 + s * 2.1);

/** Appends the light behind him, `k` (0 to 1) of its size, coloured `rgb`, its rays out `rays` (0 to 1) of their reach, turned by the time `now` (s). */
export const drawHeart = (
  out: Out,
  o: Point,
  eye: Vec3,
  k: number,
  rgb: readonly number[],
  rays: number,
  now: number,
): void => {
  const a = room(out, (HEART.sides * 9 + HEART.rays * 3) * POINT);
  let w = out.length;
  const y = o[1] + FLOAT + HEART.y;
  const dx = o[0] - eye[0];
  const dz = o[2] - eye[2];
  const d = Math.sqrt(dx * dx + dz * dz) || 1;
  const x = o[0] + (dx / d) * HEART.back;
  const z = o[2] + (dz / d) * HEART.back;
  const rx = -dz / d;
  const rz = dx / d;
  const r = HEART.r[0] + (HEART.r[1] - HEART.r[0]) * k;
  const m = r * 0.6;
  for (let i = 0; i < HEART.sides; i++) {
    const c0 = HEART_C[2 * i];
    const s0 = HEART_C[2 * i + 1];
    const c1 = HEART_C[2 * i + 2];
    const s1 = HEART_C[2 * i + 3];
    w = point(a, w, x, y, z, rgb, 1.15);
    w = point(a, w, x + c0 * rx * m, y + s0 * m, z + c0 * rz * m, rgb, 0.85);
    w = point(a, w, x + c1 * rx * m, y + s1 * m, z + c1 * rz * m, rgb, 0.85);
    w = point(a, w, x + c0 * rx * m, y + s0 * m, z + c0 * rz * m, rgb, 0.85);
    w = point(a, w, x + c0 * rx * r, y + s0 * r, z + c0 * rz * r, rgb, 0.12);
    w = point(a, w, x + c1 * rx * r, y + s1 * r, z + c1 * rz * r, rgb, 0.12);
    w = point(a, w, x + c0 * rx * m, y + s0 * m, z + c0 * rz * m, rgb, 0.85);
    w = point(a, w, x + c1 * rx * r, y + s1 * r, z + c1 * rz * r, rgb, 0.12);
    w = point(a, w, x + c1 * rx * m, y + s1 * m, z + c1 * rz * m, rgb, 0.85);
  }
  for (let i = 0; rays > 0.05 && i < HEART.rays; i++) {
    const own = hash(i, 6, 95);
    const c = now * HEART.spin + ((i + 0.4 * own) * 2 * Math.PI) / HEART.rays;
    const [near, far] = HEART.reach;
    // Each swells and sinks on its own.
    const l = rays * (near + (far - near) * own) * (1 + 0.09 * Math.sin(now * 1.9 + own * 20));
    const b = HEART.wide * (0.7 + 0.6 * own);
    const [p, q] = [Math.cos(c - b), Math.sin(c - b)];
    const [u, v] = [Math.cos(c + b), Math.sin(c + b)];
    w = point(a, w, x + p * rx, y + q, z + p * rz, rgb, 0.8);
    w = point(a, w, x + u * rx, y + v, z + u * rz, rgb, 0.8);
    w = point(
      a,
      w,
      x + Math.cos(c) * rx * l,
      y + Math.sin(c) * l,
      z + Math.cos(c) * rz * l,
      rgb,
      0.35,
    );
  }
  out.length = w;
};

/** Appends the dial round the shell, `k` of it lit in `rgb`. */
export const drawDial = (out: Out, o: Point, k: number, rgb: readonly number[]): void => {
  const a = room(out, DIAL.n * 4 * 6 * POINT);
  let w = out.length;
  const [r0, r1] = DIAL.r;
  const y = o[1] + 0.03;
  for (let i = 0; i < DIAL.n; i++) {
    const c = i < k * DIAL.n ? rgb : DIAL.dim;
    // Four of each dash's six parts: the rest is the space to the next.
    for (let j = i * 6; j < i * 6 + 4; j++) {
      const c0 = DASH[2 * j];
      const s0 = DASH[2 * j + 1];
      const c1 = DASH[2 * j + 2];
      const s1 = DASH[2 * j + 3];
      w = point(a, w, o[0] + c0 * r0, y, o[2] + s0 * r0, c);
      w = point(a, w, o[0] + c0 * r1, y, o[2] + s0 * r1, c);
      w = point(a, w, o[0] + c1 * r1, y, o[2] + s1 * r1, c);
      w = point(a, w, o[0] + c0 * r0, y, o[2] + s0 * r0, c);
      w = point(a, w, o[0] + c1 * r1, y, o[2] + s1 * r1, c);
      w = point(a, w, o[0] + c1 * r0, y, o[2] + s1 * r0, c);
    }
  }
  out.length = w;
};

/** Ticks the shove's wave runs on after it came. */
export const SHOVED = 14;
/** Appends the shove told `t` ticks ago: its circle, the light closing on it from the shell; then a flash of it. */
export const drawShove = (out: Out, o: Point, t: number, rgb: readonly number[]): void => {
  const a = room(out, 36 * 12 * POINT);
  let w = out.length;
  const y = o[1] + 0.045;
  const k = Math.min(1, t / SHOVE_WIND);
  const past = Math.max(0, t - SHOVE_WIND) / SHOVED;
  w = band(a, w, RING, o[0], y, o[2], SHOVE_R - DIAL.ring * (1 - past), SHOVE_R, rgb, rgb);
  if (past) {
    const r = SHOVE_R * (0.4 + 0.6 * Math.sqrt(past));
    w = band(a, w, RING, o[0], y + 0.01, o[2], r - 0.7 * (1 - past), r, DARK, rgb);
  } else {
    const r = 1.6 + (SHOVE_R - 1.6) * k;
    w = band(a, w, RING, o[0], y + 0.01, o[2], r - 0.3, r, DARK, rgb, 0.6);
  }
  out.length = w;
};

/** Appends the star where a stone broke at (x, y, z), `age` seconds ago, number `k`, and its sparks. */
export const drawStar = (
  out: Out,
  x: number,
  y: number,
  z: number,
  age: number,
  k: number,
  eye: Vec3,
): void => {
  const a = room(out, (STAR.points * 6 + STAR.sparks * 6) * POINT);
  let w = out.length;
  const dx = x - eye[0];
  const dz = z - eye[2];
  const d = Math.sqrt(dx * dx + dz * dz) || 1;
  const rx = -dz / d;
  const rz = dx / d;
  // The classic bloom adds its own (FLOOR is 0 there).
  const lit = FLOOR.k ? 1 : STAR.soft;
  if (age < STAR.life) {
    // In front of the hole, toward the eye.
    const [cx, cz] = [x - (dx / d) * 0.35, z - (dz / d) * 0.35];
    const u = 1 - age / STAR.life;
    const r = STAR.r * Math.sqrt(u);
    for (let i = 0; i < STAR.points; i++) {
      const h = ((i + 0.5 * hash(i, k, 96)) * 2 * Math.PI) / STAR.points;
      const l = r * (0.55 + 0.45 * hash(i, k, 97));
      const b = 0.24 * u * STAR.r;
      const [c, s] = [Math.cos(h), Math.sin(h)];
      w = point(a, w, cx - s * b * rx, y + c * b, cz - s * b * rz, STAR.mid, lit);
      w = point(a, w, cx + s * b * rx, y - c * b, cz + s * b * rz, STAR.mid, lit);
      w = point(a, w, cx + c * l * rx, y + s * l, cz + c * l * rz, STAR.tip, lit);
      const e = h + Math.PI / STAR.points;
      const [c2, s2] = [Math.cos(e) * b * 1.2, Math.sin(e) * b * 1.2];
      w = point(a, w, cx, y, cz, STAR.mid, lit);
      w = point(a, w, cx + c * b * 1.2 * rx, y + s * b * 1.2, cz + c * b * 1.2 * rz, STAR.mid, lit);
      w = point(a, w, cx + c2 * rx, y + s2, cz + c2 * rz, STAR.mid, lit);
    }
  }
  if (age < STAR.fly) {
    const u = age / STAR.fly;
    for (let i = 0; i < STAR.sparks; i++) {
      const h = 2 * Math.PI * hash(i, k, 98);
      const v = STAR.far * (0.4 + 0.6 * hash(i, k, 99));
      const [r0, r1] = [v * Math.max(0, u - 0.12), v * u];
      const [ox, oy, oz] = [Math.cos(h) * rx, Math.sin(h) * 0.8 - 0.6 * u, Math.cos(h) * rz];
      px = x + ox * r1;
      py = y + oy * r1;
      pz = z + oz * r1;
      w = strip(
        a,
        w,
        x + ox * r0,
        y + oy * r0,
        z + oz * r0,
        eye,
        0,
        STAR.wide * (1 - u),
        STAR.tip,
        STAR.mid,
      );
    }
  }
  out.length = w;
};
