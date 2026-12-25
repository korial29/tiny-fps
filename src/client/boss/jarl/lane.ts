// The throw on the sand (docs/JARL.md "Throw"): his line while he tells it, then what is left of the axe's way and the
// dark spot under it, so that who has it coming at his face sees how far it is; and what its head leaves in the air.
import { walked } from '../../../shared/beach';
import { THROW } from '../../../shared/boss/jarl/data';
import { FLOOR } from '../../beams/floor';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { POINT, circle, point } from '../storm/write';
import { LANE, SHADE, SHADE_SIDES, TRAIL } from './data';

/** The most dashes a line has. */
export const DASHES = Math.ceil(THROW.range / LANE.step) + 1;

/** Appends the dashes from (x, z) to `long` metres down the way (dx, dz), a unit, from `from` on: each keeps its place on the sand as the ends move. */
export const drawLane = (
  out: Out,
  x: number,
  z: number,
  dx: number,
  dz: number,
  from: number,
  long: number,
  rgb: readonly number[],
  eye: Vec3,
): void => {
  const a = room(out, DASHES * 6 * POINT);
  let w = out.length;
  for (let k = Math.max(0, Math.floor(from / LANE.step)); k < DASHES; k++) {
    const p = Math.max(from, k * LANE.step);
    const q = Math.min(long, k * LANE.step + LANE.dash);
    if (q <= p) {
      continue;
    }
    const [px, pz, qx, qz] = [x + dx * p, z + dz * p, x + dx * q, z + dz * q];
    const [py, qy] = [walked(px, pz) + LANE.lift, walked(qx, qz) + LANE.lift];
    const near = Math.max(LANE.half, FLOOR.k * Math.hypot(px - eye[0], pz - eye[2]));
    const [sx, sz] = [-dz * near, dx * near];
    w = point(a, w, px - sx, py, pz - sz, rgb);
    w = point(a, w, px + sx, py, pz + sz, rgb);
    w = point(a, w, qx + sx, qy, qz + sz, rgb);
    w = point(a, w, px - sx, py, pz - sz, rgb);
    w = point(a, w, qx + sx, qy, qz + sz, rgb);
    w = point(a, w, qx - sx, qy, qz - sz, rgb);
  }
  out.length = w;
};

const RING = circle(SHADE_SIDES);

/** Appends the spot under the axe at (x, z), `k` of its size. */
export const drawShade = (out: Out, x: number, z: number, k: number): void => {
  const a = room(out, SHADE_SIDES * 9 * POINT);
  let w = out.length;
  const [r, s] = [THROW.r * k, (THROW.r + SHADE.rim) * k];
  const y = walked(x, z) + SHADE.lift;
  let [px, pz] = [RING[0], RING[1]];
  let py = walked(x + px * s, z + pz * s) + SHADE.lift;
  for (let i = 1; i <= SHADE_SIDES; i++) {
    const [qx, qz] = [RING[2 * i], RING[2 * i + 1]];
    const qy = walked(x + qx * s, z + qz * s) + SHADE.lift;
    w = point(a, w, x, y, z, SHADE.base);
    w = point(a, w, x + px * r, py, z + pz * r, SHADE.base);
    w = point(a, w, x + qx * r, qy, z + qz * r, SHADE.base);
    w = point(a, w, x + px * r, py, z + pz * r, SHADE.ring);
    w = point(a, w, x + px * s, py, z + pz * s, SHADE.ring);
    w = point(a, w, x + qx * s, qy, z + qz * s, SHADE.ring);
    w = point(a, w, x + px * r, py, z + pz * r, SHADE.ring);
    w = point(a, w, x + qx * s, qy, z + qz * s, SHADE.ring);
    w = point(a, w, x + qx * r, qy, z + qz * r, SHADE.ring);
    [px, pz, py] = [qx, qz, qy];
  }
  out.length = w;
};

/** Numbers kept of each moment: the outer point, the inner one, when. */
const KEPT = 7;
/** The moments kept: frames, twice as many as a 144 Hz screen draws in TRAIL.life. */
const MOMENTS = 40;

/** The trail of the axe's head: `add` its place each frame, `draw` what is under TRAIL.life old. */
export const createTrail = () => {
  const kept = new Float64Array(MOMENTS * KEPT);
  let count = 0;
  /** Writes the axe's point (0, u, v) at `at` turned by `q` to `kept` at `o`. */
  const put = (o: number, at: Vec3, q: Quat, u: number, v: number): void => {
    const [qx, qy, qz, qw] = q;
    const tx = 2 * (qy * v - qz * u);
    const ty = -2 * qx * v;
    const tz = 2 * qx * u;
    kept[o] = at[0] + qw * tx + qy * tz - qz * ty;
    kept[o + 1] = at[1] + u + qw * ty + qz * tx - qx * tz;
    kept[o + 2] = at[2] + v + qw * tz + qx * ty - qy * tx;
  };
  return {
    clear(): void {
      count = 0;
    },
    add(at: Vec3, q: Quat, now: number): void {
      const o = (count++ % MOMENTS) * KEPT;
      put(o, at, q, TRAIL.outer[0], TRAIL.outer[1]);
      put(o + 3, at, q, TRAIL.inner[0], TRAIL.inner[1]);
      kept[o + 6] = now;
    },
    /** Seen from `eye`: near it the ribbon closes, or it would cover the view as the axe goes by. */
    draw(out: Out, now: number, eye: Vec3): void {
      const n = Math.min(count, MOMENTS) - 1;
      if (n < 1) {
        return;
      }
      const a = room(out, n * 6 * STRIDE);
      let w = out.length;
      for (let i = 0; i < n; i++) {
        const o = ((count - 1 - i) % MOMENTS) * KEPT;
        const p = ((count - 2 - i) % MOMENTS) * KEPT;
        const [u, v] = [(now - kept[o + 6]) / TRAIL.life, (now - kept[p + 6]) / TRAIL.life];
        if (v > 1) {
          break;
        }
        w = edge(a, w, o, u, 0, eye);
        w = edge(a, w, o, u, 1, eye);
        w = edge(a, w, p, v, 1, eye);
        w = edge(a, w, o, u, 0, eye);
        w = edge(a, w, p, v, 1, eye);
        w = edge(a, w, p, v, 0, eye);
      }
      out.length = w;
    },
  };
  /** Writes the moment at `o`, `u` of its life gone: its outer point, or with `side` its inner one, closing on the outer. */
  function edge(
    a: Parameters<typeof point>[0],
    w: number,
    o: number,
    u: number,
    side: number,
    eye: Vec3,
  ) {
    const off = Math.hypot(kept[o] - eye[0], kept[o + 1] - eye[1], kept[o + 2] - eye[2]);
    const [none, whole] = TRAIL.near;
    const k = side * (1 - u) * Math.min(1, Math.max(0, (off - none) / (whole - none)));
    rgb[0] = TRAIL.head[0] + (TRAIL.tail[0] - TRAIL.head[0]) * u;
    rgb[1] = TRAIL.head[1] + (TRAIL.tail[1] - TRAIL.head[1]) * u;
    rgb[2] = TRAIL.head[2] + (TRAIL.tail[2] - TRAIL.head[2]) * u;
    return point(
      a,
      w,
      kept[o] + (kept[o + 3] - kept[o]) * k,
      kept[o + 1] + (kept[o + 4] - kept[o + 1]) * k,
      kept[o + 2] + (kept[o + 5] - kept[o + 2]) * k,
      rgb,
      side ? 0.6 : 1,
    );
  }
};
const rgb = [0, 0, 0];
