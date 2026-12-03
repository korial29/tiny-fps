import { PLAYER_R, TICK_HZ } from '../constants/core';
import type { Rover } from '../types';

/** The rover's sizes and its handling (docs/MOON.md). Lengths in metres, per wheel rates for a body of mass 1. */
export const ROVER = {
  /** Half the wheelbase, half the track, the wheel's radius. */
  A: 1.25,
  B: 1.0,
  WR: 0.5,
  /** The spring's length at rest from the body's centre down to the hub, and its travel. */
  L0: 0.6,
  CMAX: 0.5,
  /** Stiffness (1/s²) and damping (1/s) of a spring. */
  K: 30,
  D: 2.0,
  /** Squared radii of gyration in pitch and roll, and the height of the centre the tyre forces lever on. */
  KP2: 1.2,
  KR2: 0.7,
  HC: 0.7,
  /** Engine and brake (m/s²), the top speed forward and in reverse, rolling drag and the handbrake's. */
  ENGINE: 12,
  VMAX: 23.2,
  VREV: 8,
  BRAKE: 14,
  ROLL: 0.6,
  HB: 6,
  /**
   * The boost (the user, 2026-11-14), Shift with W as on the ship: a rocket at the back pushes
   * BOOST m/s² more along the nose, fading to nothing at VBOOST. It is not the tyres' (the moon's
   * grip already caps the engine), so it pushes with any wheel down.
   */
  BOOST: 10,
  VBOOST: 34,
  /** Grip sideways and in traction, as shares of the load; under the handbrake, the share left sideways and how much faster the nose comes round. */
  MU: 1.1,
  MUL: 1.2,
  HBG: 0.35,
  HBY: 1.5,
  /** Steering toward the driver's look: gain, the speed that halves it, the lock, its rate, and the yaw rate's cap and response. */
  SK: 2.5,
  SV: 10,
  SMAX: 0.55,
  SRATE: 3.5,
  YMAX: 2.4,
  YRESP: 10,
  /** In the air: the pull back to level, its damping, the rates' decay, and the tilt nothing passes. */
  AK: 5,
  AC: 3,
  AD: 0.5,
  TILT: 0.9,
  /**
   * The body against the brushes: circles of radius RB at BODY along the nose, BODY_H tall. A wheel
   * takes for its floor what is at most WHEEL_STEP above its hub with the spring out; the body
   * passes over a brush no more than STEP_H above the wheels' floor, like a player.
   */
  RB: 1.05,
  BODY: [1.15, 0, -1.15],
  BODY_H: 1.5,
  WHEEL_STEP: 0.6,
  /** The share of its speed into another rover a rover bounces back with. */
  BOUNCE: 0.3,
  /**
   * A crash (the user, 2026-11-12): the speed on the level that a step's walls and vehicles take
   * away (m/s) past CRASH costs 1 hp each CRASH_HP more. A landing is the springs': no crash.
   */
  CRASH: 10,
  CRASH_HP: 3,
  /** A player this close to a rover's centre gets in; a rover this fast hurts an enemy, and this fast puts him down. */
  ENTER_R: 3,
  SPLAT_MIN: 6,
  SPLAT_KILL: 12,
  /** The two lasers, one each side: ticks between two salvos, the bolts' reach, and where the beams cross ahead of the driver's look. */
  GUN_COOL: 8,
  GUN_RANGE: 90,
  GUN_AIM: 50,
} as const;

/** The lasers' muzzles: right of the centre, above it, ahead of it. */
export const GUNS = [
  [-1.05, 0.18, 0.6],
  [1.05, 0.18, 0.6],
];

/** The seats, driver then rider: right of the centre, above it (the feet), ahead of it. */
export const SEATS = [
  [-0.45, -0.35, 0.1],
  [0.45, -0.35, 0.1],
];
/** The wheels, front left, front right, rear left, rear right: ahead of the centre and to its right. */
export const AI = [1, 1, -1, -1].map(s => s * ROVER.A);
export const BI = [-1, 1, -1, 1].map(s => s * ROVER.B);
/** From the centre down to the bottom of a wheel on a spring at rest. */
export const DROP = ROVER.L0 + ROVER.WR;
/** Where who gets out stands, from the centre to the side: clear of the body. And the drop he does not get out over. */
export const OUT = ROVER.RB + PLAYER_R + 0.15;
export const LEDGE = 1;
/** The numbers of the state: float32 after every step, and on the wire. */
export const FLOATS = 'x y z vx vy vz yaw pitch roll wy wp wr steer'.split(' ') as Exclude<
  keyof Rover,
  'driver' | 'rider' | 'ship' | 'hp' | 'wreck' | 'nades'
>[];

export type Vec3 = [x: number, y: number, z: number];

export const DT = 1 / TICK_HZ;
export const f32 = Math.fround;
export const { sin, cos, min, max, abs, sqrt } = Math;
export const clamp = (v: number, lo: number, hi: number): number => min(max(v, lo), hi);
