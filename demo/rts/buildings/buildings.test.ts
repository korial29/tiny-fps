import { describe, expect, it } from 'vitest';
import { ROUTES, flyTrip } from '../../../src/client/maps/report/routes';
import { MAPS } from '../../../src/shared/maps';
import { build, ownOf } from '../../../src/shared/world';
import { problems as pickupProblems } from '../../../test/pickups';
import { POINT_R } from '../../../src/shared/tactics/data';
import { boxes, tacticsOf } from '../../../src/shared/tactics/buildings/brushes';
import { RELAY_AT, PAD_AT, PLANT_AT } from '../../../src/shared/tactics/buildings/data';
import { buildingWarmups, fixedParts, ownerParts } from './mesh';

const highline = MAPS.highline;
const own = highline.brushes.length;
const def = tacticsOf(highline);

describe('the control points’ buildings', () => {
  it('builds ahead every mesh the match can show, into the caches its frames read', () => {
    // view.ts runs these in idle time: the frame's drawBuildings() then builds nothing.
    const built = buildingWarmups().map(w => w());
    expect(built).toHaveLength(10);
    expect(built[0]).toBe(fixedParts());
    [0, 1, 2].forEach(i =>
      [-1, 0, 1].forEach((o, k) => expect(built[1 + i * 3 + k]).toBe(ownerParts(i, o))),
    );
  });

  it('adds ghost brushes alone, into no brush of the map’s', () => {
    const added = def.brushes.slice(own);
    expect(added).toHaveLength(boxes().length);
    expect(added.every(b => b.ghost)).toBe(true);
    const into = (a: (typeof added)[number], b: (typeof added)[number]) =>
      [0, 1, 2].every(i => a.min[i] < b.max[i] - 1e-6 && b.min[i] < a.max[i] - 1e-6);
    for (const a of added) {
      expect(def.brushes.filter(b => b !== a && into(a, b))).toEqual([]);
    }
  });

  it('leaves every Highline route flown with the real physics landing', () => {
    const w = build(def);
    for (const [name, route] of Object.entries(ROUTES.highline)) {
      for (const side of ['red', 'blue'] as const) {
        expect(flyTrip(w, route(side)).failed, `${name} ${side}`).toBe(-1);
      }
    }
  });

  it('keeps the pick-ups clear (the pack under the deck moved)', () => {
    expect(pickupProblems(def)).toEqual([]);
  });

  it('stands each building inside its point’s ring', () => {
    const near = (at: number[]) => (b: ReturnType<typeof boxes>[number]) =>
      Math.hypot((b[0][0] + b[1][0]) / 2 - at[0], (b[0][2] + b[1][2]) / 2 - at[2]) < POINT_R;
    for (const at of [RELAY_AT, PLANT_AT, PAD_AT]) {
      expect(boxes().filter(near(at)).length).toBeGreaterThan(1);
    }
  });

  it('leaves Highline itself untouched, and is Highline to the bots’ routes and the dressing', () => {
    expect(highline.brushes).toHaveLength(own);
    expect(highline.packs).toContainEqual([48, 21.2, 68]);
    expect(highline.of).toBeUndefined();
    expect(def).not.toBe(highline);
    expect(ownOf(def)).toBe(highline);
    expect(tacticsOf(highline)).toBe(def);
    expect(def.brushes.slice(0, own)).toEqual(highline.brushes);
  });

  it('builds the fixed parts once and the lights in each holder’s colour', () => {
    expect(fixedParts()).toBe(fixedParts());
    expect(fixedParts().length % 10).toBe(0);
    for (const i of [0, 1, 2]) {
      expect(ownerParts(i, 0)).not.toEqual(ownerParts(i, 1));
      expect(ownerParts(i, -1).length).toBe(ownerParts(i, 0).length);
    }
  });
});
