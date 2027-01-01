// The Dreadnought's fight as conquest plays it (docs/DREADNOUGHT.md): the attack on Cinder Roof while the
// Terrans hold it.
import { describe, expect, it } from 'vitest';
import { BOSS_DOWNS } from '../../shared/boss/data';
import { BOSSES } from '../../shared/boss/kinds';
import { GUARDS } from '../../shared/boss/wave';
import { ROLE } from '../../shared/kit';
import { mapOf } from '../../shared/maps';
import { Room } from '../../shared/room';
import { CAPITAL, NEUTRAL } from './data';
import { attack, begin, factionOf, record, rulesOf } from './state';
import { parse } from './store';
import type { Conquest } from './types';

const ROOF = CAPITAL[ROLE.MARINE];

const offering = (c: Conquest): Conquest => ({ ...c, offered: [ROOF] });
const fight = (role: number = ROLE.HUNTER) => attack(offering(begin(role, 3, 7)), ROOF);
const reloaded = (c: unknown) => parse(JSON.parse(JSON.stringify(c)));

describe('the attack on Cinder Roof', () => {
  it('is the Dreadnought’s fight for both rivals of the Terrans: ranked, no champion', () => {
    for (const role of [ROLE.HUNTER, ROLE.NINJA]) {
      const c = fight(role);
      expect(c.pending).toEqual({
        ...{ territory: ROOF, kind: 'attack', mode: 'boss', enemy: ROLE.MARINE },
      });
      const rules = rulesOf(c)!;
      expect(rules).toMatchObject({
        ...{ mode: 'boss', boss: 'dreadnought', map: 'highline', ranked: true },
        ...{ scoreLimit: BOSS_DOWNS, timeLimit: BOSSES.dreadnought.time },
        botRoles: { mates: role },
      });
      expect(rules).not.toHaveProperty('champion');
      expect(rules.seed).toBeUndefined();
      expect(rules.botRoles).not.toHaveProperty('foes');
    }
  });

  it('opens a room of its yard with it, its guards and three bots beside the player', () => {
    const room = new Room(rulesOf(fight())!);
    expect(room.drawn('highline')).toBe(mapOf('highline', 'boss', undefined, 'dreadnought'));
    const me = { send: () => {} };
    room.connect(me);
    room.receive(me, JSON.stringify({ t: 'join', name: 'me', role: ROLE.HUNTER }));
    room.tick();
    const players = room.players();
    expect(players.filter(p => p.info.team == 0)).toHaveLength(4);
    const theirs = players.filter(p => p.info.team == 1).map(p => p.info.name);
    expect(theirs[0]).toBe('The Dreadnought');
    expect(theirs.slice(1).map(n => n.slice(0, 5))).toEqual(
      GUARDS.flatMap(n => Array(n).fill('Guard')),
    );
  });

  it('makes the Terrans surrender on a win; a defeat spends the turn', () => {
    const c = fight();
    const won = record(c, true);
    expect(factionOf(won, ROOF)).toBe(ROLE.HUNTER);
    expect(Object.values(won.owners)).not.toContain(ROLE.MARINE);
    expect(factionOf(record(c, false), ROOF)).toBe(ROLE.MARINE);
  });

  it('keeps today’s rule when another faction, or nobody, holds the roof', () => {
    for (const owner of [ROLE.NINJA, NEUTRAL]) {
      const b = begin(ROLE.HUNTER, 3, 7);
      const c = attack(offering({ ...b, owners: { ...b.owners, [ROOF]: owner } }), ROOF);
      expect(c.pending!.mode).not.toBe('boss');
      expect(reloaded(c)?.pending).toEqual(c.pending);
    }
  });

  it('loads a save made with capture the flag pending there as its fight', () => {
    const c = fight();
    const old = { ...c, pending: { ...c.pending!, mode: 'ctf' } };
    expect(reloaded(old)).toEqual(reloaded(c));
    expect(reloaded(old)?.pending?.mode).toBe('boss');
    expect(reloaded({ ...c, pending: { ...c.pending!, mode: 'assault' } })).toBeUndefined();
  });

  it('leaves its defence as it was', () => {
    const c = begin(ROLE.MARINE, 3, 7);
    const counter: Conquest = {
      ...c,
      phase: 'fight',
      offered: [],
      pending: { territory: ROOF, kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER },
    };
    expect(rulesOf(counter)).toMatchObject({ mode: 'ctf' });
    expect(rulesOf(counter)).not.toHaveProperty('boss');
    expect(reloaded(counter)?.pending).toEqual(counter.pending);
  });
});
