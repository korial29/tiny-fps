// The conquest's cap on fighters (data.ts FIELD) in the room: bots, escorts, a raid's waves and the
// Dictator's guards included, no match ever holds more than it.
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import type { GameMode } from '../../shared/mode';
import { Room } from '../../shared/room';
import { peer, ticks } from '../../../test/room';
import { BOTS, FIELD } from './data';

const MODES: readonly GameMode[] = [
  'ctf',
  'deathmatch',
  'survival',
  'zone',
  'assassination',
  'escort',
  'assault',
  'boss',
];

/** The landing and the Dictator's fight are built on their own map. */
const mapFor = (mode: GameMode) =>
  mode == 'assault' ? 'landfall' : mode == 'boss' ? 'palace' : 'highline';

describe('conquest field', () => {
  for (const mode of MODES) {
    it(`never holds more than ${FIELD} fighters in ${mode}`, () => {
      const map = mapFor(mode);
      const room = new Room(
        {
          map,
          mode,
          bots: BOTS[mode],
          maxPlayers: FIELD,
          ranked: true,
          ...(mode == 'survival' ? { waves: 3 } : {}),
        },
        // The boss room loads the palace by its own rules.
        mode == 'assault' || mode == 'boss' ? undefined : MAPS[map],
      );
      const human = peer();
      room.connect(human);
      room.receive(human, JSON.stringify({ t: 'join', name: 'me', rank: 9 }));
      let most = 0;
      for (let k = 0; k < 1500; k++) {
        ticks(room, 1);
        most = Math.max(most, room.players().length);
      }
      expect(most).toBeGreaterThan(1);
      expect(most).toBeLessThanOrEqual(FIELD);
    });
  }
});
