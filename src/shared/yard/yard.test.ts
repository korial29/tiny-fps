// The Dreadnought's yard (docs/DREADNOUGHT.md): the plain Highline and its other variants untouched; one
// level floor its hull goes all over but for the covers; nobody leaves, by foot, jump, dash or chain; the
// covers stop its gun, its laser and its charge, one a sprint away from anywhere; the way round them is
// run with the real physics and found by the bots. The yard's map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { BEAM, DREAD_BOX, DREAD_LAIRS, GUN, RAM } from '../boss/dread/data';
import { fronted, stands as treads } from '../boss/dread/ground';
import { Bot } from '../bot';
import type { Sight } from '../bot/types';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { HIGHLINE } from '../map';
import { cracks } from '../mapcheck/geometry';
import { MAPS, mapOf } from '../maps';
import { move, spawn } from '../physics';
import { canStand, floorAt } from '../physics/collision';
import { FLAG, KEY, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build, near, ray } from '../world';
import { COVERS, CUT, DECK, DREAD_AT, FLOOR, RED_AT } from './data';
import { YARD, cleared } from './level';

type Vec3 = [number, number, number];
const w = build(YARD);
const [X0, Z0, X1, Z1] = FLOOR;
const [MX, MZ] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
const lair = DREAD_LAIRS.highline;
const on = (x: number, z: number, up = 0): Vec3 => [x, DECK + up, z];
const stands = (x: number, z: number) => canStand({ x, y: DECK, z } as PlayerState, w);

/** Whether nothing stands on the line from `a` to `b`. */
const sees = (a: Vec3, b: Vec3): boolean => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return ray(w, a, b.map((v, i) => (v - a[i]) / l) as Vec3, l) >= l;
};
/** The gap in plan from the cover `c` to (x, z), and between two covers. */
const off = ([x0, z0, x1, z1]: readonly number[], x: number, z: number) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const apart = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(Math.max(a[0] - b[2], 0, b[0] - a[2]), Math.max(a[1] - b[3], 0, b[1] - a[3]));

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

describe('the yard: the map', () => {
  it('is the Dreadnought’s alone: the plain map and another boss keep theirs', () => {
    expect(mapOf('highline', 'boss', undefined, 'dreadnought')).toBe(YARD);
    expect(mapOf('highline', 'boss', undefined, 'dictator')).toBe(HIGHLINE);
    expect(mapOf('highline', 'boss', undefined, 'jarl')).toBe(HIGHLINE);
    expect(mapOf('highline', 'ctf', undefined, 'dreadnought')).toBe(HIGHLINE);
    expect(MAPS.highline).toBe(HIGHLINE);
    // Past what is cleared, the plain map's boxes in their order, unhooked.
    const kept = HIGHLINE.brushes.filter(b => !cleared(b));
    expect(YARD.brushes.slice(0, kept.length)).toEqual(kept.map(b => ({ ...b, slick: true })));
    expect(HIGHLINE.yard).toBeUndefined();
  });

  it('is one level floor, 40 m across, with no gap and no ceiling', () => {
    expect(Math.min(X1 - X0, Z1 - Z0)).toBeGreaterThan(39);
    for (let x = X0 + 0.25; x < X1; x += 0.5) {
      for (let z = Z0 + 0.25; z < Z1; z += 0.5) {
        expect(floorAt(w, x, z, DECK + 1), `${x}, ${z}`).toBe(DECK);
        const over = YARD.brushes.filter(
          b => b.min[0] < x && b.max[0] > x && b.min[2] < z && b.max[2] > z && b.min[1] > DECK,
        );
        expect(over).toEqual([]);
      }
    }
  });

  it('stands every spawn, rack and pick-up on the floor, with room', () => {
    const points = [
      ...YARD.teams.flatMap(({ spawns, base, ...racks }) => [
        base,
        ...spawns,
        ...Object.values(racks as Record<string, Vec3>),
      ]),
      ...YARD.packs!,
      ...YARD.ammo!,
      ...YARD.cells!,
    ];
    expect(points).toHaveLength(2 * 7 + 8 + 9);
    for (const [x, y, z] of points) {
      expect(y).toBe(DECK);
      expect(stands(x, z), `${x}, ${z}`).toBe(true);
    }
  });

  it('starts red 25 to 30 m off it, facing it in plain sight', () => {
    expect(RED_AT).toHaveLength(4);
    for (const [x, z] of RED_AT) {
      const far = Math.hypot(x - DREAD_AT[0], z - DREAD_AT[1]);
      expect(far).toBeGreaterThan(25);
      expect(far).toBeLessThan(30);
      expect(sees(on(x, z, 1.6), on(...DREAD_AT, 1.6))).toBe(true);
    }
    expect(treads(w, lair, ...DREAD_AT, DECK)).toBe(true);
  });

  it('leaves no slot between its boxes that a body would be held in', () => {
    const mine = YARD.brushes.slice(HIGHLINE.brushes.filter(b => !cleared(b)).length);
    const inside = cracks(mine, 'all', 0.01).filter(({ slot }) => {
      const [x, z] = [(slot![0][0] + slot![1][0]) / 2, (slot![0][2] + slot![1][2]) / 2];
      return x > X0 && x < X1 && z > Z0 && z < Z1 && slot![0][1] < DECK + PLAYER_H;
    });
    expect(inside).toEqual([]);
  });
});

