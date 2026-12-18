import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { RANK_MAX } from '../rank/data';
import { hpMaxOf } from '../rank';
import { SNAP_EVERY } from '../constants/core';
import { ARENA, peer, roster, snap, ticks } from '../../../test/room';

/** A room under `rules` with one human of rank `rank` in it, its roster after a tick. */
const room = (rules: ConstructorParameters<typeof Room>[0], rank: number) => {
  const r = new Room({ ranked: true, ...rules }, ARENA);
  const c = peer();
  r.connect(c);
  r.receive(c, JSON.stringify({ t: 'join', name: 'me', rank }));
  r.tick();
  const players = roster(c).players;
  return { r, c, me: players.find(p => p.name == 'me')!, players };
};

describe('Rules.champion: the capital’s champion (the user, 2026-12-18)', () => {
  it('enlists exactly one champion, a foe, three ranks over the human', () => {
    const { me, players } = room({ bots: 8, champion: 3, botRankSpread: [0] }, 4);
    const champions = players.filter(p => p.champion);
    expect(champions).toHaveLength(1);
    expect(champions[0].bot).toBe(true);
    expect(champions[0].team).not.toBe(me.team);
    expect(champions[0].rank).toBe(7);
    // The others keep the spread's rank.
    expect(players.filter(p => p.bot && !p.champion).every(p => p.rank === 4)).toBe(true);
  });

  it('clamps his rank to the ladder', () => {
    const { players } = room({ bots: 4, champion: 3 }, RANK_MAX - 1);
    expect(players.find(p => p.champion)!.rank).toBe(RANK_MAX);
  });

  it('spawns him with his rank’s health, on the wire for every client', () => {
    const { r, c, players } = room({ bots: 4, champion: 3 }, 2);
    ticks(r, SNAP_EVERY);
    const champ = players.find(p => p.champion)!;
    const max = hpMaxOf(champ.role!, champ.rank!);
    expect(snap(c).players.find(p => p.id === champ.id)!.hp).toBe(max);
  });

  it('has one in deathmatch too, and none in survival', () => {
    expect(
      room({ mode: 'deathmatch', bots: 4, champion: 3 }, 1).players.filter(p => p.champion),
    ).toHaveLength(1);
    expect(room({ mode: 'survival', bots: 4, champion: 3 }, 1).players.some(p => p.champion)).toBe(
      false,
    );
  });

  it('has none without the rule', () => {
    expect(room({ bots: 8 }, 4).players.some(p => p.champion)).toBe(false);
  });
});
