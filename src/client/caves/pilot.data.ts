// When the pilot presses him at the ramp (pilot.ts; the user, 2026-12-30), on the landing's own times.
import { LANDS } from './ship/arrival.data';

export const PRESS = {
  /** The first line, as the ramp starts down: seconds since the ship was on its way. */
  from: LANDS.ramp,
  /** From the start of one line to the next one's, seconds; none after the last. */
  apart: 6.5,
  /** Its level over a taunt's on the radio, dB: 10 dB over the idling rotors past 300 Hz as it is, so they are not lowered. */
  db: 0,
} as const;
