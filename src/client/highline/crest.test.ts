// Who holds Highline's bases (crest.ts): one banner and one statue each, hung and stood on
// something, on Highline and on the maps drawn from a seed, where no player gets to the statue.
import { describe, expect, it } from 'vitest';
import { KITS, ROLE } from '../../shared/kit';
import { HIGHLINE, ROOFTOPS } from '../../shared/map';
import { mapOf } from '../../shared/maps';
import { KEY } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { SOUTH, Sim } from '../../../test/pilot';
import { CREST_ROLES } from '../emblem/crests';
import type { Crests } from '../emblem/crests';
import { STREET, TURF } from '../city/data';
import { skyline } from '../city/skyline';
import { area } from '../city/street';
import { STRIDE } from '../mesh';
import { sceneryOf } from '../render/scenery/decor';
import { crest, crestsAt, towerOf } from './crest';
import { BEHIND, PEDESTAL, PEDESTAL_LEDGE } from './data';
import highline from './highline';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
/** Highline and the maps of SEEDS, drawn once the tests run: their setup brings the generators. */
const maps = (): [string, WorldDef][] => [
  ['Highline', HIGHLINE],
  ...SEEDS.map((s): [string, WorldDef] => [`seed ${s}`, mapOf('highline', 'ctf', s)]),
];
const inside = (p: readonly number[], b: { min: readonly number[]; max: readonly number[] }) =>
  [0, 1, 2].every(k => p[k] > b.min[k] && p[k] < b.max[k]);

describe('the crests of the city’s bases', () => {
  it('hang one banner a base whole on a painted slab of its tower, buried in nothing', () => {
    for (const [name, def] of maps()) {
      const at = crestsAt(def);
      expect(at, name).toHaveLength(2);
      at.forEach(({ slab, banner: { top, yaw, width, height, reach } }, team) => {
        const [f, r] = [
          [-Math.sin(yaw), 0, -Math.cos(yaw)],
          [Math.cos(yaw), 0, -Math.sin(yaw)],
        ];
        const tower = towerOf(def, def.teams[team].base)!;
        // Every point of the cloth: the slab right behind it, no brush over it or 0.5 m before it.
        for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) {
          for (const y of [0, 0.25, 0.5, 0.75, 1]) {
            const p = (d: number) =>
              [0, 1, 2].map(k => top[k] + r[k] * x * width + f[k] * d - (k === 1 ? y * height : 0));
            expect(inside(p(-reach - 0.01), slab), name).toBe(true);
            expect(
              def.brushes.some(b => inside(p(0), b) || inside(p(0.5), b)),
              name,
            ).toBe(false);
          }
        }
        // On the tower's own face.
        const back = [0, 1, 2].map(k => top[k] - f[k] * (reach + 0.7) - (k === 1 ? 1 : 0));
        expect(inside(back, tower), name).toBe(true);
      });
      // The two bases alike, across the middle line.
      const [, , z0, z1] = area(def);
      const [a, b] = at;
      for (const k of ['banner', 'statue'] as const) {
        const [p, q] = [a[k], b[k]].map(v => ('top' in v ? v.top : v.foot));
        expect(q[0]).toBeCloseTo(p[0], 6);
        expect(q[1]).toBeCloseTo(p[1], 6);
        expect(q[2]).toBeCloseTo(z0 + z1 - p[2], 6);
      }
    }
  });

  it('stand one statue a base on its own building, clear of the city’s, past every leap', () => {
    const last = PEDESTAL.at(-1)!;
    const lip = PEDESTAL_LEDGE.lip;
    for (const [name, def] of maps()) {
      const [, , z0, z1] = area(def);
      const city = skyline(def).filter(b => b.max[1] > STREET + TURF + 0.01);
      crestsAt(def).forEach(({ statue: { foot, scale } }, team) => {
        const [x, y, z] = foot;
        const gap = team ? z0 - (z + last.d) : z - last.d - z1;
        expect(gap, name).toBeGreaterThanOrEqual(BEHIND);
        const w = Math.max(last.w + lip, scale);
        const block = [
          [x - w, STREET, z - last.d - lip],
          [x + w, y + 2.1 * scale, z + last.d + lip],
        ];
        for (const b of [...city, ...def.brushes]) {
          const meets = [0, 1, 2].every(k => b.min[k] < block[1][k] && b.max[k] > block[0][k]);
          expect(meets, name).toBe(false);
        }
        // Seen from the flag over the back edge of the deck.
        const [, by, bz] = def.teams[team].base;
        const edge = Math.abs((team ? z0 : z1) - bz);
        const over = by + 1.6 - (1.6 * Math.abs(z - bz)) / edge;
        expect(y, name).toBeGreaterThan(over);
      });
    }
  });

  it('is further than any class leaps off the tower before the kill floor', () => {
    const w = build(HIGHLINE);
    const [, , , z1] = area(HIGHLINE);
    let far = 0;
    for (const kit of KITS) {
      for (const second of [12, 24, 30, 40, 60, 90]) {
        for (const dash of [0, 10, 30, 45, 70]) {
          const s = Sim.at(w);
          s.kit = kit;
          s.put(32, 26, 226, SOUTH);
          let off = -1;
          for (let n = 0; n < 500 && s.p.y > HIGHLINE.floor; n++) {
            off = off < 0 && s.p.z > z1 - 0.5 ? n : off;
            const t = off < 0 ? -1 : n - off;
            const jump = t === 0 || t === second ? KEY.JUMP : 0;
            s.step(KEY.FORWARD | KEY.SPRINT | jump | (t === dash ? KEY.DASH : 0), SOUTH);
            far = Math.max(far, s.p.z - z1);
          }
        }
      }
    }
    expect(far).toBeGreaterThan(40);
    expect(far).toBeLessThan(BEHIND - 1);
  });

  it('are none on the test course and on the tactics’ open maps', () => {
    expect(crestsAt(ROOFTOPS)).toEqual([]);
    expect(crestsAt({ ...HIGHLINE, open: {} as WorldDef['open'] })).toEqual([]);
  });

  it('follow the pair: nothing for nobody, each base its own faction, the rest of the scenery as it was', () => {
    const world = build(HIGHLINE);
    const draw = (crests?: Crests) => sceneryOf(world, highline(HIGHLINE, crests));
    const bare = draw([[], []]);
    expect(crest(HIGHLINE, [[], []])).toEqual([]);
    expect(bare.v.length).toBe(draw().v.length);
    const added = crest(HIGHLINE, CREST_ROLES);
    const full = draw(CREST_ROLES);
    expect(full.v.length).toBe(bare.v.length + added.length);
    expect(added.length / STRIDE).toBeLessThan(25_000);
    // The crests come right before the small detail, which keeps its layout.
    const at = bare.detail!;
    const small = Object.values(at).filter(n => typeof n === 'number');
    expect(small).toEqual(Object.values(full.detail!).filter(n => typeof n === 'number'));
    let from = 0;
    while (bare.v[from] === full.v[from]) {
      from++;
    }
    const same = (i: number) => bare.v[i] === full.v[i < from ? i : i + added.length];
    expect(bare.v.every((_, i) => same(i))).toBe(true);
    // One side alone (survival's): its half of them.
    const red = crest(HIGHLINE, [[ROLE.HUNTER], []]);
    expect(added.slice(0, red.length)).toEqual(red);
    const zs = red.filter((_, i) => i % STRIDE === 2);
    expect(zs.every(z => z > 200)).toBe(true);
  });
});
