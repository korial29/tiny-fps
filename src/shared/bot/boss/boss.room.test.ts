// The bots in the Dictator's fight through the room (bot/boss/, room/boss.ts), on his palace: red's
// bots fight his guards, not him on his throne, then go for him in the duel; in his bunker he
// fires rocket volleys at a red in sight and, thrown off his seat, walks back to it. PALACE passed
// explicitly.
import { describe, expect, it } from 'vitest';
import { LAIRS, PHASE, WAVES } from '../../boss/data';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { join, ticks } from '../../../../test/room';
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
      .forEach(g => room.harm(g, 100));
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

  it('in his bunker fires rocket volleys at a red in sight, and walks back to his seat off it', () => {
    const { room, throne, boss, beat } = setup();
    WAVES.forEach(() => beat());
    throne.phase = PHASE.BUNKER;
    throne.seated = false;
    throne.resume();
    // A bar that outlasts the reds, no posture lost: on his knee he walks nowhere.
    [throne.hp, throne.steady] = [1e5, 1e5];
    room.tick();
    const seat = LAIRS[PALACE_KEY].bunker;
    const shots = boss().state.shots;
    ticks(room, 600);
    expect((boss().state.shots - shots) & 255).toBeGreaterThan(1);
    // Thrown 3 m off his seat, he is back on it within 3 s, still in his bunker.
    expect(boss().state.down).toBeFalsy();
    boss().state.z += 3;
    ticks(room, 180);
    expect(off(boss(), seat)).toBeLessThan(1.5);
  });
});
