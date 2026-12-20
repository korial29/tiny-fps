import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../src/shared/constants/core';
import { Room } from '../../src/shared/room';
import { join } from '../../test/bot';
import { createTactics } from './tactics';

const setUp = () => {
  const room = new Room({ map: 'highline', bots: 24, maxPlayers: 24, botSkill: 4 });
  join(room, 'hero');
  const t = createTactics(room, 'highline');
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  t.setup(room.players().find(p => !p.bot)!.info.id);
  const sq = t.squads().filter(s => s.team === t.team())[1];
  return { room, t, sq };
};

describe('the squads’ commands', () => {
  it('stops a squad on its way: each holds where he stands, the panel says stop', () => {
    const { room, t, sq } = setUp();
    t.move(sq, [44, 17.2, 120]);
    for (let k = 0; k < 3 * TICK_HZ; k++) {
      room.tick();
    }
    t.stop(sq);
    expect(sq.command).toMatchObject({ kind: 'hold', why: 'stop' });
    for (const id of sq.ids) {
      const p = t.alive(id)!;
      expect(room.orders.get(id)!.to).toEqual([p.x, p.y, p.z]);
    }
  });

  it('takes cover from the threat at a key: the panel says cover, no order goes off the roof', () => {
    const { room, t, sq } = setUp();
    t.cover(sq);
    expect(sq.command).toMatchObject({ kind: 'hold', why: 'cover' });
    for (const id of sq.ids) {
      expect(Math.abs(room.orders.get(id)!.to[1] - t.alive(id)!.y)).toBeLessThan(0.6);
    }
  });

  it('cycles the formation and lays the order again in it', () => {
    const { room, t, sq } = setUp();
    t.move(sq, [26, 26, 228], 0);
    t.formation(sq);
    expect(sq.formation).toBe('line');
    const zs = sq.ids.map(id => room.orders.get(id)!.to[2].toFixed(1));
    expect(new Set(zs).size).toBe(1);
  });
});
