import { describe, expect, it } from 'vitest';
import { jail } from '../../src/client/conquest/escape';
import { attack, begin, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { OPENING, TITLE, viewOf } from './view';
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
    expect(OPENING.map(v => viewOf(v, c))).toEqual(['home', 'game', 'intro', 'welcome']);
    expect(OPENING.map(v => viewOf(v, undefined))).toEqual(OPENING.map(() => 'level'));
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

  it('opens the palace once every territory is held, its retry once a fight was tried (2026-12-19)', () => {
    const open: Conquest = { ...c, phase: 'done' };
    expect(viewOf('map', open)).toBe('done');
    expect(viewOf('palace', open)).toBe('palace');
    expect(viewOf('retry', open)).toBe('palace');
    expect(viewOf('victory', open)).toBe('done');
    expect(viewOf('credits', open)).toBe('done');
    const tried: Conquest = { ...open, palace: { tries: 1, won: false } };
    expect(viewOf('palace', tried)).toBe('retry');
    expect(viewOf('map', tried)).toBe('retry');
    expect(viewOf('done', tried)).toBe('done');
    expect(viewOf('palace', c)).toBe('map');
  });

  it('shows the victory, then the credits when asked, once the Dictator is beaten', () => {
    const beaten: Conquest = { ...c, phase: 'done', palace: { tries: 2, won: true } };
    for (const want of ['map', 'palace', 'retry', 'done', 'victory'] as View[]) {
      expect(viewOf(want, beaten)).toBe('victory');
    }
    expect(viewOf('credits', beaten)).toBe('credits');
    expect(viewOf('victory', { ...c, phase: 'over' })).toBe('over');
    expect(viewOf('victory', c)).toBe('map');
    expect(viewOf('credits', c)).toBe('map');
  });

  it('keeps a prisoner to the prologue and the escape, whatever he asks (docs/ESCAPE.md)', () => {
    const jailed = jail(c);
    expect(viewOf('home', jailed)).toBe('home');
    expect(viewOf('game', jailed)).toBe('game');
    expect(viewOf('intro', jailed)).toBe('intro');
    for (const want of ['level', 'escape', 'promotion', 'welcome', 'map', 'briefing'] as View[]) {
      expect(viewOf(want, jailed, { attack: true })).toBe('escape');
    }
    expect(viewOf('escape', c)).toBe('map');
    expect(viewOf('promotion', c)).toBe('promotion');
    expect(viewOf('promotion', { ...c, phase: 'over' })).toBe('over');
  });

  it('titles every screen', () => {
    expect(Object.keys(TITLE)).toHaveLength(16);
  });
});
