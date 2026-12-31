// The offensive in the conquest (the user, 2026-12-20): drawn on Highline's and, since lot 4
// (2026-12-20), Tranquility's territories alone, since lot 5 Landfall's but its capital's,
// never twice in a row, saved, and its armies, budgets and stars.
import { describe, expect, it } from 'vitest';
import { KITS, ROLE, kitOf } from '../../../shared/kit';
import { openOf } from '../../../shared/gen/open';
import { ARMOR_MAX, SUPER_ARMOR } from '../../../shared/constants/health';
import { RANK_MAX, SQUAD_UNLOCKS, UNLOCKS } from '../../../shared/rank/data';
import { armorOf } from '../../../shared/rank/ladder';
import { DROP_RANK, FOG_R, SIGHT_R, SQUAD_TYPES, WOUNDS } from '../../../shared/tactics/data';
import { CAPITAL, FACTIONS, NEUTRAL, POOLS, TERRITORIES } from '../data';
import { modeFrom, offensiveOn } from '../enemy';
import { attack, begin, record } from '../state';
import { parse } from '../store';
import type { Conquest, Pending } from '../types';
import { armyOf, enemyBudget, offensiveOf, offensiveStars, playerBudget } from './army';
import { ENEMY_BUDGETS, ENEMY_RANKS, KINDS, PLAYER_BUDGET, RANK_TRAITS, SQUAD_RANK } from './data';

const offering = (c: Conquest, id: string): Conquest => ({ ...c, offered: [id] });
const highline = TERRITORIES.filter(t => t.region == 'highline').map(t => t.id);
const lesser = highline.filter(id => id != CAPITAL[ROLE.MARINE]);
const moon = TERRITORIES.filter(t => t.region == 'tranquility').map(t => t.id);
const seraph = TERRITORIES.filter(t => t.region == 'seraphfall').map(t => t.id);
const beach = TERRITORIES.filter(t => t.region == 'landfall').map(t => t.id);
const OPEN = ['highline', 'tranquility', 'seraphfall', 'landfall'];
const elsewhere = TERRITORIES.filter(t => !OPEN.includes(t.region)).map(t => t.id);

/** A conquest of `role` fighting `pending`, the territory set to its owner. */
const fighting = (role: number, pending: Pending, owner: number): Conquest => {
  const c = begin(role, 1, 5);
  return {
    ...c,
    phase: 'fight',
    offered: [],
    owners: { ...c.owners, [pending.territory]: owner },
    pending,
  };
};

