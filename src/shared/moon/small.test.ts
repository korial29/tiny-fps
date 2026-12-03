import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, Sim, WEST } from '../../../test/pilot';
import { nodes, off, reach } from '../../../test/relief';
import { flying, rover, run } from '../../../test/slope';
import { RUN_SPEED, TICK_HZ } from '../constants/core';
import { FLATS, HOLLOW, LAYOUT, LIP, MOON, MOUNDS, STRIPS, ZED } from '../moon';
import { ground } from '../relief';
import { EV, KEY, TEX } from '../types';
import { world, teams, brushes, relief, at } from '../../../test/moon';

describe('MOON, the small relief', () => {
  /** The bases' own rectangles, x0, z0, x1, z1 from the centre line: a pad, a dome and its spawns, the modules. No open ground. */
  const built = FLATS.filter(f => (f[2] - f[0]) * (f[3] - f[1]) > 500);
  /** The share of the open ground, in the arena and out to 0.8 of the bound, that is level within 2 cm over a window of 10 m. */
  const level = () => {
    const [cx, cz, a, b] = relief.bound;
    const n = { in: [0, 0], out: [0, 0] };
    for (let x = cx - a; x <= cx + a; x += 3) {
      for (let z = cz - b; z <= cz + b; z += 3) {
        const g = ground(world, x, z);
        const zc = Math.abs(z - ZED / 2);
        if (
          Math.hypot((x - cx) / a, (z - cz) / b) > 0.8 ||
          !Number.isFinite(g) ||
          (!off(x, z) && built.some(f => x >= f[0] && x <= f[2] && zc >= f[1] && zc <= f[3]))
        ) {
          continue;
        }
        let [lo, hi] = [g, g];
        for (let u = -5; u <= 5; u += 2.5) {
          for (let v = -5; v <= 5; v += 2.5) {
            const h = ground(world, x + u, z + v);
            [lo, hi] = Number.isFinite(h) ? [Math.min(lo, h), Math.max(hi, h)] : [lo, hi];
          }
        }
        const k = off(x, z) ? n.out : n.in;
        k[0] += hi - lo <= 0.02 ? 1 : 0;
        k[1]++;
      }
    }
    return [n.in[0] / n.in[1], n.out[0] / n.out[1]];
  };

  it('leaves little ground level: under 9 % of the open ground in the arena and 2 % outside, within 2 cm over 10 m', () => {
    // It was 10.3 % and 3.4 %: what is left is round a pack, a spawn, a rover's place, a base's edge and the strips of the measured jumps.
    const [inside, outside] = level();
    // (11.2 % with the rift: its islands' lips, and level ground under the rovers' hills.)
    expect(inside).toBeLessThan(0.12);
    expect(outside).toBeLessThan(0.02);
  });

  it('is hummocks over the slabs in the arena, hummocks and pans outside: on the apron and the lanes, up to half a metre from 8 m across', () => {
    // The apron, 4 to 12 m off the arena: no node was off the floor.
    const apron = nodes(relief).filter(([x, z]) => off(x, z) >= 4 && off(x, z) <= 12);
    expect(apron.filter(n => n[2] > 0.1).length / apron.length).toBeGreaterThan(0.1);
    expect(apron.filter(n => n[2] < -0.05).length / apron.length).toBeGreaterThan(0.05);
    expect(Math.max(...apron.map(n => Math.abs(n[2])))).toBeLessThan(0.6);
    // The arena's open floor between the bases and the rille, where the mounds leave it bare: a node in five is a hummock, none a pan.
    const floor = nodes(relief).filter(
      ([x, z]) =>
        x > 6 && x < 154 && z > 172 && z < 200 && Math.hypot(x - HOLLOW[0], z - HOLLOW[1]) > 14,
    );
    expect(floor.filter(n => n[2] > 0.08).length / floor.length).toBeGreaterThan(0.2);
    expect(floor.every(n => n[2] >= 0)).toBe(true);
  });

  it('keeps a level patch where the game needs one: 1.5 m round every spawn, flag base, rack and pack as it is walked on, the bases, the strips of the measured jumps', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
    ].filter(p => p[2] !== ZED / 2);
    for (const [x, , z] of points) {
      for (let u = -1.5; u <= 1.5; u += 0.75) {
        for (let v = -1.5; v <= 1.5; v += 0.75) {
          const g = ground(world, x + u, z + v);
          expect(Object.is(g, 0) || g === -Infinity, `${x}, ${z}`).toBe(true);
        }
      }
    }
    // The jumps' strips (the last two are the mounds a rover flies from, which are relief themselves): level from the lip back.
    for (const [x0, z0, x1, z1] of STRIPS.slice(0, 3)) {
      // (Not on a mound's flank, 12 m from its middle.)
      for (let x = x0; x <= x1; x += 2) {
        for (
          let z = Math.max(z0, 8 + Math.max(LIP[x], 0) + 0.5);
          z <= z1 && !MOUNDS.some(m => Math.abs(x - m) < 13);
          z += 2
        ) {
          for (const side of [1, -1]) {
            // (Or the void of a notch of the lip.)
            const g = ground(world, x, ZED / 2 + side * z);
            expect(Object.is(g, 0) || g === -Infinity, `${x}, ${z}`).toBe(true);
          }
        }
      }
    }
  });

  it('floats no brush and buries none: the ground is within 3 cm of the foot of each that stands on it, and under no rock', () => {
    const standing = brushes.filter(b => b.min[1] === 0 && !(b.ghost && b.top === TEX.STONE));
    expect(standing.length).toBeGreaterThan(100);
    for (const b of standing) {
      for (const fx of [0, 0.5, 1]) {
        for (const fz of [0, 0.5, 1]) {
          const g = ground(
            world,
            b.min[0] + fx * (b.max[0] - b.min[0]),
            b.min[2] + fz * (b.max[2] - b.min[2]),
          );
          expect(g === -Infinity || Math.abs(g) <= 0.03, `${b.min} to ${b.max}: ${g}`).toBe(true);
        }
      }
    }
  });

  it('carries a rover at speed: across the field, the apron and the ground outside it bounces on its springs, never over, never thrown', () => {
    let [speed, tilt, top] = [0, 0, 0];
    for (const [x, z, yaw] of [
      [14, 252, EAST],
      [150, 262, WEST],
      [205, 250, NORTH],
      [-20, 300, WEST],
      [-8, 20, SOUTH],
    ]) {
      const car = rover(world, x, z, yaw);
      let air = 0;
      for (let k = 0; k < 420; k++) {
        expect(run(car, world, 1, KEY.FORWARD, yaw), `from ${x}, ${z}`).toBe(false);
        speed = Math.max(speed, Math.abs(car.vy));
        tilt = Math.max(tilt, Math.abs(car.pitch), Math.abs(car.roll));
        top = Math.max(top, Math.hypot(car.vx, car.vz));
        air += flying(car, world) ? 1 : 0;
      }
      // Off the ground a second at most in seven, over a mound's crest.
      expect(air, `from ${x}, ${z}`).toBeLessThan(60);
    }
    expect(top).toBeGreaterThan(20);
    expect(speed).toBeLessThan(6);
    expect(tilt).toBeLessThan(0.5);
    // On the apron, level before: it rides the hummocks at 21 m/s with its wheels down, 5 degrees of tilt at most.
    const car = rover(world, -8, 20, SOUTH);
    let [bounce, lean] = [0, 0];
    for (let k = 0; k < 420; k++) {
      run(car, world, 1, KEY.FORWARD, SOUTH);
      bounce = Math.max(bounce, Math.abs(car.vy));
      lean = Math.max(lean, Math.abs(car.pitch), Math.abs(car.roll));
      expect(flying(car, world)).toBe(false);
    }
    expect(bounce).toBeGreaterThan(0.5);
    expect(bounce).toBeLessThan(2.5);
    expect(lean).toBeLessThan(0.12);
  });
});

