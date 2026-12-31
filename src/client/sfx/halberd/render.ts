// The halberd's sounds rendered into samples (data.ts), for the guards' chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { forge } from '../katana/forge';
import type { Blow } from '../katana/forge';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { seam } from '../voices';
import { current } from './current';
import type { Current } from './current';
import {
  BLOCK_A,
  BLOCK_B,
  BUTT,
  CROSSES,
  FALL,
  HIT,
  HUM,
  IDLE,
  OFF,
  PARRIED,
  PEAK,
  SWING,
  THRUST,
  WIND_SWING,
  WIND_THRUST,
} from './data';

const ARCS: Record<number, Current> = {
  [SOUND.HALBERD_WIND_THRUST_A]: WIND_THRUST,
  [SOUND.HALBERD_WIND_THRUST_B]: WIND_THRUST,
  [SOUND.HALBERD_WIND_SWING_A]: WIND_SWING,
  [SOUND.HALBERD_WIND_SWING_B]: WIND_SWING,
  [SOUND.HALBERD_THRUST_A]: THRUST,
  [SOUND.HALBERD_THRUST_B]: THRUST,
  [SOUND.HALBERD_HIT_A]: HIT,
  [SOUND.HALBERD_HIT_B]: HIT,
  [SOUND.HALBERD_BLOCK_A]: BLOCK_A,
  [SOUND.HALBERD_BLOCK_B]: BLOCK_B,
  [SOUND.HALBERD_PARRIED]: PARRIED,
  [SOUND.HALBERD_OFF]: OFF,
};
const STEEL: Record<number, Blow> = {
  [SOUND.HALBERD_BUTT]: BUTT,
  [SOUND.HALBERD_FALL]: FALL,
};

/** The swing's half on the side it comes from, or on the one it goes to: the same sweep, handed over as it crosses. */
const half = (to: boolean): Float32Array =>
  current(SWING, SOUND.HALBERD_SWING_A * 9, PEAK).map((x, i) => {
    const u = Math.min(1, Math.max(0, (i / RATE - CROSSES[0]) / (CROSSES[1] - CROSSES[0])));
    // As strong all the way over.
    return x * (to ? Math.sin((Math.PI / 2) * u) : Math.cos((Math.PI / 2) * u));
  });

const MADE: Record<number, () => Float32Array> = {
  [SOUND.HALBERD_SWING_A]: () => half(false),
  [SOUND.HALBERD_SWING_B]: () => half(true),
  [SOUND.HALBERD_HUM]: () =>
    seam(current(HUM, SOUND.HALBERD_HUM * 9, IDLE.peak), Math.round(IDLE.seam * RATE)),
};

export const HALBERD_SOUNDS = [ARCS, STEEL, MADE].flatMap(o => Object.keys(o).map(Number));
/** The sound `id`: its noise and its strays its own, so that two takes differ. */
export const halberdSamples = (id: number): Float32Array =>
  MADE[id]?.() ?? (ARCS[id] ? current(ARCS[id], id * 9, PEAK) : forge(STEEL[id], id * 9));
