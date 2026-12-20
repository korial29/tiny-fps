import { describe, expect, it } from 'vitest';
import { attack, begin, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { TITLE, viewOf } from './view';
import type { View } from './view';

describe('viewOf', () => {
  const c = begin(ROLE.NINJA, 3, 11);
  const fighting = attack(c, targets(c)[0]);

  it('starts a conquest at its level, then its faction once a level is picked', () => {
    expect(viewOf('map', undefined)).toBe('level');
    expect(viewOf('faction', undefined)).toBe('level');
    expect(viewOf('faction', undefined, { skill: true })).toBe('faction');
    expect(viewOf('briefing', undefined, { skill: true, attack: true })).toBe('level');
  });

  it('shows the map where a saved conquest is asked the level or the faction', () => {
    expect(viewOf('level', c)).toBe('map');
    expect(viewOf('faction', c)).toBe('map');
    expect((['intro', 'map'] as View[]).map(v => viewOf(v, c))).toEqual(['intro', 'map']);
  });

  it('shows the briefing only with a match waiting: a saved defence or a picked attack', () => {
    expect(viewOf('briefing', c)).toBe('map');
    expect(viewOf('briefing', c, { attack: true })).toBe('briefing');
    expect(viewOf('briefing', fighting)).toBe('briefing');
    expect(viewOf('map', fighting)).toBe('map');
  });

  it('shows the end of a lost or a won conquest whatever was asked', () => {
    const lost: Conquest = { ...c, phase: 'over' };
    const won: Conquest = { ...c, phase: 'done' };
    expect(viewOf('briefing', lost)).toBe('over');
    expect(viewOf('map', won)).toBe('done');
  });

  it('shows the victory over the Dictator only for a won conquest, when asked (2026-12-20)', () => {
    expect(viewOf('victory', { ...c, phase: 'done' })).toBe('victory');
    expect(viewOf('victory', { ...c, phase: 'over' })).toBe('over');
    expect(viewOf('victory', c)).toBe('map');
  });

  it('titles every screen', () => {
    expect(Object.keys(TITLE)).toHaveLength(8);
  });
});
