// All that is the chief's own in how a guard is drawn (guards/led.ts), in the guards' chunk.
import { chargeAt, lightAt } from '../specials/blade';
import { seeHim } from '../specials/him';
import { layOn, ownOn } from '../specials/moves';
import { face, own as bare, spotsOf, stepsOf } from './face';
import { hair, hairOf } from './hair';

export const part = {
  ...{ bare, face, hair, hairOf, spotsOf, stepsOf },
  ...{ chargeAt, layOn, lightAt, ownOn, seeHim },
};
export type ChiefPart = typeof part;
