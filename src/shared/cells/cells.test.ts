// The Dictator's jails (docs/ESCAPE.md, data.ts): their boxes neither overlap nor leave a slot, nobody leaves their
// bounds, every place of the rules stands on a floor with room for a man, and the guards are joined to
// their rounds and to him on the bots' mesh. The map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { STEP } from '../escape/types';
import { KITS, ROLE } from '../kit';
import { cracks, overlaps } from '../mapcheck/geometry';
import { MAPS, mapKey, mapOf } from '../maps';
import { navOf, path } from '../nav';
import { canStand, floorAt } from '../physics/collision';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { CELLS_KEY, SIDE } from './data';
import type { Vec3 } from './data';
import { CELLS } from './level';
import { ESCAPE, GARRISON, PLACES } from './places';

const w = build(CELLS);
const xyz = ([x, y, z]: readonly number[]): Vec3 => [x, y, z];
const CLASSES = { marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER };
const { rounds, searchlights = [] } = PLACES;

const POINTS: [string, Vec3][] = [
  ['shelter', PLACES.shelter],
  ...ESCAPE.steps.map((s, i): [string, Vec3] => [`back ${i}`, xyz(s.back)]),
  ...ESCAPE.finds.map((f): [string, Vec3] => [`find ${f.kind}`, f.at]),
  ...ESCAPE.gates.map((g, i): [string, Vec3] => [`gate ${i}`, xyz(g)]),
  ...rounds.flatMap(({ points }, i) =>
    points.map((p, k): [string, Vec3] => [`round ${i}.${k}`, p]),
  ),
  ...GARRISON.map((p, i): [string, Vec3] => [`garrison ${i}`, xyz(p)]),
  ...CELLS.packs!.map((p, i): [string, Vec3] => [`pack ${i}`, p]),
  ...CELLS.ammo!.map((p, i): [string, Vec3] => [`ammo ${i}`, p]),
];

/** Whether the bots' mesh leads from `a` to `b` on foot. */
const leads = (a: Vec3, b: Vec3): boolean => {
  const way = path(navOf(w), w, a, b);
  const end = way?.at(-1)?.to;
  return !!end && way!.every(s => !s.leg) && Math.hypot(...end.map((v, i) => v - b[i])) < 0.6;
};

describe('the jails: the map', () => {
  it('is an arena of its own, out of the maps’ rotation', () => {
    expect(mapOf(CELLS_KEY, 'assassination')).toBe(CELLS);
    expect(mapKey(CELLS_KEY)).toBe(CELLS_KEY);
    expect(Object.keys(MAPS)).not.toContain(CELLS_KEY);
    expect(CELLS.fort).toBe(PLACES);
    expect(CELLS.escape).toBe(ESCAPE);
  });

  it('has no box through another, and no slot a body would be held in', () => {
    const at = (p: { i: number; j: number }) =>
      [p.i, p.j].map(k => `${CELLS.brushes[k].min} to ${CELLS.brushes[k].max}`);
    expect(overlaps(CELLS.brushes).map(at)).toEqual([]);
    expect(cracks(CELLS.brushes, 'all', 0.01).map(at)).toEqual([]);
  });

  it('stands every place on a floor, with room for a man', () => {
    const bad = POINTS.filter(
      ([, [x, y, z]]) =>
        Math.abs(floorAt(w, x, z, y + 0.5) - y) > 1e-6 || !canStand({ x, y, z } as PlayerState, w),
    );
    expect(bad).toEqual([]);
  });

  it('gives each step its place, two weapons, a grate, eight guards before the flight, three gates', () => {
    expect(ESCAPE.steps).toHaveLength(Object.keys(STEP).length);
    expect(ESCAPE.steps[0].enter).toBeUndefined();
    expect(ESCAPE.steps.slice(1).every(s => s.enter)).toBe(true);
    expect(ESCAPE.finds.map(f => f.kind)).toEqual(['first', 'second']);
    expect(PLACES.weak!.map(s => s.kind)).toEqual(['grate']);
    expect(rounds.length + searchlights.length).toBe(8);
    expect(ESCAPE.gates).toHaveLength(3);
    // Sixteen players at most: ids on the wire.
    expect(GARRISON.length).toBeLessThan(16);
  });

  it.each(Object.entries(CLASSES))('keeps a %s in its bounds, off its walls', (_, role) => {
    const from: Vec3[] = [
      xyz(PLACES.start),
      [-12, -4.2, 25],
      [16, 3.4, 9],
      [3, 3.4, 9],
      [-10, 3.4, 9],
      [14, 5, -14],
      [-8, 5, -14],
      [22, 0, 11],
      [-18, 0, -9],
      [-28, 0, -22],
      [-28, 0, -44],
      [-18, 0, -49],
      [2, 1.2, -49],
      [12, 1.2, -48],
      [30, 1.2, -40],
      [16, 1.2, -20],
      [24, 1.9, -46],
    ];
    for (const p of from) {
      for (let k = 0; k < 8; k++) {
        const s = Sim.at(w);
        s.kit = KITS[role];
        const yaw = (k * Math.PI) / 4;
        s.put(...p, yaw);
        for (let t = 0; t < 240; t++) {
          s.step(KEY.FORWARD | KEY.SPRINT | (t % 14 < 5 ? KEY.JUMP : 0), yaw);
          const { x, y, z } = s.p;
          const at = `${p} yaw ${k} tick ${t}: ${x}, ${y}, ${z}`;
          expect(Math.abs(x) < SIDE && z > -53 && z < 44, at).toBe(true);
          expect(y, at).toBeGreaterThan(-4.3);
          // Out of the yard by the armoury's way alone.
          if (p[2] > -16 && p[1] >= 0 && p[0] > -25) {
            expect(z, at).toBeGreaterThan(-16);
          }
        }
      }
    }
  });
});

describe('the jails: the guards', () => {
  it('walk their rounds on foot, and go up to their lamps', () => {
    for (const { points } of rounds) {
      points.forEach((p, k) =>
        expect(leads(p, points[(k + 1) % points.length]), `round at ${p}`).toBe(true),
      );
    }
    for (const { post } of searchlights) {
      expect(leads([0, 0, -8], xyz(post)), `${post}`).toBe(true);
    }
  });

  it('come from every gate to the shuttle and to where the flight starts', () => {
    for (const g of ESCAPE.gates) {
      expect(leads(xyz(g), xyz(ESCAPE.steps[STEP.FLIGHT].back)), `${g} to the back`).toBe(true);
      expect(leads(xyz(g), [24, 1.2, -40]), `${g} to the shuttle`).toBe(true);
    }
  });
});
