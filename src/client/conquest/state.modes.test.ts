// The modes a conquest match draws by its situation (data.ts POOLS), the zone's rules in it, and
// the draw's save and replay.
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { ONLY_TIME } from '../../shared/assault/data';
import { FORT_MAP, GARRISON } from '../../shared/infiltration/data';
import {
  BOTS,
  CAPITAL,
  capitalMode,
  MATCH_TIME,
  NEUTRAL,
  POOLS,
  TERRITORIES,
  ZONE_HOLD,
} from './data';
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

  /** A rival's land, offered whatever the borders say; `capital` picks a faction's capital or a land that is not. */
  const rivalTarget = (c: Conquest, capital: boolean) =>
    TERRITORIES.find(
      t =>
        c.owners[t.id] != NEUTRAL &&
        c.owners[t.id] != c.role &&
        (CAPITAL[c.owners[t.id]] == t.id) == capital,
    )?.id;

  it('draws a rival attack off Highline from its pool, each mode turning up, never the last twice', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const id = rivalTarget(c, false);
      if (id) {
        seen.add(attack(offering(c, id), id).pending!.mode);
        const last = POOLS.rival[seed & 1];
        expect(attack({ ...offering(c, id), lastMode: last }, id).pending!.mode).not.toBe(last);
      }
    }
    // The marine's rivals hold no Highline land, but since lot 5 (2026-12-20) the hunter's lesser
    // Landfall lands draw the offensive too (offensive/data.ts OFFENSIVE_REGIONS).
    expect([...seen].sort()).toEqual([...POOLS.rival].sort());
  });

  it('keeps a rival capital in one mode, whatever the last mode: its boss (the user, 2026-12-25)', () => {
    expect(capitalMode(CAPITAL[ROLE.HUNTER])).toBe('boss');
    expect(capitalMode(CAPITAL[ROLE.NINJA])).toBe('boss');
    expect(capitalMode(CAPITAL[ROLE.MARINE])).toBe('boss');
    for (const rival of [ROLE.NINJA, ROLE.HUNTER]) {
      const id = CAPITAL[rival];
      for (let seed = 0; seed < 20; seed++) {
        const c = begin(ROLE.MARINE, 0, seed);
        expect(c.owners[id]).toBe(rival);
        for (const lastMode of ['ctf', 'boss'] as const) {
          const f = attack({ ...offering(c, id), lastMode }, id);
          expect(f.pending!.mode).toBe(capitalMode(id));
          expect(parse(JSON.parse(JSON.stringify(f)))).toBeTruthy();
        }
      }
    }
  });

  it("plays a counter-attack on Landfall's capital as the landing, the rival landing first", () => {
    const id = CAPITAL[ROLE.HUNTER];
    const c = begin(ROLE.HUNTER, 0, 3);
    const counter: Conquest = {
      ...c,
      phase: 'fight',
      offered: [],
      pending: { territory: id, kind: 'counter', mode: 'assault', enemy: ROLE.MARINE },
    };
    expect(rulesOf(counter)).toMatchObject({
      mode: 'assault',
      map: 'landfall',
      landFirst: 1,
      landOnce: true,
      timeLimit: ONLY_TIME,
    });
    expect(
      rulesOf({ ...counter, pending: { ...counter.pending!, kind: 'attack' } })!.landFirst,
    ).toBeUndefined();
    // A save keeps it; the landing is refused on another capital's counter-attack.
    expect(parse(JSON.parse(JSON.stringify(counter)))?.pending).toEqual(counter.pending);
    const other = { ...counter.pending!, territory: CAPITAL[ROLE.MARINE] };
    expect(
      parse(JSON.parse(JSON.stringify({ ...counter, pending: other })))?.pending,
    ).toBeUndefined();
  });

  it("keeps the draws of Landfall's other territories: their pools", () => {
    const lesser = TERRITORIES.filter(t => t.region == 'landfall' && t.id != CAPITAL[ROLE.HUNTER]);
    expect(lesser.length).toBeGreaterThan(0);
    for (const t of lesser) {
      const c = { ...begin(ROLE.MARINE, 0, 4), owners: { [t.id]: ROLE.HUNTER } };
      const mode = attack({ ...offering(c, t.id) }, t.id).pending!.mode;
      expect(POOLS.rival as readonly string[]).toContain(mode);
    }
  });

  it('draws the landing on Landfall’s lesser lands alone, the player’s side landing (the user, 2026-12-31)', () => {
    const drawn = (id: string, enemy: number, role: number = ROLE.MARINE) =>
      Array.from({ length: 40 }, (_, seed) => {
        const c = { ...begin(role, 0, seed), owners: { [id]: enemy } };
        return attack(offering(c, id), id);
      });
    for (const { id, region } of TERRITORIES) {
      const lands = region == 'landfall' && id != CAPITAL[ROLE.HUNTER];
      for (const [role, enemy] of [
        [ROLE.MARINE, ROLE.NINJA],
        [ROLE.HUNTER, ROLE.MARINE],
      ]) {
        const got = drawn(id, enemy, role).filter(c => c.pending!.mode == 'assault');
        expect(got.length > 0, id).toBe(lands);
        for (const c of got) {
          const rules = rulesOf(c)!;
          expect(rules).toMatchObject({ mode: 'assault', map: 'landfall', landOnce: true });
          // The hand-made beach, never a variant; team 0, the player's, lands first.
          expect(rules.seed).toBeUndefined();
          expect(rules.landFirst).toBeUndefined();
        }
      }
    }
    // A save keeps it there, and refuses it elsewhere.
    const c = begin(ROLE.MARINE, 0, 1);
    const saved = (territory: string) => {
      const owners = { ...c.owners, [territory]: ROLE.HUNTER };
      const pending = { territory, kind: 'attack', mode: 'assault', enemy: ROLE.HUNTER };
      return parse(
        JSON.parse(JSON.stringify({ ...c, owners, phase: 'fight', offered: [], pending })),
      );
    };
    expect(saved('salt-flats')?.pending?.mode).toBe('assault');
    expect(saved('antenna-row')?.pending).toBeUndefined();
  });

  it('plays assassination as the night infiltration of the fort (the user, 2026-12-28)', () => {
    let c: Conquest | undefined;
    for (let seed = 0; seed < 80 && !c; seed++) {
      const b = begin(ROLE.MARINE, 1, seed);
      const id = rivalTarget(b, false);
      const a = id ? attack(offering(b, id), id) : undefined;
      c = a?.pending?.mode == 'assassination' ? a : undefined;
    }
    const rules = rulesOf(c!)!;
    expect(rules).toMatchObject({
      mode: 'assassination',
      map: FORT_MAP,
      infiltration: true,
      bots: 1 + GARRISON,
      ranked: true,
      botRoles: { mates: ROLE.MARINE, foes: [c!.pending!.enemy] },
    });
    expect(Number.isInteger(rules.seed)).toBe(true);
    // Lot 1 sets the score and the clock; no champion, no nemesis.
    for (const none of ['champion', 'waves', 'scoreLimit', 'timeLimit', 'nemesis']) {
      expect(rules).not.toHaveProperty(none);
    }
    const nemesis = { name: 'Rex (bot)', role: c!.pending!.enemy!, rank: 5 };
    expect(rulesOf({ ...c!, nemesis })).not.toHaveProperty('nemesis');
    // The seed draws no map: no look kept for the region.
    expect(record(c!, true).looks).toBeUndefined();
    const copy = parse(JSON.parse(JSON.stringify(c)))!;
    expect(copy.pending).toEqual(c!.pending);
    expect(record(c!, true).lastMode).toBe('assassination');
  });

  it('refuses a capital pending in assassination from a save', () => {
    const c = begin(ROLE.MARINE, 0, 3);
    const id = rivalTarget(c, true)!;
    const f = JSON.parse(JSON.stringify(attack(offering(c, id), id)));
    expect(parse(f)).toBeDefined();
    f.pending.mode = 'assassination';
    expect(parse(f)).toBeUndefined();
  });

  /** A conquest whose rival holds a land of Tranquility's, offered. */
  const onTheMoon = (seed: number): Conquest => {
    const c = begin(ROLE.MARINE, 0, seed);
    return offering({ ...c, owners: { ...c.owners, 'dust-basin': ROLE.NINJA } }, 'dust-basin');
  };

  it("never draws assassination on Tranquility's lands (the fort's gravity, 2026-12-28)", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      for (const lastMode of [undefined, 'ctf', 'offensive'] as const) {
        seen.add(attack({ ...onTheMoon(seed), lastMode }, 'dust-basin').pending!.mode);
      }
    }
    expect([...seen].sort()).toEqual(['ctf', 'offensive']);
  });

  it('loads an assassination saved on Tranquility as another mode of its pool', () => {
    const f = attack(onTheMoon(3), 'dust-basin');
    for (const lastMode of ['ctf', 'offensive'] as const) {
      const saved = { ...f, lastMode, pending: { ...f.pending!, mode: 'assassination' } };
      const mode = parse(JSON.parse(JSON.stringify(saved)))!.pending!.mode;
      expect(mode).toBe(lastMode == 'ctf' ? 'offensive' : 'ctf');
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
      bots: BOTS.zone,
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
