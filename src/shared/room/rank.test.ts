// The ranks through the room (rank/, the user, 2026-12-16): the join's rank in the roster, every
// spawn with the rank's weapons and health, and the class kept for the whole match; in a ranked
// room (Rules.ranked, conquest) alone: every other room plays as before the ranks, racks and all.
import { RESPAWN_DOWN } from '../respawn/data';
import { describe, expect, it } from 'vitest';
import { AMMO_BACK, AMMO_MAX, GUN_MAG, PACK_HP, RAIL_MAX, RIFLE_MAX } from '../constants/guns';
import { TICK_HZ } from '../constants/core';
import { ARMOR_MAX, HP_MAX } from '../constants/health';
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
  ammo: [
    [20, 1, 40],
    [20, 1, 50],
  ],
};

/** The `fields` of `q`. */
const pick = (q: PlayerState, fields: readonly (keyof PlayerState)[]) =>
  Object.fromEntries(fields.map(f => [f, q[f]]));

/** PACKED with a gun rack and a rocket launcher's rack by red's spawns. */
const RACKED: WorldDef = {
  ...PACKED,
  teams: [{ ...PACKED.teams[0], rack: [-30, 1, 30], rocket: [-30, 1, 34] }, PACKED.teams[1]],
};

/** A ranked room (conquest's) unless `rules` says otherwise. */
const setup = (rules: Partial<Rules> = {}, def = PACKED) => {
  const room = new Room({ ranked: true, ...rules }, def);
  const join = (msg: Record<string, unknown> = {}): Peer => {
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'p', ...msg }));
    return c;
  };
  const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
  return { room, join, state };
};

/** PACKED with an armour vest apart from the spawns. */
const VESTED: WorldDef = { ...PACKED, vests: [[-20, 1, 40]] };

