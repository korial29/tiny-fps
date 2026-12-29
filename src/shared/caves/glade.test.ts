// The clearing at the caves' mouth and the ship that waits there (docs/CAVES.md, The way out): in view from where its
// entrance is, and from nowhere before it; the run to it clear, open ground and cover for a fight; its hull solid, its bay reached up the ramp, by him and by what chases him.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { PLAYER_H } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { navOf, path } from '../nav';
import { clear } from '../physics/collision';
import { KEY } from '../types';
import { build, hidden } from '../world';
import { spanAt } from './layout';
import { CAVES } from './level';
import { CLEFTS, GLADE, GORGE, ROCKS, STAGE, TRUNKS } from './outside.data';
import { CAVES_PLACES } from './places';
import { ROCK } from './map.data';
import { onShip } from './ship';
import { PART } from './types';
import type { Vec3, Zone } from './types';

const { ship, exit, parts, ambushes } = CAVES_PLACES;
const w = build(CAVES);
const inside = ({ min, max }: Zone, p: readonly number[]) =>
  [0, 1, 2].every(k => p[k] >= min[k] && p[k] <= max[k]);
const bay = parts[PART.ASCENT].goal;
const grid = (x: [number, number], z: [number, number], by = 1): Vec3[] => {
  const out: Vec3[] = [];
  for (let a = x[0]; a <= x[1]; a += by) {
    for (let b = z[0]; b <= z[1]; b += by) {
      const y = spanAt(a, 36.6, b)?.[0];
      if (y !== undefined && clear(w, a, b, y + 0.6, y + PLAYER_H)) {
        out.push([a, y, b]);
      }
    }
  }
  return out;
};
/** The clearing's entrance, past the bridge of rock. */
const ENTRANCE = grid([67, 70], [52, 56]);
const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });

