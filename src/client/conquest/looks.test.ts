import { describe, expect, it } from 'vitest';
import { generator } from '../../shared/gen/registry';
import { ROLE } from '../../shared/kit';
import { MAIN, TERRITORIES } from './data';
import { begin, record, rulesOf } from './state';
import { load, parse, save } from './store';
import type { Conquest } from './types';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('no look twice in a row', () => {
  it('never plays the same look twice in a row in a region', () => {
    const draw = generator()!;
    expect(draw).toBeDefined();
    for (const region of ['highline', 'landfall', 'seraphfall', 'tranquility']) {
      const t = TERRITORIES.find(x => x.region == region && !MAIN.has(x.id))!;
      let c: Conquest = begin(ROLE.MARINE, 3, 5);
      let last: string | undefined;
      for (let turn = 0; turn < 30; turn++) {
        const f: Conquest = {
          ...c,
          turn,
          phase: 'fight',
          pending: { territory: t.id, kind: 'attack', mode: 'ctf' },
        };
        const r = rulesOf(f)!;
        const look = draw(region, r.seed!)?.look;
        expect(look, region).toBeDefined();
        if (last !== undefined) {
          expect(look, `${region} turn ${turn}`).not.toBe(last);
        }
        last = look;
        // The same seed on a reload, and the look kept by the record.
        expect(rulesOf(f)!.seed).toBe(r.seed);
        c = { ...c, looks: { [region]: look! } };
      }
    }
  });

  it('records the look of the match played, and saves it', () => {
    const t = TERRITORIES.find(x => x.region == 'landfall' && !MAIN.has(x.id))!;
    const c: Conquest = {
      ...begin(ROLE.MARINE, 3, 5),
      phase: 'fight',
      pending: { territory: t.id, kind: 'attack', mode: 'ctf' },
    };
    const next = record(c, false);
    expect(next.looks?.landfall).toMatch(/^(plain|forest):\d+$/);
    const m = memory();
    const kept = { ...begin(ROLE.MARINE, 3, 5), looks: next.looks };
    save(kept, m);
    expect(load(m)?.looks).toEqual(next.looks);
  });

  it('loads a save made before the looks were kept', () => {
    const c = begin(ROLE.NINJA, 2, 12);
    const old = JSON.parse(JSON.stringify(c));
    delete old.looks;
    expect(parse(old)?.looks).toBeUndefined();
  });
});
