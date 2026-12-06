// Seraphfall's Hell (docs/SERAPH.md "Hell"), flown with the real physics on both wings: the crust
// catches a fall, its stair is run back up to the Chains, each islet is reached and left, and the
// river of lava still kills.
import { describe, expect, it } from 'vitest';
import { takes } from '../../../test/pickups';
import { toward } from '../../../test/pilot';
import { fly, ISLETS as SPURS, twin } from '../../../test/routes';
import { FALL_SAFE, HP_MAX } from '../constants/health';
import { SPRINT_SPEED } from '../constants/movement';
import { navOf, path } from '../nav';
import { bruise } from '../physics/state';
import { EV, MODE } from '../types';
import { LEVEL, MID, SERAPH, ZED } from '../seraph';
import { DEEP } from './chains';
import { CRAG, CRAGS, HELL, ISLETS, RIVER } from './hell';
import { DASH, drive, FORWARD, JUMP, RUN, stand, where, world } from './testing';

const EAST = (3 * Math.PI) / 2;
const NORTH = 0;

const WINGS: [string, (z: number) => number][] = [
  ['red', z => z],
  ['blue', z => ZED - z],
];

/** Walks or sprints off a floor facing `yaw`, jumping at its edge if `jump`, until it stands again or is put back at a spawn. */
const off = (x: number, y: number, z: number, yaw: number, keys: number, jump: boolean) => {
  const s = stand(x, y, z, yaw);
  let jumped = false;
  drive(
    s,
    p => {
      const now = jump && !jumped && !p.ground;
      jumped ||= now;
      // A jump on the last step of the floor: pressed the tick it leaves it, a coyote jump.
      return keys | (now ? JUMP : 0);
    },
    yaw,
    (p, k) => (k > 2 && p.ground && p.y < y - 1) || !!(s.ev & EV.RESPAWN),
    900,
  );
  return s;
};

describe('SERAPHFALL, Hell’s crust', () => {
  it('catches a fall off the Chains route unhurt, walked, sprinted or jumped', () => {
    expect(DEEP - LEVEL.crust).toBe(8);
    for (const [keys, jump] of [
      [FORWARD, false],
      [RUN, false],
      [RUN, true],
    ] as const) {
      // Off the deck's flank toward the head, and off the walk round's toward the tail.
      for (const [x, y, z, yaw] of [
        [43, -6.25, 155, EAST],
        [27, -6, 125, Math.PI / 2],
      ]) {
        const s = off(x, y, z, yaw, keys, jump);
        expect(s.ev & EV.RESPAWN, where(s)).toBe(0);
        expect(s.p.y, where(s)).toBe(LEVEL.crust);
        expect(s.hard, where(s)).toBeLessThanOrEqual(FALL_SAFE);
      }
    }
  });

  it('still hurts a fall from higher: the guard’s end costs a point, the Ribs’ 7 of 8, the perch’s and the Halo’s all', () => {
    // Off the guard's end (y -4) at a sprint, jumped: 11 m.
    const guard = off(40, LEVEL.low, 115, Math.PI, RUN, true);
    expect(guard.p.y, where(guard)).toBe(LEVEL.crust);
    expect(bruise(guard.hard)).toBe(1);
    // Dropped from rest at the Ribs' height (y 12), the perch's (16) and the ring's (31), over the crust.
    const drop = (y: number) => {
      const s = stand(70, y, 160);
      drive(
        s,
        () => 0,
        NORTH,
        (p, k) => k > 2 && p.ground,
      );
      expect(s.p.y, where(s)).toBe(LEVEL.crust);
      return bruise(s.hard);
    };
    expect(drop(LEVEL.mid)).toBe(HP_MAX - 1);
    expect(drop(LEVEL.perch)).toBeGreaterThanOrEqual(HP_MAX);
    expect(drop(LEVEL.halo)).toBeGreaterThanOrEqual(HP_MAX);
  });

  it('kills whoever falls in the river of lava, and no jump crosses it', () => {
    expect(SERAPH.floor).toBeLessThan(LEVEL.lava);
    // Walked off red's bank: under the lava, put back at a spawn.
    const s = off(20, LEVEL.crust, MID + RIVER + 0.5, Math.PI * 0, FORWARD, false);
    expect(s.ev & EV.RESPAWN, where(s)).toBe(EV.RESPAWN);
    // From red's bank and from red's islet over the river toward blue's: a sprint jump, a dash and a
    // second jump all fall in.
    for (const [x, y, z, run] of [
      [30, LEVEL.crust, MID + RIVER, 8],
      [54, ISLETS.brand.max[1], ISLETS.brand.min[2], 3.5],
    ]) {
      for (const [dash, double] of [
        [10, 20],
        [20, 30],
        [30, 40],
      ]) {
        const q = stand(x, y, z + run, NORTH);
        let k = -1;
        drive(
          q,
          p => {
            k = k >= 0 || Math.abs(p.z - z) < 0.3 ? k + 1 : k;
            return RUN | (k === 0 || k === double ? JUMP : 0) | (k === dash ? DASH : 0);
          },
          NORTH,
          p => (k > 2 && p.ground) || !!(q.ev & EV.RESPAWN),
          600,
        );
        expect(q.ev & EV.RESPAWN, `${dash}, ${double}: ${where(q)}`).toBe(EV.RESPAWN);
      }
    }
  });
});

