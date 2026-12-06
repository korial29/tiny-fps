// The engine's bell on the tail's stern (hull.ts tail()), from its profile in data.ts.
import { dress, smooth } from '../mesh';
import { BELL_PROFILE, BELL_RGB, BELL_SIDES } from './data';

/** An engine bell, its throat at the origin, 1.8 m long and 1.7 m at the lip, dark inside. */
export const BELL = dress(smooth(BELL_PROFILE, BELL_SIDES), BELL_RGB);
