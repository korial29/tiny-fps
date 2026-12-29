// The clearing at the caves' mouth and the ship that waits there (docs/CAVES.md, The way out): in view from where its
// call reaches him, the run to it clear, its hull solid, its bay reached up the ramp, by him and by what chases him.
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
import { CAVES_PLACES } from './places';
import { onShip } from './ship';
import { PART } from './types';
import type { Vec3, Zone } from './types';

const { ship, call, exit, parts, ambushes } = CAVES_PLACES;
const w = build(CAVES);
const inside = ({ min, max }: Zone, p: readonly number[]) =>
  [0, 1, 2].every(k => p[k] >= min[k] && p[k] <= max[k]);
const bay = parts[PART.ASCENT].goal;
/** Every place at the canyon's mouth, the call's last metres, where a man may stand, a metre apart. */
const HEARD: Vec3[] = [];
for (let x = 14; x <= call.max[0]; x++) {
  for (let z = 47; z <= 56; z++) {
    if (spanAt(x, 35.5, z) && clear(w, x, z, 35.6, 35 + PLAYER_H)) {
      HEARD.push([x, 35, z]);
    }
  }
}

describe('the clearing', () => {
  it('shows him the whole ship from anywhere at the canyon’s mouth, 30 to 40 m off', () => {
    expect(HEARD.length).toBeGreaterThan(30);
    for (const [x, y, z] of HEARD) {
      const eye: Vec3 = [x, y + 1.6, z];
      // Its ramp's lip, its roof, its two near rotors' outer sides: a little off the solid.
      for (const p of [
        [0, 0.3, 7.1],
        [0, 4, 4.6],
        [-4.3, 2.75, 5.2],
        [4.3, 2.75, 5.2],
      ] as Vec3[]) {
        const to = onShip(ship, p);
        expect(hidden(w, eye, to), `${p} from ${eye}`).toBe(false);
      }
      const off = Math.hypot(x - ship.at[0], z - ship.at[2]);
      expect(off).toBeGreaterThan(29.9);
      expect(off).toBeLessThan(41);
    }
  });

  it('has the ship on flat ground, and nothing on the run to it', () => {
    for (let x = -4.5; x <= 4.5; x += 0.5) {
      for (let z = -7; z <= 8; z += 0.5) {
        expect(spanAt(...onShip(ship, [x, 0.5, z]))?.[0]).toBe(ship.at[1]);
      }
    }
    const [from, to] = [[14, 51.6], onShip(ship, [0, 0, 7.4])];
    for (let t = 0; t <= 1; t += 0.01) {
      for (const off of [-2, -1, 0, 1, 2]) {
        const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[2] - from[1]) * t + off];
        expect(clear(w, x, z, 35.3, 35 + PLAYER_H), `${x}, ${z}`).toBe(true);
      }
    }
  });

  it.each(Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER }))(
    'lets a %s run from the call straight up the ramp, by its stern alone',
    (_, role) => {
      const s = Sim.at(w);
      s.kit = KITS[role];
      s.put(14, 35, 51.6, 0);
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

  it('is open to what still chases him', () => {
    const mesh = navOf(w, true);
    const { lairs } = ambushes.filter(a => a.part === PART.ASCENT).at(-1)!;
    const [x, y, z] = lairs[0].at;
    const from: Vec3 = [x, spanAt(x, y - 0.2, z)?.[0] ?? y, z];
    const last = path(mesh, w, from, bay).at(-1);
    expect(last && Math.hypot(last.to[0] - bay[0], last.to[2] - bay[2])).toBeLessThan(0.5);
  });
});
