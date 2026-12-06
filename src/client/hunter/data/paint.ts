// The Hunter's paint as numbers (paint.ts lays it).
import { alloy } from '../model/constants';

/** The paint's shade on a vertex whose colour's three parts make `sum`: whole on the plates' alloy, darker on their bevels and seams. */
export const SHADE = 1 / (alloy[0] + alloy[1] + alloy[2]);
