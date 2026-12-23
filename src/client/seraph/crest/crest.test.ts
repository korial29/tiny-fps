// Who holds Seraphfall's camps (crest.ts): one banner and one statue each, hung on something, where
// no player gets to them. The maps drawn from a seed: crest-seeds-*.test.ts.
import { describe, expect, it } from 'vitest';
import { PLAYER_R } from '../../../shared/constants/core';
import { KITS, ROLE } from '../../../shared/kit';
import { mapOf } from '../../../shared/maps';
import { SERAPH } from '../../../shared/seraph';
import { LEVEL, WING } from '../../../shared/seraph/frame';
import { SECTIONS, WALLS } from '../../../shared/seraph/ruins';
import { KEY } from '../../../shared/types';
import { build } from '../../../shared/world';
import { SOUTH, Sim } from '../../../../test/pilot';
import { bounds, inside, spots } from '../../../../test/seraph-crests';
import { banner } from '../../emblem/banner';
import { CREST_ROLES, NO_CRESTS, crestsOf } from '../../emblem/crests';
import { statue } from '../../emblem/statue';
import { STRIDE } from '../../mesh';
import { drive } from '../../render/tasks';
import { jagged } from '../ruins/masonry';
import seraphfall from '../seraphfall';
import { crest, crestAt } from './crest';
import { HUNG, SHRINE } from './data';
import { EYES, chains, masonry } from './shrine';

const FACTIONS = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const [stone, iron]: number[][] = [[], []];
masonry(stone, true);
chains(iron);

