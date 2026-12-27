// The run-through: the katana in under the ribs and out of the back, held, and the boot off it (data/).
import type { Move } from '../types';
import { CRY, FLY, FOE, FOE_CURLS } from './data/foe';
import { KILLER } from './data/killer';
import { OUTSIDE } from './data/outside';
import { AFTER, CUES, CURLS, HILT, SPURTS, STEEL, TOUCHES } from './data/touch';
import { FOLLOW, TALLER, VIEW } from './data/view';

export const SKEWER: Move = {
  name: 'skewer',
  with: ['katana'],
  steel: STEEL,
  hilt: HILT,
  cry: CRY,
  whole: true,
  fly: FLY,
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