describe('armour from the rank (the user, 2026-12-17)', () => {
  const stand = (room: Room, c: Peer, state: PlayerState, armor: number) => {
    Object.assign(state, STILL, { x: -20, y: 1, z: 40, ground: true, armor });
    room.receive(c, input(0));
    room.tick();
  };

  it('spawns with the rank’s armour and takes it back full at every respawn', () => {
    const { room, join, state } = setup({}, VESTED);
    const [r1, r2, r5, r9] = [1, 2, 5, 9].map(rank => join({ rank }));
    expect([r1, r2, r5, r9].map(c => state(c).armor)).toEqual([0, 1, 2, 3]);
    state(r5).armor = 0;
    room['harm'](room['peers'].get(r5)!, Infinity);
    for (let k = 1; k <= RESPAWN_DOWN * TICK_HZ + 1; k++) {
      room.receive(r5, input(k));
      room.tick();
    }
    expect(state(r5)).toMatchObject({ down: 0, armor: 2 });
  });

  it('lays no vest in a ranked room: the pickup gives nothing', () => {
    const { room, join, state } = setup({}, VESTED);
    const c = join({ rank: 5 });
    expect(room['gone']).toHaveLength(room.spots().length);
    stand(room, c, state(c), 0);
    expect(state(c).armor).toBe(0);
  });

  it('still lays the vest in a room that is not ranked', () => {
    const { room, join, state } = setup({ ranked: false }, VESTED);
    const c = join();
    expect(state(c).armor).toBe(0);
    stand(room, c, state(c), 0);
    expect(state(c).armor).toBe(ARMOR_MAX);
  });
});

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
      armor: 3,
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
    for (let k = 1; k <= RESPAWN_DOWN * TICK_HZ + 1; k++) {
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

  it('fills every weapon the rank gives from an ammo pack, to the spawn’s most (the user, 2026-12-16)', () => {
    const { room, join, state } = setup();
    const [marine, ninja] = [join({ rank: 10 }), join({ rank: 10, role: ROLE.NINJA })];
    const full = [marine, ninja].map(c => ({ ...state(c) }));
    const fields = ['ammo', 'rifle', 'nades', 'flak', 'rail', 'rockets', 'side'] as const;
    [marine, ninja].forEach((c, n) => {
      const q = state(c);
      // Every carried weapon spent but not gone.
      for (const f of fields) {
        if ((q[f] ?? -1) > 0) {
          q[f] = 1;
        }
      }
      const at = { x: 20, y: 1, z: 40 + 10 * n, ground: true, hp: q.hp };
      Object.assign(q, STILL, { ...pick(q, fields), ...at });
      room.receive(c, input(0));
      room.tick();
      // The ninja's crossbow: the pack fills the bolts carried (`flak`), not the magazine (`rockets`),
      // which fills as he swaps it (the user, 2026-12-31).
      const most = n ? { ...full[n], rockets: 1 } : full[n];
      expect(pick(state(c), fields)).toEqual(pick(most, fields));
    });
    expect(room['gone'].slice(2)).toEqual([AMMO_BACK * TICK_HZ - 1, AMMO_BACK * TICK_HZ]);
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

  it('takes a new rank on the end screen only, clamped, and arms the next match with it', () => {
    const { room, join, state } = setup();
    const a = join({ rank: 1, role: ROLE.MARINE });
    room.receive(a, JSON.stringify({ t: 'body', body: 0, role: ROLE.MARINE, rank: 7 }));
    expect(roster(a).players[0]).toMatchObject({ rank: 1 });
    expect(state(a).rockets).toBe(-1);
    room['ctf'].over = true;
    room.receive(a, JSON.stringify({ t: 'body', body: 0, role: ROLE.MARINE, rank: 99 }));
    expect(roster(a).players[0]).toMatchObject({ rank: 10 });
    room.receive(a, JSON.stringify({ t: 'body', body: 0, role: ROLE.MARINE }));
    expect(roster(a).players[0]).toMatchObject({ rank: 10 });
    room['restart']([...room['peers'].values()] as never);
    expect(state(a)).toMatchObject({ rockets: ROCKET_MAX, blade: true, hp: HP_MAX + 4 });
  });

  it('tells every player each one’s rank in the roster: the join’s, clamped, and the bots’ from their skill', () => {
    const { join } = setup();
    const ranks = [7, 12, 0, 2.5, 'x', undefined];
    const peers = ranks.map(rank => join(rank === undefined ? {} : { rank }));
    // The people alone: a rank-8 officer brings his escort in a ranked room.
    expect(
      roster(peers[0])
        .players.filter(p => !p.bot)
        .map(p => p.rank),
    ).toEqual([7, 10, 1, 1, 1, 1]);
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

describe('a room without ranks (every mode outside conquest, the user, 2026-12-16)', () => {
  it('ignores the join’s rank: a rank-10 marine spawns with nothing, at the class’s health', () => {
    const { room, join, state } = setup({ ranked: false });
    const c = join({ rank: 10 });
    expect(state(c)).toMatchObject({
      ammo: -1,
      rifle: -1,
      rail: -1,
      flak: -1,
      rockets: -1,
      blade: false,
      hp: HP_MAX,
      armor: 0,
    });
    expect(room.world.ranked).toBeUndefined();
    expect(roster(c).ranked).toBeUndefined();
  });

  it('takes a new class at once, mid-match', () => {
    const { room, join } = setup({ ranked: false });
    const a = join({ rank: 5, role: ROLE.MARINE });
    room.receive(a, JSON.stringify({ t: 'body', body: 1, role: ROLE.NINJA }));
    expect(roster(a).players[0]).toMatchObject({ role: ROLE.NINJA, body: 1 });
  });

  it('gives the racks’ weapons on arrival, which a ranked room never lays', () => {
    for (const ranked of [false, true]) {
      const { room, join, state } = setup({ ranked }, RACKED);
      const c = join({ rank: 1 });
      const before = { ...state(c) };
      Object.assign(state(c), { x: -30, y: 1, z: 30, ground: true });
      room.receive(c, input(0));
      room.tick();
      Object.assign(state(c), { x: -30, y: 1, z: 34, ground: true });
      room.receive(c, input(1));
      room.tick();
      // Unranked: the gun and the rockets from the racks. Ranked: the rank-1 pistol alone, as at the spawn.
      expect(state(c).ammo).toBe(ranked ? before.ammo : AMMO_MAX);
      expect(state(c).rockets).toBe(ranked ? -1 : ROCKET_MAX);
      expect(roster(c).ranked).toBe(ranked || undefined);
      expect(room.world.ranked).toBe(ranked || undefined);
    }
  });
});
