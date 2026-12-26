// The kick: a boot in the belly, a beat over him, a hook through the head (data/).
import type { Move } from '../types';
import { FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, SPURTS, TOUCHES } from './data/touch';
import { VIEW } from './data/view';

export const KICK: Move = {
  name: 'kick',
  view: VIEW,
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
