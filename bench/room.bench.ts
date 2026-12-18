// The authoritative host's tick (Room.tick()): physics, bots, weapons and the snapshot, 60 times a
// second for every room on the server or in the host tab (docs/PERFORMANCE.md, "The game server").
import { describe, test } from 'vitest';
import { TIMEOUT, match } from './match';

/** Ticks a measured call runs: a sixth of a second of play. */
const TICKS = 10;

const rooms = {
  'highline ctf': { map: 'highline' },
  'tranquility ctf': { map: 'tranquility' },
  'landfall ctf': { map: 'landfall' },
  'seraphfall ctf': { map: 'seraphfall' },
  'highline deathmatch': { map: 'highline', mode: 'deathmatch' },
  'tranquility survival': { map: 'tranquility', mode: 'survival' },
} as const;

describe('Room.tick', () => {
  for (const [name, rules] of Object.entries(rooms)) {
    test(`${name}, 8 bots`, { timeout: TIMEOUT }, async ({ bench }) => {
      const { room } = match(rules);
      await bench(`${name}, ${TICKS} ticks`, () => {
        for (let i = 0; i < TICKS; i++) {
          room.tick();
        }
      }).run();
    });
  }
});
