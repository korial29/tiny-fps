// The plasma pistol with its battery low (the user, 2026-12-06): its light lines and its emitter
// in the counter's red, as the counter turns red. Built once beside the blue gun, so a frame only
// picks one of the two.
import { STRIDE } from '../../mesh';
import { LOW_RED, LOW_SHOTS } from '../display';
import { gun } from '../sidearm';

const lows: number[][] = [];

/** gun(lod) with every glowing vertex (layer -2) in LOW_RED, as bright as it was. Built once. */
export const lowGun = (lod: number): number[] =>
  (lows[lod] ??= ((v: number[]) => {
    for (let i = 0; i < v.length; i += STRIDE) {
      if (v[i + 8] == -2) {
        const k = Math.max(v[i + 6], v[i + 7], v[i + 9]);
        [v[i + 6], v[i + 7], v[i + 9]] = [LOW_RED[0] * k, LOW_RED[1] * k, LOW_RED[2] * k];
      }
    }
    return v;
  })(gun(lod).slice()));

/** Whether a battery holding `shots` shows low: the counter's red threshold (readout()). */
export const low = (shots: number | undefined) =>
  shots !== undefined && Math.floor(shots) <= LOW_SHOTS;
