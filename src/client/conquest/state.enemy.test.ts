import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { FACTIONS, NEIGHBOURS, NEUTRAL, POOLS, UPRISING_TURNS } from './data';
import { attack, begin, enemyOf, factionOf, lastLog, record, rulesOf, targets } from './state';
import { lose, seeded, withTaken } from '../../../test/conquest';

describe('conquest enemy phase', () => {
  it('lets rivals expand and clash but never take from the player', () => {
    const grab = new Set<string>();
    for (let seed = 0; seed < 150; seed++) {
      const c = lose(begin(ROLE.MARINE, 0, seed));
      for (const e of c.log[0]) {
        grab.add(e.cause);
        if (e.cause == 'expand' || e.cause == 'clash') {
          expect(e.to).not.toBe(ROLE.MARINE);
          expect(e.from).not.toBe(ROLE.MARINE);
          expect(e.cause == 'expand' ? e.from : e.from).toBe(
            e.cause == 'expand' ? NEUTRAL : e.from,
          );
        }
      }
    }
    expect(grab.has('expand')).toBe(true);
    // 150 seeds each build their territories' generated maps: about 30 s here with the forest
    // Landfall, 13 s before it (CI runs about 1.5x slower, over the default 60 s).
  }, 180_000);

  it('draws a counter-attack in ctf or zone on a territory bordering the rival, and a loss gives it away', () => {
    const c = seeded('counter', seed => begin(ROLE.MARINE, 0, seed));
    const p = c.pending!;
    expect(['ctf', 'zone']).toContain(p.mode);
    expect(c.owners[p.territory]).toBe(ROLE.MARINE);
    expect(NEIGHBOURS[p.territory].some(n => c.owners[n] == p.enemy)).toBe(true);
    expect(rulesOf(c)).toMatchObject({ mode: p.mode });
    expect(rulesOf(c)).not.toHaveProperty('waves');
    const won = record(c, true);
    expect(factionOf(won, p.territory)).toBe(ROLE.MARINE);
    expect(won.phase).toBe('pick');
    const lost = record(c, false);
    expect(factionOf(lost, p.territory)).toBe(p.enemy);
    expect(lastLog(lost).at(-1)).toMatchObject({
      territory: p.territory,
      to: p.enemy,
      cause: 'defence',
    });
  });

  it('draws a xeno raid in survival with 8 players and 3 waves, and a loss makes it neutral', () => {
    const c = seeded('raid', seed => begin(ROLE.NINJA, 1, seed));
    const p = c.pending!;
    expect(p.mode).toBe('survival');
    expect(rulesOf(c)).toMatchObject({
      mode: 'survival',
      bots: 8,
      waves: 3,
      map: expect.any(String),
      botRoles: { mates: ROLE.NINJA },
    });
    expect(c.owners[p.territory]).toBe(ROLE.NINJA);
    expect(enemyOf(c)).toBeUndefined();
    expect(factionOf(record(c, true), p.territory)).toBe(ROLE.NINJA);
    const lost = record(c, false);
    expect(factionOf(lost, p.territory)).toBe(NEUTRAL);
    expect(lastLog(lost).at(-1)).toMatchObject({ cause: 'raid', to: NEUTRAL });
    expect(lost.turn).toBe(1);
    expect(lost.phase).toBe('pick');
  });

  it('draws an uprising only in a territory taken within the last turns, and a loss makes it neutral', () => {
    const c = seeded('uprising', seed => withTaken(seed, ['dust-basin']));
    const p = c.pending!;
    expect(p.territory).toBe('dust-basin');
    expect(POOLS.uprising).toContain(p.mode);
    expect(rulesOf(c)).toMatchObject({
      mode: p.mode,
      map: 'tranquility',
      // Rebels of every faction.
      botRoles: { mates: ROLE.MARINE, foes: [...FACTIONS] },
    });
    expect(factionOf(record(c, false), 'dust-basin')).toBe(NEUTRAL);
    expect(factionOf(record(c, true), 'dust-basin')).toBe(ROLE.MARINE);
  });

  it('draws no uprising without a recent conquest, nor after UPRISING_TURNS turns', () => {
    for (let seed = 0; seed < 150; seed++) {
      expect(lose(begin(ROLE.MARINE, 0, seed)).pending?.kind).not.toBe('uprising');
      const old = withTaken(seed, ['dust-basin']);
      old.turn = UPRISING_TURNS;
      old.log = Array.from({ length: old.turn + 1 }, () => []);
      expect(lose(old).pending?.kind).not.toBe('uprising');
    }
  });

  // Never two matches in a row on the same map (the user, 2026-12-17): a conquest, its uprising and
  // its reconquest were three matches in the same scenery.
  it('never strikes the territory just conquered in the same enemy phase', () => {
    let events = 0;
    for (let seed = 0; seed < 200; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const t = targets(c)[0];
      const after = record(attack(c, t), true);
      if (after.pending) {
        events++;
        expect(after.pending.territory).not.toBe(t);
      }
    }
    expect(events).toBeGreaterThan(50);
  });

  it('does not offer back a territory lost in an event on the next turn', () => {
    let checked = 0;
    for (let seed = 0; seed < 200; seed++) {
      const c = lose(begin(ROLE.MARINE, 0, seed));
      if (!c.pending) {
        continue;
      }
      const lost = record(c, false);
      if (lost.phase != 'pick') {
        continue;
      }
      checked++;
      expect(lost.offered).not.toContain(c.pending.territory);
      expect(lost.offered.length).toBeGreaterThan(0);
    }
    expect(checked).toBeGreaterThan(50);
  });
});