describe('the yard: the covers', () => {
  it('has eight taller than a man, wide enough for two, one within 12 m of any place, the middle free', () => {
    expect(COVERS).toHaveLength(8);
    for (const c of COVERS) {
      expect(c[4]).toBeGreaterThan(PLAYER_H + 0.8);
      expect(Math.max(c[2] - c[0], c[3] - c[1])).toBeGreaterThan(6 * PLAYER_R);
      expect(off(c, MX, MZ)).toBeGreaterThan(7.5);
    }
    for (const [x, z] of grid(2)) {
      expect(Math.min(...COVERS.map(c => off(c, x, z))), `${x}, ${z}`).toBeLessThan(12);
    }
  });

  it('lets it pass between any two, and between each and the walls', () => {
    for (const [i, a] of COVERS.entries()) {
      for (const b of COVERS.slice(i + 1)) {
        expect(apart(a, b), `${a} and ${b}`).toBeGreaterThan(4);
      }
      expect(Math.min(a[0] - X0, a[1] - Z0, X1 - a[2], Z1 - a[3]), `${a}`).toBeGreaterThan(4);
    }
    // Its hull walks from its place to all the floor round the covers, but for the corners.
    const [R] = DREAD_BOX;
    const D = 0.5;
    const free = (x: number, z: number) =>
      treads(w, lair, x, z, DECK) &&
      Math.min(x - X0, z - Z0, X1 - x, Z1 - z) >= R &&
      Math.min(x - X0, X1 - x) + Math.min(z - Z0, Z1 - z) >= CUT.by + 2 * R &&
      COVERS.every(c => off(c, x, z) >= R);
    const seen = new Set<string>([`${DREAD_AT}`]);
    const queue: [number, number][] = [[...DREAD_AT]];
    for (let at = queue.pop(); at; at = queue.pop()) {
      for (const [dx, dz] of [
        [D, 0],
        [-D, 0],
        [0, D],
        [0, -D],
      ]) {
        const to: [number, number] = [at[0] + dx, at[1] + dz];
        if (!seen.has(`${to}`) && free(...to)) {
          seen.add(`${to}`);
          queue.push(to);
        }
      }
    }
    for (let x = Math.ceil(X0) + 0.5; x < X1; x += 1) {
      for (let z = Z0 + 0.5; z < Z1; z += 1) {
        if (free(x, z)) {
          expect(seen.has(`${[x, z]}`), `${x}, ${z}`).toBe(true);
        }
      }
    }
  });

  it('stops its gun, its missiles’ sight and its laser behind each, from the middle, for two reds', () => {
    for (const c of COVERS) {
      const [cx, cz] = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
      const l = Math.hypot(cx - MX, cz - MZ);
      const [ux, uz] = [(cx - MX) / l, (cz - MZ) / l];
      // Just off its far side, shoulder to shoulder across the line.
      let d = 0;
      while (off(c, cx + d * ux, cz + d * uz) < 1) {
        d += 0.1;
      }
      for (const s of [-0.45, 0.45]) {
        const [x, z] = [cx + d * ux - s * uz, cz + d * uz + s * ux];
        expect(stands(x, z), `${cx}, ${cz}`).toBe(true);
        for (const [from, to] of [
          [GUN.y, 1.1],
          [BEAM.y, BEAM.y],
          [1.6, 1.6],
        ]) {
          expect(sees(on(MX, MZ, from), on(x, z, to)), `${cx}, ${cz} at ${to}`).toBe(false);
        }
      }
    }
  });

  it('stops its charge at each cover and at every wall', () => {
    const run = (x: number, z: number, fx: number, fz: number): number => {
      for (let d = 0; d < 60; d += 0.2) {
        if (fronted(w, { x: x + d * fx, y: DECK, z: z + d * fz }, [fx, fz], RAM.feel)) {
          return d;
        }
      }
      return Infinity;
    };
    for (const c of COVERS) {
      const [dx, dz] = [(c[0] + c[2]) / 2 - MX, (c[1] + c[3]) / 2 - MZ];
      const l = Math.hypot(dx, dz);
      expect(run(MX, MZ, dx / l, dz / l)).toBeLessThan(l);
    }
    for (let k = 0; k < 48; k++) {
      const a = (k * Math.PI) / 24;
      expect(run(MX, MZ, Math.cos(a), Math.sin(a)), `${k}`).toBeLessThan(28);
    }
  });

  it('no top of them nor of the walls is a floor', () => {
    for (const c of COVERS) {
      expect(floorAt(w, (c[0] + c[2]) / 2, (c[1] + c[3]) / 2, 40)).toBeLessThanOrEqual(DECK);
    }
  });
});

