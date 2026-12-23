// The legs of a braced xeno (body.ts): put back over their feet under the sunk hips, the knees bent
// over them, by a two-bone solve of its own that writes into kept buffers: nothing made each frame.
import { FULL, NEAR } from '../../../body/data/reach';
import { JOINT as J, RESTS } from '../../../rig';
import type { Pose } from '../../../rig';
import { capped } from './arm';
import { KNEES, KNEE_IN, TRAIL, TRAIL_FROM } from './data';

type N = number[];
const quat = (): N => [0, 0, 0, 1];
const vec = (): N => [0, 0, 0];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** a times b, into `o` (either of them, or another). */
const mulTo = (o: N, a: Readonly<N>, b: Readonly<N>) => {
  const [ax, ay, az, aw] = [a[0], a[1], a[2], a[3]];
  const [bx, by, bz, bw] = [b[0], b[1], b[2], b[3]];
  o[0] = aw * bx + ax * bw + ay * bz - az * by;
  o[1] = aw * by - ax * bz + ay * bw + az * bx;
  o[2] = aw * bz + ax * by - ay * bx + az * bw;
  o[3] = aw * bw - ax * bx - ay * by - az * bz;
};
/** a undone, then b, into `o`. */
const underTo = (o: N, a: Readonly<N>, b: Readonly<N>) => {
  INV[0] = -a[0];
  INV[1] = -a[1];
  INV[2] = -a[2];
  INV[3] = a[3];
  mulTo(o, INV, b);
};
/** (x, y, z) turned by q, over `from`, into `o`. */
const turnTo = (o: N, q: Readonly<N>, x: number, y: number, z: number, from: Readonly<N>) => {
  const tx = 2 * (q[1] * z - q[2] * y);
  const ty = 2 * (q[2] * x - q[0] * z);
  const tz = 2 * (q[0] * y - q[1] * x);
  o[0] = from[0] + x + q[3] * tx + q[1] * tz - q[2] * ty;
  o[1] = from[1] + y + q[3] * ty + q[2] * tx - q[0] * tz;
  o[2] = from[2] + z + q[3] * tz + q[0] * ty - q[1] * tx;
};
/** The shortest turn from the way a-b to the way c-d, into `o`. */
const arcTo = (o: N, a: Readonly<N>, b: Readonly<N>, c: Readonly<N>, d: Readonly<N>) => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
  const n = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) || 1;
  o[0] = (uy * vz - uz * vy) / n;
  o[1] = (uz * vx - ux * vz) / n;
  o[2] = (ux * vy - uy * vx) / n;
  o[3] = 1 + (ux * vx + uy * vy + uz * vz) / n;
  const m = Math.hypot(o[0], o[1], o[2], o[3]) || 1;
  for (let i = 0; i < 4; i++) {
    o[i] /= m;
  }
};
/** From a to b, `t` of the way, the short way round, into `o`. */
const slerpTo = (o: N, a: Readonly<N>, b: Readonly<N>, t: number) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d *= s;
  const near = d > 0.9995;
  const th = near ? 0 : Math.acos(d);
  const k = near ? 1 : 1 / Math.sin(th);
  const u = near ? 1 - t : Math.sin((1 - t) * th) * k;
  const w = (near ? t : Math.sin(t * th) * k) * s;
  for (let i = 0; i < 4; i++) {
    o[i] = a[i] * u + b[i] * w;
  }
  if (near) {
    const n = Math.hypot(o[0], o[1], o[2], o[3]);
    for (let i = 0; i < 4; i++) {
      o[i] /= n;
    }
  }
};

/** The hips and both legs solved in the world: the pelvis, then a thigh, a shin and a foot each. */
interface Stand {
  pos: N[];
  rot: N[];
}
const LEGS = [
  J.PELVIS,
  J.THIGH_L,
  J.THIGH_L + 1,
  J.THIGH_L + 2,
  J.THIGH_R,
  J.THIGH_R + 1,
  J.THIGH_R + 2,
];
/** Each one's parent among them. */
const UP = [-1, 0, 1, 2, 0, 4, 5];
const stand = (): Stand => ({ pos: LEGS.map(vec), rot: LEGS.map(quat) });
const [STOOD, SUNK] = [stand(), stand()];
const [ROOT, INV, R1, R2, E, F, POLE, HIPPED, FOOT] = [
  quat(),
  quat(),
  quat(),
  quat(),
  vec(),
  vec(),
  vec(),
  vec(),
  quat(),
];
const O = vec();
/** The way in for a knee: across the hips, to the other leg. */
const IN = vec();

const standOf = (p: Pose, s: Stand) => {
  const REST = p.rest ?? RESTS[0];
  ROOT[1] = Math.sin(p.yaw / 2);
  ROOT[3] = Math.cos(p.yaw / 2);
  for (let i = 0; i < LEGS.length; i++) {
    const j = LEGS[i];
    const base = i ? s.rot[UP[i]] : ROOT;
    mulTo(s.rot[i], base, p.rot[j]);
    const [x, y, z] = REST[j];
    if (i) {
      turnTo(s.pos[i], base, x, y, z, s.pos[UP[i]]);
    } else {
      turnTo(s.pos[0], base, x + p.hips[0], y + p.hips[1], z + p.hips[2], p.at);
    }
  }
};

