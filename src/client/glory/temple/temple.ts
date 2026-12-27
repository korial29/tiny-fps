// The temple stab: the Hunter's blades in at one temple and out at the other, held, wrenched out (data/).
import { SEEN } from '../data';
import type { Move } from '../types';
import { WHIP } from './data/beats';
import { CRY, FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, SPURTS, STEEL, TOUCHES } from './data/touch';
import { FOLLOW, TALLER, VIEW } from './data/view';

export const TEMPLE: Move = {
  name: 'temple',
  with: ['claws'],
  steel: STEEL,
  cry: CRY,
  snapped: WHIP,
  trail: SEEN.PRONE,
  view: VIEW,
  follow: FOLLOW,
  taller: TALLER,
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
