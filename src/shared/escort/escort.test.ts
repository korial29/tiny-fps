// The officer's escort through the room (the user, 2026-12-16): who gets one, in which rooms, how
// it comes and goes, and that it does not hold survival's line alone.
import { describe, expect, it } from 'vitest';
import { ROLE } from '../kit';
import { ESCORT_RANK } from '../rank/data';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { HUMANS } from '../survival';
import type { Rules } from '../types';
import { ARENA, peer } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { escortName, escortsOn } from '.';
import { Bot } from '../bot';
import { TICK_HZ } from '../constants/core';
import { catchUp } from '../room/escort';
import { spawn } from '../physics';
import { build } from '../world';
import { CATCH_UP_AFTER, ESCORT_LEVEL } from './data';

const setup = (rules: Partial<Rules>, def = ARENA) => {
  const room = new Room(rules, def);
  const join = (name: string, rank: number): Peer => {
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name, rank }));
    return c;
  };
  const player = (c: Peer): Player => room['peers'].get(c)!;
  const escorts = () => room.players().filter(p => p.escort !== undefined);
  return { room, join, player, escorts };
};

describe('the escort', () => {
  it("is on in the conquest's ranked matches alone", () => {
    expect(escortsOn({})).toBe(false);
    expect(escortsOn({ ranked: false })).toBe(false);
    expect(escortsOn({ ranked: true })).toBe(true);
    expect(escortName('Ludovic Dupont')).toBe("Ludovic's escort");
    expect(escortName('Bob')).toBe("Bob's escort");
  });

  it('follows an officer of rank 8 in a conquest survival as a rank-1 marine of his side, not one of rank 7', () => {
    const { join, player, escorts } = setup({ mode: 'survival', bots: 0, ranked: true });
    join('cadet', ESCORT_RANK - 1);
    expect(escorts()).toHaveLength(0);
    const owner = player(join('major', ESCORT_RANK));
    const [e] = escorts();
    expect(escorts()).toHaveLength(1);
    expect(e.escort).toBe(owner.info.id);
    expect(e.info).toMatchObject({
      name: "major's escort",
      team: HUMANS,
      role: ROLE.MARINE,
      rank: ESCORT_LEVEL,
      bot: true,
    });
    // The pistol alone: no rifle at rank 1.
    expect(e.state.rifle).toBe(-1);
  });

  it('never comes in plain survival, capture the flag or deathmatch, but does in a conquest one', () => {
    for (const mode of ['survival', 'ctf', 'deathmatch'] as const) {
      const { join, escorts } = setup({ mode, bots: 4 });
      join('major', ESCORT_RANK);
      expect(escorts()).toHaveLength(0);
    }
    const { room, join, player, escorts } = setup({ mode: 'ctf', bots: 4, ranked: true });
    const owner = player(join('major', ESCORT_RANK));
    expect(escorts().map(e => e.info.team)).toEqual([owner.info.team]);
    // The room's four players and the escort on top.
    expect(room.players()).toHaveLength(5);
  });

  it('keeps its place when the room is full of bots, and leaves with its owner', () => {
    const { room, join, escorts } = setup({ mode: 'ctf', bots: 6, maxPlayers: 6, ranked: true });
    const c = join('major', ESCORT_RANK);
    expect(escorts()).toHaveLength(1);
    expect(room.players()).toHaveLength(6);
    room.disconnect(c);
    expect(room.players()).toHaveLength(0);
    const d = join('major', ESCORT_RANK);
    join('cadet', 1);
    expect(escorts()).toHaveLength(1);
    room.disconnect(d);
    expect(escorts()).toHaveLength(0);
    expect(room.players()).toHaveLength(6);
  });

  it('does not hold survival alone: the match is lost when every person and ally is down', () => {
    const { room, join, player, escorts } = setup({ mode: 'survival', bots: 0, ranked: true });
    const owner = player(join('major', ESCORT_RANK));
    room.harm(owner, Infinity);
    expect(escorts()[0].state.down).toBe(0);
    room.tick();
    expect(room.ctf.over).toBe(true);
  });

  it("catches up out of its owner's sight after CATCH_UP_AFTER seconds, never in it or sooner", () => {
    const { room, join, player, escorts } = setup({ mode: 'ctf', bots: 0, ranked: true });
    const owner = player(join('major', ESCORT_RANK));
    const [e] = escorts();
    // The owner at the middle of the slab looking at -z (yaw 0): 30 m ahead he sees it, behind not.
    Object.assign(owner.state, { x: 0, y: 1, z: 0, yaw: 0, vx: 0, vz: 0, ground: true });
    const wait = (z: number, ticks: number) => {
      Object.assign(e.state, { x: 0, y: 1, z, vx: 0, vz: 0 });
      e.lost = 0;
      for (let k = 0; k < ticks; k++) {
        catchUp(room, e);
      }
      return Math.hypot(e.state.x - owner.state.x, e.state.z - owner.state.z);
    };
    const after = CATCH_UP_AFTER * TICK_HZ;
    // In his sight, it stays where it is.
    expect(wait(-30, after + 60)).toBeCloseTo(30);
    // Behind him, not before the delay…
    expect(wait(30, after - 1)).toBeCloseTo(30);
    // …then beside him, behind his look where he does not see it.
    expect(wait(30, after)).toBeLessThan(6);
    expect(e.state.z).toBeGreaterThan(owner.state.z);
  });

  it('fights only the enemies near its owner', () => {
    const world = build(ARENA);
    const foeAt = (z: number): number => {
      const bot = new Bot(5, 7);
      const me = { id: 5, team: 0, state: { ...spawn(5, world, 0, 0), x: 0, y: 1, z: 0, yaw: 0 } };
      const lead = {
        id: 1,
        team: 0,
        state: { ...spawn(1, world, 0, 0), x: 0, y: 1, z: 5, yaw: 0 },
      };
      const foe = { id: 9, team: 1, state: { ...spawn(9, world, 0, 1), x: 0, y: 1, z } };
      const home = { state: 0, by: 0, x: 0, y: 0, z: 0, left: 0 };
      for (let k = 0; k < 10; k++) {
        Object.assign(me.state, { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true });
        bot.think({ me, others: [lead, foe], flags: [home, home], world, lead });
      }
      return bot.view().foe;
    };
    // 13 m from its owner: its to fight; 17 m: not, though it sees him as well.
    expect(foeAt(-8)).toBe(9);
    expect(foeAt(-12)).toBe(-1);
  });
});
