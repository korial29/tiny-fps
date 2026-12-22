// The landing's map (docs/ASSAULT.md): registered as Landfall's in the mode 'assault', its racks,
// its spawns standing clear, the rear out of sight of the beach, and the hill climbed with the real
// physics from the beach by each climb (climb.test.ts has the cliffs) to the summit. The map is not
// mirrored: the symmetry checks of the other maps do not apply.
import { describe, expect, it } from 'vitest';
import { GUN_DOWN, GUN_RANGE, GUN_YAW } from '../assault/data';
import { gunSpot, nearGun } from '../assault/gun';
import { KEY } from '../types';
import { Sim, toward } from '../../../test/pilot';
import { fly } from '../../../test/routes';
import { mapOf, MAPS } from '../maps';
import { missingRacks, RACKS } from '../mapcheck/racks';
import { navOf, path } from '../nav';
import { canStand } from '../physics/collision';
import { trace } from '../relief';
import { build, ray } from '../world';
import { CLIMBS } from './climb';
import { BUNKERS, FRAME, GULLIES, MID, POST } from './frame';
import { FLOORS, gy } from './ground';
import { BEACHHEAD } from './level';
import { inWire } from './wires';
import { wallTop, wallX } from './works';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;
/** A point on the ground. */
const on = (x: number, z: number): [number, number, number] => [x, gy(x, z), z];

/** Runs from where the sim stands through `way`, each point within a metre: the last point reached, or where it stuck. */
const log: string[] = [];
const run = (s: Sim, way: [number, number][], n = 2400): boolean => {
  for (const [x, z] of way) {
    let [best, still] = [Infinity, 0];
    for (let k = 0; k < n && Math.hypot(s.p.x - x, s.p.z - z) > 1; k++) {
      const d = Math.hypot(s.p.x - x, s.p.z - z);
      [best, still] = d < best - 0.05 ? [d, 0] : [best, still + 1];
      if (still > 240) {
        log.push(
          ['stuck', s.p.x.toFixed(2), s.p.y.toFixed(2), s.p.z.toFixed(2), 'to', x, z].join(' '),
        );
        return false;
      }
      // Over a low thing in the way (the trench's gabions) as the bots go: a jump.
      s.step(
        KEY.FORWARD | KEY.SPRINT | (still % 40 === 20 ? KEY.JUMP : 0),
        toward(s.p.x, s.p.z, x, z),
      );
    }
    if (Math.hypot(s.p.x - x, s.p.z - z) > 1) {
      log.push(
        ['short', s.p.x.toFixed(2), s.p.y.toFixed(2), s.p.z.toFixed(2), 'to', x, z].join(' '),
      );
      return false;
    }
  }
  return true;
};
const flat = (s: Sim, [x, y, z]: [number, number, number], r: number) =>
  Math.hypot(s.p.x - x, s.p.z - z) <= r && Math.abs(s.p.y - y) < 4;

