// The Krigare's ship, from its makers: what the tactics and the caves draw of it (../fleet.ts).
import type { Vec3 } from '../../mesh';
import { lit, paired } from '../../caves/ship/kit';
import { arms } from './arms';
import { back } from './back';
import { GRIME, LIGHTS, REACTOR, STACKS } from './data';
import { fleetOf } from '../fleet';
import type { Kind } from '../fleet';
import { hull } from './hull';
import { housings, legsOf } from './leg';
import { blades, pods } from './pods';
import { ramp } from './ramp';
import { box } from '../solid';
import { stern } from './stern';

const body = (out: number[], lod: number, paint: number[], open = false) => {
  const from = out.length;
  hull(out, lod, paint);
  stern(out, lod, paint, open);
  back(out, lod, paint);
  arms(out, lod, paint);
  housings(out, lod);
  if (lod) {
    lit(out, from, light);
  }
};

/** Its belly dark, soot round the stacks' feet, the cage lit by what burns in it. */
const light = ([x, y, z]: Vec3) => {
  const { belly, soot, glow } = GRIME;
  const low = Math.min(1, Math.max(0, (y - belly.y[0]) / (belly.y[1] - belly.y[0])));
  const u = Math.abs(x) - STACKS.foot[0];
  const near = STACKS.z.reduce(
    (s, d) => Math.max(s, Math.exp(-((u * u + (z - d - 0.2) ** 2) / soot.r ** 2))),
    0,
  );
  const k = (belly.k + (1 - belly.k) * low) * (1 - soot.k * near * +(y > 2.9 && y < 3.6));
  // Over the drum's flanks, inside the cage's length.
  const { z: long, y: h } = REACTOR;
  const in_ = z > long[0] && z < long[1] && Math.abs(x) < 0.8;
  const warm = in_ ? Math.exp(-(((y - h) / 0.3) ** 2)) : 0;
  return glow.map(g => k + g * warm);
};

const lights = (out: number[], rgb: number[], lod: number) =>
  paired(out, o => {
    for (const c of lod ? LIGHTS : LIGHTS.slice(0, 1)) {
      const h: Vec3 = lod ? [0.05, 0.05, 0.05] : [0.12, 0.09, 0.12];
      box(o, [...c], h, rgb, { l: -2, foot: 1, but: lod > 2 ? [] : [0, 1] });
    }
  });

/** The Krigare's ship. */
export const KRIGARE: Kind = { body, pods, ramp, legs: legsOf, blades, lights };
export const { shipOf, shipWarmups } = fleetOf(KRIGARE);
