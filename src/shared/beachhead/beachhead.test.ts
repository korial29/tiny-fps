// The landing's map (docs/ASSAULT.md): registered as Landfall's in the mode 'assault', its racks,
// its spawns standing clear, the rear out of sight of the beach, and the hill climbed with the real
// physics from the beach through each gully to each bunker's zone and to the summit. The map is not
// mirrored: the symmetry checks of the other maps do not apply.
import { describe, expect, it } from 'vitest';
import { gunSpot, nearGun } from '../assault/gun';
import { KEY } from '../types';
import { Sim, toward } from '../../../test/pilot';
import { mapOf, MAPS } from '../maps';
import { missingRacks } from '../mapcheck/racks';
import { canStand } from '../physics/collision';
import { trace } from '../relief';
import { build, ray } from '../world';
import { BUNKERS, FRAME, GULLIES, MID, POST } from './frame';
import { gy } from './ground';
import { BEACHHEAD } from './level';
import { wallTop, wallX } from './works';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;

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
      s.step(KEY.FORWARD | KEY.SPRINT, toward(s.p.x, s.p.z, x, z));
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

  it('gives both teams the six racks', () => {
    expect(missingRacks(BEACHHEAD)).toEqual([]);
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

  it("lets each gun look out over its slit's sill and apron at the beach down to the seawall", () => {
    for (const { gun } of A.bunkers) {
      const o: [number, number, number] = [gun[0], gun[1], gun[2]];
      for (const x of [40, 55, 71]) {
        for (const dz of [-20, -10, 0, 10, 20]) {
          const to = [x, gy(x, gun[2] + dz) + 0.5, gun[2] + dz];
          const d = to.map((v, i) => v - o[i]);
          const l = Math.hypot(...d);
          // Out of the casemate: nothing of its own within 4 m.
          expect(ray(world, o, d.map(v => v / l) as [number, number, number], 4), `${to}`).toBe(4);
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

  for (const g of GULLIES) {
    it(`climbs from the beach by the gully at z ${g} to a bunker's zone and to the summit`, () => {
      const lane = g === MID ? 60 : g < MID ? 30 : 90;
      const s = new Sim(Sim.at(world).p, world).put(27, gy(27, lane), lane);
      // Up the beach, through the gap in the seawall, up the gully's floor.
      expect(
        run(s, [
          [30, g],
          [96, g],
        ]),
      ).toBe(true);
      // Up the spur to the nearer bunker: from a side gully past its wing's end to the front, from the middle one behind the wing to its side.
      const near = g === MID ? 0 : g < MID ? 0 : 1;
      const [bx, bz] = BUNKERS[near];
      const way: [number, number][] =
        g === MID
          ? [
              [104, 48],
              [104, 42.6],
            ]
          : [
              [97, g < MID ? 28 : 92],
              [99.5, g < MID ? 31 : 89],
            ];
      const fork = new Sim({ ...s.p }, world);
      expect(run(fork, way), log.join('; ')).toBe(true);
      expect(
        flat(fork, A.bunkers[near].zone.at, A.bunkers[near].zone.r),
        `${fork.p.x} ${fork.p.y} ${fork.p.z}`,
      ).toBe(true);
      expect(Math.hypot(fork.p.x - bx, fork.p.z - bz)).toBeLessThan(8);
      // On up the gully, then over the plateau to the command post.
      expect(
        run(s, [
          [124, g],
          [POST[0] - 6, POST[1]],
        ]),
        log.join('; '),
      ).toBe(true);
      expect(flat(s, A.summit.at, A.summit.r)).toBe(true);
    });
  }
});
