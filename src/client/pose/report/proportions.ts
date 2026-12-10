// The proportions of a standing pose a sculptor checks (`pose-report --measure`): lengths in
// metres and ratios, read from the solved skeleton's world joint positions, left and right
// averaged. The skeleton has no joint at the crown or the chin, so the head's extent over and
// under its joint comes from the model's own tables (HEAD below).
import { CROWN, NECK_Y } from '../../skin/data/head';
import { EGG } from '../../xeno/data/dome';
import { CHIN, HEAD_UP } from '../../xeno/data/head';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, REST, turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Solved } from './angles';

/** The head joint's height at rest, REST's offsets summed (the pelvis's from the feet). */
const HEAD_REST = [0, 1, 2, 3, 4].reduce((y, j) => y + REST[j][1], 0);

/** How far the head reaches over its joint and under it, metres, along the head's own up axis. */
export interface Head {
  up: number;
  down: number;
}

/**
 * Per class: the man's skull, crown 1.803 over a jaw line at the neck's top (skin/data/head.ts),
 * the head joint at REST's sum; the xenomorph's face under its joint and the egg's top over it
 * (dome and head tables: an estimate, the egg's top is not exactly its centre line plus half).
 */
export const HEAD: Record<'human' | 'xeno', Head> = {
  human: { up: CROWN - HEAD_REST, down: HEAD_REST - NECK_Y },
  xeno: { up: HEAD_UP + EGG.up + EGG.half * EGG.flat, down: -(HEAD_UP + CHIN) },
};

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const mean = (a: number, b: number) => (a + b) / 2;

/** The bone `a` to `b` (joint indexes) of both sides, averaged: `l` and `r` are the left joints. */
const side = (s: Solved, a: number, b: number, off: number) =>
  mean(dist(s.pos[a], s.pos[b]), dist(s.pos[a + off], s.pos[b + off]));

/** The proportions of `s`, standing on `ground` (y), by name; names are what `--targets` takes. */
export const proportions = (s: Solved, ground: number, head: Head): Record<string, number> => {
  const crown = add(s.pos[J.HEAD], turn(s.rot[J.HEAD], [0, head.up, 0]));
  const height = crown[1] - ground;
  const headLen = head.up + head.down;
  const neck = sub(s.pos[J.HEAD], s.pos[J.NECK]);
  const neckLen = Math.hypot(...neck);
  const upper = side(s, J.ARM_L, J.FOREARM_L, 4);
  const fore = side(s, J.FOREARM_L, J.HAND_L, 4);
  const thigh = side(s, J.THIGH_L, J.SHIN_L, 4);
  const shin = side(s, J.SHIN_L, J.FOOT_L, 4);
  const shoulders = dist(s.pos[J.ARM_L], s.pos[J.ARM_R]);
  // The shoulder joints' mean fore-aft offset from the chest's mid-depth (the trunk's rings centre
  // on the chest's axis there), along the chest's own forward, in % of the height; their height over
  // the ground, % of the height; and the upper arms' angle from the vertical, degrees: seen from the
  // side (the elbow ahead of the shoulder is positive; yaw zero faces -z) and in space (the outward
  // spread included).
  const [qx, qy, qz, qw] = s.rot[J.CHEST];
  const inv: Quat = [-qx, -qy, -qz, qw];
  const arms = [J.ARM_L, J.ARM_R];
  const ahead = arms.map(a => -turn(inv, sub(s.pos[a], s.pos[J.CHEST]))[2] * (100 / height));
  const up = arms.map(a => (s.pos[a][1] - ground) * (100 / height));
  const bones = arms.map(a => sub(s.pos[a + 1], s.pos[a]));
  const deg = 180 / Math.PI;
  const seen = bones.map(b => Math.atan2(-b[2], -b[1]) * deg);
  const tilt = bones.map(b => Math.acos(-b[1] / Math.hypot(...b)) * deg);
  return {
    height,
    head: headLen,
    height_head: height / headLen,
    trunk: dist(s.pos[J.PELVIS], s.pos[J.NECK]),
    neck: neckLen,
    neck_angle: (Math.acos(Math.max(-1, Math.min(1, neck[1] / neckLen))) * 180) / Math.PI,
    upper_arm: upper,
    forearm: fore,
    thigh,
    shin,
    thigh_shin: thigh / shin,
    shoulder_w: shoulders,
    shoulder_fore: mean(ahead[0], ahead[1]),
    shoulder_h: mean(up[0], up[1]),
    arm_fore: mean(seen[0], seen[1]),
    arm_tilt: mean(tilt[0], tilt[1]),
    hip_w: dist(s.pos[J.THIGH_L], s.pos[J.THIGH_R]),
    // Shoulder joints plus both arms straight out to the wrist joints (the hand's length left out).
    span_height: (shoulders + 2 * (upper + fore)) / height,
  };
};

/** The units the printout gives each name: metres, a ratio or degrees. */
export const UNITS: Record<string, string> = {
  neck_angle: 'deg',
  shoulder_fore: '%H',
  shoulder_h: '%H',
  arm_fore: 'deg',
  arm_tilt: 'deg',
  height_head: 'x',
  thigh_shin: 'x',
  span_height: 'x',
};

/** A target file entry: the value wanted and the tolerance either side. */
export type Targets = Record<string, [number, number]>;

export interface Check {
  name: string;
  value: number;
  target: number;
  tol: number;
  delta: number;
  ok: boolean;
}

/** Each target held against the measure; a name the measure lacks throws. */
export const check = (m: Record<string, number>, targets: Targets): Check[] =>
  Object.entries(targets).map(([name, [target, tol]]) => {
    if (!(name in m)) {
      throw new Error(`unknown measure ${name}; known: ${Object.keys(m).join(', ')}`);
    }
    const delta = m[name] - target;
    return { name, value: m[name], target, tol, delta, ok: Math.abs(delta) <= tol + 1e-9 };
  });

/** The measure as text, a line per name; with checks, its target, delta and OK or FAIL. */
export const lines = (m: Record<string, number>, checks: Check[] = []): string[] => {
  const by = new Map(checks.map(c => [c.name, c]));
  return Object.entries(m).map(([name, v]) => {
    const unit = UNITS[name] ?? 'm';
    const c = by.get(name);
    const base = `${name.padEnd(12)} ${v.toFixed(3).padStart(8)} ${unit}`;
    return c
      ? `${base}   target ${c.target} +-${c.tol}  delta ${c.delta >= 0 ? '+' : ''}${c.delta.toFixed(3)}  ${c.ok ? 'OK' : 'FAIL'}`
      : base;
  });
};
