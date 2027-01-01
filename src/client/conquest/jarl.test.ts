// The Jarl's fight as conquest plays it (docs/JARL.md): the attack on Driftwood Cove while the
// Krigare hold it.
import { describe, expect, it } from 'vitest';
import { BOSS_DOWNS } from '../../shared/boss/data';
import { BOSSES } from '../../shared/boss/kinds';
import { GUARDS } from '../../shared/boss/wave';
import { ROLE } from '../../shared/kit';
import { MAPS, mapOf } from '../../shared/maps';
import { Room } from '../../shared/room';
import { CAPITAL, NEUTRAL } from './data';
import { attack, begin, factionOf, record, rulesOf } from './state';
import { parse } from './store';
import type { Conquest } from './types';

const COVE = CAPITAL[ROLE.HUNTER];

const offering = (c: Conquest): Conquest => ({ ...c, offered: [COVE] });
const fight = (role: number = ROLE.MARINE) => attack(offering(begin(role, 3, 7)), COVE);
/** A pending match on the cove, as saved. */
const reloaded = (c: unknown) => parse(JSON.parse(JSON.stringify(c)));

describe('the attack on Driftwood Cove', () => {
  it('is the Jarl’s fight while the Krigare hold it: ranked, three allies, no champion', () => {
    const c = fight();
    expect(c.pending).toEqual({
      territory: COVE,
      kind: 'attack',
      mode: 'boss',
      enemy: ROLE.HUNTER,
    });
    const rules = rulesOf({ ...c, nemesis: { name: 'Ash (bot)', role: ROLE.HUNTER, rank: 3 } })!;
    expect(rules).toMatchObject({
      mode: 'boss',
      boss: 'jarl',
      map: 'landfall',
      ranked: true,
      scoreLimit: BOSS_DOWNS,
      timeLimit: BOSSES.jarl.time,
      botRoles: { mates: ROLE.MARINE },
    });
    expect(rules).not.toHaveProperty('champion');
    expect(rules).not.toHaveProperty('nemesis');
    expect(rules.seed).toBeUndefined();
    expect(rules.botRoles).not.toHaveProperty('foes');
  });

  it('opens a room of his den with him, his guards and three bots beside the player', () => {
    const rules = rulesOf(fight())!;
    const room = new Room(rules);
    expect(room.world).not.toBe(MAPS.landfall);
    expect(room.drawn('landfall')).toBe(mapOf('landfall', 'boss', undefined, 'jarl'));
    room.connect({ send: () => {} });
    const me = { send: () => {} };
    room.connect(me);
    room.receive(me, JSON.stringify({ t: 'join', name: 'me', role: ROLE.MARINE }));
    room.tick();
    const players = room.players();
    expect(players.filter(p => p.info.team == 0)).toHaveLength(4);
    const theirs = players.filter(p => p.info.team == 1).map(p => p.info.name);
    expect(theirs[0]).toBe('The Jarl');
    expect(theirs.slice(1).map(n => n.slice(0, 5))).toEqual(
      GUARDS.flatMap(n => Array(n).fill('Guard')),
    );
  });

  it('takes the cove and the Krigare surrender on a win; a defeat or a quit spends the turn', () => {
    const c = fight();
    const won = record(c, true, 0b101);
    expect(factionOf(won, COVE)).toBe(ROLE.MARINE);
    expect(Object.values(won.owners)).not.toContain(ROLE.HUNTER);
    expect(won.stars).toEqual({ [COVE]: 0b101 });
    const lost = record(c, false);
    expect(factionOf(lost, COVE)).toBe(ROLE.HUNTER);
    expect(lost.turn > c.turn || lost.pending?.kind != 'attack').toBe(true);
  });

  it('keeps today’s rule when another faction, or nobody, holds the cove: not the Jarl', () => {
    for (const owner of [ROLE.NINJA, NEUTRAL]) {
      const b = begin(ROLE.MARINE, 3, 7);
      const c = attack(offering({ ...b, owners: { ...b.owners, [COVE]: owner } }), COVE);
      expect(['ctf', 'assassination', 'deathmatch', 'zone']).toContain(c.pending!.mode);
      expect(rulesOf(c)).not.toHaveProperty('boss');
      expect(reloaded(c)?.pending).toEqual(c.pending);
    }
  });

  it('loads a save made with the landing pending there as the Jarl’s fight', () => {
    const c = fight();
    const old = { ...c, pending: { ...c.pending!, mode: 'assault' } };
    expect(reloaded(old)).toEqual(reloaded(c));
    expect(reloaded(old)?.pending?.mode).toBe('boss');
    // The same fight any other way stays refused.
    expect(reloaded({ ...c, pending: { ...c.pending!, mode: 'ctf' } })).toBeUndefined();
  });

  it('leaves the defence of the cove the landing', () => {
    const c = begin(ROLE.HUNTER, 3, 7);
    const counter: Conquest = {
      ...c,
      phase: 'fight',
      offered: [],
      pending: { territory: COVE, kind: 'counter', mode: 'assault', enemy: ROLE.MARINE },
    };
    expect(rulesOf(counter)).toMatchObject({ mode: 'assault', landFirst: 1 });
    expect(rulesOf(counter)).not.toHaveProperty('boss');
    expect(reloaded(counter)?.pending).toEqual(counter.pending);
  });
});
