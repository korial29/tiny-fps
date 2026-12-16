import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { begin, record } from './state';
import { clear, load, parse, save } from './store';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('campaign store', () => {
  it('keeps a campaign across visits and forgets it on clear', () => {
    const store = memory();
    expect(load(store)).toBeUndefined();
    const c = record(record(begin(ROLE.NINJA, 2), false), true);
    save(c, store);
    expect(load(store)).toEqual(c);
    clear(store);
    expect(load(store)).toBeUndefined();
  });

  it('reads nothing from a broken or tampered save', () => {
    const ok = begin(ROLE.MARINE, 4);
    expect(parse(ok)).toEqual(ok);
    for (const bad of [
      null,
      'x',
      { ...ok, role: ROLE.ASTRONAUT },
      { ...ok, skill: 9 },
      { ...ok, stage: 5 },
      { ...ok, lives: 4 },
      { ...ok, lives: 1.5 },
      { ...ok, results: [{ stage: 4, won: true }] },
      { ...ok, results: [{ stage: 0 }] },
    ]) {
      expect(parse(bad)).toBeUndefined();
    }
    const store = memory();
    store.setItem('tiny-fps-campaign', '{oops');
    expect(load(store)).toBeUndefined();
  });

  it('works without storage', () => {
    const none = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(load(none)).toBeUndefined();
    expect(() => save(begin(ROLE.HUNTER, 1), none)).not.toThrow();
    expect(() => clear(none)).not.toThrow();
  });
});