describe('the clearing', () => {
  it('shows him the whole ship from its entrance', () => {
    expect(ENTRANCE.length).toBeGreaterThan(10);
    for (const [x, y, z] of ENTRANCE) {
      // Its ramp's lip, its roof, its two near rotors' outer sides: a little off the solid.
      for (const p of [
        [0, 0.3, 7.1],
        [0, 4, 4.6],
        [-4.3, 2.75, 5.2],
        [4.3, 2.75, 5.2],
      ] as Vec3[]) {
        expect(hidden(w, [x, y + 1.6, z], onShip(ship, p)), `${p} from ${[x, y, z]}`).toBe(false);
      }
    }
  });

  it('is hidden until the gorge’s last bend, with the place of its ship', () => {
    const way = [...grid([18, 66], [6, 40], 2), ...grid([18, 50], [40, 57], 2)];
    expect(way.length).toBeGreaterThan(100);
    for (const [x, y, z] of way) {
      for (const p of [
        [0, 0.3, 7.1],
        [0, 4, 4.6],
        [0, 2, 0],
      ] as Vec3[]) {
        expect(hidden(w, [x, y + 1.6, z], onShip(ship, p)), `${p} from ${[x, y, z]}`).toBe(true);
      }
    }
  });

  it('has open flat ground inside its entrance, out of the ship’s wind, and two ways out onto it', () => {
    const [cx, cz] = STAGE.at;
    for (let x = -STAGE.r; x <= STAGE.r; x += 0.5) {
      for (let z = -STAGE.r; z <= STAGE.r; z += 0.5) {
        if (Math.hypot(x, z) <= STAGE.r) {
          expect(spanAt(cx + x, 36, cz + z)?.[0], `${cx + x}, ${cz + z}`).toBe(35);
          expect(clear(w, cx + x, cz + z, 35.1, 35 + PLAYER_H), `${cx + x}, ${cz + z}`).toBe(true);
        }
      }
    }
    expect(Math.hypot(cx - ship.at[0], cz - ship.at[2]) - STAGE.r).toBeGreaterThan(8);
    const mesh = navOf(w);
    for (const [x, z] of [CLEFTS.north.at(-1)!, CLEFTS.south.at(-1)!]) {
      const last = path(mesh, w, [x, 35, z], [cx, 35, cz]).at(-1);
      expect(last && Math.hypot(last.to[0] - cx, last.to[2] - cz), `${x}, ${z}`).toBeLessThan(0.7);
    }
  });

  it('gives cover all round it, off the ship and its run', () => {
    const cover = [...ROCKS, ...TRUNKS].filter(
      ({ at }) => Math.hypot(at[0] - GLADE[0], at[1] - GLADE[1]) < 22,
    );
    expect(cover.length).toBeGreaterThan(9);
    for (const { at } of cover) {
      expect(Math.hypot(at[0] - ship.at[0], at[1] - ship.at[2]), `${at}`).toBeGreaterThan(9.5);
      const near = Math.min(
        ...cover.filter(c => c.at !== at).map(c => Math.hypot(c.at[0] - at[0], c.at[1] - at[1])),
      );
      expect(near, `${at}`).toBeLessThan(9);
    }
  });

  it('has the ship on flat ground, and nothing on the run to it', () => {
    for (let x = -4.5; x <= 4.5; x += 0.5) {
      for (let z = -7; z <= 8; z += 0.5) {
        expect(spanAt(...onShip(ship, [x, 0.5, z]))?.[0]).toBe(ship.at[1]);
      }
    }
    const [from, to] = [[68, 53.8], onShip(ship, [0, 0, 7.4])];
    for (let t = 0; t <= 1; t += 0.01) {
      for (const off of [-2, -1, 0, 1, 2]) {
        const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[2] - from[1]) * t + off];
        expect(clear(w, x, z, 35.3, 35 + PLAYER_H), `${x}, ${z}`).toBe(true);
      }
    }
  });

  it.each(CLASSES)(
    'lets a %s run from its entrance straight up the ramp, by its stern alone',
    (_, role) => {
      const s = Sim.at(w);
      s.kit = KITS[role];
      s.put(68, 35, 53.8, 0);
      const lip = onShip(ship, [0, 0, 7.6]);
      for (const q of [lip, bay]) {
        const n = s.until(
          p => Math.hypot(p.x - q[0], p.z - q[2]) < 0.4,
          KEY.FORWARD | KEY.SPRINT,
          p => toward(p.x, p.z, q[0], q[2]),
          900,
        );
        expect(n, `to ${q}: stopped at ${s.p.x}, ${s.p.y}, ${s.p.z}`).toBeGreaterThanOrEqual(0);
      }
      s.settle();
      expect(inside(exit, [s.p.x, s.p.y, s.p.z])).toBe(true);
      // From its side he runs into its hull.
      const side = onShip(ship, [6, 0, 1]);
      s.put(side[0], side[1], side[2], 0);
      s.until(
        () => false,
        KEY.FORWARD | KEY.SPRINT,
        p => toward(p.x, p.z, bay[0], bay[2]),
        120,
      );
      expect(inside(exit, [s.p.x, s.p.y, s.p.z])).toBe(false);
    },
  );

  it.each(CLASSES)('stops a %s at each of its four legs', (_, role) => {
    for (const x of [-2.75, 2.75]) {
      for (const z of [-1.95, 1.95]) {
        const s = Sim.at(w);
        s.kit = KITS[role];
        const [from, to] = [4.6, 1].map(k => onShip(ship, [Math.sign(x) * k, 0, z]));
        s.put(from[0], from[1], from[2], 0);
        s.until(
          () => false,
          KEY.FORWARD,
          p => toward(p.x, p.z, to[0], to[2]),
          60,
        );
        // He is still outside the shin.
        const [a, , b] = onShip(ship, [Math.sign(x) * 3.05, 0, z]);
        expect((s.p.x - a) * (from[0] - a) + (s.p.z - b) * (from[2] - b)).toBeGreaterThan(0);
        expect(Math.hypot(s.p.x - a, s.p.z - b)).toBeLessThan(0.6);
      }
    }
  });

  it('is open to what still chases him', () => {
    const mesh = navOf(w, true);
    const { lairs } = ambushes.filter(a => a.part === PART.ASCENT).at(-1)!;
    const [x, y, z] = lairs[0].at;
    const from: Vec3 = [x, spanAt(x, y - 0.2, z)?.[0] ?? y, z];
    const last = path(mesh, w, from, bay).at(-1);
    expect(last && Math.hypot(last.to[0] - bay[0], last.to[2] - bay[2])).toBeLessThan(0.5);
  });
});

describe('the gorge', () => {
  it.each(CLASSES)('is walked and run through by a %s, in 10 to 25 s', (_, role) => {
    const way = path(navOf(w), w, [17, 35, 51.6], [70, 35, 53.6]);
    for (const keys of [KEY.FORWARD, KEY.FORWARD | KEY.SPRINT]) {
      const s = Sim.at(w);
      s.kit = KITS[role];
      s.put(17, 35, 51.6, 0);
      let ticks = 0;
      for (const { to } of way) {
        const n = s.until(
          p => {
            ticks++;
            return Math.hypot(p.x - to[0], p.z - to[2]) < 0.4;
          },
          keys,
          p => toward(p.x, p.z, to[0], to[2]),
          900,
        );
        expect(n, `to ${to}: stopped at ${s.p.x}, ${s.p.y}, ${s.p.z}`).toBeGreaterThanOrEqual(0);
      }
      process.stderr.write(`gorge ${_} ${keys}: ${(ticks / 60).toFixed(1)} s\n`);
      expect(ticks / 60).toBeGreaterThan(9);
      expect(ticks / 60).toBeLessThan(25);
    }
  });

  it('has nobody waiting in it, and cliffs higher than anybody climbs', () => {
    // The guards stand in the clearing, past it.
    for (const { lairs } of ambushes.filter(a => a.kind !== 'guard')) {
      for (const { at } of lairs) {
        expect(at[0] > 24 && at[1] > 33, `${at}`).toBe(false);
      }
    }
    for (const [, , y] of GORGE) {
      expect(ROCK.y[1] - y).toBeGreaterThan(7.7);
    }
  });
});
