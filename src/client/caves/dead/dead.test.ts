import { describe, expect, it } from 'vitest';
import { FIND_R } from '../../../shared/caves/data';
import { spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { CavesWire } from '../../../shared/caves/state';
import type { Pieces } from '../../render/store';
import { loadWeapons } from '../../weapons/kit';
import { LAIN } from './data';
import { besideOf, createDead, there } from './index';

await loadWeapons();
const { finds } = CAVES_PLACES;
const NOW: CavesWire = {
  part: 0,
  found: 0,
  taken: 0,
  gone: [],
  done: 0,
  eggs: [],
  called: false,
  came: 0,
  fell: false,
  offered: false,
  scene: -1,
  t: 0,
  diver: 0,
  dive: 0,
};

describe('the dead on the finds', () => {
  it('has one for each, no two alike in a row', () => {
    expect(LAIN.length).toBe(finds.length);
    LAIN.forEach((l, i) => expect(l.pose).not.toBe(i && l.pose !== 'sat' ? LAIN[i - 1].pose : ''));
  });

  it('stands what he carries on the floor beside him, where walking onto it takes it', () => {
    finds.forEach((f, i) => {
      const at = besideOf(f, i);
      expect(Math.hypot(at[0] - f.at[0], at[2] - f.at[2]), `find ${i}`).toBeLessThan(FIND_R);
      expect(spanAt(at[0], at[1] + 0.9, at[2]), `find ${i}`).toBeTruthy();
      const { sat } = LAIN[i];
      if (sat) {
        expect(spanAt(sat[0], f.at[1] + 0.9, sat[1]), `find ${i}`).toBeTruthy();
      }
    });
  });

  it('keeps a weapon until it is found and a pack until it is taken this life', () => {
    const second = finds.findIndex(f => f.kind === 'second');
    expect(there(finds[0], 0, NOW)).toBe(true);
    expect(there(finds[0], 0, { ...NOW, found: 1 })).toBe(false);
    expect(there(finds[second], second, { ...NOW, found: 1 })).toBe(true);
    const third = finds.findIndex(f => f.kind === 'third');
    expect(there(finds[third], third, NOW)).toBe(false);
    expect(there(finds[third], third, { ...NOW, found: 3, offered: true })).toBe(true);
    expect(there(finds[third], third, { ...NOW, found: 7, offered: true })).toBe(false);
    expect(there(finds[2], 2, { ...NOW, taken: 0b100 })).toBe(false);
    expect(there(finds[2], 2, { ...NOW, taken: 0b010 })).toBe(true);
  });

  it('draws the body near the eye, with or without its pack, and nothing far off', () => {
    const draw = createDead(finds);
    const [x, y, z] = finds[2].at;
    const run = (now: CavesWire | undefined, up = 1.6) => {
      const [out, pieces]: [number[], Pieces] = [[], []];
      draw(out, pieces, [x, y + up, z + 2], 1, now);
      return [out.length, pieces.length];
    };
    const [whole, taken] = [run(NOW), run({ ...NOW, taken: 0b100 })];
    expect(whole[0]).toBeGreaterThan(taken[0]);
    expect(taken[1]).toBeGreaterThan(0);
    expect(run(NOW, 200)).toEqual([0, 0]);
  });
});
