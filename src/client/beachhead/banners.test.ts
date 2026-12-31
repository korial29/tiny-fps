// The defenders' banner on the landing's bunkers (banners.ts; the user, 2026-12-23): whose it is in
// each round, and where it hangs.
import { describe, expect, it } from 'vitest';
import { LANDING } from '../../../test/assault';
import { roundTicks } from '../../shared/assault';
import { GUN_BACK, GUN_DOWN, GUN_UP, HOLD, TAKE } from '../../shared/assault/data';
import { Assault } from '../../shared/assault/match';
import { LIP_Y } from '../../shared/beachhead/cliff';
import { BUNKERS, CASEMATE, FLOOR } from '../../shared/beachhead/frame';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { TICK_HZ } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import type { Snapshot } from '../../shared/types';
import { build } from '../../shared/world';
import { crestsOf, NO_CRESTS } from '../emblem/crests';
import type { Factions } from '../emblem/crests';
import { CREST_CLOTHS } from '../landfall/data';
import { STRIDE } from '../mesh';
import { ctfOf } from '../play/ctf';
import { filled, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { bannerPair, bannersOf } from './banners';
import { cliffs } from './cliff';
import { BUNKER_BANNER } from './data';

const { MARINE, NINJA, HUNTER } = ROLE;
const world = build(BEACHHEAD);
const LISTS = { bases: [], racks: [], blades: [], rails: [], rifles: [] };

/** What a frame draws of the banners `held` with the landing `a` as its snapshot tells it. */
const drawn = (held: ReturnType<typeof bannersOf>, a?: Assault) => {
  const match = { flags: [], packs: [], players: [], assault: a?.wire() } as unknown as Snapshot;
  const pieces: Pieces = [];
  held(pieces, ctfOf(world, match, () => undefined, LISTS, 'gear').holder);
  return pieces.map(p => p.m);
};
/** The banners of the faction `role` on the cloth of `team`, as kept on the GPU. */
const pair = (team: number, role: number) =>
  mesh(`bunker banners ${team} ${role}`, () => {
    throw new Error('not built at load');
  });
/** The landing in round two. */
const second = (first?: number) => {
  const a = new Assault(LANDING, 0, first);
  for (let t = 0; t <= roundTicks(); t++) {
    a.tick([]);
  }
  expect(a.round).toBe(2);
  return a;
};
const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 3));