describe.each(WINGS)('SERAPHFALL, Hell on %s’s side', (_, at) => {
  it('has the stair from the crust run up to the walk round at a sprint, and down', () => {
    expect(CRAGS[0].max[0]).toBe(26);
    expect(CRAGS.at(-1)!.max[1] - LEVEL.crust).toBeCloseTo(CRAG.rise, 9);
    const mid = at((CRAG.z[0] + CRAG.z[1]) / 2);
    const runs: [number[], number[], number][] = [
      [[2, LEVEL.crust], [28, DEEP], DEEP],
      [[29.5, DEEP], [8, LEVEL.crust], LEVEL.crust],
    ];
    for (const [from, to, y] of runs) {
      const s = stand(from[0], from[1], mid);
      let slow = Infinity;
      const n = s.until(
        p => {
          slow = p.x > 18 && p.x < 23 ? Math.min(slow, Math.hypot(p.vx, p.vz)) : slow;
          return Math.abs(p.x - to[0]) < 0.4;
        },
        RUN,
        p => toward(p.x, p.z, to[0], mid),
        600,
      );
      expect(n, where(s)).toBeGreaterThan(0);
      expect(s.p.y, where(s)).toBe(y);
      expect([...s.modes], where(s)).toEqual([MODE.GROUND]);
      expect(s.ev & (EV.JUMP | EV.DOUBLE | EV.GRAB | EV.CLIMB | EV.RESPAWN)).toBe(0);
      expect(slow).toBeGreaterThan(SPRINT_SPEED - 0.5);
    }
  });

  it('has each islet reached and left by its leg, unhurt: a sprint jump, or one and a second jump', () => {
    const red = at(0) === 0;
    for (const { from, legs } of SPURS) {
      const [x, y, z] = from;
      const l = red ? legs : legs.map(twin);
      const s = stand(x, y, at(z));
      const f = fly(s, l);
      const last = l.at(-1)!;
      expect(f.ok, `${from}: ${where(s)}`).toBe(true);
      expect(s.hard, where(s)).toBeLessThanOrEqual(FALL_SAFE);
      expect(s.ev & EV.RESPAWN).toBe(0);
      expect(s.p.y).toBe(last.y);
    }
  });

  it('has a pickup on each islet, the flak shotgun taken on the forge', () => {
    const listed = [...SERAPH.packs!, ...SERAPH.ammo!, ...SERAPH.vests!];
    const tops = Object.values(ISLETS);
    for (const [x, y, z] of [...HELL.packs, ...HELL.ammo, ...HELL.vests, HELL.flak]) {
      expect(
        tops.some(
          b => b.max[1] === y && b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
        ),
        `${x}, ${y}, ${z}`,
      ).toBe(true);
    }
    for (const p of [...HELL.packs, ...HELL.ammo, ...HELL.vests]) {
      expect(listed).toContainEqual([p[0], p[1], at(p[2])]);
    }
    const [x, y, z] = HELL.flak;
    expect(takes(SERAPH, [x, y, at(z)])).toBeGreaterThan(0);
  });
});

describe('SERAPHFALL, Hell in the bots’ map', () => {
  it('walks a bot fallen anywhere on the crust back up the stair to its route, both sides', () => {
    const nav = navOf(world);
    const [red, blue] = SERAPH.teams;
    for (const [x, z] of [
      [60, 185],
      [5, 120],
      [75, 118],
      [40, 150],
    ]) {
      for (const [team, flag] of [
        [red, blue.base],
        [blue, red.base],
      ] as const) {
        const zz = team === red ? z : ZED - z;
        const steps = path(nav, world, [x, LEVEL.crust, zz], flag);
        expect(steps.at(-1)!.to, `${x}, ${zz}`).toEqual(flag);
        // Up its own side's stair: a step of it on the way, and never across the river.
        const side = (q: number[]) => Math.sign(q[2] - MID);
        expect(steps.some(s => s.to[1] > LEVEL.crust && s.to[1] < DEEP && s.to[0] < 26)).toBe(true);
        const low = steps.filter(s => s.to[1] < DEEP - 0.5);
        expect(low.every(s => side(s.to) === Math.sign(zz - MID))).toBe(true);
      }
    }
  });

  it('links each islet’s legs, for whoever goes for its pickup', () => {
    const nav = navOf(world);
    const legs = nav.out.flat().filter(e => e.legs);
    for (const f of [(l: (typeof SPURS)[0]['legs'][0]) => l, twin]) {
      for (const { legs: l } of SPURS) {
        expect(legs.some(e => JSON.stringify(e.legs) === JSON.stringify(l.map(f)))).toBe(true);
      }
    }
  });
});
