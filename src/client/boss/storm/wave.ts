// The shock wave of the Dictator's RISE: a band of light running out over the floor to the reach of
// the rule's shock (SHOCK_R) behind a low jagged crest, so that it is seen from the floor too.
import { SHOCK_R } from '../../../shared/boss/acts';
import { hash } from '../../../shared/maths/hash';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { WAVE } from './data';
import { POINT, band, circle, point } from './write';
import type { Up } from './write';

type Rgb = readonly number[];
/** How a wave looks (WAVE): its seconds out and in all, its band and crest, metres, its colours. */
export interface Look {
  out: number;
  life: number;
  band: number;
  crest: number;
  lift: number;
  tail: Rgb;
  front: Rgb;
  top: Rgb;
}

const ROUND = circle(WAVE.sides);

/** The radius of the wave `age` s old: fast, then slower, to `far` exactly. */
export const reach = (age: number, far: number = SHOCK_R, out: number = WAVE.out): number =>
  far * (1 - (1 - Math.min(1, Math.max(0, age) / out)) ** 2);

/** The crest's height at the segment's end `i`, in its own. */
const tall = (i: number) => 0.35 + 0.65 * hash(i % WAVE.sides, 7, 62);

/** Appends the wave round (x, y, z), `age` s old: nothing once it is over. The Jarl's have their own `look`, their reach `far` and the sand's relief `up`. */
export const drawWave = (
  out: Out,
  x: number,
  y: number,
  z: number,
  age: number,
  look: Look = WAVE,
  far: number = SHOCK_R,
  up?: Up,
): void => {
  if (age < 0 || age >= look.life) {
    return;
  }
  const a = room(out, WAVE.sides * 12 * POINT);
  let w = out.length;
  const r = reach(age, far, look.out);
  // It thins as it goes: the band closes on its front, the crest sinks.
  const left = 1 - (age / look.life) ** 2;
  const at = y + look.lift;
  const back = Math.max(0, r - look.band * left);
  w = band(a, w, ROUND, x, at, z, back, r, look.tail, look.front, 1, up);
  const h = look.crest * left * Math.min(1, r);
  for (let i = 0; i < WAVE.sides; i++) {
    const [ax, az] = [x + ROUND[2 * i] * r, z + ROUND[2 * i + 1] * r];
    const [bx, bz] = [x + ROUND[2 * i + 2] * r, z + ROUND[2 * i + 3] * r];
    const [fa, fb] = up ? [at + up(i, r), at + up(i + 1, r)] : [at, at];
    const [ha, hb] = [fa + h * tall(i), fb + h * tall(i + 1)];
    w = point(a, w, ax, fa, az, look.front);
    w = point(a, w, bx, fb, bz, look.front);
    w = point(a, w, bx, hb, bz, look.top);
    w = point(a, w, ax, fa, az, look.front);
    w = point(a, w, bx, hb, bz, look.top);
    w = point(a, w, ax, ha, az, look.top);
  }
  out.length = w;
};
