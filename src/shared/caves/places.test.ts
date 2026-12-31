// The caves' places (places.ts) against their rock (layout.ts): each on what it says, no lair seen from where he
// wakes it, the fights apart, and the brood's ways to him over the bots' mesh.
import { describe, expect, it } from 'vitest';
import { cleared } from '../../../test/caves';
import { PLAYER_H, PLAYER_R, SWIM_DEPTH } from '../constants/core';
import { outward } from './arena';
import { AT_ONCE, BROOD_UP, CAVES_FIELD, LAIN } from './data';
import { CAVES } from './level';
import { SWUM } from './drowned.data';
import { carving, spanAt } from './layout';
import { CAVES_PLACES } from './places';
import { PART } from './types';
import type { Vec3, Zone } from './types';
import { navOf, path } from '../nav';
import type { Nav } from '../nav';
import { locate } from '../nav/locate';
import { wallGap } from '../physics/probe';
import { clear } from '../physics/collision';
import { waterAt } from '../water/pools';
import { build, hidden } from '../world';

const { parts, finds, ambushes, scenes, exit } = CAVES_PLACES;
// With the wall of eggs down: how it shuts the nest is room/caves/eggs.test.ts.
const w = cleared(build(CAVES));
const [mesh, climbs] = [navOf(w), navOf(w, true)];
const TOWARD_SIDE = (yaw: number) => {
  const [x, z] = [-Math.sin(yaw), -Math.cos(yaw)];
  return Math.abs(x) > 0.9 ? (x > 0 ? 1 : 2) : z > 0 ? 3 : 4;
};
const inside = ({ min, max }: Zone, p: readonly number[]) =>
  [0, 1, 2].every(k => p[k] >= min[k] && p[k] <= max[k]);
const at3 = (p: readonly number[]) => p.slice(0, 3) as Vec3;
/** On a floor, a body's height free over it. */
const stands = (p: readonly number[]) => {
  expect(spanAt(p[0], p[1], p[2])?.[0], `${p}`).toBe(p[1]);
  expect(clear(w, p[0], p[2], p[1] + 0.51, p[1] + PLAYER_H), `${p}`).toBe(true);
};
/** His way, a point every 0.25 m, with the metres run to it, from the start to the daylight. */
const WAY: { at: Vec3; run: number }[] = [];
{
  let [a, run] = [at3(parts[0].back), 0];
  const swum = SWUM.map(to => ({ to: [...to] as Vec3, leg: undefined }));
  for (const [i, to] of [
    ...parts.slice(1).map(p => at3(p.back)),
    parts[PART.ASCENT].goal,
  ].entries()) {
    // To the crystals under the water, where the bots have no way.
    const ways =
      i + 1 === PART.CRYSTALS
        ? [...path(mesh, w, a, swum[0].to), ...swum, ...path(mesh, w, swum.at(-1)!.to, to)]
        : path(mesh, w, a, to);
    for (const s of ways) {
      const len = Math.hypot(s.to[0] - a[0], s.to[2] - a[2]);
      for (let d = 0; d < len; d += 0.25) {
        const [x, z] = [0, 2].map(k => a[k] + ((s.to[k] - a[k]) * d) / len);
        const top = Math.max(a[1], s.to[1]);
        const y = s.leg ? top : (spanAt(x, top + 1, z)?.[0] ?? top);
        WAY.push({ at: [x, y, z], run: run + d });
      }
      run += len;
      a = s.to;
    }
  }
}
const entry = (z: Zone) => WAY.findIndex(p => inside(z, p.at));

