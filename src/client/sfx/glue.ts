// The weight of a blow without a harmonic: the halberd's sounds (halberd/current.ts) and the rockfall's (caves/rockfall/). No DOM, no Web Audio.
import { RATE } from './synth';

/** Seconds the glue takes to come and to go, slower than a period of the lowest body; and the level under which it lifts no more. */
const [COMES, GOES, FLOOR] = [0.012, 0.09, 0.12];
/** `s`, its peaks at 1, its quieter parts brought up by `glue`: the gain rides its envelope, never its wave. */
export const glued = (s: Float32Array, glue: number): Float32Array => {
  const e = new Float32Array(s.length);
  const [up, down] = [Math.exp(-1 / (COMES * RATE)), Math.exp(-1 / (GOES * RATE))];
  let k = FLOOR;
  for (let i = 0; i < s.length; i++) {
    e[i] = k = Math.max(FLOOR, Math.abs(s[i]), k * down);
  }
  for (let i = s.length - 1; i >= 0; i--) {
    e[i] = k = Math.max(e[i], k * up);
  }
  return s.map((x, i) => x * e[i] ** -glue);
};
