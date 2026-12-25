import { describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../shared/boss/data';
import { WHOLE } from '../../shared/boss/stones';
import type { BossState } from '../../shared/types';
import { BASE, BIG_HIT, JUMP, TAU } from './data';
import type { Stir } from './data';
import { createExcitement } from './excite';

const boss = (phase: number, wave = 1, left = 3, hp = 120): BossState => ({
  phase,
  wave,
  left,
  hp,
  act: ACT.FIGHT,
  t: 0,
  foe: -1,
  strikes: [],
  stones: WHOLE,
  bursts: [],
});
const setup = () => {
  const e = createExcitement();
  const stirs: [Stir, number][] = [];
  e.on((s, t) => stirs.push([s, t]));
  return { e, stirs };
};

describe('the crowd’s excitement at the Dictator’s fight', () => {
  it('is calm outside the fight and stirs at nothing there', () => {
    const { e, stirs } = setup();
    e.see({ boss: undefined, up: 4, won: false }, 1);
    e.see({ boss: undefined, up: 2, won: true }, 2);
    expect(e.level(3)).toBe(BASE);
    expect(stirs).toEqual([]);
  });

  it('laughs as the first wave starts, then falls back to calm over a few seconds', () => {
    const { e, stirs } = setup();
    e.see({ boss: boss(PHASE.THRONE), up: 4, won: false }, 10);
    expect(stirs).toEqual([['laugh', 10]]);
    expect(e.level(10)).toBeCloseTo(BASE + JUMP.laugh, 9);
    expect(e.level(10 + TAU)).toBeCloseTo(BASE + JUMP.laugh / Math.E, 9);
    expect(e.level(10 + 3)).toBeLessThan(BASE + 0.1 * JUMP.laugh);
    expect(e.level(10 + 3)).toBeGreaterThan(BASE);
  });

  it('jumps on each event: a guard down, a new wave, a red falling, a phase, a big hit', () => {
    const { e, stirs } = setup();
    e.see({ boss: boss(1, 1, 3), up: 4, won: false }, 0);
    e.see({ boss: boss(1, 1, 2), up: 4, won: false }, 10);
    e.see({ boss: boss(1, 2, 4), up: 4, won: false }, 20);
    e.see({ boss: boss(1, 2, 4), up: 3, won: false }, 30);
    e.see({ boss: boss(1, 2, 4), up: 4, won: false }, 35);
    e.see({ boss: boss(2, 3, 0, 120), up: 4, won: false }, 40);
    e.see({ boss: boss(2, 3, 0, 120 - BIG_HIT + 1), up: 4, won: false }, 50);
    e.see({ boss: boss(2, 3, 0, 120 - 2 * BIG_HIT), up: 4, won: false }, 60);
    expect(stirs.map(([s]) => s)).toEqual(['laugh', 'guard', 'laugh', 'laugh', 'phase', 'hit']);
  });

  it('adds jumps up to 1 at most', () => {
    const { e } = setup();
    e.see({ boss: boss(1), up: 4, won: false }, 0);
    e.see({ boss: boss(2), up: 4, won: false }, 0.1);
    e.see({ boss: boss(3), up: 4, won: false }, 0.2);
    expect(e.level(0.2)).toBe(1);
  });

  it('holds 1 from the win, which it tells once', () => {
    const { e, stirs } = setup();
    e.see({ boss: boss(3, 3, 0, 5), up: 4, won: false }, 0);
    e.see({ boss: boss(3, 3, 0, 0), up: 4, won: true }, 5);
    e.see({ boss: boss(3, 3, 0, 0), up: 2, won: true }, 6);
    expect(e.won).toBe(true);
    expect(e.level(100)).toBe(1);
    expect(stirs.filter(([s]) => s === 'win')).toEqual([['win', 5]]);
  });
});
