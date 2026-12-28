import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { jail } from './escape';
import { attack, begin, record, targets } from './state';
import { glyphs, withStars } from './stars';
import { clear, load, parse, save } from './store';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

const played = () => {
  let c = begin(ROLE.NINJA, 2, 12);
  for (let i = 0; i < 6; i++) {
    c = c.phase == 'pick' ? attack(c, targets(c)[0]) : record(c, i % 2 == 0);
  }
  return c;
};

describe('conquest store', () => {
  it('keeps a conquest across visits, mid-fight included, and forgets it on clear', () => {
    const store = memory();
    expect(load(store)).toBeUndefined();
    for (const c of [
      begin(ROLE.MARINE, 1, 3),
      played(),
      attack(begin(ROLE.HUNTER, 0, 9), targets(begin(ROLE.HUNTER, 0, 9))[0]),
    ]) {
      save(c, store);
      expect(load(store)).toEqual(JSON.parse(JSON.stringify(c)));
    }
    clear(store);
    expect(load(store)).toBeUndefined();
  });

  it('reads nothing from a broken or tampered save', () => {
    const ok = begin(ROLE.MARINE, 4, 6);
    expect(parse(ok)).toEqual(ok);
    const fight = attack(ok, targets(ok)[0]);
    expect(parse(fight)).toEqual(fight);
    const owners = (o: Record<string, number>) => ({ ...ok, owners: { ...ok.owners, ...o } });
    for (const bad of [
      null,
      'x',
      { ...ok, role: ROLE.XENO },
      { ...ok, skill: 9 },
      { ...ok, seed: 1.5 },
      { ...ok, rng: 'a' },
      { ...ok, phase: 'won' },
      { ...ok, turn: -1 },
      { ...ok, turn: 2 },
      owners({ 'dust-basin': 7 }),
      owners({ nowhere: 0 }),
      { ...ok, owners: undefined },
      { ...ok, offered: ['cinder-roof'] },
      { ...ok, offered: [] },
      { ...ok, offered: [...ok.offered, ...ok.offered] },
      { ...ok, taken: { 'dust-basin': 0 } },
      { ...ok, log: [[{ territory: 'x', from: 0, to: 1, cause: 'attack' }]] },
      { ...ok, log: [[{ territory: 'dust-basin', from: 0, to: 1, cause: 'magic' }]] },
      { ...ok, phase: 'fight' },
      { ...fight, pending: { ...fight.pending, mode: 'survival' } },
      { ...fight, pending: { ...fight.pending, territory: 'cinder-roof' } },
      { ...fight, pending: { ...fight.pending, kind: 'raid' } },
      { ...fight, offered: ['dust-basin'] },
      { ...ok, phase: 'done' },
      { ...ok, phase: 'over' },
      { ...ok, pending: fight.pending },
    ]) {
      expect(parse(bad)).toBeUndefined();
    }
    const store = memory();
    store.setItem('tiny-fps-conquest', '{oops');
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
    expect(() => save(begin(ROLE.HUNTER, 1, 1), none)).not.toThrow();
    expect(() => clear(none)).not.toThrow();
  });

  it('keeps the win streak, and loads an older save as 0', () => {
    let c = begin(ROLE.MARINE, 1, 3);
    c = record(attack(c, targets(c)[0]), true);
    expect(c.streak).toBe(1);
    expect(parse(JSON.parse(JSON.stringify(c)))?.streak).toBe(1);
    const old = JSON.parse(JSON.stringify(c));
    delete old.streak;
    expect(parse(old)?.streak).toBe(0);
    old.streak = -2;
    expect(parse(old)?.streak).toBe(0);
  });

  it('keeps the forecast, and loads an older save without one', () => {
    const c = begin(ROLE.MARINE, 1, 3);
    expect(c.forecast).toBeDefined();
    expect(parse(JSON.parse(JSON.stringify(c)))?.forecast).toEqual(c.forecast);
    const old = JSON.parse(JSON.stringify(c));
    delete old.forecast;
    expect(parse(old)).toBeDefined();
    expect(parse(old)?.forecast).toBeUndefined();
    old.forecast = { territory: 'dust-basin', kind: 'counter', mode: 'deathmatch' };
    expect(parse(old)?.forecast).toBeUndefined();
  });
});

describe('stars', () => {
  it('round-trips, merges the best of each star, and loads an old save without them', () => {
    const store = memory();
    let c = attack(begin(ROLE.MARINE, 1, 3), targets(begin(ROLE.MARINE, 1, 3))[0]);
    const id = c.pending!.territory;
    c = record(c, true, 0b001);
    expect(c.stars).toEqual({ [id]: 1 });
    save(c, store);
    expect(load(store)?.stars).toEqual({ [id]: 1 });
    expect(withStars(c, id, 0b110).stars).toEqual({ [id]: 7 });
    expect(withStars(c, id, 0b001)).toBe(c);
    expect(withStars(c, id, 0)).toBe(c);
    expect(glyphs(5)).toBe('★☆★');
    const old = begin(ROLE.MARINE, 1, 3);
    save(old, store);
    expect(load(store)?.stars).toBeUndefined();
    save({ ...old, stars: { nowhere: 1, [id]: 9, [old.offered[0]]: 3 } }, store);
    expect(load(store)?.stars).toEqual({ [old.offered[0]]: 3 });
  });
});

describe('the escape in the save', () => {
  it('keeps the escape still to do, before the first turn alone', () => {
    const store = memory();
    const c = jail(begin(ROLE.HUNTER, 1, 3));
    save(c, store);
    expect(load(store)).toEqual(c);
    expect(parse({ ...played(), jailed: true })?.jailed).toBeUndefined();
    expect(parse({ ...c, jailed: 'yes' })?.jailed).toBeUndefined();
  });

  it('gives none to a conquest saved before it', () => {
    const old = JSON.parse(JSON.stringify(begin(ROLE.HUNTER, 1, 3)));
    expect(parse(old)).toBeDefined();
    expect(parse(old)).not.toHaveProperty('jailed');
  });
});