describe('the caves: the places', () => {
  it('has a part for each PART, its start on a floor', () => {
    expect(parts).toHaveLength(Object.keys(PART).length);
    for (const p of parts) {
      stands(p.back);
      if (p !== parts[PART.ASCENT]) {
        stands(p.goal);
      }
    }
    // The last one is up the ship's ramp, on its bay's floor (glade.test.ts walks to it).
    const [x, y, z] = parts[PART.ASCENT].goal;
    expect(clear(w, x, z, y + 0.01, y + PLAYER_H)).toBe(true);
    expect(inside(exit, parts[PART.ASCENT].goal)).toBe(true);
  });

  it('comes to the parts in their order, each start past its door', () => {
    const doors = parts.slice(1).map(p => entry(p.enter!));
    expect(
      doors.every((d, i) => d > (doors[i - 1] ?? 0)),
      `${doors}`,
    ).toBe(true);
    for (const p of parts.slice(1)) {
      expect(p.back[1]).toBeGreaterThanOrEqual(p.enter!.min[1]);
    }
  });

  it('lays each body on a floor, most a few steps off his way', () => {
    finds.forEach(f => stands(f.at));
    for (const kind of ['first', 'second', 'third']) {
      expect(finds.filter(f => f.kind === kind)).toHaveLength(1);
    }
    const off = finds.map(f =>
      Math.min(...WAY.map(p => Math.hypot(...p.at.map((v, k) => v - f.at[k])))),
    );
    expect(off.filter(d => d < 7).length, `${off.map(d => d.toFixed(1))}`).toBeGreaterThan(14);
  });

  it('puts each lair on what it says', () => {
    for (const { lairs, kind } of ambushes) {
      for (const { at, on, yaw } of lairs) {
        const [x, y, z] = at;
        if (on === 'floor' && kind === 'guard') {
          // Before the ship is there, whose nose comes down over one's place.
          expect(spanAt(x, y, z)?.[0], `${at}`).toBe(y);
        } else if (on === 'floor') {
          stands(at);
        } else if (on === 'ceiling') {
          expect(spanAt(x, y - 1, z)?.[1], `${at}`).toBe(y);
          expect(clear(w, x, z, y - PLAYER_H, y - 0.01), `${at}`).toBe(true);
        } else {
          const gap = wallGap({ x, y, z }, w, TOWARD_SIDE(yaw), true);
          expect(gap, `${at}`).toBeLessThan(0.15);
          expect(clear(w, x, z, y, y + PLAYER_H), `${at}`).toBe(true);
        }
      }
    }
  });

  it('has the six guards on their feet before he sees any, all in his sight from the gorge’s last bend on', () => {
    const { on, lairs } = ambushes.at(-1)!;
    const sees = ({ at: [x, y, z] }: { at: Vec3 }, to: readonly number[]) =>
      [0.3, 1, 1.7].some(h => !hidden(w, [x, y + 1.6, z], [to[0], to[1] + h, to[2]]));
    const seen = WAY.map(p => lairs.filter(l => sees(p, l.at)).length);
    const [first, all] = [seen.findIndex(n => n > 0), seen.findIndex(n => n === 6)];
    // Two seconds of his sprint at least before the first is in view.
    expect(entry(on)).toBeGreaterThan(0);
    expect(WAY[first].run - WAY[entry(on)].run).toBeGreaterThan(17);
    // And from the respawn of their scene, in the clearing since the rock shuts the gorge (the user, 2026-12-31): off their ground.
    const { back } = CAVES_PLACES.scenes.find(s => s.kind === 'threat')!;
    expect(inside(on, back!)).toBe(true);
    expect(outward(ambushes.at(-1)!.arena!, { x: back![0], z: back![2] })).toBeGreaterThan(1.05);
    expect(Math.hypot(...lairs[0].at.map((v, k) => v - WAY[all].at[k]))).toBeGreaterThan(24);
  });

  it('shows no lair from where he steps into its zone, nor puts one behind him', () => {
    for (const [i, { on, lairs }] of ambushes.entries()) {
      const k = entry(on);
      expect(k, `ambush ${i}`).toBeGreaterThanOrEqual(0);
      const [a, b] = [WAY[k].at, WAY[k + 8].at];
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const ahead = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
      for (const { at, on: held } of lairs) {
        const mid: Vec3 = [at[0], at[1] + (held === 'ceiling' ? -0.9 : 0.9), at[2]];
        for (const p of WAY.slice(Math.max(0, k - 12), k + 3)) {
          const eye: Vec3 = [p.at[0], p.at[1] + 1.6, p.at[2]];
          expect(hidden(w, eye, mid), `ambush ${i}: ${at} from ${eye}`).toBe(true);
        }
        const [dx, dz] = [at[0] - a[0], at[2] - a[2]];
        const d = Math.hypot(dx, dz);
        // Ahead of him or beside; one further round has metres to come, on a wall he hears.
        expect((dx * ahead[0] + dz * ahead[1]) / d > -0.5 || d > 8, `ambush ${i}: ${at}`).toBe(
          true,
        );
        expect(d, `ambush ${i}: ${at}`).toBeGreaterThan(5);
      }
    }
  });

  it('shuts the nest: nobody goes round its fights’ zones nor its wall of eggs', () => {
    const held = ambushes.filter(a => a.part === PART.NEST);
    expect(new Set(held.map(a => a.kind))).toEqual(new Set(['crawler', 'zombie']));
    const { gate, part } = CAVES_PLACES.wall!;
    expect(part).toBe(PART.NEST);
    const door = parts[PART.ASCENT].back;
    for (const { on } of held) {
      const { min, max } = gate;
      expect(max[1] - min[1]).toBeGreaterThanOrEqual(2);
      expect(Math.min(max[0] - min[0], max[2] - min[2])).toBeGreaterThanOrEqual(0.6);
      for (const z of [on, gate]) {
        // The floors he gets to with the zone's own taken out.
        const [from] = locate(mesh, w, at3(parts[PART.NEST].back));
        const seen = new Set([from]);
        for (const i of seen) {
          for (const e of mesh.out[i]) {
            const { q, y } = mesh.polys[e.to];
            const cut =
              y >= z.min[1] &&
              y <= z.max[1] &&
              q[0] < z.max[0] &&
              q[2] > z.min[0] &&
              q[1] < z.max[2] &&
              q[3] > z.min[2];
            if (!cut) {
              seen.add(e.to);
            }
          }
        }
        expect(seen.has(locate(mesh, w, at3(door))[0])).toBe(false);
      }
      // No gap at its sides nor over it: rock all round the throat.
      const x = (min[0] + max[0]) / 2;
      for (const z of [min[2], max[2]]) {
        expect(spanAt(x, min[1] + 1, z)).toBeUndefined();
      }
      expect(spanAt(x, min[1] + 1, 4)![1]).toBeLessThanOrEqual(max[1]);
    }
  });

  it('keeps to what the rules can count, and both bases on a floor', () => {
    expect(finds.length).toBeLessThanOrEqual(32);
    expect(ambushes.length).toBeLessThanOrEqual(32);
    for (const t of CAVES.teams) {
      stands(t.base);
      t.spawns.forEach(stands);
    }
    for (const { lairs } of ambushes) {
      for (const { at } of lairs.filter(l => l.on === 'ceiling')) {
        expect(spanAt(at[0], at[1] - 1, at[2])![0]).toBeLessThanOrEqual(at[1] - PLAYER_H);
      }
    }
  });

  it('leaves room for those that wait and for the fallen beside all that go after him', () => {
    for (const most of Object.values(AT_ONCE)) {
      expect(Math.max(...Object.values(most))).toBeLessThanOrEqual(BROOD_UP);
    }
    expect(1 + BROOD_UP + LAIN.MOST).toBeLessThan(CAVES_FIELD);
  });

  it('leaves a calm of 25 m of his way at least before each part’s first fight', () => {
    const runs = ambushes.map(a => ({ part: a.part, run: WAY[entry(a.on)].run }));
    for (let i = 1; i < runs.length; i++) {
      if (runs[i].part !== runs[i - 1].part) {
        expect(runs[i].run - runs[i - 1].run, `${i}`).toBeGreaterThan(25);
      }
    }
  });

  it('shows the marine whole from all of the scene’s edge, across what nobody leaps', () => {
    const { on, path: way } = scenes[0];
    const eyes = WAY.filter(p => inside(on, p.at));
    expect(eyes.length).toBeGreaterThan(8);
    const seen = eyes.filter(({ at }) => {
      const eye: Vec3 = [at[0], at[1] + 1.6, at[2]];
      return [0.3, 1, 1.7].every(h => !hidden(w, eye, [way[0][0], way[0][1] + h, way[0][2]]));
    });
    expect(seen.length / eyes.length).toBeGreaterThan(0.5);
    for (const { at } of seen) {
      const d = Math.hypot(at[0] - way[0][0], at[2] - way[0][2]);
      expect(d).toBeGreaterThan(15);
      // 28.02 m at the most, since `path` starts where he falls and rises (TAKEN), 0.1 m from where it was.
      expect(d).toBeLessThan(28.1);
    }
    way.forEach(stands);
  });

  it('gives the cinematic a free camera, and air under its way over the ceiling', () => {
    const { camera, path: way } = scenes[1];
    expect(hidden(w, camera!.at, camera!.to)).toBe(false);
    for (const p of way) {
      expect(hidden(w, camera!.at, [p[0], p[1] - 0.9, p[2]]), `${p}`).toBe(false);
      expect(Math.abs(spanAt(p[0], p[1] - 2, p[2])![1] - p[1]), `${p}`).toBeLessThanOrEqual(0.5);
    }
  });
});

