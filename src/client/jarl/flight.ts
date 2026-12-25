// The Jarl's axe out of his hand (docs/JARL.md "Throw"), between the snapshots that tell its middle: it
// leaves his fist as his arm has it, spins down its way, and comes back into the fist, turned as he
// holds it. While it is out his model holds none (draw.ts). The hand is read from his bones as
// drawn, whatever his act does with it. Moved on by acts/deed.ts; nothing allocated.
import { THROW } from '../../shared/boss/jarl/data';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { ease } from '../shape/ease';
import { HELD_MID, HELD_TURN } from './axe';
import { FLIGHT } from './data/flight';
import type { Told } from './state';

export interface Flight {
  /** Out of his hand. */
  on: boolean;
  /** Seconds since it left. */
  t: number;
  /** The last word on it, and its age, seconds. */
  word: Told | undefined;
  age: number;
  back: boolean;
  /** Its middle on its way, and where it left from. */
  at: Vec3;
  from: Vec3;
  /** Metres up for each metre out. */
  slope: number;
  /** The way out, level: radians. */
  yaw: number;
  /** How far it has spun, and the spin his hand holds it at. */
  spun: number;
  held: number;
  /** How much of it is the hand's as it comes home, 0 to 1. */
  home: number;
  /** Whether the hand that threw it has been read: its offset from the way then, and its turn over the spin's. */
  read: boolean;
  off: Vec3;
  tilt: Quat;
}

export const noFlight = (): Flight => ({
  ...{ on: false, t: 0, word: undefined, age: 0, back: false, at: [0, 0, 0], from: [0, 0, 0] },
  ...{ slope: 0, yaw: 0, spun: 0, held: 0, home: 0, read: false },
  ...{ off: [0, 0, 0], tilt: [0, 0, 0, 1] },
});

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** `f` on by `dt` seconds, his fight being `told`, his feet at `p`. */
export const flightOn = (f: Flight, told: Partial<Told>, p: PlayerState, dt: number): void => {
  const { axe } = told;
  if (!f.on) {
    if (!axe) {
      return;
    }
    [f.on, f.read, f.t, f.home, f.slope] = [true, false, 0, 0, 0];
    f.yaw = axe.yaw;
    [f.from[0], f.from[1], f.from[2]] = [p.x, p.y + THROW.hand, p.z];
    [f.at[0], f.at[1], f.at[2]] = [axe.x, axe.y, axe.z];
  }
  f.t += dt;
  f.age += dt;
  if (!axe) {
    // His hand has it, on the host: it closes the last of the way.
    const away = Math.hypot(f.at[0] - p.x, f.at[2] - p.z) > FLIGHT.far;
    f.spun += FLIGHT.spin * dt;
    f.home += dt / (away && f.home < 1 ? FLIGHT.called : FLIGHT.shut);
    f.on = f.home < 1;
    return;
  }
  if (told !== f.word) {
    [f.word, f.age] = [told as Told, 0];
  }
  f.back = axe.back;
  const run = Math.min(f.age, FLIGHT.lead) * THROW.pace;
  // The way it goes now, a unit, and how far it runs on past where it was told.
  let [dx, dy, dz, far] = [0, 0, 0, 0];
  if (axe.back) {
    [dx, dy, dz] = [p.x - axe.x, p.y + THROW.hand - axe.y, p.z - axe.z];
    far = Math.hypot(dx, dy, dz) || 1;
  } else {
    const gone = Math.hypot(axe.x - f.from[0], axe.z - f.from[2]);
    f.slope = gone > 1 ? (axe.y - f.from[1]) / gone : f.slope;
    [dx, dy, dz] = [-Math.sin(axe.yaw), f.slope, -Math.cos(axe.yaw)];
    far = Math.max(0, THROW.range - gone);
  }
  const long = Math.hypot(dx, dy, dz) || 1;
  const [k, on, pull] = [
    Math.min(run, far) / long,
    (THROW.pace * dt) / long,
    1 - Math.exp(-FLIGHT.pull * dt),
  ];
  f.at[0] += dx * on;
  f.at[1] += dy * on;
  f.at[2] += dz * on;
  f.at[0] += (axe.x + dx * k - f.at[0]) * pull;
  f.at[1] += (axe.y + dy * k - f.at[1]) * pull;
  f.at[2] += (axe.z + dz * k - f.at[2]) * pull;
  f.spun += FLIGHT.spin * dt;
  if (axe.back) {
    const left = Math.hypot(p.x - f.at[0], p.y + THROW.hand - f.at[1], p.z - f.at[2]) / THROW.pace;
    // Its spin ends as his hand holds it.
    const over = wrap(f.held - FLIGHT.spin * left - f.spun);
    f.spun += over * Math.min(1, FLIGHT.phase * dt);
    f.home = Math.max(f.home, Math.min(0.98, ease(1 - left / FLIGHT.homes)));
  }
};

