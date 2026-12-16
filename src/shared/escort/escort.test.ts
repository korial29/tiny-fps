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
import { ESCORT_LEVEL } from './data';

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
  it('is on in survival and where the rules ask, off in plain capture the flag and deathmatch', () => {
    expect(escortsOn({ mode: 'survival' })).toBe(true);
    expect(escortsOn({})).toBe(false);
    expect(escortsOn({ mode: 'deathmatch' })).toBe(false);
    expect(escortsOn({ mode: 'ctf', escorts: true })).toBe(true);
    expect(escortName('Ludovic Dupont')).toBe("Ludovic's escort");
    expect(escortName('Bob')).toBe("Bob's escort");
  });

  it('follows a survival officer of rank 8 as a rank-1 marine of his side, not one of rank 7', () => {
    const { join, player, escorts } = setup({ mode: 'survival', bots: 0 });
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

  it('never comes in plain capture the flag or deathmatch, but does in a conquest match', () => {
    for (const mode of ['ctf', 'deathmatch'] as const) {
      const { join, escorts } = setup({ mode, bots: 4 });
      join('major', ESCORT_RANK);
      expect(escorts()).toHaveLength(0);
    }
    const { room, join, player, escorts } = setup({ mode: 'ctf', bots: 4, escorts: true });
    const owner = player(join('major', ESCORT_RANK));
    expect(escorts().map(e => e.info.team)).toEqual([owner.info.team]);
    // The room's four players and the escort on top.
    expect(room.players()).toHaveLength(5);
  });

  it('keeps its place when the room is full of bots, and leaves with its owner', () => {
    const { room, join, escorts } = setup({ mode: 'ctf', bots: 6, maxPlayers: 6, escorts: true });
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
    const { room, join, player, escorts } = setup({ mode: 'survival', bots: 0 });
    const owner = player(join('major', ESCORT_RANK));
    room.harm(owner, Infinity);
    expect(escorts()[0].state.down).toBe(0);
    room.tick();
    expect(room.ctf.over).toBe(true);
  });
});
