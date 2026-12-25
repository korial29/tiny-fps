// Kazehime's nave (docs/KAZEHIME.md): the plain Seraphfall untouched under it; one level floor with nothing over the
// fight; nobody leaves, by foot, jump, dash, chain or updraft, nor carried by a gust; the covers shelter from it whichever way
// it blows; the eye glides over most of it; the ways round are found by the bots. Its map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { DRAFT, EYE, KAZE_LAIRS, SHRINE, SHRINE_BOX } from '../boss/kaze/data';
import { postAt, shrineAt } from '../boss/kaze/places';
import { blow, sheltered } from '../boss/kaze/wind';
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
import { firm } from '../room/boss/kaze/storm';
import { SERAPH } from '../seraph';
import { FLAG, KEY, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build, near, ray } from '../world';
import { ALTAR_AT, COVERS, DECK, EDGES, FLOOR, RED_AT } from './data';
import { ALTAR } from './level';

type Vec3 = [number, number, number];
const w = build(ALTAR);
const [X0, Z0, X1, Z1] = FLOOR;
const [MX, MZ] = [(X0 + X1) / 2, (Z0 + Z1) / 2];
const lair = KAZE_LAIRS.seraphfall;
const on = (x: number, z: number, up = 0): Vec3 => [x, DECK + up, z];
const stands = (x: number, z: number) =>
  floorAt(w, x, z, DECK + 0.5) === DECK && canStand({ x, y: DECK, z } as PlayerState, w);
const SHRINES = Array.from({ length: SHRINE.n }, (_, k) => shrineAt(lair, k));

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

describe('the nave: the map', () => {
  it('is Kazehime’s alone: the plain map and another boss keep theirs, box for box', () => {
    expect(mapOf('seraphfall', 'boss', undefined, 'kazehime')).toBe(ALTAR);
    expect(mapOf('seraphfall', 'boss', undefined, 'jarl')).toBe(SERAPH);
    expect(mapOf('seraphfall', 'ctf', undefined, 'kazehime')).toBe(SERAPH);
    expect(MAPS.seraphfall).toBe(SERAPH);
    expect(SERAPH.altar).toBeUndefined();
    expect(ALTAR.brushes.slice(0, SERAPH.brushes.length)).toEqual(
      SERAPH.brushes.map(b => ({ ...b, slick: true })),
    );
  });

  it('is one level floor, 41 m across or more, nothing of the map over the fight', () => {
    expect(Math.min(X1 - X0, Z1 - Z0)).toBeGreaterThan(40);
    expect(Math.max(X1 - X0, Z1 - Z0)).toBeLessThan(45);
    const over = ALTAR.brushes.filter(
      b => b.min[0] < X1 && b.max[0] > X0 && b.min[2] < Z1 && b.max[2] > Z0 && b.max[1] > DECK,
    );
    expect(over).toHaveLength(COVERS.length);
    for (let x = X0 + 0.25; x < X1; x += 0.5) {
      for (let z = Z0 + 0.25; z < Z1; z += 0.5) {
        expect(floorAt(w, x, z, DECK + 1), `${x}, ${z}`).toBe(DECK);
      }
    }
  });

  it('stands every spawn, rack, pick-up, shrine and priest on the floor, with room', () => {
    const points = [
      ...ALTAR.teams.flatMap(({ spawns, base, ...racks }) => [
        base,
        ...spawns,
        ...Object.values(racks as Record<string, Vec3>),
      ]),
      ...ALTAR.packs!,
      ...ALTAR.ammo!,
      ...ALTAR.cells!,
      ...SHRINES.map(([x, z]) => on(x, z)),
      ...SHRINES.map((_, k) => postAt(lair, k)),
      on(...ALTAR_AT),
    ];
    expect(points).toHaveLength(2 * 11 + 10 + 7);
    for (const [x, y, z] of points) {
      expect(y).toBe(DECK);
      expect(stands(x, z), `${x}, ${z}`).toBe(true);
    }
  });

  it('starts red 25 to 30 m off her, the altar and every shrine in plain sight', () => {
    expect(RED_AT).toHaveLength(4);
    for (const [x, z] of RED_AT) {
      const far = Math.hypot(x - ALTAR_AT[0], z - ALTAR_AT[1]);
      expect(far).toBeGreaterThan(25);
      expect(far).toBeLessThan(30);
      expect(sees(on(x, z, 1.6), on(...ALTAR_AT, 5))).toBe(true);
      for (const [sx, sz] of SHRINES) {
        expect(sees(on(x, z, 1.6), on(sx, sz, 1.6)), `${x}, ${z} to ${sx}, ${sz}`).toBe(true);
      }
    }
  });

  it('spreads the shrines: 12 m apart or more, a body’s way all round each', () => {
    for (const [k, [x, z]] of SHRINES.entries()) {
      for (const [u, v] of SHRINES.slice(k + 1)) {
        expect(Math.hypot(x - u, z - v)).toBeGreaterThan(12);
      }
      const gap = Math.min(...COVERS.map(c => off(c, x, z)), x - X0, X1 - x, z - Z0, Z1 - z);
      expect(gap - SHRINE_BOX[0]).toBeGreaterThan(2);
    }
  });

  it('closes every edge, with no slot between its boxes that a body would be held in', () => {
    for (const [side, from, to] of [
      ['north', X0, X1],
      ['south', X0, X1],
      ['west', Z0, Z1],
      ['east', Z0, Z1],
    ] as const) {
      let at: number = from;
      for (const e of EDGES.filter(q => q.side === side)) {
        expect(e.at[0]).toBeLessThanOrEqual(at);
        at = e.at[1];
      }
      expect(at).toBeGreaterThanOrEqual(to);
    }
    const inside = cracks(ALTAR.brushes.slice(SERAPH.brushes.length), 'all', 0.01).filter(
      ({ slot }) => {
        const [x, z] = [(slot![0][0] + slot![1][0]) / 2, (slot![0][2] + slot![1][2]) / 2];
        return x > X0 && x < X1 && z > Z0 && z < Z1 && slot![0][1] < DECK + PLAYER_H;
      },
    );
    expect(inside).toEqual([]);
  });
});

