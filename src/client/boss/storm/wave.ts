// The shock wave of the Dictator's RISE: a band of light running out over the floor to the reach of
// the rule's shock (SHOCK_R) behind a low jagged crest, so that it is seen from the floor too.
import { SHOCK_R } from '../../../shared/boss/acts';
import { hash } from '../../../shared/maths/hash';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { WAVE } from './data';
import { POINT, band, circle, point } from './write';

const ROUND = circle(WAVE.sides);

/** The radius of the wave `age` s old: fast, then slower, to SHOCK_R exactly. */
export const reach = (age: number): number =>
  SHOCK_R * (1 - (1 - Math.min(1, Math.max(0, age) / WAVE.out)) ** 2);

/** The crest's height at the segment's end `i`, in its own. */
const tall = (i: number) => 0.35 + 0.65 * hash(i % WAVE.sides, 7, 62);

/** Appends the wave round (x, y, z), `age` s old: nothing once it is over. */
export const drawWave = (out: Out, x: number, y: number, z: number, age: number): void => {
  if (age < 0 || age >= WAVE.life) {
    return;
  }
  const a = room(out, WAVE.sides * 12 * POINT);
  let w = out.length;
  const r = reach(age);
  // It thins as it goes: the band closes on its front, the crest sinks.
  const left = 1 - (age / WAVE.life) ** 2;
  const at = y + WAVE.lift;
  const back = Math.max(0, r - WAVE.band * left);
  w = band(a, w, ROUND, x, at, z, back, r, WAVE.tail, WAVE.front);
  const h = WAVE.crest * left * Math.min(1, r);
  for (let i = 0; i < WAVE.sides; i++) {
    const [ax, az] = [x + ROUND[2 * i] * r, z + ROUND[2 * i + 1] * r];
    const [bx, bz] = [x + ROUND[2 * i + 2] * r, z + ROUND[2 * i + 3] * r];
    const [ha, hb] = [at + h * tall(i), at + h * tall(i + 1)];
    w = point(a, w, ax, at, az, WAVE.front);
    w = point(a, w, bx, at, bz, WAVE.front);
    w = point(a, w, bx, hb, bz, WAVE.top);
    w = point(a, w, ax, at, az, WAVE.front);
    w = point(a, w, bx, hb, bz, WAVE.top);
    w = point(a, w, ax, ha, az, WAVE.top);
  }
  out.length = w;
};