/** The product a b of two turns (rig.ts mul()), written over `o`. */
const times = (o: Quat, a: Quat, b: Quat): void => {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  o[0] = aw * bx + ax * bw + ay * bz - az * by;
  o[1] = aw * by - ax * bz + ay * bw + az * bx;
  o[2] = aw * bz + ax * by - ay * bx + az * bw;
  o[3] = aw * bw - ax * bx - ay * by - az * bz;
};
/** Turns `o` `k` of the way to `b`, the short way round. */
const toward = (o: Quat, b: Quat, k: number): void => {
  const s = o[0] * b[0] + o[1] * b[1] + o[2] * b[2] + o[3] * b[3] < 0 ? -k : k;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    o[i] = o[i] * (1 - k) + b[i] * s;
    n += o[i] * o[i];
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < 4; i++) {
    o[i] /= n;
  }
};

const [hand, way, spin, undone]: Quat[] = [
  [0, 0, 0, 1],
  [0, 0, 0, 1],
  [0, 0, 0, 1],
  [0, 0, 0, 1],
];
const STRAIGHT: Quat = [0, 0, 0, 1];
const [LEAN_S, LEAN_C] = [Math.sin(FLIGHT.lean / 2), Math.cos(FLIGHT.lean / 2)];

/**
 * How the axe is turned on its way at the spin `a`: its haft ahead at 0, then over from there,
 * its edge first, about an axis level but for `lean`. Written to `way`.
 */
const spinning = (yaw: number, a: number): void => {
  // Yaw, a little askew, then leaned about the way it goes, then spun about its own side: the head over the top, forward and down.
  way[0] = 0;
  way[1] = Math.sin((yaw + FLIGHT.askew) / 2);
  way[2] = 0;
  way[3] = Math.cos((yaw + FLIGHT.askew) / 2);
  spin[0] = spin[1] = 0;
  spin[2] = -LEAN_S;
  spin[3] = LEAN_C;
  times(way, way, spin);
  const half = (-a - Math.PI / 2) / 2;
  spin[0] = Math.sin(half);
  spin[1] = spin[2] = 0;
  spin[3] = Math.cos(half);
  times(way, way, spin);
};

/** The spin at which the axe on its way `yaw` is the nearest to the turn `hand`. */
const spinOf = (yaw: number): number => {
  // Both seen from the way at no spin: what is left of the hand's turn about the axe's own x is the spin.
  spinning(yaw, 0);
  undone[0] = -way[0];
  undone[1] = -way[1];
  undone[2] = -way[2];
  undone[3] = way[3];
  times(undone, undone, hand);
  return -2 * Math.atan2(undone[0], undone[3]);
};

/**
 * Where the axe is, its middle to `o.at` and its turn to `o.q`, his right wrist at `wrist` turned
 * by `turned` this frame, his fist `low` metres down the haft from where it is modelled (draw.ts); false when it is in his hand.
 */
export const flightAt = (
  f: Flight,
  wrist: Vec3,
  turned: Quat,
  low: number,
  o: { at: Vec3; q: Quat; back: boolean },
): boolean => {
  if (!f.on) {
    return false;
  }
  const [qx, qy, qz, qw] = turned;
  const [mx, my] = HELD_MID;
  const mz = HELD_MID[2] - low;
  const [tx, ty, tz] = [2 * (qy * mz - qz * my), 2 * (qz * mx - qx * mz), 2 * (qx * my - qy * mx)];
  const hx = wrist[0] + mx + qw * tx + qy * tz - qz * ty;
  const hy = wrist[1] + my + qw * ty + qz * tx - qx * tz;
  const hz = wrist[2] + mz + qw * tz + qx * ty - qy * tx;
  times(hand, turned, HELD_TURN);
  f.held = spinOf(f.yaw);
  if (!f.read) {
    f.read = true;
    f.spun = f.held;
    [f.off[0], f.off[1], f.off[2]] = [hx - f.at[0], hy - f.at[1], hz - f.at[2]];
    spinning(f.yaw, f.spun);
    undone[0] = -way[0];
    undone[1] = -way[1];
    undone[2] = -way[2];
    undone[3] = way[3];
    times(f.tilt, hand, undone);
  }
  spinning(f.yaw, f.spun);
  const left = 1 - ease(f.t / FLIGHT.leaves);
  spin[0] = f.tilt[0];
  spin[1] = f.tilt[1];
  spin[2] = f.tilt[2];
  spin[3] = f.tilt[3];
  toward(spin, STRAIGHT, 1 - left);
  times(o.q, spin, way);
  toward(o.q, hand, f.home);
  o.at[0] = f.at[0] + f.off[0] * left;
  o.at[1] = f.at[1] + f.off[1] * left;
  o.at[2] = f.at[2] + f.off[2] * left;
  o.at[0] += (hx - o.at[0]) * f.home;
  o.at[1] += (hy - o.at[1]) * f.home;
  o.at[2] += (hz - o.at[2]) * f.home;
  o.back = f.back;
  return true;
};
