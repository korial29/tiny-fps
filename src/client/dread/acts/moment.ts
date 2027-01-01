// What the Dreadnought's acts are posed from (scenes.ts).
import type { Bite } from '../../boss/bite/bite';
import type { Clock } from '../../boss/clock';
import type { Feet } from './gait';
import type { Stance } from './stance';

/** A moment of an act. */
export interface Moment extends Clock {
  /** Its own clock: what its small motions run on. */
  T: number;
  /** The act before it (ACT, or EXECUTION). */
  after: number;
  /** CORE. */
  core: boolean;
  /** How it stands between two attacks. */
  stand: Stance;
  /** Attacks since it vented. */
  heat: number;
  /** Two beams; the way its line turns: 1 to its left. */
  twin: boolean;
  way: number;
  /** The way of its line, radians, run on between two snapshots, and its look. */
  line: number;
  yaw: number;
  /** The execution's ticks. */
  e: number;
  /** A xeno's teeth in it, on its knees (boss/bite/). */
  bite: Bite;
  /** Whom it follows as the guards fight: the head's, the neck's, the trunk's turn to them, radians to the left and up (boss/gaze.ts). */
  look: readonly (readonly [left: number, up: number])[];
  /** RISE out of an execution. */
  felled: boolean;
}
/** What an act makes of it: how it stands, its feet, the way its hull faces in the world when not its look's. */
export interface Posture {
  b: Stance;
  feet?: Feet;
  /** The way its hull is turned, radians. */
  hull?: number;
  /** Its barrels fire: 0 to 1. */
  spin?: number;
  /** The engine's shake, times its own. */
  shake?: number;
}
export type Scene = (m: Moment) => Posture;

/** The scenes beside the acts' (ACT): executed, dead. */
export const [EXECUTION, DEAD] = [-1, -2];
