// Kazehime's circle in her fight: it floats after her, leans with its lag, turns at a pace of its own; spent, it
// rests on its edge on the floor; dead, it goes over backwards and lies there.
import { X, Y, Z, RAD } from '../../dread/acts/legs';
import { drift } from '../../dictator/acts/life';
import { sway } from '../../gait/spring';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { inv } from '../../body/constants';
import { mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { JOINT as J, JOINTS, POINTS } from '../data/joints';
import type { Posed } from '../pose';
import { fit } from './dance';
import { BAND, GIVES, RING, RING_UP, TURNS } from './data';
import type { Ring } from './moment';

/** Where it is, how fast, side by side; the way it faces and it leans, alike; how far it and its wind have turned, degrees; its pace. */
export interface Hoop {
  c: number[];
  way: number[];
  tips: number[];
  a: number;
  gusts: number;
  pace: number;
}
/** It on the frame's joints: its middle, its turn, and what the pose is told. */
export interface Hung {
  at: Vec3;
  rot: Quat;
  /** Behind her as it was made, not turned edge on. */
  upon: boolean;
  ring: Vec3;
}
/** What it goes by: her look (not wrapped), her floor, her clock, the EYE, what the act wants of it. */
interface Lifts {
  yaw: number;
  floor: number;
  T: number;
  eye: boolean;
  r: Ring;
  dt: number;
}
const BONE = sub(JOINTS[J.CIRCLE].at, JOINTS[J.CHEST].at);
const OFF: Vec3 = [0, -0.23, 0.57];

export const hoop = (): Hoop => ({
  c: [],
  way: [],
  tips: [0, 0],
  a: 0,
  gusts: 0,
  pace: TURNS.calm,
});

/** What of her arms may meet it: their joint, how far out along it. */
const ARMS = (['fanR', 'fanL', 'handR', 'handL'] as const).map(n => {
  const { on, at } = POINTS[n];
  return [on, sub(at, JOINTS[on].at)] as const;
});
/** How far behind `c` it has to be, turned `face`, for her arms to stay before it. */
const gives = (s: Posed, c: Vec3, face: Quat): number => {
  const back = inv(face);
  return ARMS.reduce((most, [on, at]) => {
    const [x, y, z] = turn(back, sub(add(s.pos[on], turn(s.rot[on], at)), c));
    const r = Math.hypot(x, y);
    // No step as an arm comes over its edge.
    const in_ = Math.min(1, Math.max(0, Math.min(r - BAND.from + 0.12, BAND.to + 0.12 - r) / 0.12));
    return Math.max(most, (z + GIVES) * in_);
  }, 0);
};

/** `h` on `dt` seconds after her joints `s`, facing `yaw` (not wrapped), over the floor `floor`; sets its two joints in `rot`. */
export const hung = (
  h: Hoop,
  s: Posed,
  rot: (Quat | undefined)[],
  { yaw, floor, T, eye, r, dt }: Lifts,
): Hung => {
  const flat = r.flat ?? 0;
  const want = add(
    s.pos[J.NECK],
    turn(Y(yaw), [OFF[0], OFF[1] + (r.up ?? 0), OFF[2] + (r.back ?? 0)]),
  );
  want[1] = Math.max(want[1], floor + RING_UP);
  if (!h.c.length || Math.hypot(want[0] - h.c[0], want[1] - h.c[2], want[2] - h.c[4]) > 4) {
    [h.c, h.way] = [
      [want[0], 0, want[1], 0, want[2], 0],
      [yaw, 0],
    ];
  }
  want.forEach((v, i) =>
    sway(h.c, 2 * i, v, RING.stiff * (r.brisk ?? (r.back ? 2.2 : 1)), dt, RING.damping),
  );
  // Never far behind, nor into her back; it gives way to her arms.
  const off = turn(Y(-yaw), [h.c[0] - want[0], h.c[2] - want[1], h.c[4] - want[2]]);
  // Turned from its place behind her it is clear of them by itself.
  const before = Math.max(
    0,
    1 - Math.max(Math.abs(h.tips[0]) - 15, Math.abs(h.way[0] - yaw) / RAD - 25, 0) / 20,
  );
  const flown = mul(Y(h.way[0]), X((h.tips[0] || 0) * RAD));
  const least = flat ? 0 : before * gives(s, add(want, turn(Y(yaw), [off[0], off[1], 0])), flown);
  const kept: Vec3 = [
    Math.max(-0.4, Math.min(0.4, off[0])),
    Math.max(-0.35 - (1 - before), Math.min(0.35 + 1 - before, off[1])),
    Math.max(-0.05 - (1 - before), least, Math.min(0.5 + least + 1 - before, off[2])),
  ];
  const at = add(want, turn(Y(yaw), kept));
  at[1] = Math.max(at[1], floor + RING_UP);
  at.forEach((v, i) => (h.c[2 * i] = v));
  sway(h.way, 0, yaw + (r.edge ?? 0) * RAD, r.edge === undefined ? 5 : 11, dt, 0.72);
  sway(
    h.tips,
    0,
    (r.tips ?? 0) - (r.lies ?? 0) + 12 * least,
    r.lies === undefined ? RING.tilt + 1.4 : 11,
    dt,
    0.6,
  );

  const pace =
    r.turns ??
    (eye
      ? TURNS.eye * (1 + 0.8 * drift(T, 431, 0.5) + 2.5 * fit(T, 3))
      : TURNS.calm * (1 + 0.35 * drift(T, 432, 0.3)));
  h.pace += (pace - h.pace) * (1 - Math.exp(-dt * 4));
  h.a = (h.a + h.pace * dt) % 360;
  h.gusts = (h.gusts + TURNS.gusts * h.pace * (1 + 0.3 * drift(T, 433, 0.6)) * dt) % 360;

  const q = eye ? 2.2 : 1;
  const lean = h.tips[0] + q * 1.8 * drift(T, 434, 0.4) * (1 - flat) + (88 - h.tips[0]) * flat;
  const roll = q * 2.2 * drift(T, 435, 0.31) * (1 - flat) - 14 * kept[0];
  const way = h.way[0] + 0.05 * q * drift(T, 436, 0.27) * (1 - flat);
  const face = mul(Y(way), mul(X(lean * RAD), Z(roll * RAD)));
  if (!flat) {
    // What its lag and its lean leave of them in it.
    const out = turn(face, [0, 0, before * gives(s, at, face)]);
    at.forEach((_, i) => (at[i] += out[i]));
  }
  if (flat) {
    // About its foot, where it stood.
    const [sn, cs] = [Math.sin(lean * RAD), Math.cos(lean * RAD)];
    const from = add(at, turn(Y(way), [0, 0, RING_UP * sn]));
    at[0] = from[0];
    at[1] = floor + 0.06 + (RING_UP - 0.06) * cs;
    at[2] = from[2];
  }
  const back = inv(s.rot[J.CHEST]);
  rot[J.CIRCLE] = mul(back, mul(face, Z(h.a * RAD)));
  rot[J.GUSTS] = mul(back, mul(face, Z(h.gusts * RAD)));
  return {
    at,
    rot: face,
    upon: before > 0.5,
    ring: sub(turn(back, sub(at, s.pos[J.CHEST])), BONE),
  };
};
