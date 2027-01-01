// What the Dreadnought keeps from a frame to the next (deed.ts moves it on).
import type { Gaze } from '../../boss/gaze';
import type { DreadPose } from '../pose';
import type { DreadLook } from '../state';
import type { Walk } from './gait';
import type { Moment } from './moment';
import type { Servos } from './servos';
import type { Plate } from './shed';
import type { Bits, Stance } from './stance';

/** The Dreadnought's fight, on its runner (Runner.machine). */
export interface Machine {
  m: Moment;
  /** The scene: ACT, EXECUTION or DEAD. */
  scene: number;
  walk: Walk;
  s: Servos;
  held: Bits;
  /** The way its hull is sent and the way it faces, in the world, radians, not wrapped, and how fast. */
  goal: number;
  hull: [number, number];
  /** Its look last seen, and how fast it turns, radians a second. */
  yaw: number;
  veer: number;
  /** Its line as last told, and the seconds since. */
  line: [number, number];
  /** Its barrels: turned so far, turns a second. */
  spin: [number, number];
  /** Shots of the burst, or missiles, that have gone. */
  shots: number;
  /** What its last scene wanted of it, and what the one before did as it ended: it comes out of an act by its own weight. */
  was: Stance;
  from: Stance;
  /** The hits told (Struck.n). */
  hit?: number;
  /** Its plates torn off, and the seconds since the blow. */
  plates: Plate[];
  torn?: number;
  /** How much of its idling goes on, and of the engine's shake. */
  live: number;
  shake: number;
  /** An act holds a foot of it up. */
  raised: boolean;
  pose: DreadPose;
  look: DreadLook;
  /** Whom it follows as the guards fight (boss/gaze.ts). */
  gaze: Gaze;
}
