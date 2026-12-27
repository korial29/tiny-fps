// The crush: the head taken between both hands, squeezed as he screams and claws at them, burst (data/).
import type { Move } from '../types';
import { CLASP } from './data/beats';
import { CRY, FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, ROUND, SPURTS, TOUCHES } from './data/touch';
import { FOLLOW, VIEW } from './data/view';

export const CRUSH: Move = {
  name: 'crush',
  cry: CRY,
  // As he is seized, his mouth opening on the scream.
  spits: CLASP + 3,
  // On his back, rolled to his left: the tail goes down on the other side than after the kick.
  trail: [0, -2, 0, 0, 0.8, 0, 0.25, 0, 0],
  round: ROUND,
  view: VIEW,
  follow: FOLLOW,
  killer: KILLER,
  outside: OUTSIDE,
  foe: FOE,
  touches: TOUCHES,
  spurts: SPURTS,
  curls: CURLS,
  foeCurls: FOE_CURLS,
  cues: CUES,
  after: AFTER,
};
