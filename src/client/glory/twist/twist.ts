// The neck twist: seized, wrenched round, the head snapped back to front (data/).
import type { Move } from '../types';
import { BREAK } from './data/beats';
import { FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, SPURTS, TOUCHES } from './data/touch';
import { FOLLOW, VIEW } from './data/view';

export const TWIST: Move = {
  name: 'twist',
  snapped: BREAK,
  // On his front, half over: the tail comes round the other way than after the kick.
  trail: [-0.6, -2, 0, 0, 0.8, 0, 0.25, 0, 0],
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