describe('the nave: the covers and the eye', () => {
  it('has eight taller than a man, 4 m apart, the way between the gate and the altar free', () => {
    expect(COVERS).toHaveLength(8);
    for (const [i, a] of COVERS.entries()) {
      expect(a[4]).toBeGreaterThan(PLAYER_H + 0.7);
      for (const b of COVERS.slice(i + 1)) {
        expect(apart(a, b), `${a} and ${b}`).toBeGreaterThan(4);
      }
      expect(Math.min(a[0] - X0, a[1] - Z0, X1 - a[2], Z1 - a[3])).toBeGreaterThan(3);
      // A lane 16 m wide down the axis.
      expect(Math.min(Math.abs(a[1] - MZ), Math.abs(a[3] - MZ))).toBeGreaterThan(8);
    }
  });

  it('shelters from a gust from any side, behind any of them, one within 13 m of any place', () => {
    for (const c of COVERS) {
      const [cx, cz] = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
      for (let k = 0; k < 16; k++) {
        const [dx, dz] = [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)];
        let d = 0;
        while (off(c, cx + d * dx, cz + d * dz) < 1) {
          d += 0.1;
        }
        const [x, z] = [cx + d * dx, cz + d * dz];
        expect(stands(x, z), `${x}, ${z}`).toBe(true);
        expect(
          sheltered(w, { x, y: DECK, z }, toward(0, 0, dx, dz)),
          `${cx}, ${cz} from ${k}`,
        ).toBe(true);
      }
    }
    for (let x = X0 + 0.5; x < X1; x += 2) {
      for (let z = Z0 + 0.5; z < Z1; z += 2) {
        expect(Math.min(...COVERS.map(c => off(c, x, z))), `${x}, ${z}`).toBeLessThan(13);
      }
    }
  });

  it('gives the eye firm ground over 20 m by 20, the altar in it', () => {
    let n = 0;
    for (let x = X0 + 9.5; x <= X1 - 9.5; x += 1) {
      for (let z = Z0 + 9.5; z <= Z1 - 9.5; z += 1) {
        expect(firm(w, lair, x, z, EYE.r), `${x}, ${z}`).toBe(true);
        n++;
      }
    }
    expect(n).toBeGreaterThan(400);
    expect(firm(w, lair, ...ALTAR_AT, EYE.r)).toBe(true);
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

describe('the nave: nobody leaves', () => {
  it.each([
    ['marine', KITS[ROLE.MARINE]],
    ['ninja', KITS[ROLE.NINJA]],
    ['xenomorph', KITS[ROLE.XENO]],
    ['hunter', KITS[ROLE.HUNTER]],
  ] as [string, Kit][])(
    'a %s: running, jumping, dashing, by the chain, her winds behind him',
    (_, kit) => {
      const faults: string[] = [];
      // From 2 m inside, all round, straight at the walls.
      for (let k = 0; k < 40; k++) {
        const a = (2 * Math.PI * k) / 40;
        const [dx, dz] = [Math.cos(a), Math.sin(a)];
        let d = 30;
        while (!stands(MX + d * dx, MZ + d * dz) || !within(MX + d * dx, MZ + d * dz)) {
          d -= 0.5;
        }
        const [x, z] = [MX + (d - 2) * dx, MZ + (d - 2) * dz];
        if (!stands(x, z)) {
          continue;
        }
        // Each way as it is, then with a gust that blows out and an updraft where he starts, for as long.
        for (const [n, plan] of [...PLANS, ...PLANS].entries()) {
          const p: PlayerState = Object.assign(spawn(0, w, 0, 0, kit), { rail: 0, cap: 1 });
          Object.assign(p, { x, y: DECK, z, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
          const yaw = toward(0, 0, dx, dz);
          for (let t = 0; t < 270; t++) {
            const [keys, turn, pitch] = plan(t);
            step(p, { seq: 0, keys, yaw: yaw + turn, pitch }, w, 0, true, [], kit);
            if (n >= PLANS.length) {
              blow(w, lair, p, { gust: { yaw, t: 1 }, drafts: [{ x, z, t: DRAFT.wind }] });
            }
            const solid = near(w, p.x, p.z, 1.1).some(
              i => !ALTAR.brushes[i].sheer && ALTAR.brushes[i].max[1] !== DECK,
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
    },
  );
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

describe('the nave: the ways round', () => {
  it('runs from the middle to every cover in 3 s with the real physics', () => {
    for (const [x0, z0, x1, z1] of COVERS) {
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      const sim = new Sim({ ...Sim.at(w).p }, w).put(...on(MX, MZ));
      const r = Math.hypot(x1 - x0, z1 - z0) / 2 + 1.2;
      expect(sim.goTo(cx, cz, { sprint: true, r, max: 180 }), `${cx}, ${cz}`).toBeGreaterThan(0);
    }
  });

  it('is found by the bots from behind each cover to behind each other, and from the corners', () => {
    const lost: string[] = [];
    const corners: [number, number][] = [
      [X0 + 1.2, Z0 + 1.2],
      [X1 - 1.2, Z0 + 1.2],
      [X0 + 1.2, Z1 - 1.2],
      [X1 - 1.2, Z1 - 1.2],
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
