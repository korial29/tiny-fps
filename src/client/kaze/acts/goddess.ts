// What Kazehime keeps from a frame to the next in her fight (deed.ts moves it on).
import type { Gaze } from '../../boss/gaze';
import type { Springs } from '../../boss/channels';
import type { Vec3 } from '../../mesh';
import type { KazePose } from '../pose';
import type { KazeLook } from '../state';
import type { Cloth } from './drape';
import type { Cast, Moment } from './moment';
import type { Degrees } from './posed';
import type { Hoop, Hung } from './ring';

/** Her fight, on her runner (Runner.goddess). */
export interface Goddess {
  m: Moment;
  /** The scene: ACT, EXECUTION or DEAD. */
  scene: number;
  s: Springs;
  /** What she throws, and which it is on the wire. */
  cast?: Cast;
  thrown?: string;
  /** Her place a frame ago; her speed, side by side with its own; her look, not wrapped. */
  at: Vec3;
  v: number[];
  yaw: number;
  /** The floor under her, once she has met it. */
  floor: number;
  /** Seconds since she met it, in the acts that put her down (0: not yet). */
  down: number;
  wind: number[];
  hoop: Hoop;
  hung: Hung;
  cloth: Cloth;
  /** How much of her small motions goes on. */
  live: number;
  /** Her health as last told, the hits seen, seconds since the last. */
  hp?: number;
  hits: number;
  since: number;
  /** Her change has burst. */
  torn: boolean;
  pose: KazePose;
  /** Each joint's degrees, for the report. */
  deg: Degrees;
  look: KazeLook;
  /** Whom she follows as her guards fight (boss/gaze.ts). */
  gaze: Gaze;
}
