// The ranks through the room (rank/, the user, 2026-12-16): the join's rank in the roster, every
// spawn with the rank's weapons and health, and the class kept for the whole match.
import { describe, expect, it } from 'vitest';
import { AMMO_MAX, GUN_MAG, PACK_HP, RAIL_MAX, RIFLE_MAX } from '../constants/guns';
import { DOWN_TICKS } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { FLAK_MAX } from '../flak/constants';
import { ROLE } from '../kit';
import { STILL } from '../physics';
import { botRank } from '../rank/ladder';
import { ROCKET_MAX } from '../rocket/constants';
import { Room } from '../room';
import type { PlayerState, Rules } from '../types';
import type { WorldDef } from '../world';
import { ARENA, input, peer, roster } from '../../../test/room';
import type { Peer } from '../../../test/room';

/** The slab with two health packs far from the spawns. */
const PACKED: WorldDef = {
  ...ARENA,
  packs: [
    [0, 1, 40],
    [0, 1, 50],
  ],
};

const setup = (rules: Partial<Rules> = {}, def = PACKED) => {
  const room = new Room(rules, def);
  const join = (msg: Record<string, unknown> = {}): Peer => {
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'p', ...msg }));
    return c;
  };
  const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
  return { room, join, state };
};

describe('ranks through the room', () => {
  it('spawns a rank-1 marine with his pistol alone, a rank-10 one with all five guns and his katana', () => {
    const { join, state } = setup();
    expect(state(join({ rank: 1 }))).toMatchObject({
      ammo: AMMO_MAX,
      mag: GUN_MAG,
      rifle: -1,
      rail: -1,
      flak: -1,
      rockets: -1,
      blade: false,
      hp: HP_MAX,
      armor: 0,
    });
    expect(state(join({ rank: 10 }))).toMatchObject({
      ammo: AMMO_MAX,
      rifle: RIFLE_MAX,
      rail: RAIL_MAX,
      flak: FLAK_MAX,
      rockets: ROCKET_MAX,
      blade: true,
      hp: HP_MAX + 4,
      armor: 1,
    });
  });

  it('gives the rank’s health at most: at the spawn, from a pack and back from a fall', () => {
    const { room, join, state } = setup();
    const [low, high] = [join({ rank: 1 }), join({ rank: 4 })];
    expect([state(low).hp, state(high).hp]).toEqual([HP_MAX, HP_MAX + 2]);
    // A pack (PACK_HP) tops each up to his own most, never past it.
    expect(PACK_HP).toBeGreaterThan(1);
    [low, high].forEach((c, n) => {
      // STILL is at HP_MAX: one short of his own most.
      const hp = state(c).hp - 1;
      Object.assign(state(c), STILL, { x: 0, y: 1, z: 40 + 10 * n, ground: true, hp });
      room.receive(c, input(0));
      room.tick();
      expect(state(c).hp).toBe(n ? HP_MAX + 2 : HP_MAX);
    });
    // Down, then back at a spawn with the rank's health and weapons.
    room['harm'](room['peers'].get(high)!, Infinity);
    expect(state(high).hp).toBe(0);
    for (let k = 1; k <= DOWN_TICKS + 1; k++) {
      room.receive(high, input(k));
      room.tick();
    }
    expect(state(high)).toMatchObject({
      down: 0,
      hp: HP_MAX + 2,
      ammo: AMMO_MAX,
      rifle: RIFLE_MAX,
    });
  });

  it('keeps the class for the whole match, the looks free, and takes a new class on the end screen', () => {
    const { room, join } = setup();
    const a = join({ rank: 5, role: ROLE.MARINE });
    room.receive(a, JSON.stringify({ t: 'body', body: 1, role: ROLE.NINJA }));
    expect(roster(a).players[0]).toMatchObject({ role: ROLE.MARINE, body: 1, rank: 5 });
    room['ctf'].over = true;
    room.receive(a, JSON.stringify({ t: 'body', body: 1, role: ROLE.NINJA }));
    expect(roster(a).players[0]).toMatchObject({ role: ROLE.NINJA, body: 1, rank: 5 });
  });

  it('tells every player each one’s rank in the roster: the join’s, clamped, and the bots’ from their skill', () => {
    const { join } = setup();
    const ranks = [7, 12, 0, 2.5, 'x', undefined];
    const peers = ranks.map(rank => join(rank === undefined ? {} : { rank }));
    expect(roster(peers[0]).players.map(p => p.rank)).toEqual([7, 10, 1, 1, 1, 1]);
    for (const skill of [0, 3, 7]) {
      const bots = setup({ bots: 3, botSkill: skill }, ARENA);
      const c = bots.join({ rank: 2 });
      const list = roster(c).players;
      const mates = list.filter(p => p.bot);
      expect(mates.length).toBeGreaterThan(0);
      expect(mates.every(p => p.rank === botRank(skill))).toBe(true);
      expect(list.find(p => !p.bot)!.rank).toBe(2);
    }
  });
});