/** Inside the walls, a body's width off them but for a push. */
const within = (x: number, z: number) =>
  x > X0 + PLAYER_R - 0.1 &&
  x < X1 - PLAYER_R + 0.1 &&
  z > Z0 + PLAYER_R - 0.1 &&
  z < Z1 - PLAYER_R + 0.1;

const { FORWARD, JUMP, SPRINT, DASH, SPECIAL, RAIL, LEFT, RIGHT } = KEY;
const HELD = new Set<number>([MODE.WALLRUN, MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.DANGLE]);
/** Ways at the walls at tick t: the keys, the yaw off it and the pitch. */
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

describe('the yard: nobody leaves', () => {
  it.each([
    ['marine', KITS[ROLE.MARINE]],
    ['ninja', KITS[ROLE.NINJA]],
    ['xenomorph', KITS[ROLE.XENO]],
    ['hunter', KITS[ROLE.HUNTER]],
  ] as [string, Kit][])('a %s: running, jumping, dashing, by the chain', (_, kit) => {
    const faults: string[] = [];
    // From 2 m inside, all round, straight at the walls.
    for (let k = 0; k < 40; k++) {
      const a = (2 * Math.PI * k) / 40;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      let d = 28;
      while (!stands(MX + d * dx, MZ + d * dz) || !within(MX + d * dx, MZ + d * dz)) {
        d -= 0.5;
      }
      const [x, z] = [MX + (d - 2) * dx, MZ + (d - 2) * dz];
      if (!stands(x, z)) {
        continue;
      }
      for (const [n, plan] of PLANS.entries()) {
        const p: PlayerState = Object.assign(spawn(0, w, 0, 0, kit), { rail: 0, cap: 1 });
        Object.assign(p, { x, y: DECK, z, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
        const yaw = toward(0, 0, dx, dz);
        for (let t = 0; t < 270; t++) {
          const [keys, turn, pitch] = plan(t);
          step(p, { seq: 0, keys, yaw: yaw + turn, pitch }, w, 0, true, [], kit);
          const solid = near(w, p.x, p.z, 1.1).some(
            i => !YARD.brushes[i].sheer && YARD.brushes[i].max[1] !== DECK,
          );
          if (!within(p.x, p.z) || p.y < DECK - 0.01 || (HELD.has(p.mode) && !solid)) {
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
const BEHIND: [number, number][] = COVERS.map(c => {
  const [cx, cz] = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
  const l = Math.hypot(cx - MX, cz - MZ);
  let d = 0;
  while (off(c, cx + (d * (cx - MX)) / l, cz + (d * (cz - MZ)) / l) < 1.2) {
    d += 0.1;
  }
  return [cx + (d * (cx - MX)) / l, cz + (d * (cz - MZ)) / l];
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

describe('the yard: the ways round', () => {
  it('runs from the middle to every cover in 2.5 s with the real physics', () => {
    for (const [x0, z0, x1, z1] of COVERS) {
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      const sim = new Sim({ ...Sim.at(w).p }, w).put(...on(MX, MZ));
      const r = Math.hypot(x1 - x0, z1 - z0) / 2 + 1.2;
      expect(sim.goTo(cx, cz, { sprint: true, r, max: 150 }), `${cx}, ${cz}`).toBeGreaterThan(0);
    }
  });

  it('is found by the bots from behind each cover to behind each other, and from the corners', () => {
    const lost: string[] = [];
    const corners: [number, number][] = [
      [X0 + 3.2, Z0 + 3.2],
      [X1 - 3.2, Z0 + 3.2],
      [X0 + 3.2, Z1 - 3.2],
      [X1 - 3.2, Z1 - 3.2],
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