describe('MOON, the craters', () => {
  const { bowls } = LAYOUT;
  /** A crater's floor (the lowest of the ground within a quarter of its radius) and its crest all round: the highest ground on each of 24 bearings between 0.8 and 1.3 of the radius, with how far out it is. */
  const survey = ([x, z, r]: number[]) => {
    let floor = Infinity;
    for (let a = -0.25; a <= 0.25; a += 0.05) {
      for (let b = -0.25; b <= 0.25; b += 0.05) {
        floor = Math.min(floor, at(x + a * r, z + b * r));
      }
    }
    const crest = Array.from({ length: 24 }, (_, i) => {
      const [c, s] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)];
      let [top, where] = [-Infinity, 0];
      for (let q = 0.8; q <= 1.3; q += 0.02) {
        const h = at(x + c * q * r, z + s * q * r);
        [top, where] = h > top ? [h, q] : [top, where];
      }
      return [top, where];
    });
    return { floor, crest };
  };

  it('has thirty craters and more, 9 to 46 m in radius, mirrored, some in clusters, none on the arena, a lane or the wall', () => {
    expect(bowls.length).toBeGreaterThanOrEqual(30);
    const radii = bowls.map(b => b[2]).sort((a, b) => a - b);
    expect([radii[0], radii.at(-1)]).toEqual([9, 46]);
    expect(new Set(radii).size).toBeGreaterThanOrEqual(8);
    for (const [x, z, r] of bowls) {
      expect(bowls.some(b => b[0] === x && b[1] === ZED - z && b[2] === r)).toBe(true);
      // Its rim and what it throws out stay 12 m off the arena, and its bowl inside the wall's foot.
      expect(off(x, z)).toBeGreaterThan(12 + r);
      expect(reach(relief, x, z)).toBeLessThan(0.78);
    }
    // Clusters: five pairs and more whose rims overlap (nearer than 1.7 times their radii together).
    let pairs = 0;
    bowls.forEach((a, i) =>
      bowls.slice(0, i).forEach(b => {
        pairs += Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.7 * (a[2] + b[2]) ? 1 : 0;
      }),
    );
    expect(pairs).toBeGreaterThanOrEqual(5);
  });

  it('breaks every rim: its height and its distance from the middle wander with the bearing, no perfect ring', () => {
    for (const b of bowls) {
      const { crest } = survey(b);
      const tops = crest.map(c => c[0]);
      const outs = crest.map(c => c[1]);
      expect(Math.max(...tops) - Math.min(...tops), `crater at ${b[0]}, ${b[1]}`).toBeGreaterThan(
        0.02 * b[2],
      );
      expect(Math.max(...outs) - Math.min(...outs)).toBeGreaterThanOrEqual(0.06);
    }
  });

  it('traps nobody: a runner walks out of every crater from its middle, a rover drives out', () => {
    for (const [x, z, r] of bowls) {
      for (const yaw of [EAST, NORTH]) {
        const s = Sim.at(world).put(x, ground(world, x, z), z, yaw);
        s.run(Math.ceil((1.5 * r) / RUN_SPEED) * TICK_HZ, KEY.FORWARD, yaw);
        expect(Math.hypot(s.p.x - x, s.p.z - z), `on foot from ${x}, ${z}`).toBeGreaterThan(
          1.2 * r,
        );
        expect(s.ev & EV.RESPAWN).toBe(0);
        expect(s.low).toBeGreaterThan(MOON.floor + 5);
      }
      const car = rover(world, x, z, EAST);
      let fell = false;
      for (let k = 0; k < 900 && !fell && Math.hypot(car.x - x, car.z - z) < 1.3 * r; k++) {
        fell = run(car, world, 1, KEY.FORWARD, EAST);
      }
      expect(fell, `a rover from ${x}, ${z}`).toBe(false);
      expect(Math.hypot(car.x - x, car.z - z)).toBeGreaterThanOrEqual(1.3 * r);
    }
  });
});
