// The Jarl's den (docs/JARL.md): the plain Landfall and its other variants untouched; every place a
// body is put stands dry with room; nobody leaves, by foot, jump, dash or chain; the covers stop the
// axe and hide from him, one a sprint away from anywhere; the way round them is run with the real
// physics and found by the bots. The den's map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { BEACH } from '../beach/level';
import { walked } from '../beach/ground';
import { massed } from '../beach/rocks';
import { BEACHHEAD } from '../beachhead/level';
import { JARL_LAIRS, LEAP, THROW } from '../boss/jarl/data';
import { landing } from '../boss/jarl/ground';
import { Bot } from '../bot';
import type { Sight } from '../bot/types';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { cracks } from '../mapcheck/geometry';
import { MAPS, mapOf } from '../maps';
import { move, spawn } from '../physics';
import { canStand, floorAt } from '../physics/collision';
import { FLAG, KEY, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build, near, ray } from '../world';
import { BOULDERS, CASE, FLOOR, JARL_AT, RED_AT, SLAB, TOTEM, TOTEMS } from './data';
import type { Vec3 } from '../beach/constants';
import { DEN, cleared } from './level';

const w = build(DEN);
const [X0, Z0, X1, Z1] = FLOOR;
const on = (x: number, z: number): Vec3 => [x, floorAt(w, x, z, walked(x, z) + 1), z];
const stands = (x: number, z: number) => canStand({ x, y: walked(x, z), z } as PlayerState, w);

/** Whether nothing stands on the line from `a` to `b`. */
const sees = (a: Vec3, b: Vec3): boolean => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return ray(w, a, b.map((v, i) => (v - a[i]) / l) as Vec3, l) >= l;
};

/** The covers' middles and how far each reaches from it. */
const COVERS: [x: number, z: number, r: number][] = [
  ...BOULDERS.map(([x, z, R]): [number, number, number] => [x, z, 1.1 * R]),
  ...TOTEMS.map(([x, z]): [number, number, number] => [x, z, TOTEM.r]),
  ...[CASE, SLAB].map(([x0, z0, x1, z1]): [number, number, number] => [
    (x0 + x1) / 2,
    (z0 + z1) / 2,
    (x1 - x0) / 2,
  ]),
];
/** The floor's points a body stands on, every `d` metres. */
const grid = (d: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let x = X0 + 0.5; x < X1; x += d) {
    for (let z = Z0 + 0.5; z < Z1; z += d) {
      if (stands(x, z)) {
        out.push([x, z]);
      }
    }
  }
  return out;
};

describe('the den: the map', () => {
  it('is the Jarl’s alone: the plain map, the landing and another boss keep theirs', () => {
    expect(mapOf('landfall', 'boss', undefined, 'jarl')).toBe(DEN);
    expect(mapOf('landfall', 'boss', undefined, 'dictator')).toBe(BEACH);
    expect(mapOf('landfall', 'ctf', undefined, 'jarl')).toBe(BEACH);
    expect(mapOf('landfall', 'assault')).toBe(BEACHHEAD);
    expect(MAPS.landfall).toBe(BEACH);
    // Past what is cleared, the plain map's boxes in their order, the same objects.
    const kept = BEACH.brushes.filter(b => !cleared(b));
    expect(DEN.brushes.slice(0, kept.length)).toEqual(kept);
    expect(DEN.relief).toBe(BEACH.relief);
  });

  it('stands every spawn, rack and pick-up dry on the floor, with room, over 42 m by 42', () => {
    expect([X1 - X0, Z1 - Z0]).toEqual([42, 42]);
    const points = [
      ...DEN.teams.flatMap(({ spawns, base, ...racks }) => [
        base,
        ...spawns,
        ...Object.values(racks as Record<string, Vec3>),
      ]),
      ...DEN.packs!,
      ...DEN.ammo!,
      ...DEN.cells!,
    ];
    expect(points).toHaveLength(2 * 7 + 8 + 9);
    for (const [x, y, z] of points) {
      expect(y).toBeCloseTo(floorAt(w, x, z, y + 0.5), 5);
      expect(stands(x, z), `${x}, ${z}`).toBe(true);
    }
    for (const [x, z] of grid(1)) {
      expect(walked(x, z)).toBeGreaterThan(DEN.water! + 0.2);
      // No slope he cannot walk.
      expect(Math.abs(walked(x + 1, z) - walked(x, z))).toBeLessThan(0.35);
      expect(Math.abs(walked(x, z + 1) - walked(x, z))).toBeLessThan(0.35);
    }
  });

  it('starts red 25 to 30 m off him, facing him in plain sight', () => {
    const eye = (x: number, z: number): Vec3 => [x, walked(x, z) + 1.6, z];
    expect(RED_AT).toHaveLength(4);
    for (const [x, z] of RED_AT) {
      const far = Math.hypot(x - JARL_AT[0], z - JARL_AT[1]);
      expect(far).toBeGreaterThan(25);
      expect(far).toBeLessThan(30);
      expect(sees(eye(x, z), eye(...JARL_AT))).toBe(true);
    }
  });

  it('leaves no slot between its boxes that a body would be held in', () => {
    const mine = DEN.brushes.slice(BEACH.brushes.filter(b => !cleared(b)).length);
    const inside = cracks(mine, 'all', 0.01).filter(({ slot }) => {
      const [x, z] = [(slot![0][0] + slot![1][0]) / 2, (slot![0][2] + slot![1][2]) / 2];
      return x > X0 && x < X1 && z > Z0 && z < Z1 && slot![0][1] < walked(x, z) + PLAYER_H;
    });
    expect(inside).toEqual([]);
  });
});

