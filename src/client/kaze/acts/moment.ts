// What Kazehime's acts are posed from (scenes.ts).
import type { Bite } from '../../boss/bite/bite';
import type { Clock } from '../../boss/clock';
import type { Stance } from './stance';

/** The throw she makes: its kind (GALE), seconds since it was told, how many before it. */
export interface Cast {
  kind: number;
  t: number;
  n: number;
}
/** A moment of an act. */
export interface Moment extends Clock {
  /** Her own clock: what her small motions run on. */
  T: number;
  /** The act before it (ACT, or EXECUTION). */
  after: number;
  /** EYE OF THE CYCLONE. */
  eye: boolean;
  /** A shrine stands: she hangs over the altar, a spirit. */
  sealed: boolean;
  /** She lies or kneels: seconds since she met the floor (0: still falling). */
  down: number;
  /** How she holds herself between two attacks, now. */
  stand: Stance;
  /** The way the gust blows, off her look, degrees to her left. */
  toward: number;
  /** The execution's ticks. */
  e: number;
  /** A xeno's teeth in her, on her knees (boss/bite/). */
  bite: Bite;
  /** Whom she follows as the guards fight: the head's, the neck's, the trunk's turn to them, radians to the left and up (boss/gaze.ts). */
  look: readonly (readonly [left: number, up: number])[];
}
/** What an act makes of her: how she holds herself, how fast she gets there (1: her own pace), her circle. */
export interface Posture {
  b: Stance;
  brisk?: number;
  /** How much of her drifting and of her dance's small motions goes on, 0 to 1. */
  live?: number;
  ring?: Ring;
}
/** Her circle: how fast it turns (degrees a second), how far it leans back, how far behind her and over its place it is (metres); fallen flat, 0 to 1. */
export interface Ring {
  turns?: number;
  tips?: number;
  back?: number;
  up?: number;
  flat?: number;
  /** Turned to be seen from before her: laid level (degrees its top comes ahead), edge on (degrees round); how fast it goes there. */
  lies?: number;
  edge?: number;
  brisk?: number;
}
export type Scene = (m: Moment) => Posture;

/** The scenes beside the acts' (ACT): executed, dead. */
export const [EXECUTION, DEAD] = [-1, -2];
