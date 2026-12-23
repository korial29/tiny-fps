// The conquest's region bonuses through the room (perks/; the user, 2026-12-18): the join's list in
// the roster, a human's alone; landfall's health, highline's armour, seraphfall's sooner respawn and
// tranquility's escort, in a ranked room (Rules.ranked, conquest) alone.
import { RESPAWN_DOWN } from '../respawn/data';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { ARMOR_MAX, HP_MAX } from '../constants/health';
import { PERK_ARMOR, PERK_EARLY, PERK_HP } from '../perks/data';
import { ESCORT_RANK } from '../rank/data';
import { Room } from '../room';
import type { PlayerState, Rules } from '../types';
import { ARENA, input, peer, roster } from '../../../test/room';
import type { Peer } from '../../../test/room';

/** A ranked room (conquest's) unless `rules` says otherwise. */
const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ ranked: true, bots: 0, ...rules }, ARENA);
  const join = (msg: Record<string, unknown> = {}): Peer => {
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'p', ...msg }));
    return c;
  };
  const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
  /** Puts `c` down, then the ticks until he is up again. */
  const lie = (c: Peer): number => {
    room['harm'](room['peers'].get(c)!, Infinity);
    let k = 0;
    while (state(c).down && k < 2 * RESPAWN_DOWN * TICK_HZ) {
      room.receive(c, input(++k));
      room.tick();
    }
    return k;
  };
  return { room, join, state, lie };
};

describe('region bonuses through the room (the user, 2026-12-18)', () => {
  it('keeps the valid bonuses of a join in the roster, once each and in ring order', () => {
    const { join } = setup();
    const c = join({ perks: ['seraphfall', 'nowhere', 'highline', 'highline', 3] });
    expect(roster(c).players[0].perks).toEqual(['highline', 'seraphfall']);
    const d = join({ perks: 'landfall' });
    expect(roster(d).players.find(p => p.id == 1)!.perks).toBeUndefined();
  });

  it('keeps them through a change of looks', () => {
    const { room, join } = setup();
    const c = join({ perks: ['landfall'] });
    room.receive(c, JSON.stringify({ t: 'body', body: 1 }));
    expect(roster(c).players[0]).toMatchObject({ body: 1, perks: ['landfall'] });
  });

  it('gives landfall’s health at the spawn and back from a fall', () => {
    const { join, state, lie } = setup();
    const [plain, held] = [join({ rank: 1 }), join({ rank: 1, perks: ['landfall'] })];
    expect([state(plain).hp, state(held).hp]).toEqual([HP_MAX, HP_MAX + PERK_HP]);
    lie(held);
    expect(state(held).hp).toBe(HP_MAX + PERK_HP);
  });

  it('gives highline’s armour on top of the rank’s at every spawn, ARMOR_MAX at most', () => {
    const { join, state, lie } = setup();
    const [r1, r2, r9] = [1, 2, 9].map(rank => join({ rank, perks: ['highline'] }));
    expect([r1, r2, r9].map(c => state(c).armor)).toEqual([PERK_ARMOR, 1 + PERK_ARMOR, ARMOR_MAX]);
    state(r2).armor = 0;
    lie(r2);
    expect(state(r2).armor).toBe(1 + PERK_ARMOR);
  });

  it('brings seraphfall’s holder back 1 s sooner, in teams and in deathmatch', () => {
    expect(PERK_EARLY).toBe(TICK_HZ);
    for (const mode of ['ctf', 'deathmatch'] as const) {
      const { join, lie } = setup({ mode });
      const [plain, held] = [join(), join({ perks: ['seraphfall'] })];
      expect([mode, lie(held)]).toEqual([mode, lie(plain) - PERK_EARLY]);
    }
  });

  it('gives tranquility’s holder his escort from rank 1, and no bonus to his bots', () => {
    const { room, join } = setup();
    join({ rank: 1, perks: ['tranquility', 'landfall'] });
    const escorts = room.players().filter(p => p.escort !== undefined);
    expect(ESCORT_RANK).toBeGreaterThan(1);
    expect(escorts).toHaveLength(1);
    expect(escorts[0].info.perks).toBeUndefined();
    expect(escorts[0].state.hp).toBe(HP_MAX);
  });

  it('gives nothing outside a ranked room', () => {
    const { room, join, state, lie } = setup({ ranked: false });
    const all = ['highline', 'landfall', 'tranquility', 'seraphfall'];
    const [plain, held] = [join(), join({ perks: all })];
    expect(state(held)).toMatchObject({ hp: HP_MAX, armor: 0 });
    expect(room.players().some(p => p.escort !== undefined)).toBe(false);
    expect(lie(held)).toBe(lie(plain));
  });
});