describe('the crests of Seraphfall’s camps', () => {
  it('follow the pair: nothing for nobody, each camp its own faction once, blue’s the mirror of red’s place', () => {
    expect(crest(NO_CRESTS)).toEqual([]);
    expect(crest(crestsOf('deathmatch'))).toEqual([]);
    for (const a of FACTIONS) {
      const red = crest([[a], []]);
      const b: number[] = [];
      const s: number[] = [];
      banner(b, { ...crestAt(0).banner, role: a });
      statue(s, { ...crestAt(0).statue, role: a });
      // Its shrine, its chains, one banner and one statue: no second of any.
      expect(red.length).toBe(stone.length + iron.length + b.length + s.length);
      expect(red.every(Number.isFinite)).toBe(true);
      expect(bounds(red)[0][2]).toBeGreaterThan(190);
      const blue = crest([[], [a]]);
      expect(blue.length).toBe(red.length);
      const [lo, hi] = [bounds(red), bounds(blue)];
      expect(hi[1][2]).toBeCloseTo(200 - lo[0][2], 5);
      expect(hi[0][1]).toBeCloseTo(lo[0][1], 5);
      for (const c of FACTIONS) {
        expect(crest([[a], [c]])).toEqual(red.concat(crest([[], [c]])));
      }
    }
  });

  it('come last in the land, the rest of the scenery as it was', async () => {
    const [bare, full] = [
      await drive(seraphfall(SERAPH, NO_CRESTS)),
      await drive(seraphfall(SERAPH, CREST_ROLES)),
    ];
    const added = crest(CREST_ROLES);
    expect(full.land.length).toBe(bare.land.length + added.length);
    expect(bare.land.every((c, i) => c === full.land[i])).toBe(true);
    expect(full.veil).toEqual(bare.veil);
    // Nothing of the map, solid or feather, in the room of a shrine, of a statue or of a banner's cloth.
    for (const box of spots()) {
      expect(inside(bare.land, box)).toBe(0);
      expect(inside(bare.veil!, box)).toBe(0);
    }
  });

  it('hang the banner on the wall: its brackets in standing stone, its cloth between the blocks and a body', () => {
    const id = SECTIONS.findIndex(s => s.window && s.at[0] === 49.4);
    const { at, window } = SECTIONS[id];
    const top = jagged(LEVEL.perch + window!.h, 1.1, 0.9, id);
    const [lo, hi] = [HUNG.x - HUNG.width / 2, HUNG.x + HUNG.width / 2];
    // On the wall between its end and the lancet.
    expect(lo).toBeGreaterThan(at[0]);
    expect(hi).toBeLessThan(window!.c - window!.w / 2);
    for (const s of [-1, 1]) {
      expect(top(HUNG.x + s * 0.85 * (HUNG.width / 2))).toBeGreaterThanOrEqual(HUNG.top);
    }
    expect(HUNG.top - HUNG.width * HUNG.tall).toBeGreaterThan(LEVEL.perch + 0.5);
    for (const role of FACTIONS) {
      const v: number[] = [];
      banner(v, { ...crestAt(0).banner, role });
      const [min, max] = bounds(v);
      expect(WALLS.back.z[0] - min[2]).toBeLessThan(PLAYER_R);
      expect(max[2]).toBeLessThan(WALLS.back.z[1]);
    }
  });

  it('stand the statue on the shrine, clear of the chains it hangs by', () => {
    const [min, max] = bounds(stone);
    expect(max[1]).toBeGreaterThan(SHRINE.top);
    for (const role of FACTIONS) {
      const v: number[] = [];
      statue(v, { ...crestAt(0).statue, role });
      const [lo, hi] = bounds(v);
      // Its foot sunk in the top, inside its edges.
      expect(lo[1]).toBeLessThan(SHRINE.top);
      expect(lo[1]).toBeGreaterThan(SHRINE.top - 0.1);
      expect(lo[2]).toBeGreaterThan(WING.edge);
      // The chains go up behind it: past its back, but its blade in the middle, where none is.
      const [wide, back] = [[], []] as number[][];
      for (let i = 0; i < v.length; i += STRIDE) {
        (Math.abs(v[i] - SHRINE.x) > 1.2 ? wide : back).push(v[i + 2]);
      }
      expect(back.length).toBeGreaterThan(0);
      for (let i = 0; i < iron.length; i += STRIDE) {
        if (iron[i + 1] > SHRINE.top && iron[i + 1] < hi[1] + 0.5) {
          expect(iron[i + 2]).toBeGreaterThan(Math.max(...wide));
          expect(Math.abs(iron[i] - SHRINE.x)).toBeGreaterThan(1.2);
        }
      }
    }
    // The eyes on the band round it.
    for (const [x, y] of EYES) {
      expect(y).toBeGreaterThan(min[1]);
      expect(y).toBeLessThan(SHRINE.top);
      expect(Math.abs(x - SHRINE.x)).toBeLessThan((max[0] - min[0]) / 2 + 0.6);
    }
  });

  it('are out of every class’s reach: the map’s edge, which no rope holds on, is before the shrine', () => {
    const edge = SERAPH.brushes.find(b => b.min[2] === WING.edge)!;
    expect(edge.slick).toBe(true);
    for (const v of [stone, iron]) {
      for (let i = 0; i < v.length; i += STRIDE) {
        expect(v[i + 2] > WING.edge || v[i + 1] > edge.max[1]).toBe(true);
      }
    }
    const [lo, hi] = bounds(stone);
    expect(edge.min[0]).toBeLessThan(lo[0]);
    expect(edge.max[0]).toBeGreaterThan(hi[0]);
    // At it with every jump and dash, from the camp's floor and from the tops of its back wall.
    const w = build(SERAPH);
    let far = 0;
    for (const kit of KITS) {
      for (const [x, y, z] of [
        [47.9, 16, 180],
        [41.7, 18.6, 192.9],
        [38, 19.6, 192.9],
        [32, 19.1, 192.9],
        [51, 20.8, 192.9],
      ]) {
        for (const pitch of [0, 0.8]) {
          const s = Sim.at(w);
          s.kit = kit;
          s.put(x, y, z, SOUTH);
          for (let n = 0; n < 150; n++) {
            const keys = (n % 20 < 2 ? KEY.JUMP : 0) | (n % 50 === 12 ? KEY.DASH : 0);
            s.step(KEY.FORWARD | KEY.SPRINT | keys, SOUTH, pitch);
            far = s.p.y > LEVEL.crust ? Math.max(far, s.p.z) : far;
          }
        }
      }
    }
    expect(far).toBeGreaterThan(WING.edge - 1);
    expect(far).toBeLessThanOrEqual(WING.edge - PLAYER_R + 1e-3);
  });

  it('take a generated map’s tints on the shrine alone', () => {
    const { tint } = mapOf('seraphfall', 'ctf', 1).remains!;
    const [a, b] = [
      crest([[ROLE.NINJA], []]),
      crest([[ROLE.NINJA], []], { ...tint, bone: [2, 2, 2] }),
    ];
    const at = stone.length + iron.length;
    expect(a.slice(at)).toEqual(b.slice(at));
    expect(b[6]).toBeCloseTo(2 * a[6], 6);
  });
});