describe('the landing (the user, 2026-12-19)', () => {
  it("is Landfall's map in the mode 'assault' only", () => {
    expect(mapOf('landfall', 'assault')).toBe(BEACHHEAD);
    expect(mapOf('landfall', 'ctf')).toBe(MAPS.landfall);
    expect(mapOf('highline', 'assault')).toBe(MAPS.highline);
  });

  it('has one rack of each weapon on the whole map, each with room to stand at it (the user, 2026-12-22)', () => {
    // Two teams, each weapon missing from one of them only.
    const missing = missingRacks(BEACHHEAD).map(m => m.split(': ')[1]);
    expect(missing.sort()).toEqual([...RACKS].sort());
    for (const t of BEACHHEAD.teams) {
      for (const p of RACKS.map(r => t[r]).filter(r => !!r)) {
        expect(canStand({ x: p[0], y: p[1], z: p[2] }, world), `${p}`).toBe(true);
        expect(inWire(p[0], p[2], 0.4), `${p}`).toBe(false);
      }
    }
  });

  it('stands every spawn on the ground with room: the attackers on the beach, the defenders behind the crest', () => {
    const [red, blue] = BEACHHEAD.teams;
    for (const [team, side] of [
      [red, (x: number) => x < FRAME.shore + 10],
      [blue, (x: number) => x > FRAME.plateau],
    ] as const) {
      for (const [x, y, z] of team.spawns) {
        expect(side(x)).toBe(true);
        expect(Math.abs(y - gy(x, z))).toBeLessThan(1e-4);
        expect(canStand({ x, y, z }, world)).toBe(true);
      }
    }
    expect(A.rear).toEqual(blue.spawns);
  });

  it('spreads 14 to 20 rear seats over the whole camp, 4 m apart, each with a way to both guns and the summit', () => {
    expect(A.rear.length).toBeGreaterThanOrEqual(14);
    expect(A.rear.length).toBeLessThanOrEqual(20);
    const zs = A.rear.map(r => r[2]);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(90);
    const nav = navOf(world);
    A.rear.forEach(([x, y, z], i) => {
      for (const [u, , v] of A.rear.slice(i + 1)) {
        expect(Math.hypot(u - x, v - z)).toBeGreaterThan(4);
      }
      for (const to of [...A.bunkers.map(b => b.door), on(POST[0] + 6, POST[1])]) {
        const s = new Sim(Sim.at(world).p, world).put(x, y, z);
        const way = path(nav, world, [x, y, z], to).map((p): [number, number] => [
          p.to[0],
          p.to[2],
        ]);
        expect(run(s, way), `${i}: ${log.at(-1)}`).toBe(true);
        expect(Math.hypot(s.p.x - to[0], s.p.z - to[2])).toBeLessThan(1.5);
      }
    });
  });

  it('hides the rear from the beach: the crest stops every sight line', () => {
    for (const [x, y, z] of A.rear) {
      for (const bz of [10, 40, 60, 80, 110]) {
        const o: [number, number, number] = [x, y + 1.6, z];
        const to = [50, gy(50, bz) + 1.6, bz];
        const d = to.map((v, i) => v - o[i]);
        const l = Math.hypot(...d);
        expect(trace(world, o, d.map(v => v / l) as [number, number, number], l)).toBeLessThan(
          l - 1,
        );
      }
    }
  });

  it('puts each gun in its slit over the sea, facing it, and the zones on their ground', () => {
    for (const [k, b] of A.bunkers.entries()) {
      const [x, , z, yaw] = b.gun;
      expect([x, z]).toEqual([BUNKERS[k][0] - 3, BUNKERS[k][1]]);
      // Facing -x: forward(yaw) is (-sin yaw, -cos yaw).
      expect(-Math.sin(yaw)).toBeCloseTo(-1);
      expect(Math.abs(b.zone.at[1] - gy(b.zone.at[0], b.zone.at[2]))).toBeLessThan(1e-4);
    }
    expect(A.summit.at).toEqual([POST[0], gy(POST[0], POST[1]), POST[1]]);
  });

  // The lower aim (the user, 2026-12-22; it stopped at x 38 at 25° down).
  it("covers the sand from x 26 to the seawall over each gun's arc, and nothing at the cliffs' foot", () => {
    const rock = { ...BEACHHEAD, brushes: BEACHHEAD.brushes.filter(b => b.min[0] > 72) };
    const bare = build(rock);
    /** Whether the gun reaches a runner's chest at (x, z): in its arc and its range, nothing of the hill in the way. */
    const hits = (gun: readonly number[], x: number, z: number) => {
      const o: [number, number, number] = [gun[0], gun[1], gun[2]];
      const d = [x - o[0], gy(x, z) + 1.2 - o[1], z - o[2]];
      const l = Math.hypot(...d);
      const u = d.map(v => v / l) as [number, number, number];
      return (
        l < GUN_RANGE &&
        Math.abs(Math.atan2(d[2], -d[0])) < GUN_YAW &&
        Math.atan2(-d[1], Math.hypot(d[0], d[2])) < GUN_DOWN &&
        Math.min(ray(bare, o, u, l), trace(bare, o, u, l)) >= l - 0.01
      );
    };
    for (const { gun } of A.bunkers) {
      const missed: string[] = [];
      for (let x = 26; x < 69.5; x += 2) {
        for (let z = 3; z < 118; z += 3) {
          const away = Math.abs(Math.atan2(z - gun[2], gun[0] - x));
          const far = Math.hypot(gun[0] - x, z - gun[2], gun[1]);
          if (away < GUN_YAW - 0.01 && far < GUN_RANGE - 1 && !hits(gun, x, z)) {
            missed.push(`${x},${z}`);
          }
        }
      }
      expect(missed).toEqual([]);
      for (let x = 75; x < 88; x += 2) {
        for (let z = 2; z < 119; z += 3) {
          expect(hits(gun, x, z), `${x} ${z}`).toBe(false);
        }
      }
    }
  });

  it('lets no body out by the slit, standing, crouched or jumping', () => {
    for (const [x, , z] of A.bunkers.map(b => b.gun)) {
      for (const [from, yaw] of [[x + 1.5, Math.PI / 2]]) {
        for (const dz of [-2.4, 0, 2.4]) {
          const s = new Sim(Sim.at(world).p, world).put(from, FLOORS[0] + 0.1, z + dz);
          for (let k = 0; k < 240; k++) {
            const hop = k % 60 === 20 || k % 60 === 35 ? KEY.JUMP : 0;
            s.step(KEY.FORWARD | (k > 120 ? KEY.CROUCH : hop), yaw);
          }
          expect(from > x ? s.p.x > x - 0.5 : s.p.x < x - 0.5, `${from} ${dz}: ${s.p.x}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('leaves no place for a body on the rock before a slit', () => {
    for (const [x, y, z] of A.bunkers.map(b => b.gun)) {
      for (let u = 95; u < x - 0.8; u += 0.5) {
        for (const dz of [-4, 0, 4]) {
          for (const v of [23.2, 25, 29.2, y]) {
            expect(canStand({ x: u, y: v, z: z + dz }, world), `${u} ${v}`).toBe(false);
          }
        }
      }
    }
  });

  it('keeps the seawall climbable: a runner jumps and gets over it', () => {
    for (const z of [8, 34, 46, 74, 116]) {
      const s = new Sim(Sim.at(world).p, world).put(64, gy(64, z), z);
      for (let k = 0; k < 400 && s.p.x < wallX(z) + 2; k++) {
        s.step(KEY.FORWARD | KEY.SPRINT | (s.p.x > wallX(z) - 3 ? KEY.JUMP : 0), -Math.PI / 2);
      }
      expect(s.p.x, `z ${z}, wall top ${wallTop(z).toFixed(2)}`).toBeGreaterThan(wallX(z) + 2);
    }
  });

  // The passage climbed from the door's inner face: 0.8 m under the lintel at the outer one, and
  // nobody, standing or crouched, got in to the gun (issue #965).
  for (const [k, b] of A.bunkers.entries()) {
    it(`walks in by bunker ${k}'s back door to its gunner's place`, () => {
      const [x, , z] = b.door;
      const s = new Sim(Sim.at(world).p, world).put(x + 4, gy(x + 4, z), z);
      const g = gunSpot(b.gun);
      expect(
        run(s, [
          [x, z],
          [g.x, g.z],
        ]),
        log.join('; '),
      ).toBe(true);
      expect(nearGun(b.gun, s.p)).toBe(true);
    });
  }

  for (const [i, g] of GULLIES.entries()) {
    it(`goes from the beach through the gap at z ${g}, up its climb and to the summit`, () => {
      const lane = g === MID ? 60 : g < MID ? 30 : 90;
      const s = new Sim(Sim.at(world).p, world).put(27, gy(27, lane), lane);
      const { foot, easy, top } = CLIMBS[i];
      const way: [number, number][] = [
        [30, g],
        [74, g],
        [foot[0], foot[2]],
      ];
      expect(run(s, way), log.at(-1)).toBe(true);
      const up = fly(s, easy);
      expect(up.ok, JSON.stringify(up.failed)).toBe(true);
      const on = path(navOf(world), world, top, [POST[0] - 6, gy(POST[0] - 6, MID), MID]);
      expect(
        run(
          s,
          on.map((p): [number, number] => [p.to[0], p.to[2]]),
        ),
        log.at(-1),
      ).toBe(true);
      expect(flat(s, A.summit.at, A.summit.r)).toBe(true);
    });
  }
});
