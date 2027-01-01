import { describe, expect, it } from 'vitest';
import { REVOLT, REVOLT_WORLD } from '../../../test/revolt';
import type { WeakState } from '../../shared/weak/state';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import type { WeakScene } from '../render/scene';
import type { Pieces } from '../render/store';
import { uprisingRules } from '../conquest/uprising';
import { begin } from '../conquest/state';
import { ROLE } from '../../shared/kit';
import { isUprising } from '../../shared/uprising';
import { Verts } from '../verts';
import { SINK } from './data';
import { REVOLT_ARENA } from '../../shared/revolt/arena';
import { createMasts, createRelays } from './relays';

const scene = (...open: number[]): WeakScene => ({
  spots: build(REVOLT_WORLD).weak!.map((s, k): WeakState => ({ ...s, open: open.includes(k) })),
  told: [],
});

describe('an uprising’s relays drawn', () => {
  const draws = createRelays(REVOLT);
  const frame = (s: WeakScene | undefined, now: number) => {
    const pieces: Pieces = [];
    const v = new Verts();
    draws.pieces(pieces, s, [0, 2, 40], now);
    draws.glow(v, now);
    return {
      firsts: pieces.map(p => p.m.first),
      counts: pieces.map(p => p.m.count),
      gate: pieces[3]?.t[1],
      chips: v.length / STRIDE,
    };
  };

  it('swaps a broken one’s piece and throws chips as it breaks, not for one found broken', () => {
    const whole = frame(scene(), 1);
    expect(whole.counts.every(n => n > 0)).toBe(true);
    expect([whole.firsts.length, whole.chips]).toEqual([4, 0]);
    expect(frame(undefined, 1).firsts).toEqual(whole.firsts);
    frame(scene(), 1);
    const hit = frame(scene(1), 1.05);
    expect(hit.firsts.map((f, k) => f !== whole.firsts[k])).toEqual([false, true, false, false]);
    expect(hit.chips).toBeGreaterThan(0);
    const late = createRelays(REVOLT);
    const v = new Verts();
    late.pieces([], scene(0, 1), [0, 2, 40], 1);
    late.glow(v, 1);
    expect(v.length).toBe(0);
  });

  it('sinks the gate, then draws it no more, and shuts it again with a new match', () => {
    frame(scene(), 10);
    expect(frame(scene(0, 1, 2, 3), 11).gate).toBeCloseTo(0);
    expect(frame(scene(0, 1, 2, 3), 11 + SINK / 2).gate).toBeLessThan(-1);
    expect(frame(scene(0, 1, 2, 3), 11 + SINK).firsts).toHaveLength(3);
    expect(frame(scene(), 20).gate).toBeCloseTo(0);
  });
});

describe('the uprising’s rules', () => {
  it('are a ranked room of its own for a conquest’s faction', () => {
    const rules = uprisingRules(begin(ROLE.NINJA, 2, 1));
    expect(isUprising({ mode: rules.mode!, uprising: rules.uprising })).toBe(true);
    expect(rules).toMatchObject({ map: 'revolt', ranked: true });
    expect(rules.maxPlayers).toBeGreaterThanOrEqual(11);
  });
});

describe('the masts as scenery', () => {
  it('draws all three standing, and nothing that breaks', () => {
    const draws = createMasts(REVOLT_ARENA.masts!);
    const pieces: Pieces = [];
    const v = new Verts();
    draws.pieces(pieces, undefined, [0, 2, 40], 1);
    draws.glow(v, 1);
    expect(pieces.length).toBeGreaterThan(0);
    expect(pieces.every(q => q.m.count > 0)).toBe(true);
    expect(v.length).toBe(0);
  });
});