/** The floors a mesh leads to from `from`. */
const reach = (nav: Nav, from: Vec3, back = false) => {
  const out = nav.polys.map(() => [] as number[]);
  nav.out.forEach((es, i) => es.forEach(e => (back ? out[e.to].push(i) : out[i].push(e.to))));
  const all = new Set([locate(nav, w, from)[0]]);
  for (const i of all) {
    out[i]?.forEach(j => all.add(j));
  }
  return all;
};
const floorOf = (nav: Nav, i: number) => {
  const { q, y } = nav.polys[i];
  return `${[(q[0] + q[2]) / 2, y, (q[1] + q[3]) / 2]}`;
};

describe('the caves: the brood’s ways', () => {
  // His floors before the drowned tunnel and after it: none of the brood swims through.
  const sides = (nav: Nav) =>
    [parts[PART.PIT], parts[PART.CRYSTALS]].map(p => reach(nav, at3(p.back)));

  it('ends at the water, on both its sides', () => {
    const [before, after] = sides(climbs);
    expect([...before].filter(i => after.has(i))).toEqual([]);
    for (const { q, y } of mesh.polys) {
      const level = waterAt(CAVES, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2) ?? -Infinity;
      expect(y).toBeGreaterThanOrEqual(level - SWIM_DEPTH);
    }
  });

  it('lets him leave every floor he comes to, for the daylight', () => {
    const homes = [[...SWUM[0]] as Vec3, parts[PART.ASCENT].goal].map(p => reach(mesh, p, true));
    sides(mesh).forEach((his, k) => {
      expect([...his].filter(i => !homes[k].has(i)).map(i => floorOf(mesh, i))).toEqual([]);
    });
  });

  it.each([
    ['walking', mesh],
    ['climbing', climbs],
  ])('takes every floor lair, %s, to every floor he stands on', (_, nav) => {
    const both = sides(nav);
    for (const { lairs } of ambushes) {
      for (const { at } of lairs.filter(l => l.on === 'floor')) {
        const from = reach(nav, at);
        const mine = both.find(s => s.has(locate(nav, w, at)[0])) ?? [];
        expect([...mine].length, `${at}`).toBeGreaterThan(100);
        expect(
          [...mine].filter(i => !from.has(i)).map(i => floorOf(nav, i)),
          `${at}`,
        ).toEqual([]);
      }
    }
  });
});

it('is cut the same each time, its body’s room kept', () => {
  expect(CAVES.brushes).toBe(CAVES.brushes);
  expect(CAVES.brushes.slice(0, carving().brushes.length)).toEqual(carving().brushes);
  expect(PLAYER_R).toBe(0.4);
});
