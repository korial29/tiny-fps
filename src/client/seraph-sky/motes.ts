// Seraphfall's motes (docs/SERAPH.md): embers that rise from Hell, thicker low and over the map's
// fires, and a few white feathers that drift down. Each is a function of the time alone: nothing
// is simulated or kept from frame to frame, and the air's motes wrap in a box that follows the
// eye. They are smoke to the shader (layer -3: see-through, soft-edged, casting nothing), which
// colours them under SERAPH (glsl.ts). No DOM.
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { room } from '../verts';
import type { Out } from '../verts';

/** Embers and feathers in the air's box, and embers over each fire. */
export const EMBERS = 200;
export const FEATHERS = 40;
export const SPARKS = 18;
/** Half the side of the box of air the motes wrap in, metres, and the distances from the eye a mote fades between: gone before it wraps. */
export const HALF = 11;
export const FADE = [5.5, 10.5];
/** The distances a fire's sparks fade between. */
export const FIRE_FADE = [45, 70];
/**
 * The least a mote's radius is, as a share of its distance from the eye: about two and a half
 * pixels across at 1080p. A mote farther than where its own size is that is drawn that wide and as
 * much fainter, so it dims instead of flickering between the pixels.
 */
export const PIXEL = 0.0026;
/** What an ember's opacity is multiplied by. */
export const GLOW = 1.4;
/** An ember's grey: over 1, so it stays brighter than white for the bloom. */
export const HEAT = 1.3;
/** Vertices a mote takes: an icosahedron, whose smooth normals make it a soft round dot to the smoke's shader. */
export const MOTE_VERTS = 60;

