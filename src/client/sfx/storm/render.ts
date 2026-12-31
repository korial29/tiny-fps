// The storm's sounds by their ids, for its chunk to bank (Audio.bank()) at MUSIC_RATE: nothing in them is over its half.
import { SOUND } from '../sounds';
import { rain, roof, sea, wind } from './beds';
import { CRACK, FAR, NEAR } from './data';
import { crack, roll } from './thunder';

export const CRACKS: readonly number[] = [
  SOUND.STORM_CRACK_A,
  SOUND.STORM_CRACK_B,
  SOUND.STORM_CRACK_C,
];
export const ROLLS: readonly number[] = [SOUND.STORM_ROLL_A, SOUND.STORM_ROLL_B];
export const FARS: readonly number[] = [SOUND.STORM_FAR_A, SOUND.STORM_FAR_B, SOUND.STORM_FAR_C];

/** Each sound, and what makes it. */
export const STORM: readonly (readonly [id: number, make: () => Float32Array])[] = [
  [SOUND.STORM_RAIN, rain],
  [SOUND.STORM_ROOF, roof],
  [SOUND.STORM_SEA, sea],
  [SOUND.STORM_WIND, wind],
  ...CRACKS.map((id, k) => [id, () => crack(CRACK.seeds[k])] as const),
  ...ROLLS.map((id, k) => [id, () => roll(NEAR, NEAR.seeds[k])] as const),
  ...FARS.map((id, k) => [id, () => roll(FAR, FAR.seeds[k])] as const),
];