describe('the den: the covers', () => {
  it('has six taller than a man, one within 13 m of any place, the middle free', () => {
    expect(COVERS).toHaveLength(6);
    for (const [x, z] of grid(2)) {
      const least = Math.min(...COVERS.map(([cx, cz, r]) => Math.hypot(cx - x, cz - z) - r));
      expect(least, `${x}, ${z}`).toBeLessThan(13);
    }
    const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
    for (const [cx, cz, r] of COVERS) {
      expect(Math.hypot(cx - mx, cz - mz) - r).toBeGreaterThan(8);
      expect(cx - X0 - r).toBeGreaterThan(4);
      expect(X1 - cx - r).toBeGreaterThan(4);
    }
    // The boulders stand where they are drawn: tall enough all round their middle.
    for (const [x, z, R, H, s] of BOULDERS) {
      const top = Math.max(...massed(x, z, R, H, s, Infinity).map(p => p[4]));
      expect(top - walked(x, z)).toBeGreaterThan(2.8);
    }
  });

  it('stops his eye and his axe behind each, from the middle', () => {
    const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
    for (const [cx, cz] of COVERS) {
      const l = Math.hypot(cx - mx, cz - mz);
      const [x, z] = [cx + (4.2 * (cx - mx)) / l, cz + (4.2 * (cz - mz)) / l];
      const at = (y: number): [Vec3, Vec3] => [
        [mx, walked(mx, mz) + y, mz],
        [x, walked(x, z) + Math.min(y, PLAYER_H - 0.1), z],
      ];
      expect(stands(x, z), `${cx}, ${cz}`).toBe(true);
      for (const y of [THROW.hand, 1.6, 2.4]) {
        expect(sees(...at(y)), `${cx}, ${cz} at ${y}`).toBe(false);
      }
    }
  });

  it('no top of them is a floor, and he leaps over none', () => {
    const lair = JARL_LAIRS.landfall;
    for (const [cx, cz] of COVERS) {
      expect(floorAt(w, cx, cz, 30)).toBeLessThan(2.6);
      const from = on(cx - 5, cz + 4);
      expect(landing(w, lair, from, on(cx + 4.5, cz - 4), LEAP.up)).toBeUndefined();
    }
  });
});

/** Inside the fence, a body's width off it but for a push of the rocks'. */
const within = (x: number, z: number) =>
  x > X0 + PLAYER_R - 0.1 &&
  x < X1 - PLAYER_R + 0.1 &&
  z > Z0 + PLAYER_R - 0.1 &&
  z < Z1 - PLAYER_R + 0.1;

const { FORWARD, JUMP, SPRINT, DASH, SPECIAL, RAIL, LEFT, RIGHT } = KEY;
const HELD = new Set<number>([MODE.WALLRUN, MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.DANGLE]);
/** Ways at the fence at tick t: the keys, the yaw off it and the pitch. */
const PLANS: ((t: number) => [number, number, number])[] = [
  t => [
    FORWARD | SPRINT | (t % 50 === 3 || t % 50 === 15 ? JUMP : 0) | (t % 50 === 20 ? DASH : 0),
    0,
    0.6,
  ],
  t => [
    FORWARD | SPRINT | (t % 40 === 5 || t % 40 === 30 ? JUMP : 0) | (t % 80 < 40 ? LEFT : RIGHT),
    t % 80 < 40 ? 0.6 : -0.6,
    0,
  ],
  t => [
    RAIL | FORWARD | (t % 45 === 0 ? SPECIAL : 0) | (t % 45 === 30 ? JUMP : 0),
    0,
    t % 90 < 45 ? 0.8 : 0.3,
  ],
];

