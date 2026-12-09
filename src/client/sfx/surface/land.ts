// A landing as it sounds: by the height fallen, not the speed, so the moon's slow falls sound as
// high as they were. No DOM; unit-tested with a fake Audio.
import { clamp } from '../../../shared/maths/clamp';
import { db } from '../audio';
import type { Audio } from '../audio';
import type { Vec3 } from '../../mesh';
import { SOUND } from '../sounds';
import { LANDING } from './data';

/** The height (m) a body falls to reach `speed` (m/s) from rest under gravity `g` (m/s²). */
export const dropOf = (speed: number, g: number): number => (speed * speed) / (2 * g);

/** The linear gain of a landing from `h` m: LOUD_MIN to 1 at FULL. */
export const loudness = (h: number): number =>
  clamp((Math.max(h, 0) / LANDING.FULL) ** LANDING.CURVE, LANDING.LOUD_MIN);

/** 0 at or under `span[0]`, 1 at or over `span[1]`, linear between. */
const fade = (h: number, span: readonly [number, number]) =>
  clamp((h - span[0]) / (span[1] - span[0]));

/**
 * Plays a landing from `h` m at `at` (centred if absent): the surface's footstep `step` under it,
 * lower, then LAND faded in over LANDING.THUD and LAND_HEAVY over LANDING.HEAVY, all louder and
 * lower the higher the fall.
 */
export const landing = (a: Audio, step: number, h: number, at?: Vec3) => {
  const loud = loudness(h);
  const rate = LANDING.RATE - LANDING.DEEPER * clamp(h / LANDING.LOW);
  const [soft, hard] = LANDING.STEP_DB;
  a.play(step, at, soft + (hard - soft) * loud, rate * LANDING.STEP_RATE);
  const thud = fade(h, LANDING.THUD);
  if (thud > 0) {
    a.play(SOUND.LAND, at, db(loud * thud), rate);
  }
  const heavy = fade(h, LANDING.HEAVY);
  if (heavy > 0) {
    a.play(SOUND.LAND_HEAVY, at, db(loud * heavy), rate);
  }
};
