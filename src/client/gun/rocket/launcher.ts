// The rocket launcher as it is drawn: its fixed part, and the whole of it at rest.
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { body } from './body';
import { collar } from './collar';
import { DRUM_AT, drum } from './drum';
import { rocket } from './rocket';
import { sight } from './sight';
import { REST, rocketAt } from './cycle';

const fixed: number[][] = [];
/** All that does not move. `lod` 0 far, 1 near, 2 close. Made once a level. */
export const launcher = (lod: number): number[] => {
  if (!fixed[lod]) {
    const out: number[] = [];
    collar(out, lod);
    body(out, lod);
    sight(out, lod);
    fixed[lod] = out;
  }
  return fixed[lod];
};

/** Appends the model `m` moved by `d`. */
const moved = (out: number[], m: number[], d: Vec3) => {
  for (let i = 0; i < m.length; i += STRIDE) {
    out.push(m[i] + d[0], m[i + 1] + d[1], m[i + 2] + d[2]);
    for (let k = 3; k < STRIDE; k++) {
      out.push(m[i + k]);
    }
  }
};

const full: number[][] = [];
/** The drum at rest with its six rockets, built about its own axis as drum() is: turned whole when nothing else in it moves. */
export const drumFull = (lod: number): number[] => {
  if (!full[lod]) {
    const out = drum(lod).slice();
    if (lod) {
      REST.reach.forEach((f, i) => {
        const p = rocketAt(i, 0, f!);
        moved(out, rocket(lod), [p[0] - DRUM_AT[0], p[1] - DRUM_AT[1], p[2] - DRUM_AT[2]]);
      });
    }
    full[lod] = out;
  }
  return full[lod];
};

const whole: number[][] = [];
/** The whole gun at rest at `lod`: as a rack shows it. Made once a level. */
export const launcherWhole = (lod: number): number[] => {
  if (!whole[lod]) {
    const out = launcher(lod).slice();
    moved(out, drumFull(lod), DRUM_AT);
    whole[lod] = out;
  }
  return whole[lod];
};
