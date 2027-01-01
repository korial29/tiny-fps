// Kazehime's fight as conquest plays it (docs/KAZEHIME.md): the attack on Ash Chapel while the Hyōkō
// hold it.
import { describe, expect, it } from 'vitest';
import { BOSS_DOWNS } from '../../shared/boss/data';
import { BOSSES } from '../../shared/boss/kinds';
import { relieve } from '../../../test/relieve';
import { ROLE } from '../../shared/kit';
import { mapOf } from '../../shared/maps';
import { Room } from '../../shared/room';
import { CAPITAL, NEUTRAL } from './data';
import { attack, begin, factionOf, record, rulesOf } from './state';
import { parse } from './store';
import type { Conquest } from './types';

const CHAPEL = CAPITAL[ROLE.NINJA];

const offering = (c: Conquest): Conquest => ({ ...c, offered: [CHAPEL] });
const fight = (role: number = ROLE.HUNTER) => attack(offering(begin(role, 3, 7)), CHAPEL);
const reloaded = (c: unknown) => parse(JSON.parse(JSON.stringify(c)));

describe('the attack on Ash Chapel', () => {
  it('is the goddess’s fight for both rivals of the Hyōkō: ranked, no champion', () => {
    for (const role of [ROLE.HUNTER, ROLE.MARINE]) {
      const c = fight(role);
      expect(c.pending).toEqual({
        ...{ territory: CHAPEL, kind: 'attack', mode: 'boss', enemy: ROLE.NINJA },
      });
      const rules = rulesOf(c)!;
      expect(rules).toMatchObject({
        ...{ mode: 'boss', boss: 'kazehime', map: 'seraphfall', ranked: true },
        ...{ scoreLimit: BOSS_DOWNS, timeLimit: BOSSES.kazehime.time },
        botRoles: { mates: role },
      });
      expect(rules).not.toHaveProperty('champion');
      expect(rules.seed).toBeUndefined();
      expect(rules.botRoles).not.toHaveProperty('foes');
    }
  });

  it('opens a room of her nave with her and, her guards beaten, three bots beside the player', () => {
    const room = new Room(rulesOf(fight())!);
    expect(room.drawn('seraphfall')).toBe(mapOf('seraphfall', 'boss', undefined, 'kazehime'));
    const me = { send: () => {} };
    room.connect(me);
    room.receive(me, JSON.stringify({ t: 'join', name: 'me', role: ROLE.HUNTER }));
    relieve(room);
    const players = room.players();
    expect(players.filter(p => p.info.team == 0)).toHaveLength(4);
    // Hers: she, her three priests and their shrines.
    const theirs = players.filter(p => p.info.team == 1).map(p => p.info.name);
    expect(theirs).toContain('Kazehime');
    expect(theirs.filter(n => n.startsWith('Shrine'))).toHaveLength(3);
  });

  it('makes the Hyōkō surrender on a win; a defeat spends the turn', () => {
    const c = fight();
    const won = record(c, true);
    expect(factionOf(won, CHAPEL)).toBe(ROLE.HUNTER);
    expect(Object.values(won.owners)).not.toContain(ROLE.NINJA);
    expect(factionOf(record(c, false), CHAPEL)).toBe(ROLE.NINJA);
  });

  it('keeps today’s rule when another faction, or nobody, holds the chapel', () => {
    for (const owner of [ROLE.MARINE, NEUTRAL]) {
      const b = begin(ROLE.HUNTER, 3, 7);
      const c = attack(offering({ ...b, owners: { ...b.owners, [CHAPEL]: owner } }), CHAPEL);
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
    const c = begin(ROLE.NINJA, 3, 7);
    const counter: Conquest = {
      ...c,
      phase: 'fight',
      offered: [],
      pending: { territory: CHAPEL, kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER },
    };
    expect(rulesOf(counter)).toMatchObject({ mode: 'ctf' });
    expect(rulesOf(counter)).not.toHaveProperty('boss');
    expect(reloaded(counter)?.pending).toEqual(counter.pending);
  });
});
