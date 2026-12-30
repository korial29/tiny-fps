// The numbers the vertex shader poses each copy from (glsl.ts), of the animals in a view, by kind.
import { FLOATS } from './shape/tube';
import { CASTS, INKED, SEEN } from './data';
import type { Life } from './life';

/** Floats a copy sends: four vec4s, Ia to Id. */
export const COPY = 16;
/** Bytes between two vertices of the meshes. */
export const VERTEX = FLOATS * 4;

/** Whether the sphere of radius r at (x, y, z) is in the frustum of `m`. */
const seen = (m: Float32Array, x: number, y: number, z: number, r: number): boolean => {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  const k = Math.sqrt(m[3] * m[3] + m[7] * m[7] + m[11] * m[11]);
  for (let a = 0; a < 3; a++) {
    const c = m[a] * x + m[a + 4] * y + m[a + 8] * z + m[a + 12];
    const l = Math.sqrt(m[a] * m[a] + m[a + 4] * m[a + 4] + m[a + 8] * m[a + 8]);
    if (Math.abs(c) > w + r * (k + l)) {
      return false;
    }
  }
  return true;
};

/** The writer of `life`'s copies into one array kept: count[k] of each kind, one after the other. */
export const createPoser = ({ gulls, crabs, butterflies }: Life) => {
  const out = new Float32Array((gulls.length + crabs.length + butterflies.length) * COPY);
  const count = [0, 0, 0];
  let o = 0;
  let shaded = 0;
  /** The metres of the eye squared the last one looked at was. */
  let d2 = 0;
  const put = (
    x: number,
    y: number,
    z: number,
    size: number,
    yaw: number,
    pitch: number,
    roll: number,
    tone: number,
  ) => {
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = z;
    out[o + 3] = size;
    out[o + 4] = yaw;
    out[o + 5] = pitch;
    out[o + 6] = roll;
    out[o + 7] = tone;
  };
  /** How bright, under zero past the ink's reach. */
  const inked = (tone: number, reach: number) => (d2 > reach * reach ? -tone : tone);
  /** Those in the frustum of `m` near enough of `eye`; in a shadow map, within CASTS. Returns how many. */
  const pack = (m: Float32Array, eye: ArrayLike<number>, shadow: boolean): number => {
    o = 0;
    const near = (x: number, y: number, z: number, far: number, r: number) => {
      const dx = x - eye[0];
      const dy = y - eye[1];
      const dz = z - eye[2];
      const d = shadow ? CASTS : far;
      d2 = dx * dx + dy * dy + dz * dz;
      return d2 < d * d && seen(m, x, y, z, r);
    };
    for (let i = 0; i < gulls.length; i++) {
      const g = gulls[i];
      if (near(g.x, g.y, g.z, SEEN.gull, 0.75)) {
        const s = Math.sin(g.phase);
        const up = g.flap;
        const held = Math.max(0, 1 - up);
        // Its trunk goes against its wings.
        put(
          g.x,
          g.y - 0.028 * up * s,
          g.z,
          g.size,
          g.yaw,
          g.pitch,
          g.bank,
          inked(g.tone, INKED.gull),
        );
        // Held out in a glide, the arm up and the hand drooping; in a beat the hand comes after the arm and folds on its way up.
        out[o + 8] =
          up * (0.62 * s + 0.1) + held * (0.13 + 0.035 * Math.sin(g.phase * 0.13 + g.seed));
        out[o + 9] =
          up * (0.5 * Math.sin(g.phase - 1.15) - 0.2) -
          held * (0.24 + 0.05 * Math.sin(g.phase * 0.09 + 2 * g.seed));
        out[o + 10] = g.fold;
        out[o + 11] = g.legs;
        out[o + 12] = g.head;
        out[o + 13] = g.nod;
        out[o + 14] = 0.12 * held + up * (0.06 + 0.26 * Math.max(0, Math.cos(g.phase)));
        out[o + 15] = 0.05 * up * Math.sin(g.seed) + 0.25 * held * g.bank;
        o += COPY;
      }
    }
    count[0] = o / COPY;
    // Its shade lies on the sand without the shadow map: none in it. Those near enough to have one come first.
    shaded = 0;
    for (let k = 0; k < 2 && !shadow; k++) {
      for (let i = 0; i < crabs.length; i++) {
        const c = crabs[i];
        if (near(c.x, c.y, c.z, SEEN.crab, 0.25) && d2 < CASTS * CASTS === !k) {
          put(c.x, c.y, c.z, c.size, c.yaw, c.pitch, c.roll, inked(c.tone, INKED.crab));
          out[o + 8] = c.phase % 1000;
          out[o + 9] = c.gait;
          out[o + 10] = c.claws[0];
          out[o + 11] = c.claws[1];
          // How much of its shade shows: gone by the last metres.
          out[o + 12] = Math.min(1, (CASTS - Math.sqrt(d2)) / 6);
          o += COPY;
          shaded += 1 - k;
        }
      }
    }
    count[1] = o / COPY - count[0];
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (near(b.x, b.y, b.z, SEEN.butterfly, 0.1)) {
        put(
          b.x,
          b.y - 0.02 * Math.sin(b.wing),
          b.z,
          b.size,
          b.yaw,
          0.18,
          b.roll,
          inked(1, INKED.butterfly),
        );
        out[o + 8] = b.wing;
        out[o + 12] = b.tint[0];
        out[o + 13] = b.tint[1];
        out[o + 14] = b.tint[2];
        o += COPY;
      }
    }
    count[2] = o / COPY - count[0] - count[1];
    return o;
  };
  return { out, count, pack, shaded: () => shaded };
};