describe('the bunkers’ banners', () => {
  it('are the defenders’ in each round: Terran blue, then Krigare red once the sides swap', () => {
    const held = bannersOf(crestsOf('assault'));
    expect(drawn(held, new Assault(LANDING))).toEqual([pair(1, MARINE)]);
    expect(drawn(held, second())).toEqual([pair(0, HUNTER)]);
  });

  it('are the player’s first in a conquest counter-attack, where the rival lands first (landFirst: 1)', () => {
    const factions: Factions = { player: NINJA, rival: HUNTER };
    const held = bannersOf(crestsOf('assault', factions));
    expect(drawn(held, new Assault(LANDING, 0, 1))).toEqual([pair(0, NINJA)]);
    expect(drawn(held, second(1))).toEqual([pair(1, HUNTER)]);
    // The player's own attack: the rival holds first.
    expect(drawn(held, new Assault(LANDING))).toEqual([pair(1, HUNTER)]);
  });

  it('swap at the summit taken too, with nothing built in that frame', () => {
    const held = bannersOf(crestsOf('assault'));
    const a = new Assault(LANDING);
    const at = ([x, y, z]: readonly number[]) => [{ team: 0, state: { x, y, z } }];
    for (let t = 0; t <= TAKE * TICK_HZ; t++) {
      a.tick(at(LANDING.bunkers[0].zone.at));
    }
    expect(drawn(held, a)).toEqual([pair(1, MARINE)]);
    const was = filled;
    for (let t = 0; t < HOLD * TICK_HZ; t++) {
      a.tick(at(LANDING.summit.at));
    }
    expect(a.round).toBe(2);
    expect(drawn(held, a)).toEqual([pair(0, HUNTER)]);
    expect(filled).toBe(was);
  });

  it('are none before the match is known, off the landing, or for nobody', () => {
    expect(drawn(bannersOf(crestsOf('assault')))).toEqual([]);
    expect(drawn(bannersOf(NO_CRESTS), new Assault(LANDING))).toEqual([]);
  });

  it('are the team’s colour, one on each bunker, in the middle of its front', () => {
    for (const team of [0, 1]) {
      const v = bannerPair(NINJA, team);
      const cloth = CREST_CLOTHS[team].map(c => c * BUNKER_BANNER.lamp);
      const tinted = Array.from({ length: v.length / STRIDE }, (_, i) =>
        [6, 7, 9].map(c => v[i * STRIDE + c]),
      ).filter(rgb => rgb.every((c, k) => Math.abs(c - cloth[k]) < 1e-9));
      expect(tinted.length).toBeGreaterThan(0);
      const z = points(v).map(p => p[2]);
      for (const [, bz] of BUNKERS) {
        const own = z.filter(c => Math.abs(c - bz) < 10);
        expect(own).toHaveLength(z.length / 2);
        expect((Math.min(...own) + Math.max(...own)) / 2).toBeCloseTo(bz, 2);
      }
    }
  });

  it('hang clear of the slit and of the gunner’s sight, under the rock’s lip', () => {
    for (const role of [MARINE, NINJA, HUNTER]) {
      for (const [x, y, z] of points(bannerPair(role, 0))) {
        const bx = BUNKERS.find(b => Math.abs(b[1] - z) < 10)![0];
        expect(y).toBeLessThan(FLOOR + CASEMATE.sill);
        expect(y).toBeLessThan(LIP_Y);
        // Under the lowest of the gun's fire, from its pivot; and hidden by the sill's outer edge
        // from the gunner's eye.
        const gun = bx + CASEMATE.inside[0];
        expect(y).toBeLessThan(FLOOR + GUN_UP - (gun - x) * Math.tan(GUN_DOWN));
        const [eye, high, edge] = [gun + GUN_BACK, FLOOR + 1.6, gun - CASEMATE.wall];
        const under = (high - FLOOR - CASEMATE.sill) / (eye - edge);
        expect(y).toBeLessThan(high - (eye - x) * under);
      }
    }
  });

  it('hang off the drawn rock: the cloth before it, the brackets ending in it', () => {
    const rock = cliffs();
    const { x, top, width, height, reach } = BUNKER_BANNER;
    for (const [bx, bz] of BUNKERS) {
      const [front, back] = [bx + x, bx + x + reach];
      let hits = 0;
      for (let i = 0; i < rock.length; i += 3 * STRIDE) {
        const [a, b, c] = [0, 1, 2].map(k => rock.slice(i + k * STRIDE, i + k * STRIDE + 3));
        const d = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]);
        if (Math.abs(d) < 1e-9 || [a, b, c].every(p => Math.abs(p[2] - bz) > 6)) {
          continue;
        }
        // Where the triangle crosses lines along x over the cloth, from its foot to its rod.
        for (let u = -1; u <= 1; u += 0.1) {
          for (let w = 0; w <= 1; w += 0.05) {
            const [z, y] = [bz + (u * width) / 2, FLOOR + top - w * height];
            const s = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / d;
            const t = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / d;
            // The clifftop's own back faces are behind.
            const at = a[0] + s * (b[0] - a[0]) + t * (c[0] - a[0]);
            if (s >= 0 && t >= 0 && s + t <= 1 && at < bx - 4.5) {
              hits++;
              expect(at).toBeGreaterThan(front + 0.05);
              expect(at).toBeLessThan(back);
            }
          }
        }
      }
      expect(hits).toBeGreaterThan(400);
    }
  });
});
