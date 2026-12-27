// The stomp: seized, his legs swept from under him, a boot on his head on the floor (data/).
import type { Move } from '../types';
import { FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, SPURTS, TOUCHES } from './data/touch';
import { FOLLOW, VIEW } from './data/view';

export const STOMP: Move = {
  name: 'stomp',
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
