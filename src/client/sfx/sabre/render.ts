// The sabre's and its shield's sounds rendered into samples (data.ts), for index.ts to bank. No DOM, no Web Audio.
import { current } from '../halberd/current';
import type { Current } from '../halberd/current';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { seam } from '../voices';
import {
  AWAY,
  BACK,
  BLOCK_A,
  BLOCK_B,
  FLESH,
  FOLD,
  HUM,
  IDLE,
  OPEN,
  OUT,
  PARRY,
  PEAK,
  RETURN,
  SEED_FROM,
  SLASH,
  STOP,
  THRUST,
  WALL,
} from './data';

const LIGHT: Record<number, Current> = {
  [SOUND.SABRE_OUT]: OUT,
  [SOUND.SABRE_AWAY]: AWAY,
  [SOUND.SABRE_SLASH_A]: SLASH,
  [SOUND.SABRE_SLASH_B]: SLASH,
  [SOUND.SABRE_RETURN_A]: RETURN,
  [SOUND.SABRE_RETURN_B]: RETURN,
  [SOUND.SABRE_THRUST_A]: THRUST,
  [SOUND.SABRE_THRUST_B]: THRUST,
  [SOUND.SABRE_FLESH_A]: FLESH,
  [SOUND.SABRE_FLESH_B]: FLESH,
  [SOUND.SABRE_WALL_A]: WALL,
  [SOUND.SABRE_WALL_B]: WALL,
  [SOUND.SABRE_SHIELD_OPEN]: OPEN,
  [SOUND.SABRE_SHIELD_FOLD]: FOLD,
  [SOUND.SABRE_BLOCK_A]: BLOCK_A,
  [SOUND.SABRE_BLOCK_B]: BLOCK_B,
  [SOUND.SABRE_PARRY]: PARRY,
  [SOUND.SABRE_STOP_A]: STOP,
  [SOUND.SABRE_STOP_B]: STOP,
  [SOUND.SABRE_BACK_A]: BACK,
  [SOUND.SABRE_BACK_B]: BACK,
};

export const SABRE_SOUNDS: readonly number[] = [...Object.keys(LIGHT).map(Number), SOUND.SABRE_HUM];
/** The sound `id`: its noise and its strays its own, so that two takes differ. */
export const sabreSamples = (id: number): Float32Array => {
  const seed = (SEED_FROM + id - SOUND.SABRE_OUT) * 9;
  return id === SOUND.SABRE_HUM
    ? seam(current(HUM, seed, IDLE.peak), Math.round(IDLE.seam * RATE))
    : current(LIGHT[id], seed, PEAK);
};
