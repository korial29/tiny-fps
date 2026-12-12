// The Tesla gun fighting the hands that hold it while its bolt is out: a wander and a buzz.
import { TREMOR } from './constants';

const TAU = 2 * Math.PI;

/** How hard the gun fights at the hold `grip` (0 to 1) and the heat `heat` (0 to 1); 0 with no bolt out. */
export const strainOf = (zapping: boolean, grip: number, heat: number) =>
  zapping ? 1 + TREMOR.grip * grip + TREMOR.heat * heat : 0;

/**
 * Writes into `out` the gun's tremor at the time `t` (seconds), `k` hard (strainOf()): its offset
 * across and up (metres) and its nose's across and up (tangents). Sines at rates that never line
 * up, so that it never repeats.
 */
export const tremor = (t: number, k: number, out: number[]) => {
  const w = TAU * t;
  const wx = 0.6 * Math.sin(w * 1.7 + 0.3) + 0.4 * Math.sin(w * 2.9 + 1.9);
  const wy = 0.6 * Math.sin(w * 2.1 + 2.2) + 0.4 * Math.sin(w * 1.3 + 0.7);
  const bx = Math.sin(w * 23) * (0.6 + 0.4 * Math.sin(w * 3.1));
  const by = Math.sin(w * 29 + 1) * (0.6 + 0.4 * Math.sin(w * 2.3 + 2));
  out[0] = k * (TREMOR.wander * wx + TREMOR.buzz * bx);
  out[1] = k * (TREMOR.wander * wy + TREMOR.buzz * by);
  out[2] = k * TREMOR.nose * (0.7 * wy - 0.3 * wx);
  out[3] = k * TREMOR.nose * (0.7 * wx + 0.3 * wy);
  return out;
};
