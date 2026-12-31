// One of the Dictator's guards: what the roster says of him and his kit, wherever he is met, in the caves (room/caves/) or in
// the Dictator's palace (room/boss.ts). His numbers are caves/data.ts GUARD's. No DOM, no Node API.
import { GUARD } from '../caves/data';
import type { Kit } from '../kit';
import type { ClassKey } from '../rank';
import { KIND } from '../survival/crawler/data';
import type { PlayerInfo } from '../types';

/** The roster's word on him, his name and his colour left to the room. */
export const GUARD_INFO: Pick<PlayerInfo, 'role' | 'kind'> = { role: GUARD.role, kind: KIND.GUARD };

/** His kit over his class's, `kit`, met by the class `his`: the halberd is all he has, no weapon of his rank's, none off a rack. */
export const guardKit = (kit: Kit, his: ClassKey): Kit => ({
  ...kit,
  hp: GUARD.hp[his],
  rank: undefined,
  katana: true,
  halberd: true,
  racks: false,
});
