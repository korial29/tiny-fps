import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { MAPS } from '../maps';
import { arena } from './deathmatch.setup';

describe('deathmatch: the bots', () => {
  it.each(Object.keys(MAPS))(
    'arm themselves and put each other down on %s',
    map => {
      const room = arena({ map, bots: 8, scoreLimit: 1000 });
      const c = join(room, 'me');
      let armed = 0;
      for (let k = 0; k < 5400; k++) {
        room.tick();
        armed = Math.max(armed, room.players().filter(p => p.bot && p.state.ammo > 0).length);
      }
      const frags = c.texts.filter(m => m.t === 'frag').length;
      expect(frags).toBeGreaterThan(2);
      expect(armed).toBeGreaterThan(0);
    },
    60_000,
  );
});
