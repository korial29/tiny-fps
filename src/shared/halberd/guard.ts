// One of the Dictator's guards: what the roster says of him and his kit, wherever he is met, in the caves (room/caves/) or in
// the Dictator's palace (room/boss.ts). His health is each place's own: caves/data.ts GUARD.hp, boss/data.ts GUARD_HP. No DOM, no Node API.
import { GUARD } from '../caves/data';
import type { Kit } from '../kit';
import { KIND } from '../survival/crawler/data';
import type { PlayerInfo } from '../types';

/** The roster's word on him, his name and his colour left to the room. */
export const GUARD_INFO: Pick<PlayerInfo, 'role' | 'kind'> = { role: GUARD.role, kind: KIND.GUARD };

/** His kit over his class's, `kit`, with `hp` of health: the halberd is all he has, no weapon of his rank's, none off a rack. */
export const guardKit = (kit: Kit, hp: number): Kit => ({
  ...kit,
  hp,
  rank: undefined,
  katana: true,
  halberd: true,
  // Not his class's sabre, nor its shield.
  sabre: false,
  parry: 0,
  racks: false,
});
