// The bots in the Dictator's fight through the room (bot/boss/, room/boss.ts), on his palace: red's
// bots fight his guards, not him on his throne, then go for him in the duel; round his
// shell they run between his balls and close in as he gathers. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { ACT, LAIRS, PHASE, WAVES } from '../../boss/data';
import { WHOLE } from '../../boss/stones';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { join, ticks } from '../../../../test/room';
import { MEND } from '../constants';
import { flat } from '../geometry';

const setup = () => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, bots: 11, botSkill: 4 }, PALACE);
  join(room, 'h');
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const boss = () => byId(throne.boss);
  const reds = () => room.players().filter(p => p.bot && p.info.team === 0);
  /** Puts down every guard of this wave, then lets the room see it. */
  const beat = () => {
    throne.guards
      .map(byId)
      .filter(Boolean)
      .forEach(g => room.harm(g, Infinity));
    room.tick();
  };
  return { room, throne, boss, reds, beat };
};

/** Where `p` stands on the floor plane, metres from (x, z). */
const off = (p: Player, [x, , z]: readonly number[]) => flat(p.state.x, p.state.z, x, z);

describe('the bots against the Dictator: the room', () => {
  it('fight his guards and never him on his throne, then go for him in the duel', () => {
    const { room, throne, boss, reds, beat } = setup();
    ticks(room, 600);
    expect(throne.phase).toBe(PHASE.THRONE);
    expect(reds().length).toBe(4);
    for (const r of reds()) {
      expect(r.bot!.view().foe).not.toBe(throne.boss);
    }
    WAVES.forEach(() => beat());
    expect(throne.phase).toBe(PHASE.SABER);
    ticks(room, 600);
    // Each red bot up fights him or makes for its spot round him, health or a rack.
    const up = reds().filter(r => !r.state.down);
    expect(up.length).toBeGreaterThan(0);
    expect(up.some(r => r.bot!.view().foe === throne.boss)).toBe(true);
    // 'gun rack', 'disc rack'… each class goes for its own.
    expect(up.every(r => /^(duel|health|execute)$| rack$/.test(r.bot!.view().why))).toBe(true);
    // He has come off his arena spot to duel.
    expect(off(boss(), LAIRS[PALACE_KEY].arena)).toBeGreaterThan(1);
  });

  it('hurt, his guards fight on: they go for no health pack', () => {
    const { room, throne } = setup();
    const { packs = [] } = PALACE;
    const guards = () => room.players().filter(p => throne.guards.includes(p.info.id));
    const whys = new Set<string>();
    let near = 0;
    for (let k = 0; k < 300; k++) {
      for (const g of guards().filter(p => !p.state.down)) {
        // As low as he goes, whatever hits him.
        g.state.hp = 1;
        near += +packs.some(q => off(g, q) < MEND);
      }
      room.tick();
      guards()
        .filter(g => !g.state.down)
        .forEach(g => whys.add(g.bot!.view().why));
    }
    expect(near).toBeGreaterThan(0);
    expect([...whys]).toEqual(['hunt']);
  });

  it('hold their distance round his shell, close in as he gathers, and break it', () => {
    const { room, throne, reds, beat } = setup();
    WAVES.forEach(() => beat());
    throne.phase = PHASE.SHELL;
    throne.seated = false;
    throne.hp = 1e5;
    throne.resume();
    room.tick();
    const { arena } = LAIRS[PALACE_KEY];
    const far: Record<number, number[]> = { [ACT.ORBS]: [], [ACT.GATHER]: [] };
    for (let k = 0; k < 2400; k++) {
      room.tick();
      // Once they have had the time to come.
      if (k > 600 && (throne.act === ACT.ORBS || throne.t < 150)) {
        reds()
          .filter(r => !r.state.down)
          .forEach(r => far[throne.act].push(off(r, arena)));
      }
    }
    const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
    expect(mean(far[ACT.GATHER])).toBeLessThan(mean(far[ACT.ORBS]));
    expect(throne.hp).toBeLessThan(1e5);
    expect(throne.wire().stones).not.toBe(WHOLE);
  });
});
