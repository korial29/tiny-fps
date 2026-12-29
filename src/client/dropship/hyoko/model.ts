// The Hyoko's ship, from its makers: what the tactics and the caves draw of it (../fleet.ts).
import type { Vec3 } from '../../mesh';
import { lit, paired } from '../../caves/ship/kit';
import { back } from './back';
import { BELLY, LIGHTS } from './data';
import { fleetOf } from '../fleet';
import type { Kind } from '../fleet';
import { hull } from './hull';
import { housings, legsOf } from './leg';
import { blades, pods } from './pods';
import { ramp } from './ramp';
import { box } from '../solid';
import { stern } from './stern';
import { wings } from './wings';

const body = (out: number[], lod: number, paint: number[], open = false) => {
  const from = out.length;
  hull(out, lod, paint);
  stern(out, lod, paint, open);
  back(out, lod, paint);
  wings(out, lod, paint);
  housings(out, lod);
  if (lod) {
    lit(out, from, shade);
  }
};

/** Its underside in its own shadow. */
const shade = ([, y]: Vec3) => {
  const [a, b] = BELLY.y;
  const k = BELLY.k + (1 - BELLY.k) * Math.min(1, Math.max(0, (y - a) / (b - a)));
  return [k, k, k];
};

const lights = (out: number[], rgb: number[], lod: number) =>
  paired(out, o => {
    for (const c of lod ? LIGHTS : LIGHTS.slice(0, 1)) {
      const h: Vec3 = lod ? [0.04, 0.035, 0.09] : [0.1, 0.09, 0.14];
      box(o, [...c], h, rgb, { l: -2, foot: 1, but: lod > 2 ? [] : [0, 1] });
    }
  });

/** The Hyoko's ship. */
export const HYOKO: Kind = { body, pods, ramp, legs: legsOf, blades, lights };
export const { shipOf, shipWarmups } = fleetOf(HYOKO);