const gap = (a: Readonly<N>, b: Readonly<N>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The two legs' rotations a runner keeps, a thigh, a shin and a foot each. */
export const createLegs = (): N[] => Array.from({ length: 6 }, quat);

/**
 * The braced pose `q` with its hips at `hip`, its feet back where `pose` stands and its knees bent
 * over them, `w` of the way; on the `run` the knees bend as the gait's. The legs are written into `kept`.
 */
export const planted = (pose: Pose, q: Pose, hip: number, w: number, run: number, kept: N[]) => {
  q.hips[1] = hip;
  standOf(pose, STOOD);
  standOf(q, SUNK);
  const [rx, rz] = [Math.cos(pose.yaw), -Math.sin(pose.yaw)];
  const [fx, fz] = [rz, -rx];
  // The way the knees bend: with the turned hips'.
  turnTo(HIPPED, SUNK.rot[0], 0, 0, -1, O);
  const [wx, wz] = [lerp(fx, HIPPED[0], KNEES[0]), lerp(fz, HIPPED[2], KNEES[0])];
  for (let leg = 0; leg < 2; leg++) {
    const at = 1 + 3 * leg;
    const j = LEGS[at];
    const [a, b, c] = [SUNK.pos[at], SUNK.pos[at + 1], SUNK.pos[at + 2]];
    const [A, B, C] = [STOOD.pos[at], STOOD.pos[at + 1], STOOD.pos[at + 2]];
    // The knees ahead and apart, over the feet, as a crouch bends them; nearer the gait's own on the run.
    const out = leg ? KNEES[1] : -KNEES[1];
    const [px, pz] = [wx + out * rx, wz + out * rz];
    const pn = Math.hypot(px, pz) || 1;
    const ox = B[0] - (A[0] + C[0]) / 2 + 0.04 * fx;
    const oy = B[1] - (A[1] + C[1]) / 2;
    const oz = B[2] - (A[2] + C[2]) / 2 + 0.04 * fz;
    const on = Math.hypot(ox, oy, oz) || 1;
    POLE[0] = lerp(px / pn, ox / on, 0.6 * run);
    POLE[1] = lerp(0, oy / on, 0.6 * run);
    POLE[2] = lerp(pz / pn, oz / on, 0.6 * run);
    // The knee (E) and the ankle (F): the two bones from the hip to where the foot stood.
    const [l1, l2] = [gap(a, b), gap(b, c)];
    const far = gap(a, C) || 1;
    const [nx, ny, nz] = [(C[0] - a[0]) / far, (C[1] - a[1]) / far, (C[2] - a[2]) / far];
    const len = Math.max(Math.min(far, (l1 + l2) * FULL), NEAR);
    const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
    const h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    const along = POLE[0] * nx + POLE[1] * ny + POLE[2] * nz;
    let [ex, ey, ez] = [POLE[0] - along * nx, POLE[1] - along * ny, POLE[2] - along * nz];
    const en = Math.hypot(ex, ey, ez) || 1;
    [ex, ey, ez] = [ex / en, ey / en, ez / en];
    // No further in across the other leg than KNEE_IN: swung out about the line from hip to ankle.
    turnTo(IN, SUNK.rot[0], leg ? -1 : 1, 0, 0, O);
    const lean = IN[0] * nx + IN[1] * ny + IN[2] * nz;
    const [cx, cy, cz] = [IN[0] - lean * nx, IN[1] - lean * ny, IN[2] - lean * nz];
    const cn = Math.hypot(cx, cy, cz) || 1;
    const inward = (ex * cx + ey * cy + ez * cz) / cn;
    if (h * cn * inward > KNEE_IN[0]) {
      const to = capped(h * cn * inward, KNEE_IN) / (h * cn);
      // What of the bend is square to the way in keeps its way, and takes what that gives up.
      const more = Math.sqrt((1 - to * to) / Math.max(1 - inward * inward, 1e-6));
      ex = (to * cx) / cn + more * (ex - (inward * cx) / cn);
      ey = (to * cy) / cn + more * (ey - (inward * cy) / cn);
      ez = (to * cz) / cn + more * (ez - (inward * cz) / cn);
    }
    E[0] = a[0] + nx * x + ex * h;
    E[1] = a[1] + ny * x + ey * h;
    E[2] = a[2] + nz * x + ez * h;
    F[0] = a[0] + nx * len;
    F[1] = a[1] + ny * len;
    F[2] = a[2] + nz * len;
    arcTo(R1, a, b, a, E);
    mulTo(R1, R1, SUNK.rot[at]);
    arcTo(R2, b, c, E, F);
    mulTo(R2, R2, SUNK.rot[at + 1]);
    // The foot as it stood on the shin's new way, then each back in its parent's frame.
    underTo(FOOT, R2, STOOD.rot[at + 2]);
    underTo(R2, R1, R2);
    underTo(R1, SUNK.rot[0], R1);
    const k = 3 * leg;
    slerpTo(kept[k], q.rot[j], R1, w);
    slerpTo(kept[k + 1], q.rot[j + 1], R2, w);
    slerpTo(kept[k + 2], q.rot[j + 2], FOOT, w);
    for (let i = 0; i < 3; i++) {
      q.rot[j + i] = kept[k + i] as (typeof q.rot)[number];
    }
  }
};

/** Reins in the thighs `rot` that trail past TRAIL_FROM, `w` of the way, into `kept`. */
export const reined = (rot: Pose['rot'], w: number, kept: N[]) => {
  for (let leg = 0; w > 0 && leg < 2; leg++) {
    const j = LEGS[1 + 3 * leg];
    turnTo(HIPPED, rot[j], 0, -1, 0, O);
    const over = Math.atan2(HIPPED[2], -HIPPED[1]) - TRAIL_FROM;
    if (over > 0) {
      const room = TRAIL - TRAIL_FROM;
      const back = w * (over - room * (1 - Math.exp(-over / room)));
      R1[0] = Math.sin(back / 2);
      R1[1] = R1[2] = 0;
      R1[3] = Math.cos(back / 2);
      mulTo(kept[3 * leg], R1, rot[j]);
      rot[j] = kept[3 * leg] as (typeof rot)[number];
    }
  }
};
