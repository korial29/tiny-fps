// The halberd's sounds rendered into samples (data.ts), for the caves' chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { forge } from '../katana/forge';
import type { Blow } from '../katana/forge';
import { SOUND } from '../sounds';
import {
  BLOCK_A,
  BLOCK_B,
  BUTT,
  FALL,
  HIT,
  PARRIED,
  SWING,
  THRUST,
  WIND_SWING,
  WIND_THRUST,
} from './data';

const BLOWS: Record<number, Blow> = {
  [SOUND.HALBERD_WIND_THRUST_A]: WIND_THRUST,
  [SOUND.HALBERD_WIND_THRUST_B]: WIND_THRUST,
  [SOUND.HALBERD_WIND_SWING_A]: WIND_SWING,
  [SOUND.HALBERD_WIND_SWING_B]: WIND_SWING,
  [SOUND.HALBERD_THRUST_A]: THRUST,
  [SOUND.HALBERD_THRUST_B]: THRUST,
  [SOUND.HALBERD_SWING_A]: SWING,
  [SOUND.HALBERD_SWING_B]: SWING,
  [SOUND.HALBERD_HIT_A]: HIT,
  [SOUND.HALBERD_HIT_B]: HIT,
  [SOUND.HALBERD_BLOCK_A]: BLOCK_A,
  [SOUND.HALBERD_BLOCK_B]: BLOCK_B,
  [SOUND.HALBERD_PARRIED]: PARRIED,
  [SOUND.HALBERD_BUTT]: BUTT,
  [SOUND.HALBERD_FALL]: FALL,
};

export const HALBERD_SOUNDS = Object.keys(BLOWS).map(Number);
/** The sound `id`: its noise and its strays its own, so that two takes differ. */
export const halberdSamples = (id: number): Float32Array => forge(BLOWS[id], id * 9);