/** The icosahedron's corners on the unit sphere, three numbers each, twenty outward triangles. */
const DIRS = new Float32Array(MOTE_VERTS * 3);
{
  const g = (1 + Math.sqrt(5)) / 2;
  const k = 1 / Math.hypot(1, g);
  const P = [
    [-1, g, 0],
    [1, g, 0],
    [-1, -g, 0],
    [1, -g, 0],
    [0, -1, g],
    [0, 1, g],
    [0, -1, -g],
    [0, 1, -g],
    [g, 0, -1],
    [g, 0, 1],
    [-g, 0, -1],
    [-g, 0, 1],
  ];
  const F = [
    0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1,
    8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
  ];
  F.forEach((v, i) => DIRS.set([P[v][0] * k, P[v][1] * k, P[v][2] * k], i * 3));
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** `x` wrapped into [-HALF, HALF). */
const wrap = (x: number) => x - Math.floor((x + HALF) / (2 * HALF)) * 2 * HALF;

/**
 * The share of the air's embers alive at the height `y` over the lowest fire `low`: all of them at
 * the keel, one in six by the halo.
 */
export const thick = (y: number, low: number) => Math.min(Math.max(1.05 - (y - low) / 44, 0.16), 1);

/** Appends the motes seen from `eye` looking along `fwd` at the time `now`, seconds. */
export type Motes = (out: Out, eye: Vec3, fwd: Vec3, now: number) => void;

export const createMotes = (def: Pick<WorldDef, 'fires'>): Motes => {
  const fires = def.fires ?? [];
  const low = fires.length ? Math.min(...fires.map(f => f[1])) : 0;
  let seed = 7;
  /** In [0, 1): the same run every time. */
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Seven numbers a mote, drawn once: where it starts in the box (3), its speed up or down, its
  // phase, how far it sways and its size.
  const air = EMBERS + FEATHERS;
  const sparks = fires.length * SPARKS;
  const M = new Float32Array((air + sparks) * 7);
  for (let i = 0; i < air + sparks; i++) {
    const feather = i >= EMBERS && i < air;
    M.set(
      [
        rnd() * 2 * HALF,
        rnd() * 2 * HALF,
        rnd() * 2 * HALF,
        feather ? -(0.45 + 0.5 * rnd()) : 0.5 + 1.1 * rnd(),
        rnd() * 6.283,
        feather ? 0.5 + 0.7 * rnd() : 0.15 + 0.5 * rnd(),
        feather ? 0.14 + 0.1 * rnd() : 0.03 + 0.035 * rnd(),
      ],
      i * 7,
    );
  }
  // One mote into `a` at `w`: its centre, the three half axes of its ball, its grey, its
  // opacity and its blue. Returns the next place to write.
  const put = (
    a: { [i: number]: number },
    w: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    ux: number,
    uy: number,
    uz: number,
    fx: number,
    fy: number,
    fz: number,
    kr: number,
    ku: number,
    kf: number,
    grey: number,
    alpha: number,
    blue: number,
  ) => {
    // A flat mote's normals are its ellipsoid's: the corner's direction over the half axes.
    const round = kr == ku && ku == kf;
    for (let k = 0; k < MOTE_VERTS * 3; k += 3) {
      const dx = DIRS[k];
      const dy = DIRS[k + 1];
      const dz = DIRS[k + 2];
      a[w++] = x + rx * dx * kr + ux * dy * ku + fx * dz * kf;
      a[w++] = y + ry * dx * kr + uy * dy * ku + fy * dz * kf;
      a[w++] = z + rz * dx * kr + uz * dy * ku + fz * dz * kf;
      let nx = dx;
      let ny = dy;
      let nz = dz;
      if (!round) {
        nx /= kr;
        ny /= ku;
        nz /= kf;
        const n = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= n;
        ny *= n;
        nz *= n;
      }
      a[w++] = rx * nx + ux * ny + fx * nz;
      a[w++] = ry * nx + uy * ny + fy * nz;
      a[w++] = rz * nx + uz * ny + fz * nz;
      a[w++] = grey;
      a[w++] = alpha;
      a[w++] = -3;
      a[w++] = blue;
    }
    return w;
  };
  return (out, eye, fwd, now) => {
    const a = room(out, (air + sparks) * MOTE_VERTS * STRIDE);
    let w = out.length;
    const ex = eye[0];
    const ey = eye[1];
    const ez = eye[2];
    for (let i = 0; i < air + sparks; i++) {
      const o = i * 7;
      const ph = M[o + 4];
      const sway = M[o + 5];
      let dx: number;
      let dy: number;
      let dz: number;
      let alpha = 1;
      let far = FADE[1];
      let near = FADE[0];
      if (i < air) {
        // The air's: where the time has taken it, wrapped round the eye.
        dx = wrap(M[o] + sway * Math.sin(now * 0.31 + ph) - ex);
        dy = wrap(M[o + 1] + M[o + 3] * now - ey);
        dz = wrap(M[o + 2] + sway * Math.cos(now * 0.23 + ph * 1.7) - ez);
        if (i < EMBERS) {
          // Fewer the higher: each has its own height to die at, and fades out over the last metres.
          alpha = Math.min(Math.max((thick(ey + dy, low) - (i + 0.5) / EMBERS) * 6, 0), 1);
        }
      } else {
        // A fire's: up its column in a loop, spreading as it climbs, dying at the top.
        const f = fires[Math.floor((i - air) / SPARKS)];
        const t = (now * (0.1 + 0.05 * M[o + 3]) + M[o]) % 1;
        const r = f[3] * (0.4 + 2.2 * t) * (0.3 + sway);
        dx = f[0] + r * Math.sin(ph + now * 0.4) - ex;
        dy = f[1] + 0.2 + t * (5 + 0.25 * M[o + 1]) - ey;
        dz = f[2] + r * Math.cos(ph * 1.3 + now * 0.33) - ez;
        alpha = Math.min(t * 8, 1) * (1 - t) * (1 - t);
        near = FIRE_FADE[0];
        far = FIRE_FADE[1];
      }
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // Dead, past its fade or outside the widest view (72 degrees off its axis): not drawn.
      if (alpha <= 0 || d >= far || dx * fwd[0] + dy * fwd[1] + dz * fwd[2] < 0.3 * d - 0.5) {
        continue;
      }
      alpha *= (1 - smooth(near, far, d)) * smooth(0.3, 1.2, d);
      const size = M[o + 6];
      const least = d * PIXEL;
      const x = ex + dx;
      const y = ey + dy;
      const z = ez + dz;
      if (i >= EMBERS && i < air) {
        // A feather: a flat lens, its quill turning slowly and its blade rocking as it falls.
        const yaw = ph + now * (0.2 + 0.3 * sway);
        const tilt = 1.1 * Math.sin(now * (0.4 + 0.5 * sway) + ph * 2.3);
        const c = Math.cos(yaw);
        const s = Math.sin(yaw);
        const ct = Math.cos(tilt);
        const st = Math.sin(tilt);
        const wide = Math.max(size * 0.3, least);
        alpha *= Math.min((size * 0.3) / wide, 1);
        if (alpha < 0.02) {
          continue;
        }
        w = put(
          a,
          w,
          x,
          y,
          z,
          -s * ct,
          -st,
          c * ct,
          -s * st,
          ct,
          c * st,
          c,
          0,
          s,
          wide,
          wide * 0.2,
          Math.max(size, least),
          0.66,
          alpha,
          0.66,
        );
      } else {
        // An ember: a glowing dot that flickers, its opacity past 1 so that the smoke's soft edge
        // (the opacity times the facing squared) leaves it a core.
        const r = Math.max(size, least);
        alpha *= GLOW * (size / r) * (0.75 + 0.25 * Math.sin(now * 5 + ph * 9));
        if (alpha < 0.02) {
          continue;
        }
        w = put(a, w, x, y, z, 1, 0, 0, 0, 1, 0, 0, 0, 1, r, r, r, HEAT, alpha, 0);
      }
    }
    out.length = w;
  };
};