describe('conquest offensive', () => {
  it('may be drawn on Highline, Tranquility and Landfall’s lesser territories alone', () => {
    expect(highline.every(offensiveOn)).toBe(true);
    expect(moon.length).toBeGreaterThan(0);
    expect(moon.every(offensiveOn)).toBe(true);
    // Seraphfall's since the Seraphfall lot (2026-12-20).
    expect(seraph.length).toBeGreaterThan(0);
    expect(seraph.every(offensiveOn)).toBe(true);
    // Landfall's generated territories; its capital plays the assault (data.ts capitalMode()).
    expect(beach.filter(offensiveOn)).toEqual(beach.filter(id => id != CAPITAL[ROLE.HUNTER]));
    expect(beach.filter(offensiveOn)).toHaveLength(2);
    expect(elsewhere.some(offensiveOn)).toBe(false);
    for (const pool of [POOLS.rival, POOLS.counter]) {
      const on = new Set<string>();
      const off = new Set<string>();
      for (let rng = 0; rng < 200; rng++) {
        on.add(modeFrom({ ...begin(ROLE.NINJA, 0, 1), rng }, pool, lesser[0]));
        off.add(modeFrom({ ...begin(ROLE.NINJA, 0, 1), rng }, pool, elsewhere[0]));
      }
      // The landing is Landfall's alone (enemy.ts landingOn()).
      expect([...on].sort()).toEqual([...pool].filter(m => m != 'assault').sort());
      expect(off.has('offensive')).toBe(false);
    }
  });

  it('turns up in a rival attack on Highline, never twice in a row', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const c = begin(ROLE.NINJA, 0, seed);
      const id = lesser[seed % lesser.length];
      expect(c.owners[id]).toBe(ROLE.MARINE);
      seen.add(attack(offering(c, id), id).pending!.mode);
      const again = attack({ ...offering(c, id), lastMode: 'offensive' }, id);
      expect(again.pending!.mode).not.toBe('offensive');
    }
    expect([...seen].sort()).toEqual([...POOLS.rival].filter(m => m != 'assault').sort());
  });

  it('keeps a saved offensive and its last mode, and refuses one off Highline', () => {
    const c = fighting(
      ROLE.MARINE,
      { territory: lesser[0], kind: 'counter', mode: 'offensive', enemy: ROLE.NINJA },
      ROLE.MARINE,
    );
    const back = parse(JSON.parse(JSON.stringify({ ...c, lastMode: 'offensive' })))!;
    expect(back.pending).toEqual(c.pending);
    expect(back.lastMode).toBe('offensive');
    const off = elsewhere.find(id => c.owners[id] == NEUTRAL)!;
    const wrong = fighting(
      ROLE.MARINE,
      { territory: off, kind: 'counter', mode: 'offensive', enemy: ROLE.NINJA },
      ROLE.MARINE,
    );
    expect(parse(JSON.parse(JSON.stringify(wrong)))).toBeUndefined();
    // Its record remembers the mode, so the next draw differs.
    expect(record(c, true).lastMode).toBe('offensive');
  });

  it('gives the player 240 + 15 a rank + 10 a territory held, 400 at most', () => {
    const c = begin(ROLE.MARINE, 0, 2);
    const n = TERRITORIES.filter(t => c.owners[t.id] == c.role).length;
    expect(playerBudget(c, 1)).toBe(240 + 15 + 10 * n);
    expect(playerBudget(c, 4)).toBe(240 + 60 + 10 * n);
    const all = { ...c, owners: Object.fromEntries(TERRITORIES.map(t => [t.id, c.role])) };
    expect(playerBudget(all, 10)).toBe(PLAYER_BUDGET.max);
    expect(enemyBudget(c)).toBe(ENEMY_BUDGETS[0]);
    expect(enemyBudget(all)).toBe(ENEMY_BUDGETS.at(-1));
  });

  it("fields each faction's class alone, in three kinds, with what its rank unlocks", () => {
    const key: Record<number, 'marine' | 'ninja' | 'hunter'> = {
      [ROLE.MARINE]: 'marine',
      [ROLE.NINJA]: 'ninja',
      [ROLE.HUNTER]: 'hunter',
    };
    for (const role of FACTIONS) {
      for (let rank = 1; rank <= 10; rank++) {
        const army = armyOf(role, rank);
        expect(army.map(k => k.name)).toEqual(['Assault', 'Scouts', 'Heavy']);
        const unlocks = SQUAD_UNLOCKS[key[role]] as Record<string, number>;
        for (const k of army) {
          expect(k.role).toBe(role);
          expect(k.rank).toBe(Math.max(rank, SQUAD_RANK));
          expect(k.weapons!.length).toBeGreaterThan(0);
          expect(k.weapons!.every(w => unlocks[w] <= k.rank)).toBe(true);
        }
      }
    }
    // Troops, not the hero: at rank 1 the line carries its rifle, bow or harpoon (SQUAD_RANK).
    expect(armyOf(ROLE.MARINE, 1)[0].weapons).toContain('rifle');
    expect(armyOf(ROLE.NINJA, 1)[0].weapons).toContain('yumi');
    expect(armyOf(ROLE.HUNTER, 1)[0].weapons).toContain('harpoon');
    // The heavy guns once unlocked: the marine's flak and rocket at rank 7.
    expect(armyOf(ROLE.MARINE, 7)[2].weapons).toEqual(['flak', 'rocket', 'rifle']);
  });

  it('gives each kind its role, and says so on its card (the user, 2026-12-24)', () => {
    for (const role of FACTIONS) {
      const [assault, scouts, heavy] = armyOf(role, 7);
      expect(assault).toMatchObject({ capture: 1.5 });
      expect(assault.eyes).toBeUndefined();
      expect(scouts.eyes!.near).toBeGreaterThan(FOG_R);
      expect(scouts.eyes!.far).toBeGreaterThan(SIGHT_R);
      expect([scouts.capture, heavy.capture, heavy.eyes]).toEqual([
        undefined,
        undefined,
        undefined,
      ]);
    }
    expect(armyOf(ROLE.MARINE, 7).map(k => k.about)).toEqual([
      'Four marines, quick to take a point: rifle, pistol, laser sabre.',
      'Three marines, fast and far-sighted, but frail: pistol, laser sabre, rail.',
      'Four marines, slow and well armoured: flak, rocket, rifle.',
    ]);
    // The default kinds, the demo's and the multiplayer's, are their classes as they are.
    expect(SQUAD_TYPES.some(k => k.trait || k.capture || k.eyes)).toBe(false);
  });

  it('balances the classes by their traits (the user, 2026-12-25)', () => {
    const traits = (role: number) => armyOf(role, 7).map(k => k.trait);
    // The marine is the reference: his are the traits of 2026-12-24.
    expect(traits(ROLE.MARINE)).toEqual([
      undefined,
      { pace: 1.2, health: 0.875 },
      { pace: 0.85, armor: 2 },
    ]);
    // The same objects each time: a kit is built once for each (kitOf()).
    for (const role of FACTIONS) {
      for (let rank = SQUAD_RANK; rank <= RANK_MAX; rank++) {
        const own = RANK_TRAITS[rank]?.[role] ?? traits(role);
        own.forEach((t, i) => expect(armyOf(role, rank)[i].trait).toBe(t));
      }
    }
    // One exception alone: the ninja of rank 5, before the marine's rail gun, is less tough.
    expect(Object.entries(RANK_TRAITS).map(([r, by]) => [+r, Object.keys(by).map(Number)])).toEqual(
      [[5, [ROLE.NINJA]]],
    );
    expect(UNLOCKS.marine.rail).toBe(6);
    const health = (rank: number) => armyOf(ROLE.NINJA, rank).map(k => k.trait!.health!);
    health(5).forEach((h, i) => expect(h).toBeLessThan(health(6)[i]));
  });

  it('kills no fresh fighter in one hit, of any class, kind and rank', () => {
    for (const role of FACTIONS) {
      for (let rank = SQUAD_RANK; rank <= RANK_MAX; rank++) {
        const [assault, scouts, heavy] = armyOf(role, rank).map(({ trait }) => {
          const { hp, plate = 0 } = kitOf(role, {}, undefined, undefined, trait);
          const armor = Math.min(ARMOR_MAX, armorOf(rank)) + plate;
          // Whole points, within the wire's five bits of health and the armour's top.
          expect(hp).toBe(Math.round(KITS[role].hp * (trait?.health ?? 1)));
          expect(KITS[role].hp * (trait?.health ?? 1)).toBe(hp);
          expect(hp).toBeLessThan(32);
          expect(armor).toBeLessThanOrEqual(SUPER_ARMOR);
          expect(hp + armor).toBeGreaterThan(WOUNDS.most!);
          return { total: hp + armor, pace: trait?.pace ?? 1 };
        });
        // The Scouts the frailest and fastest of their class, the Heavy the toughest and slowest.
        expect(scouts.total).toBeLessThan(assault.total);
        expect(assault.total).toBeLessThan(heavy.total);
        expect(scouts.pace).toBeGreaterThan(assault.pace);
        expect(assault.pace).toBeGreaterThan(heavy.pace);
      }
    }
  });

  it("drops the troops at the tactics page's DROP_RANK at least", () => {
    expect(SQUAD_RANK).toBe(DROP_RANK);
    expect(ENEMY_RANKS.every(r => r >= SQUAD_RANK)).toBe(true);
  });

  it("keeps the tactics page's squad sizes and costs", () => {
    expect(KINDS.map(k => [k.name, k.size, k.cost])).toEqual(
      SQUAD_TYPES.map(k => [k.name, k.size, k.cost]),
    );
  });

  it('plays the rival on attack and on counter, a counter as a defence', () => {
    const a = offensiveOf(
      fighting(
        ROLE.NINJA,
        { territory: lesser[0], kind: 'attack', mode: 'offensive', enemy: ROLE.MARINE },
        ROLE.MARINE,
      ),
      3,
    );
    expect(a.map).toBe('highline');
    expect(a.open).toBeTypeOf('number');
    expect(a.player.kinds.every(k => k.role == ROLE.NINJA)).toBe(true);
    expect(a.enemy.kinds.every(k => k.role == ROLE.MARINE)).toBe(true);
    expect('defend' in a).toBe(false);
    // The conquest's level (fighting()'s 1) is the rival's.
    expect(a.foeSkill).toBe(1);
    expect([a.heroRank, a.readout]).toEqual([3, false]);
    expect(a.player.kinds[0].rank).toBe(SQUAD_RANK);
    expect(a.enemy.kinds[0].rank).toBe(ENEMY_RANKS[0]);
    const d = offensiveOf(
      fighting(
        ROLE.MARINE,
        { territory: CAPITAL[ROLE.MARINE], kind: 'counter', mode: 'offensive', enemy: ROLE.HUNTER },
        ROLE.MARINE,
      ),
      3,
    );
    expect(d.defend).toBe(true);
    // A capital too plays an open map (the user, 2026-12-23).
    expect(d.open).toBeTypeOf('number');
    expect(d.enemy.kinds.every(k => k.role == ROLE.HUNTER)).toBe(true);
  });

  it('plays an open map of the region on all four, the same one after a reload (the user, 2026-12-23)', () => {
    for (const id of [lesser[0], moon[0], seraph[0], CAPITAL[ROLE.MARINE]].concat(
      beach.filter(offensiveOn)[0],
    )) {
      const region = TERRITORIES.find(t => t.id == id)!.region;
      const c = fighting(
        ROLE.NINJA,
        { territory: id, kind: 'counter', mode: 'offensive', enemy: ROLE.HUNTER },
        ROLE.NINJA,
      );
      const { map, open } = offensiveOf(c, 3);
      expect(map).toBe(region);
      const look = openOf(map!, open)?.look;
      expect(look).toMatch(/^open:/);
      // The save carries no field of its own for it: one made before plays an open map too.
      const saved = JSON.parse(JSON.stringify(c)) as unknown;
      expect(offensiveOf(parse(saved)!, 3).open).toBe(open);
      // The next one in the region has another look (the user, 2026-12-18).
      const next = record(c, true);
      expect(next.looks?.[region]).toBe(look);
      const again = { ...c, looks: next.looks! };
      expect(openOf(map!, offensiveOf(again, 3).open)?.look).not.toBe(look);
    }
  });

  it('earns a star for no squad lost, a win before the clock, the hero never down', () => {
    const win = { won: true, reason: 'points', squadsLost: 0, heroDowns: 0 } as const;
    expect(offensiveStars(win)).toBe(0b111);
    expect(offensiveStars({ ...win, squadsLost: 1 })).toBe(0b110);
    expect(offensiveStars({ ...win, reason: 'time' })).toBe(0b101);
    expect(offensiveStars({ ...win, reason: 'wipe' })).toBe(0b111);
    expect(offensiveStars({ ...win, heroDowns: 2 })).toBe(0b011);
    expect(offensiveStars({ ...win, won: false })).toBe(0);
  });
});
