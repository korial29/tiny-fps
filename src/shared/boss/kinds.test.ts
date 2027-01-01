// The bosses' table (kinds.ts), the Jarl's places and his bars.
import { describe, expect, it } from 'vitest';
import { mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import type { PlayerState } from '../types';
import { build } from '../world';
import { ACT, BARS, PHASE } from './data';
import { JARL_LAIRS } from './jarl/data';
import { BOSSES, BOSS_KINDS, bossIn, bossOf } from './kinds';
import { Throne } from './match';
import { lairOf } from '.';

describe('the bosses', () => {
  it('gives each phase to one boss, with its bar', () => {
    const all = BOSS_KINDS.flatMap(k => BOSSES[k].phases);
    expect(new Set(all).size).toBe(all.length);
    BOSS_KINDS.forEach(k => BOSSES[k].phases.forEach(p => expect(bossIn(p)).toBe(k)));
    // The throne alone has none: nothing hurts the Dictator there.
    all.filter(p => p !== PHASE.THRONE).forEach(p => expect(BARS[p]).toBeGreaterThan(0));
    expect(bossIn(0)).toBeUndefined();
    expect([bossOf(undefined), bossOf('nobody'), bossOf('jarl')]).toEqual([
      'dictator',
      'dictator',
      'jarl',
    ]);
  });

  it('stands the Jarl on the floor of his maps, inside his bounds', () => {
    expect(Object.keys(JARL_LAIRS)).toContain(BOSSES.jarl.map);
    for (const [key, lair] of Object.entries(JARL_LAIRS)) {
      const w = build(mapOf(key, 'boss', undefined, 'jarl'));
      expect(lairOf(key, w.def, 'jarl')).toBe(lair);
      for (const [x, y, z] of [lair.throne, lair.arena]) {
        expect(floorAt(w, x, z, y + 0.5)).toBe(y);
        expect(canStand({ x, y, z } as PlayerState, w)).toBe(true);
        const [x0, z0, x1, z1] = lair.bounds!;
        expect(x > x0 && x < x1 && z > z0 && z < z1).toBe(true);
      }
    }
  });

  it('opens the Jarl’s fight on his cinematic, untouchable, roars once his guards are beaten, and starts it again on a new match', () => {
    const t = new Throne(3, 'jarl');
    expect([t.phase, t.act, t.hp]).toEqual([PHASE.HUNT, ACT.INTRO, BARS[PHASE.HUNT]]);
    t.hurt(50);
    expect(t.hp).toBe(BARS[PHASE.HUNT]);
    t.begin();
    t.hurt(50);
    expect([t.act, t.hp]).toEqual([ACT.ROAR, BARS[PHASE.HUNT]]);
    t.go(ACT.FIGHT);
    t.hurt(50);
    expect(t.hp).toBe(BARS[PHASE.HUNT] - 50);
    t.reset();
    expect([t.phase, t.act, t.hp]).toEqual([PHASE.HUNT, ACT.INTRO, BARS[PHASE.HUNT]]);
  });
});
