// The uprising's leader in gold (the user, 2027-01-01): his cloth and his plates, in an uprising alone.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REVOLT_WORLD } from '../../../../test/revolt';
import { ROLE } from '../../../shared/kit';
import { ROOFTOPS } from '../../../shared/map';
import { STILL } from '../../../shared/physics';
import { RANK_MAX } from '../../../shared/rank/data';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { dress } from '../../play/dress';
import type { Pieces } from '../../render/store';
import { REGION } from '../../skin/head';
import { animate } from '../../soldier/animate';
import { soldier } from '../../soldier/draw';
import type { Look, Runner } from '../../soldier/types';
import { setOfficer } from '../../survival/look';
import { Verts } from '../../verts';
import { dyedGold } from './gold';

const [LEADER, CHAMPION, REBEL] = [1, 2, 3];
const CLASSES = [
  ['marine', ROLE.MARINE],
  ['ninja', ROLE.NINJA],
  ['hunter', ROLE.HUNTER],
] as const;

afterEach(() => setOfficer(undefined));

describe('who wears the leader’s gold', () => {
  const golden = (def: Parameters<typeof build>[0]) => {
    setOfficer(LEADER);
    const wear = vi.fn();
    const roster = [LEADER, CHAMPION, REBEL].map(id => ({ id, name: '', team: 1, color: '#fff' }));
    dress(
      { gild: () => {}, wear },
      { wear: () => {} },
      build(def),
      {
        roster,
        colors: new Map(),
        bars: new Map([
          [LEADER, 18],
          [CHAMPION, 18],
        ]),
      },
      0,
    );
    const looks = wear.mock.calls[0][1] as Map<number, Look>;
    return [...looks].filter(([, look]) => look.gold).map(([id]) => id);
  };

  it('is the uprising’s leader alone: no champion, and no officer of another mode', () => {
    expect(golden(REVOLT_WORLD)).toEqual([LEADER]);
    expect(golden(ROOFTOPS)).toEqual([]);
  });
});

describe.each(CLASSES)('a %s in the leader’s gold', (_, role) => {
  const drawn = (lod: number, gold: boolean): Pieces => {
    const look: Look = { role, rank: RANK_MAX, ...(gold && { gold }) };
    const book = new Map<number, Runner>();
    const p: PlayerState = {
      ...STILL,
      ...{ id: LEADER, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
    };
    const looks = new Map([[LEADER, look]]);
    animate(book, [p], 1 / 60, undefined, undefined, [], new Map([[LEADER, 0]]), looks);
    const gpu: Pieces = [];
    soldier(new Verts(), book.get(LEADER)!, [0.2, 0.4, 0.9], lod, false, true, gpu);
    return gpu;
  };
  /** Gold: red over green, green well over blue. */
  const isGold = ([r, g, b]: ArrayLike<number> & Iterable<number>) => r > g && g > 2 * b && r > 0.5;

  it('wears it at each distance, his skin and his face as they were', () => {
    for (const lod of [0, 1, 3]) {
      const [plain, gold] = [drawn(lod, false), drawn(lod, true)];
      expect(gold.length).toBe(plain.length);
      if (role === ROLE.HUNTER) {
        // His armour and the strips under his belt, each painted whole; the rest of him is untouched.
        const painted = gold.filter(d => d.c);
        expect(painted.length).toBeGreaterThan(plain.filter(d => d.c).length);
        for (const d of painted) {
          expect(isGold(d.c!.rgb)).toBe(true);
          expect(d.c!.run).toEqual([0, d.m.count]);
        }
        gold.forEach((d, i) => d.c || expect(d.m).toBe(plain[i].m));
        continue;
      }
      const regions = Object.values(REGION);
      const at = (d: Pieces[number], k: number) => d.f!.pal.slice(3 * k, 3 * k + 3);
      gold.forEach((d, i) => {
        if (!d.f) {
          return;
        }
        expect(isGold(at(d, REGION.JACKET))).toBe(true);
        expect(isGold(at(d, REGION.PANTS))).toBe(true);
        // The skin (3), the hair, the eyes, the lips and the gloves: all but the cloth's regions.
        for (let k = 0; k < d.f.pal.length / 3; k++) {
          if (!regions.includes(k) || k === REGION.GLOVE || k === REGION.FLESH) {
            expect(at(d, k)).toEqual(at(plain[i], k));
          }
        }
        if (d.f.kind === 2) {
          expect(isGold(d.f.plate!)).toBe(true);
        }
      });
    }
  });

  it('keeps a champion’s gilt only where his armour has no colour to dye', () => {
    expect(dyedGold({ role, gold: true })).toBe(role !== ROLE.NINJA);
    expect(dyedGold({ role })).toBe(false);
  });
});