describe('the den: nobody leaves', () => {
  it.each([
    ['marine', KITS[ROLE.MARINE]],
    ['ninja', KITS[ROLE.NINJA]],
    ['xenomorph', KITS[ROLE.XENO]],
    ['hunter', KITS[ROLE.HUNTER]],
  ] as [string, Kit][])('a %s: running, jumping, dashing, by the chain', (_, kit) => {
    const faults: string[] = [];
    // From 3 m inside, all round, straight at the fence.
    for (let k = 0; k < 40; k++) {
      const a = (2 * Math.PI * k) / 40;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
      let d = 28;
      while (!stands(mx + d * dx, mz + d * dz) || !within(mx + d * dx, mz + d * dz)) {
        d -= 0.5;
      }
      const [x, z] = [mx + (d - 2) * dx, mz + (d - 2) * dz];
      if (!stands(x, z)) {
        continue;
      }
      for (const [n, plan] of PLANS.entries()) {
        const p: PlayerState = Object.assign(spawn(0, w, 0, 0, kit), { rail: 0, cap: 1 });
        Object.assign(p, { x, y: walked(x, z), z, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
        const yaw = toward(0, 0, dx, dz);
        for (let t = 0; t < 270; t++) {
          const [keys, turn, pitch] = plan(t);
          step(p, { seq: 0, keys, yaw: yaw + turn, pitch }, w, 0, true, [], kit);
          const solid = near(w, p.x, p.z, 1.1).some(i => !DEN.brushes[i].sheer);
          if (!within(p.x, p.z) || (HELD.has(p.mode) && !solid)) {
            faults.push(
              `way ${n} from ${x.toFixed(1)}, ${z.toFixed(1)}: mode ${p.mode} at ${p.x}, ${p.y}, ${p.z}`,
            );
            break;
          }
        }
      }
    }
    expect(faults).toEqual([]);
  });
});
/** A spot behind each cover, away from the middle. */
const BEHIND: [number, number][] = COVERS.map(([cx, cz, r]) => {
  const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
  const l = Math.hypot(cx - mx, cz - mz);
  const far = 1.2 + r;
  return [cx + (far * (cx - mx)) / l, cz + (far * (cz - mz)) / l];
});

/** A bot sent to a fixed point: the fight's goals put aside. */
class Sent extends Bot {
  public to: Vec3 = [0, 0, 0];

  protected goalOf(_s: Sight): Vec3 {
    return this.to;
  }
}
/** Ticks a bot of the class takes from `from` to within a metre of `to`, or -1 past 12 s. */
const reach = (role: number, from: Vec3, to: Vec3): number => {
  const kit = KITS[role];
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
  const me: PlayerState = { ...spawn(1, w, 0, 0), ammo: 10, mag: 5, blade: true };
  [me.x, me.y, me.z] = from;
  const bot = new Sent(1);
  bot.to = to;
  for (let k = 0; k < 12 * 60; k++) {
    if (Math.hypot(me.x - to[0], me.z - to[2]) < 1) {
      return k;
    }
    const s = { me: { id: 1, team: 0, state: me }, others: [], flags: [home, home], world: w, kit };
    move(me, { ...bot.think(s as never), seq: k & 0xffff }, w, 0, [], kit);
  }
  return -1;
};

describe('the den: the ways round', () => {
  it('runs from the middle to every cover in 2.5 s with the real physics', () => {
    const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
    for (const [cx, cz, r] of COVERS) {
      const sim = new Sim({ ...Sim.at(w).p }, w).put(...on(mx, mz));
      const k = sim.goTo(cx, cz, { sprint: true, r: r + 1.2, max: 150 });
      expect(k, `${cx}, ${cz}`).toBeGreaterThan(0);
    }
  });

  it('is found by the bots from behind each cover to behind each other, and from the fence’s corners', () => {
    const lost: string[] = [];
    const corners: [number, number][] = [
      [46, 20],
      [77, 20.5],
      [45, 52],
      [77, 51.5],
    ];
    const spots = [...BEHIND, ...corners];
    for (const p of spots) {
      expect(stands(...p), `${p}`).toBe(true);
    }
    for (const [i, a] of spots.entries()) {
      for (const [j, b] of spots.entries()) {
        const role = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER][(i + j) % 3];
        if (i !== j && reach(role, on(...a), on(...b)) < 0) {
          lost.push(`${role}: ${a} to ${b}`);
        }
      }
    }
    expect(lost).toEqual([]);
  });
});
