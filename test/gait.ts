// The harness of the gait tests (src/client/gait/*.test.ts): a player run through a gait, the solved
// poses frame by frame, and the measures taken on them.
import { MODE } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { createGait } from '../src/client/gait/create';
import type { Floor, Gait } from '../src/client/gait/types';
import type { Vec3 } from '../src/client/mesh';
import { JOINT as J, solve, turn } from '../src/client/rig';
import type { Quat } from '../src/client/rig';

export const DT = 1 / 60;
export const D = 180 / Math.PI;

export const state = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  mode: MODE.GROUND,
  t: 0,
  wall: 0,
  edge: 0,
  jumps: 1,
  dashes: 1,
  dash: 0,
  stun: 0,
  coyote: 0,
  buffer: 0,
  held: 0,
  hp: 5,
  ammo: -1,
  cool: 0,
  down: 0,
  shots: 0,
  hits: 0,
  ev: 0,
  fall: 0,
  ...o,
});

export type Frame = ReturnType<typeof solve> & { at: Vec3; phase: number; steps: number };

/** Runs a player for `secs`: `drive` moves it before each frame; returns the solved poses. */

export const sim = (
  g: Gait,
  p: PlayerState,
  secs: number,
  drive: (p: PlayerState, t: number) => void,
  { dt = DT, floor }: { dt?: number; floor?: Floor } = {},
) => {
  const frames: Frame[] = [];
  for (let t = 0; t < secs - 1e-9; t += dt) {
    drive(p, t);
    g.update(p, dt, floor);
    frames.push({
      ...solve(g.pose()),
      at: [p.x, p.y, p.z],
      phase: g.phase,
      steps: g.steps,
    });
  }
  return frames;
};

/** Runs straight ahead (yaw 0 faces -z) at `v`. */

export const jog = (v: number, secs: number, id = 1, opt: Parameters<typeof sim>[4] = {}) => {
  const dt = opt.dt ?? DT;
  const g = createGait();
  const p = state({ id, vz: -v });
  return { g, p, frames: sim(g, p, secs, q => (q.z += q.vz * dt), opt) };
};

/** The frames of the last whole stride: from a wrap of the phase to the next. */

export const stride = (frames: Frame[]) => {
  const wraps = frames.flatMap((f, i) => (i && f.phase < frames[i - 1].phase ? [i] : []));
  return frames.slice(wraps[wraps.length - 2], wraps[wraps.length - 1]);
};

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;

export const spread = (v: number[]) => Math.max(...v) - Math.min(...v);

/** Knee flexion in radians, signed: negative when the shin bends the wrong way (forward). */

export const knee = (f: Frame, side: 'L' | 'R') => {
  const [a, b, c] = side == 'L' ? [J.THIGH_L, J.SHIN_L, J.FOOT_L] : [J.THIGH_R, J.SHIN_R, J.FOOT_R];
  const [t, s] = [sub(f.pos[b], f.pos[a]), sub(f.pos[c], f.pos[b])];
  // Facing -z, the body's right is +x: a flexing knee turns the shin about -x.
  return -Math.atan2(cross(t, s)[0], dot(t, s));
};

export const elbow = (f: Frame, side: 'L' | 'R') => {
  const [a, b, c] =
    side == 'L' ? [J.ARM_L, J.FOREARM_L, J.HAND_L] : [J.ARM_R, J.FOREARM_R, J.HAND_R];
  const [u, w] = [sub(f.pos[b], f.pos[a]), sub(f.pos[c], f.pos[b])];
  return Math.acos(dot(u, w) / (Math.hypot(...u) * Math.hypot(...w)));
};

/** The sole's two ends in the world: the heel 7 cm behind the ankle, the ball 13 cm ahead, 6 cm down. */

export const sole = (f: Frame, side: 'L' | 'R') => {
  const j = side == 'L' ? J.FOOT_L : J.FOOT_R;
  return [
    [0, -0.06, 0.07],
    [0, -0.06, -0.13],
  ].map(o => {
    const d = turn(f.rot[j], o as Vec3);
    return [f.pos[j][0] + d[0], f.pos[j][1] + d[1], f.pos[j][2] + d[2]] as Vec3;
  });
};

/** Runs of frames in which a point is on the ground: the point's xz at each, per run. */

export const contacts = (
  frames: Frame[],
  side: 'L' | 'R',
  end: 0 | 1,
  floor = (_x: number, _z: number) => 0,
) => {
  const runs: Vec3[][] = [];
  let run: Vec3[] = [];
  for (const f of frames) {
    const q = sole(f, side)[end];
    if (q[1] - floor(q[0], q[2]) < 0.004) {
      run.push(q);
    } else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  return runs.filter(r => r.length > 3);
};

export const yawOf = (q: Quat) => {
  const f = turn(q, [0, 0, -1]);
  return Math.atan2(-f[0], -f[2]);
};
/** The angle between two rotations. */

export const apart = (a: Quat, b: Quat) =>
  2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

export const lean = (f: Frame) => {
  const d = sub(f.pos[J.NECK], f.pos[J.PELVIS]);
  return Math.atan2(-d[2], d[1]);
};
/** The trunk's lean to the right of a runner facing `yaw`. */

export const roll = (f: Frame, yaw = 0) => {
  const d = sub(f.pos[J.NECK], f.pos[J.PELVIS]);
  return Math.atan2(d[0] * Math.cos(yaw) - d[2] * Math.sin(yaw), d[1]);
};
