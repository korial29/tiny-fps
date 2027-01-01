// An uprising's mode in the conquest (data.ts POOLS.uprising): the insurgent city or escort, seeded, never
// the last one twice, the city where the territory's map has no route for the VIP, and the
// escort's rules and save.
import { afterEach, describe, expect, it } from 'vitest';
import { generated } from '../../shared/gen';
import { routed } from '../../shared/gen';
import { register } from '../../shared/gen/registry';
import { ROLE } from '../../shared/kit';
import { ESCORT_TIME, VIP_DOWNS } from '../../shared/vip/data';
import { lose, withTaken } from '../../../test/conquest';
import { BOTS, FACTIONS, POOLS } from './data';
import { record, rulesOf } from './state';
import { load, parse, save } from './store';
import type { Conquest } from './types';

/** The uprisings a lost attack on a conquest with `land` taken last turn brings, over seeds; the seeds that draw none are left out. */
const uprisings = (land: string): Conquest[] => {
  const out: Conquest[] = [];
  for (let seed = 0; seed < 150; seed++) {
    const c = lose(withTaken(seed, [land]));
    if (c.pending?.kind == 'uprising') {
      out.push(c);
    }
  }
  return out;
};

afterEach(() => register(generated, routed));

describe('the uprising draws its mode', () => {
  it('the insurgent city or escort, never deathmatch, both turning up in every region', () => {
    expect([...POOLS.uprising].sort()).toEqual(['escort', 'uprising']);
    for (const land of ['dust-basin', 'salt-flats', 'gutter-mile', 'antenna-row']) {
      const seen = new Set(uprisings(land).map(c => c.pending!.mode));
      expect([...seen].sort(), land).toEqual([...POOLS.uprising].sort());
    }
  });

  it('never gives the mode of the match just played', () => {
    // The uprising comes after the lost attack, whose mode is the conquest's last one then.
    for (const c of uprisings('dust-basin')) {
      expect(c.pending!.mode).not.toBe(c.lastMode);
    }
  });

  it('falls back to the insurgent city where the territory’s map has no route, and keeps it on a reload', () => {
    register(generated, () => false);
    let n = 0;
    for (const c of uprisings('dust-basin')) {
      n++;
      expect(c.pending!.mode).toBe('uprising');
      expect(parse(JSON.parse(JSON.stringify(c)))!.pending!.mode).toBe('uprising');
    }
    expect(n).toBeGreaterThan(0);
    register(generated, routed);
    // The same seeds draw escort again once the maps have their route.
    expect(uprisings('dust-basin').some(c => c.pending!.mode == 'escort')).toBe(true);
  });

  it('plays escort on the generated variant of a lesser territory', () => {
    const modes = new Set(uprisings('salt-flats').map(c => c.pending!.mode));
    expect([...modes].every(m => (POOLS.uprising as readonly string[]).includes(m))).toBe(true);
    expect(modes.size).toBeGreaterThan(0);
  });
});

describe('the escort uprising’s rules', () => {
  const escort = () => uprisings('dust-basin').find(c => c.pending!.mode == 'escort')!;

  it('plays escort in teams: the escort rules’ limits, rebels of every faction, ranked', () => {
    const c = escort();
    expect(rulesOf(c)).toMatchObject({
      mode: 'escort',
      bots: BOTS.escort,
      scoreLimit: VIP_DOWNS,
      timeLimit: ESCORT_TIME,
      ranked: true,
      botRoles: { mates: ROLE.MARINE, foes: [...FACTIONS] },
    });
    expect(rulesOf(c)).not.toHaveProperty('waves');
    expect(rulesOf(c)).not.toHaveProperty('champion');
  });

  it('round-trips the store mid-fight, and a reload plays the same match', () => {
    const c = escort();
    const kept = new Map<string, string>();
    const store = {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    };
    save(c, store);
    const back = load(store)!;
    expect(back.pending).toEqual(c.pending);
    expect(rulesOf(back)).toEqual(rulesOf(c));
  });

  it('survives a save, and counts as a match played', () => {
    const c = escort();
    expect(parse(JSON.parse(JSON.stringify(c)))!.pending).toEqual(c.pending);
    expect(record(c, true).lastMode).toBe('escort');
  });

  it('refuses a mode no uprising draws from a save', () => {
    const f = JSON.parse(JSON.stringify(escort()));
    f.pending.mode = 'zone';
    expect(parse(f)).toBeUndefined();
  });
});
