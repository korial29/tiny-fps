import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { ROLE } from '../kit';
import { RANK_MAX } from '../rank/data';
import { ARENA, peer, roster } from '../../../test/room';

const room = (rules: ConstructorParameters<typeof Room>[0]) => {
  const r = new Room({ ranked: true, ...rules }, ARENA);
  const c = peer();
  r.connect(c);
  r.receive(c, JSON.stringify({ t: 'join', name: 'me', rank: 3 }));
  r.tick();
  const players = roster(c).players;
  return { me: players.find(p => p.name == 'me')!, players };
};

const NEMESIS = { name: 'Rex (bot)', role: ROLE.NINJA, rank: 6 };

describe('Rules.nemesis: the foe that downed the human most (2026-12-18)', () => {
  it('enlists exactly one, a foe of his class, name and rank', () => {
    const { me, players } = room({ bots: 12, nemesis: NEMESIS });
    const n = players.filter(p => p.nemesis);
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ name: 'Rex (bot)', role: ROLE.NINJA, rank: 6, bot: true });
    expect(n[0].team).not.toBe(me.team);
    expect(players.filter(p => p.name == 'Rex (bot)')).toHaveLength(1);
  });

  it('clamps his rank to the ladder', () => {
    const { players } = room({ bots: 12, nemesis: { ...NEMESIS, rank: RANK_MAX + 4 } });
    expect(players.find(p => p.nemesis)!.rank).toBe(RANK_MAX);
  });

  it('waits when his class is not among the bots', () => {
    const { players } = room({
      bots: 8,
      botRoles: { mates: ROLE.MARINE, foes: [ROLE.HUNTER] },
      nemesis: NEMESIS,
    });
    expect(players.some(p => p.nemesis)).toBe(false);
  });

  it('is another bot than the champion, who keeps priority', () => {
    const { players } = room({
      bots: 12,
      botRoles: { mates: ROLE.MARINE, foes: [ROLE.NINJA] },
      champion: 3,
      nemesis: NEMESIS,
    });
    const champion = players.find(p => p.champion)!;
    const nemesis = players.find(p => p.nemesis)!;
    expect(champion).toBeDefined();
    expect(nemesis).toBeDefined();
    expect(nemesis.id).not.toBe(champion.id);
  });

  it('has none in survival, and none without the rule', () => {
    expect(room({ mode: 'survival', bots: 4, nemesis: NEMESIS }).players.some(p => p.nemesis)).toBe(
      false,
    );
    expect(room({ bots: 12 }).players.some(p => p.nemesis)).toBe(false);
  });

  it('comes in deathmatch too', () => {
    const { players } = room({ mode: 'deathmatch', bots: 12, nemesis: NEMESIS });
    expect(players.filter(p => p.nemesis)).toHaveLength(1);
  });
});
