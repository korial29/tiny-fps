// The equipment of the trenches' five round zones as it is drawn: the large pieces, over the boxes of
// shared/beachhead/gear.ts (solid.test.ts), then what stops nobody: the net, the awning, cables, tools.
import { aid, awning, drip } from './aid';
import { gun, net } from './gun';
import { pits } from './pit';
import { mast, dish } from './mast';
import { cables, radio } from './radio';
import { tools } from './tools';
import type { Steps } from '../../../render/detail/steps';

/** What stops a body. */
export const solids = (o: Steps) => {
  pits(o);
  radio(o);
  mast(o);
  dish(o);
  gun(o);
  aid(o);
};
/** What is over a man's head, underfoot or flat against a wall. */
export const loose = (o: Steps) => {
  net(o);
  awning(o);
  drip(o);
  cables(o);
  tools(o);
};
