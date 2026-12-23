// Who holds Landfall's camps (crest.ts): one banner and one statue each, hung and stood on
// something, where no player gets to the statue. The maps drawn from a seed: crest-seeds-*.test.ts.
import { describe, expect, it } from 'vitest';
import { BEACH, CAMP, EDGE, ZED } from '../../shared/beach';
import { PLAYER_H } from '../../shared/constants/core';
import { KITS, ROLE } from '../../shared/kit';
import { mapOf } from '../../shared/maps';
import { KEY } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { groundOf } from '../../../test/crest-ground';
import { SOUTH, Sim, WEST } from '../../../test/pilot';
import { CREST_ROLES } from '../emblem/crests';
import type { Crests } from '../emblem/crests';
import { STRIDE } from '../mesh';
import { drive } from '../render/tasks';
import { crest, crestsAt } from './crest';
import landfall from './landfall';

const NOBODY: Crests = [[], []];
const NO_TREES = { inst: [] as number[] };
/** The first seed that draws a forest. */
const forest = () => {
  for (let s = 1; ; s++) {
    const def = mapOf('landfall', 'ctf', s);
    if (def.cove?.walked) {
      return def;
    }
  }
};
/** The lowest and highest of every k-th number of a mesh's vertices, from the first of them given. */
const span = (v: number[], k: number) => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = k; i < v.length; i += STRIDE) {
    [lo, hi] = [Math.min(lo, v[i]), Math.max(hi, v[i])];
  }
  return [lo, hi];
};

describe('the crests of the beach’s camps', () => {
  it('on the sand: the rock and the statue as drawn are all past the wall', () => {
    // The rock and the statue as drawn: all of it past the wall.
    const v = crest(BEACH, [[ROLE.HUNTER], []], NO_TREES);
    const z = Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 2]);
    const [near, far] = [z.filter(c => c < 230), z.filter(c => c >= 230)];
    expect(near.length).toBeGreaterThan(1000);
    expect(Math.min(...far)).toBeGreaterThan(ZED - EDGE.cape);
  });

  it('are out of every class’s reach on the sand: the statue past the wall, the cloth over a jump', () => {
    const w = build(BEACH);
    const gy = groundOf(BEACH);
    const [{ banner }] = crestsAt(BEACH, []);
    const [cx, top, cz] = banner.top;
    let [far, head] = [0, 0];
    for (const kit of KITS) {
      // At the statue from the sand, from the top of the rocks before it and from the sea.
      for (const [x, y, z, yaw] of [
        [52, gy(52, 245), 245, SOUTH],
        [66, gy(66, 254) + 4, 254, SOUTH],
        [47, gy(47, 251) + 4, 251, SOUTH],
        [20, 0, 250, SOUTH],
        [20, 0, 250, (SOUTH + WEST) / 2],
      ]) {
        const s = Sim.at(w);
        s.kit = kit;
        s.put(x, y, z, yaw);
        for (let n = 0; n < 240; n++) {
          const keys = (n % 24 < 2 ? KEY.JUMP : 0) | (n % 60 === 30 ? KEY.DASH : 0);
          s.step(KEY.FORWARD | KEY.SPRINT | keys, yaw);
          far = Math.max(far, s.p.z);
        }
      }
      // Under the cloth, a jump from the sand (the ninja's and the xeno's second one in the air brushes its foot).
      for (const from of [4, 8, 12, 16]) {
        const s = Sim.at(w);
        s.kit = kit;
        s.put(cx, gy(cx, cz + 3), cz + 3, 0);
        for (let n = 0; n < 90; n++) {
          s.step(KEY.FORWARD | (n === from ? KEY.JUMP : 0), 0);
          if (Math.abs(s.p.z - cz) < 1.5) {
            head = Math.max(head, s.p.y + PLAYER_H);
          }
        }
      }
    }
    expect(far).toBeGreaterThan(255);
    expect(far).toBeLessThanOrEqual(ZED - EDGE.cape);
    expect(head).toBeGreaterThan(CAMP + PLAYER_H + 0.5);
    expect(head).toBeLessThan(top - banner.height);
  });

  it('are none on the tactics’ open maps, nor on the landing’s whatever the pair', async () => {
    expect(crestsAt({ ...BEACH, open: {} as WorldDef['open'] }, [])).toEqual([]);
    const beachhead = mapOf('landfall', 'assault');
    expect(beachhead.assault).toBeDefined();
    expect(crestsAt(beachhead, [])).toEqual([]);
    const [bare, held] = [
      await drive(landfall(beachhead, NOBODY)),
      await drive(landfall(beachhead, CREST_ROLES)),
    ];
    expect(held.land.length).toBe(bare.land.length);
    expect(held.land.every((c, i) => c === bare.land[i])).toBe(true);
  });

  it('follow the pair: nothing for nobody, each camp its own faction, the rest of the scenery as it was', async () => {
    const [bare, full] = [
      await drive(landfall(BEACH, NOBODY)),
      await drive(landfall(BEACH, CREST_ROLES)),
    ];
    const added = crest(BEACH, CREST_ROLES, bare.instances!);
    expect(crest(BEACH, NOBODY, bare.instances!)).toEqual([]);
    expect(added.every(Number.isFinite)).toBe(true);
    // Last in the land, after everything that was there.
    expect(full.land.length).toBe(bare.land.length + added.length);
    expect(bare.land.every((c, i) => c === full.land[i])).toBe(true);
    // Any two factions, in either kind of camp.
    for (const def of [BEACH, forest()]) {
      for (const a of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
        const n = crest(def, [[a], [a]], NO_TREES).length / STRIDE;
        expect(n).toBeGreaterThan(5000);
        expect(n).toBeLessThan(25_000);
      }
    }
    // One side alone (survival's): its half of them.
    const red = crest(BEACH, [[ROLE.HUNTER], []], bare.instances!);
    expect(added.slice(0, red.length)).toEqual(red);
    expect(span(red, 2)[0]).toBeGreaterThan(200);
  });
});
