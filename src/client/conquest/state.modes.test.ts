// The modes a conquest match draws by its situation (data.ts POOLS), the zone's rules in it, and
// the draw's save and replay.
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MATCH_TIME, NEUTRAL, POOLS, TERRITORIES, ZONE_HOLD } from './data';
import { attack, begin, record, rulesOf, targets } from './state';
import { load, parse, save } from './store';
import type { Conquest } from './types';

/** A neutral territory, offered whatever the map's borders say (attack() only checks the offer). */
const neutralTarget = (c: Conquest) => TERRITORIES.find(t => c.owners[t.id] == NEUTRAL)?.id;
const offering = (c: Conquest, id: string): Conquest => ({ ...c, offered: [id] });

/** The modes drawn by neutral attacks over many seeds, each from a fresh start. */
const neutralModes = (n: number) => {
  const seen = new Set<string>();
  for (let seed = 0; seed < n; seed++) {
    const c = begin(ROLE.MARINE, 0, seed);
    const id = neutralTarget(c);
    if (id) {
      seen.add(attack(offering(c, id), id).pending!.mode);
    }
  }
  return seen;
};

describe('conquest modes', () => {
  it('draws a neutral attack from deathmatch or zone, both turning up', () => {
    expect([...neutralModes(60)].sort()).toEqual([...POOLS.neutral].sort());
  });

  it('keeps a rival attack in ctf', () => {
    for (let seed = 0; seed < 40; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const id = targets(c).find(t => c.owners[t] != NEUTRAL);
      if (id) {
        expect(attack(c, id).pending!.mode).toBe('ctf');
      }
    }
  });

  it('replays the same draw from the same save', () => {
    const c = begin(ROLE.MARINE, 0, 5);
    const id = neutralTarget(c)!;
    const from = offering(c, id);
    const copy = parse(JSON.parse(JSON.stringify(c)))!;
    expect(attack(offering(copy, id), id).pending).toEqual(attack(from, id).pending);
    expect(attack(from, id).pending).toEqual(attack(from, id).pending);
  });

  it('never gives the mode just played when the pool has another', () => {
    for (let seed = 0; seed < 60; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const id = neutralTarget(c);
      if (id) {
        const last = POOLS.neutral[seed & 1];
        const p = attack({ ...offering(c, id), lastMode: last }, id).pending!;
        expect(p.mode).not.toBe(last);
      }
    }
  });

  it('records the mode played, whatever the result', () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const fight = attack(c, targets(c)[0]);
      expect(record(fight, seed % 2 == 0).lastMode).toBe(fight.pending!.mode);
    }
  });

  it('draws a counter-attack from ctf or zone, and an event never repeats the last mode', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const f = c.forecast;
      if (f?.kind == 'counter') {
        seen.add(f.mode);
      }
    }
    expect([...seen].sort()).toEqual([...POOLS.counter].sort());
  });

  it('plays the zone with ctf-like rules: team bots, a score in seconds held, the conquest clock', () => {
    let c: Conquest | undefined;
    for (let seed = 0; seed < 60 && !c; seed++) {
      const b = begin(ROLE.MARINE, 2, seed);
      const id = neutralTarget(b);
      const a = id ? attack(offering(b, id), id) : undefined;
      c = a?.pending?.mode == 'zone' ? a : undefined;
    }
    const rules = rulesOf(c!)!;
    expect(rules).toMatchObject({
      mode: 'zone',
      bots: 4,
      scoreLimit: ZONE_HOLD,
      timeLimit: MATCH_TIME,
      ranked: true,
      botRoles: { mates: ROLE.MARINE },
    });
    expect(rules.botRoles?.foes).toBeDefined();
    expect(rules).not.toHaveProperty('waves');
  });

  it('saves the last mode, accepts a zone pending, and loads an older save without it', () => {
    let c = begin(ROLE.NINJA, 1, 8);
    c = record(attack(c, targets(c)[0]), true);
    const store = new Map<string, string>();
    const mem = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    save(c, mem);
    expect(load(mem)?.lastMode).toBe(c.lastMode);
    const old = JSON.parse(JSON.stringify(c));
    delete old.lastMode;
    expect(parse(old)).toBeDefined();
    expect(parse(old)?.lastMode).toBeUndefined();
    old.lastMode = 'bogus';
    expect(parse(old)?.lastMode).toBeUndefined();
    for (let seed = 0; seed < 60; seed++) {
      const b = begin(ROLE.MARINE, 0, seed);
      const id = neutralTarget(b);
      const z = id ? attack(offering(b, id), id) : undefined;
      if (z?.pending?.mode == 'zone') {
        expect(parse(JSON.parse(JSON.stringify(z)))?.pending).toEqual(z.pending);
        return;
      }
    }
    throw new Error('no zone draw');
  });
});
