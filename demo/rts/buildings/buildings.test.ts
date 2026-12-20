import { afterAll, describe, expect, it } from 'vitest';
import { ROUTES, flyTrip } from '../../../src/client/maps/report/routes';
import { MAPS } from '../../../src/shared/maps';
import { build } from '../../../src/shared/world';
import { problems as pickupProblems } from '../../../test/pickups';
import { POINT_R } from '../data';
import { boxes, installBuildings } from './brushes';
import { RELAY_AT, PAD_AT, PLANT_AT } from './data';
import { fixedParts, ownerParts } from './mesh';

const def = MAPS.highline;
const own = def.brushes.length;

describe('the control points’ buildings', () => {
  const restore = installBuildings(def);
  afterAll(restore);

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

  it('puts Highline back as it was', () => {
    const packs = def.packs;
    restore();
    expect(def.brushes).toHaveLength(own);
    expect(def.packs).toContainEqual([48, 21.2, 68]);
    installBuildings(def);
    expect(def.packs).not.toBe(packs);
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
