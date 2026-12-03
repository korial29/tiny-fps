import { ORBIT, TICK_HZ } from '../constants/core';
import type { Rover } from '../types';

/** The ship's sizes and its handling. Lengths in metres, rates per second. */
export const SHIP = {
  /** From the centre down to the skids' bottom, the hull's height from there, and the hull's half width. */
  DROP: 1.3,
  H: 2.6,
  R: 1.6,
  /** The hull against the brushes: circles of radius R this far along the nose. */
  BODY: [4.8, 0, -4.8],
  /** The hull as the shots meet it: spheres of radius HIT this far along the nose. */
  HITS: [4.5, 0, -4.5],
  HIT: 2.6,
  /** Thrust along the nose, sideways and straight up (m/s²), the boost's factor, and the top speed without it. */
  ACC: 24,
  STRAFE: 14,
  LIFT: 16,
  BOOST: 1.7,
  VMAX: 48,
  /** Drag with nobody at the stick (1/s), and the skids' friction on a floor. */
  DRIFT: 0.25,
  /** The dampers (1/s) with no key on an axis: the slide on the level stops, and so does the climb with no thrust. */
  HOLD: 1.5,
  HOVER: 3,
  SKID: 3,
  /** The nose turns toward the look: gain, the rates' caps (yaw, pitch) and how fast a rate follows. */
  TURN: 4,
  YRATE: 1.9,
  PRATE: 1.5,
  RESP: 8,
  /** The highest pitch, up or down, and the bank: per rad/s of yaw, per unit of slide, its cap and its response. */
  PMAX: 1.25,
  BANK: 0.4,
  SLIDE: 0.3,
  RMAX: 0.8,
  RRESP: 5,
  /** The ceiling's height (y): the top of space; the crater's bound shrunk to EDGE, and the depth over which the warning grows. */
  CEIL: ORBIT.TOP,
  EDGE: 0.88,
  WARN: 20,
  /** Past a limit: the push back (m/s² per metre past it) and the brake on the speed out (1/s). */
  PUSH: 3,
  BRAKE: 4,
  /** The hard stop past the limit, metres. */
  OVER: 12,
  /** A player this close to the centre (on the floor plane) and within this height gets in. */
  ENTER_R: 6,
  ENTER_H: 4,
  /** The lasers: ticks between two salvos, the bolts' reach, and where the beams cross ahead along the look. */
  GUN_COOL: 6,
  GUN_RANGE: 160,
  GUN_AIM: 80,
  /** Missiles: how many a ship carries, the ticks between two, the ticks to load one more, and their speed (m/s, 63 at most on the wire). */
  MISSILES: 4,
  MISSILE_COOL: 30,
  RELOAD: 300,
  MISSILE_SPEED: 60,
  /**
   * A crash (the user, 2026-11-12): the speed a step's collisions take away (m/s, the vertical
   * part halved, so a sink onto a pad is no crash) past CRASH costs 1 hp each CRASH_HP more.
   */
  CRASH: 12,
  CRASH_HP: 4,
  /** How much of the speed into another vehicle comes back off it. */
  BOUNCE: 0.3,
} as const;

/** The lasers' muzzles under the wings, the missiles' pods under the wings: right of the centre, above it, ahead of it. */
export const SHIP_GUNS = [
  [-2.6, -0.2, -0.9],
  [2.6, -0.2, -0.9],
];
export const PODS = [
  [-3.4, -0.7, -2.9],
  [3.4, -0.7, -2.9],
];
/**
 * A wing's sections, at the hull, at the cannon and at the tip: right, the leading and the trailing
 * edge ahead, the top and the bottom. craft.ts draws them; the shots, the players on foot, the
 * other vehicles and the brushes meet them (the user, 2026-11-12: the wings went through all).
 */
export const WING = [
  [0.9, -2.7, -5.3, 0.14, -0.12],
  [2.6, -2.6, -5.5, 0.12, -0.1],
  [6.4, -4.9, -6.1, -0.7, -0.78],
];
/** The right wing's section `x` metres right of the centre, between two of WING's. */
const sections = new Map<number, number[]>();
export const section = (x: number): number[] => {
  const cached = sections.get(x);
  if (cached) {
    return cached;
  }
  const k = x < WING[1][0] ? 0 : 1;
  const [a, b] = [WING[k], WING[k + 1]];
  const t = (x - a[0]) / (b[0] - a[0]);
  const result = a.map((v, n) => v + (b[n] - v) * t);
  sections.set(x, result);
  return result;
};
/**
 * The right wing as the shots meet it: boxes in the ship's frame along the span, each round its
 * slice of the wing with a margin of PAD: [right, up, ahead] each from, to.
 */
const PAD = 0.1;
export const WING_BOXES: [number, number][][] = [0.9, 2.6, 3.9, 5.15, 6.4]
  .slice(1)
  .map((x1, k, xs) => {
    const x0 = k ? xs[k - 1] : 0.9;
    const [s0, s1] = [section(x0), section(x1)];
    return [
      [x0, x1 + PAD],
      [Math.min(s0[4], s1[4]) - PAD, Math.max(s0[3], s1[3]) + PAD],
      [Math.min(s0[2], s1[2]) - PAD, Math.max(s0[1], s1[1]) + PAD],
    ];
  });
/**
 * The right wing as the players on foot and the other vehicles meet it: stadiums from the root to
 * near the tip along the middle of the chord ([from, to, radius]), WING_H thick over its bottom.
 */
export const WING_BODY = [
  [1.4, 3.2, 1.1],
  [3.2, 5.8, 0.75],
];
export const WING_H = 0.4;
/** The wing tips against the brushes: a circle this wide, this far right of the centre. */
export const TIP = { X: 5.6, R: 0.8 };
/** Horizontal bound on every collision circle, at any pitch and roll. */
export const COLLISION_REACH = Math.max(
  ...SHIP.BODY.map(k => Math.abs(k) + SHIP.DROP + SHIP.R),
  TIP.X +
    Math.abs(section(TIP.X)[4]) +
    Math.max(Math.abs(section(TIP.X)[1]), Math.abs(section(TIP.X)[2])) +
    TIP.R,
);
/** Where the wings' undersides meet the floor: right of the centre, and the trailing edge (-1), the middle of the chord (0) or the leading edge (1). */
export const TOUCH = [
  [3.2, 0],
  [4.8, 0],
  [6.4, -1],
  [6.4, 1],
];

/** The pilot's seat in the cockpit, behind the long nose: right of the centre, above it (the feet), ahead of it. */
export const COCKPIT = [0, 0.05, -0.2];
/** Where who gets out stands, beside the cockpit: clear of the hull, ahead of the wings. */
export const OUT = SHIP.R + 0.9;

export type Vec3 = [x: number, y: number, z: number];

export const DT = 1 / TICK_HZ;
export const f32 = Math.fround;
export const { sin, cos, min, max, abs, sqrt } = Math;
export const clamp = (v: number, lo: number, hi: number): number => min(max(v, lo), hi);
export const FLOATS = 'x y z vx vy vz yaw pitch roll wy wp wr steer'.split(' ') as Exclude<
  keyof Rover,
  'driver' | 'rider' | 'ship' | 'hp' | 'wreck' | 'nades'
>[];
