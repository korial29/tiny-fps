// The katana's two glory kills done with the marine's sabre (the user, 2026-12-31): the same beats, the same foe, the blade in the
// right hand alone and shorter by a third, and work for the left (data/).
import { SKEWER } from '../skewer/skewer';
import { TROPHY } from '../trophy/trophy';
import type { Move } from '../types';
import * as K from './data/skewer';
import * as T from './data/trophy';

export const SKEWER_SABRE: Move = {
  ...SKEWER,
  with: ['sabre'],
  steel: K.STEEL,
  hilt: K.HILT,
  view: { ...SKEWER.view!, lean: K.LEAN },
  killer: K.KILLER,
  outside: K.OUTSIDE,
  touches: K.TOUCHES,
  curls: K.CURLS,
};

export const TROPHY_SABRE: Move = {
  ...TROPHY,
  with: ['sabre'],
  steel: T.STEEL,
  hilt: T.HILT,
  killer: { ...TROPHY.killer, elbowR: T.ELBOW_R },
  outside: { ...TROPHY.outside, elbowR: T.ELBOW_R },
  curls: T.CURLS,
};
