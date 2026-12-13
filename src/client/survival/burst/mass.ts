// The thick of a burst's ichor (splash.ts): one wet skin thrown out into fingers, as a liquid splashes.
// A ball of directions, each with its own reach, worked once at load (SHAPES); a frame only scales it,
// lets it fall and lays what meets the floor flat on it.
import { rng } from '../../../shared/maths/rng';
import { MOTTLED, STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { FINGERS, FINGER_REACH, FINGER_SHARP, ICHOR, ICHOR_RIM, SKIN } from './data';

const [ROUND, RINGS] = SKIN;
/** A point of the skin: its way out (unit), and how far out of the middle its finger takes it, 0 to 1, and its colour. */
interface Skin {
  d: Float32Array;
  far: Float32Array;
  rgb: Float32Array;
}

const skin = (seed: number): Skin => {
  const next = rng(seed);
  const fingers = Array.from({ length: FINGERS }, (_, i) => {
    const a = ((i + 0.9 * next()) / FINGERS) * 4 * Math.PI;
    const up = -0.35 + 1.25 * next();
    const flat = Math.sqrt(1 - up * up);
    const reach = FINGER_REACH + (1 - FINGER_REACH) * next();
    const sharp = FINGER_SHARP[0] + (FINGER_SHARP[1] - FINGER_SHARP[0]) * next();
    return [Math.cos(a) * flat, up, Math.sin(a) * flat, reach, sharp];
  });
  const n = (RINGS + 1) * ROUND;
  const [d, far] = [new Float32Array(3 * n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    const t = (Math.floor(i / ROUND) / RINGS) * Math.PI;
    const a = ((i % ROUND) / ROUND) * 2 * Math.PI;
    const p = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    d.set(p, 3 * i);
    for (const [x, y, z, reach, sharp] of fingers) {
      const on = Math.max(p[0] * x + p[1] * y + p[2] * z, 0);
      far[i] += (reach * on ** sharp) ** 2;
    }
    // Webbed where two fingers meet, and lumpy: a liquid, not petals.
    const lump = Math.sin(9 * p[0] + 3 * seed) * Math.sin(8 * p[1]) * Math.sin(9 * p[2] + seed);
    far[i] = Math.min(Math.sqrt(far[i]) * (1 + 0.35 * lump), 1.1);
  }
  // Thinner, so darker, at the tips.
  const rgb = new Float32Array(3 * n);
  far.forEach((k, i) =>
    rgb.set(
      ICHOR.map((v, j) => v + (ICHOR_RIM[j] - v) * 0.6 * k),
      3 * i,
    ),
  );
  return { d, far, rgb };
};

/** The splashes a burst picks one of, turned about: enough that two in a row do not match. */
export const SHAPES = [2, 5, 9].map(skin);

/** The skin's points and normals this frame. */
const [P, N] = [0, 1].map(() => new Float32Array(3 * (RINGS + 1) * ROUND));

/**
 * Appends the splash `shape` round `at`, turned by `yaw`: its middle `core` metres thick, its longest
 * finger `reach` beyond, `tall` times as high as wide; nothing of it under `floor`.
 */
export const mass = (
  out: Out,
  shape: number,
  at: Vec3,
  yaw: number,
  core: number,
  reach: number,
  tall: number,
  floor = -Infinity,
) => {
  const { d, far, rgb } = SHAPES[shape % SHAPES.length];
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  // Once a vertex a frame: plain numbers, no arrays.
  for (let i = 0, k = 0; i < far.length; i++, k += 3) {
    const r = core + reach * far[i];
    P[k] = at[0] + (d[k] * c + d[k + 2] * s) * r;
    P[k + 1] = Math.max(at[1] + d[k + 1] * r * tall, floor);
    P[k + 2] = at[2] + (d[k + 2] * c - d[k] * s) * r;
  }
  for (let ring = 0, i = 0; ring <= RINGS; ring++) {
    const up = 3 * Math.max(ring - 1, 0) * ROUND;
    const down = 3 * Math.min(ring + 1, RINGS) * ROUND;
    const row = 3 * ring * ROUND;
    for (let k = 0; k < ROUND; k++, i += 3) {
      const a = up + 3 * k;
      const b = down + 3 * k;
      const e = row + 3 * ((k + 1) % ROUND);
      const w = row + 3 * ((k + ROUND - 1) % ROUND);
      const ux = P[b] - P[a];
      const uy = P[b + 1] - P[a + 1];
      const uz = P[b + 2] - P[a + 2];
      const vx = P[e] - P[w];
      const vy = P[e + 1] - P[w + 1];
      const vz = P[e + 2] - P[w + 2];
      const x = vy * uz - vz * uy;
      const y = vz * ux - vx * uz;
      const z = vx * uy - vy * ux;
      const l = Math.sqrt(x * x + y * y + z * z);
      // A pole, or a patch laid flat on the floor: straight up or down.
      const flat = l < 1e-9;
      N[i] = flat ? 0 : x / l;
      N[i + 1] = flat ? (ring > RINGS / 2 ? -1 : 1) : y / l;
      N[i + 2] = flat ? 0 : z / l;
    }
  }
  const a = room(out, 6 * ROUND * RINGS * STRIDE);
  let o = out.length;
  const layer = MOTTLED;
  const put = (i: number) => {
    const k = 3 * i;
    a[o++] = P[k];
    a[o++] = P[k + 1];
    a[o++] = P[k + 2];
    a[o++] = N[k];
    a[o++] = N[k + 1];
    a[o++] = N[k + 2];
    a[o++] = rgb[k];
    a[o++] = rgb[k + 1];
    a[o++] = layer;
    a[o++] = rgb[k + 2];
  };
  for (let ring = 0; ring < RINGS; ring++) {
    for (let k = 0; k < ROUND; k++) {
      const p = ring * ROUND + k;
      const q = ring * ROUND + ((k + 1) % ROUND);
      const r = p + ROUND;
      const t = q + ROUND;
      put(p);
      put(q);
      put(t);
      put(p);
      put(t);
      put(r);
    }
  }
  out.length = o;
};
