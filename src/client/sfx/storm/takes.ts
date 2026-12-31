// The takes of what falls round the first barge, apart from what renders them: who plays them (assault/shells/) needs no more.
import { SOUND } from '../sounds';

/** A shell in the water beside the hull, and the hull knocked. */
export const BURSTS: readonly number[] = [
  SOUND.STORM_BURST_A,
  SOUND.STORM_BURST_B,
  SOUND.STORM_BURST_C,
];
export const KNOCKS: readonly number[] = [SOUND.STORM_KNOCK_A, SOUND.STORM_KNOCK_B];
