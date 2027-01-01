// What the Jarl's armour is fitted over: his trunk with the breast and the back filled out (data/wear.ts HULL).

import { body, trunk } from './body';
import { HULL, PACK } from './data/wear';
import { mass } from './field';
import type { Field } from './field';

const plates = mass(HULL);
const pack = mass([{ at: PACK.at, size: [0.24, 0.19, 0.1], k: 0 }]);

/** His trunk's side of it, without his arms. */
export const hull: Field = (px, y, z) => {
  const x = Math.abs(px);
  return Math.min(trunk(x, y, z), plates(x, y, z));
};
/** All that his dreadlocks lie on. */
export const clad: Field = (px, y, z) => {
  const x = Math.abs(px);
  return Math.min(body(x, y, z), plates(x, y, z), pack(x, y, z));
};
