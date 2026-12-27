// The trophy: the foe hauled up by his skull, his head cut off in the hand that holds it, held up and let
// fall (data/). One move for the katana and for the Hunter's blades but for the right arm.
import { EXEC } from '../../../shared/constants/health';
import { SEEN } from '../data';
import type { Move, Track } from '../types';
import { LEAVES } from './data/beats';
import { CRY, FOE, FOE_CURLS } from './data/foe';
import { killerFrom } from './data/killer';
import { outsideFrom } from './data/outside';
import { BLADES, ELBOW_R, HILT, SWORD } from './data/steel';
import { AFTER, CUES, SETTLE, SPURTS, curlsOf, heldBy } from './data/touch';
import { FOLLOW, TALLER, viewFrom } from './data/view';

/** A Hunter's shoulders are as broad as his forearm is long. */
const BACK = 0.1;
const from = (near: number, elbowR: Track, back = 0) => ({
  name: 'trophy',
  cry: CRY,
  stay: LEAVES,
  trail: SEEN.PRONE,
  view: viewFrom(near),
  follow: FOLLOW,
  taller: TALLER,
  killer: { ...killerFrom(near), elbowR },
  outside: { ...outsideFrom(near, back), elbowR },
  foe: FOE,
  touches: [],
  spurts: SPURTS,
  foeCurls: FOE_CURLS,
  cues: CUES,
  after: AFTER,
});

/** With the katana. */
export const TROPHY: Move = {
  ...from(EXEC.REACH, ELBOW_R.katana),
  with: ['katana'],
  trophy: heldBy(SETTLE.man),
  steel: SWORD,
  hilt: HILT,
  curls: curlsOf(1),
};

/** With the Hunter's blades. */
export const TROPHY_BLADES: Move = {
  ...from(EXEC.FIST, ELBOW_R.claws, BACK),
  with: ['claws'],
  trophy: heldBy(SETTLE.hunter),
  steel: BLADES,
  curls: curlsOf(0.98),
};
