// Landfall's islets behind the tail (docs/BEACH.md), and a swimmer climbing out onto a low top.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { fly, go, leap, mirror } from '../../../test/routes';
import type { Leg } from '../../../test/routes';
import { BEACH, FRAME, HULL, ISLETS, SPIRES, STEPS, ZED, isletOf, walked } from '../beach';
import { DOUBLE_JUMP_SPEED, GRAB_MAX, GRAB_MIN } from '../constants/movement';
import { GRAVITY, JUMP_SPEED, SWIM_DEPTH } from '../constants/core';
import { KEY, MODE } from '../types';
import { KITS, ROLE } from '../kit';
import { build } from '../world';

const world = build(BEACH);
const MID = ZED / 2;
/** A swimmer's feet. */
const FEET = FRAME.water - SWIM_DEPTH;
/** Whether a top can be caught from the water. */
const low = (top: number) => top - FEET >= GRAB_MIN && top - FEET <= GRAB_MAX;

/** A swimmer `off` m out of an islet's outline toward the bearing (ux, uz), afloat. */
const afloat = (l: number[], ux: number, uz: number, off = 1.5): Sim => {
  const [x, z] = l;
  const r = isletOf(l).outline(ux, uz) + off;
  const s = new Sim(structuredClone(Sim.at(world).p), world).put(
    x + ux * r,
    FEET - 0.4,
    z + uz * r,
  );
  s.run(2, 0);
  expect(s.p.mode).toBe(MODE.SWIM);
  return s;
};
/**
 * A swimmer's try at an islet from the bearing (ux, uz), straight at its middle; when he is stopped
 * at a corner of the boxes (they follow the walls within 0.16 m, the user, 2026-12-11) he turns
 * a little each way, as a player does, until he climbs. `turns` lists the offsets (rad); 0 only
 * for a top that is not to be climbed.
 */
const turned = (
  l: number[],
  ux: number,
  uz: number,
  only: number | undefined,
  keys: number,
  ticks: number,
  kit?: (typeof KITS)[number],
): Sim => {
  let s: Sim | undefined;
  for (const turn of only === undefined ? [0, 0.2, -0.2] : [only]) {
    s = afloat(l, ux, uz);
    if (kit) {
      s.kit = kit;
    }
    const yaw = toward(s.p.x, s.p.z, l[0], l[1]) + turn;
    s.until(p => p.ground && p.mode === MODE.GROUND, keys, yaw, ticks);
    if (s.modes.has(MODE.CLIMB) || s.modes.has(MODE.CLING)) {
      break;
    }
  }
  return s!;
};
/** Round each islet: square on to the boxes' faces and between them. */
const BEARINGS = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [
  Math.cos((k * Math.PI) / 4),
  Math.sin((k * Math.PI) / 4),
]);

describe('Landfall islets', () => {
  it('stand in red’s half of the sea behind the tail, apart, and their twins in blue’s', () => {
    expect(ISLETS.length).toBeGreaterThan(25);
    for (const [x, z, R] of ISLETS) {
      expect(x).toBeLessThan(FRAME.sea + 8);
      expect(z - 1.6 * R).toBeGreaterThan(MID);
      expect(walked(x, z)).toBeLessThan(FEET);
    }
    // Clear of the tail.
    for (const [x, z, R] of ISLETS) {
      expect(x + 1.6 * R < HULL.sections[0][0] || z - 1.6 * R > MID + HULL.r).toBe(true);
    }
    const tops = new Set(ISLETS.map(l => isletOf(l).top));
    for (const top of tops) {
      const red = world.def.brushes.filter(b => b.max[1] === top && b.min[2] > MID).length;
      const blue = world.def.brushes.filter(b => b.max[1] === top && b.max[2] < MID).length;
      expect(blue).toBe(red);
    }
  });

  it('are mostly low enough to be climbed from the water; a few stand too high', () => {
    const n = ISLETS.filter(l => low(isletOf(l).top)).length;
    expect(n / ISLETS.length).toBeGreaterThan(0.7);
    expect(n).toBeLessThan(ISLETS.length);
  });

  it('lets a swimmer climb out onto a low one from any side, and not onto a high one', () => {
    for (const l of ISLETS) {
      const { top } = isletOf(l);
      for (const [ux, uz] of BEARINGS) {
        const s = turned(l, ux, uz, low(top) ? undefined : 0, KEY.FORWARD, 240);
        const at = `islet ${l[0].toFixed(1)}, ${l[1].toFixed(1)} from ${ux.toFixed(1)}, ${uz.toFixed(1)}`;
        if (low(top)) {
          expect(s.modes.has(MODE.CLIMB), at).toBe(true);
          expect(s.p.y, at).toBeCloseTo(top, 4);
        } else {
          // Never up onto it (a neighbour close by may be climbed instead).
          expect(s.p.y, at).toBeLessThan(top - 1);
        }
      }
    }
  });

  it('lets the xenomorph climb out onto a low one with forward, and up any islet, column or spire square on with the sprint (the user, 2026-12-06)', () => {
    for (const l of [...ISLETS, ...STEPS, ...SPIRES]) {
      const { top } = isletOf(l);
      for (const [k, [ux, uz]] of BEARINGS.entries()) {
        // A high one is held by a face it is square to: from between two, the hands slide off a
        // column's corner.
        if (!low(top) && k % 2) {
          continue;
        }
        const keys = low(top) ? KEY.FORWARD : KEY.FORWARD | KEY.SPRINT;
        const s = turned(l, ux, uz, low(top) ? undefined : 0, keys, 300, KITS[ROLE.XENO]);
        const at = `islet ${l[0].toFixed(1)}, ${l[1].toFixed(1)} from ${ux.toFixed(1)}, ${uz.toFixed(1)}`;
        expect(s.modes.has(low(top) ? MODE.CLIMB : MODE.CLING), at).toBe(true);
        expect(s.p.y, at).toBeCloseTo(top, 4);
      }
    }
  });

  it('lets a swimmer climb onto a float in the lagoon', () => {
    // The first float, 0.35 m over the water: swum at from the west.
    const s = new Sim(structuredClone(Sim.at(world).p), world).put(13.5, FEET - 0.4, 142.5);
    s.run(2, 0);
    expect(s.p.mode).toBe(MODE.SWIM);
    s.until(p => p.ground && p.mode === MODE.GROUND, KEY.FORWARD, toward(0, 0, 1, 0), 240);
    expect(s.modes.has(MODE.CLIMB)).toBe(true);
    expect(s.p.y).toBeCloseTo(0.35, 4);
  });

  it('stands the power-ups high, out of a man’s reach from the water and from the islets round them', () => {
    expect(isletOf(SPIRES[0]).top).toBeGreaterThan(5.5);
    expect(isletOf(SPIRES[1]).top).toBeGreaterThan(isletOf(SPIRES[0]).top);
    for (const l of [...STEPS, ...SPIRES]) {
      expect(low(isletOf(l).top)).toBe(false);
    }
    // No islet within 5 m of a spire is low enough under it for a jump, a double jump and a pull
    // up: the last column is the only way on.
    const reach = (JUMP_SPEED ** 2 + DOUBLE_JUMP_SPEED ** 2) / (2 * GRAVITY) + GRAB_MAX;
    let near = 0;
    for (const l of ISLETS) {
      for (const s of SPIRES) {
        const [dx, dz] = [l[0] - s[0], l[1] - s[1]];
        const d = Math.hypot(dx, dz);
        const gap = d - isletOf(l).outline(-dx / d, -dz / d) - isletOf(s).outline(dx / d, dz / d);
        if (gap < 5) {
          near++;
          expect(isletOf(s).top - isletOf(l).top, `islet ${l[0]}, ${l[1]}`).toBeGreaterThan(reach);
        }
      }
    }
    expect(near).toBeGreaterThan(1);
  });
});

/** The islet, column or spire whose middle is at (x, z). */
const at = (x: number, z: number) =>
  [...ISLETS, ...STEPS, ...SPIRES].find(l => Math.hypot(l[0] - x, l[1] - z) < 0.1)!;
/**
 * From each stone of `ls` to the next: a step back from its middle, a run across its top and a
 * jump from its edge onto the next one's middle. A standing jump falls short.
 */
const hops = (ls: number[][], double?: number): Leg[] =>
  ls.slice(1).flatMap((b, i) => {
    const a = ls[i];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.hypot(dx, dz);
    const { top, outline } = isletOf(a);
    const r = outline(dx / d, dz / d) - 0.3;
    const back = Math.min(0.3, outline(-dx / d, -dz / d) - 0.4);
    return [
      go(a[0] - (dx / d) * back, a[1] - (dz / d) * back, top, false),
      leap([a[0] + (dx / d) * r, a[1] + (dz / d) * r], [b[0], b[1]], isletOf(b).top, {
        sprint: false,
        double,
      }),
    ];
  });

describe('Landfall, the columns up to the power-ups (the user, 2026-11-30)', () => {
  const ways = {
    'the double damage': [at(-14.95, 139.91), ...STEPS.slice(0, 3), SPIRES[0]],
    'the super armour': [at(-28.52, 133.35), ...STEPS.slice(3), SPIRES[1]],
    'across from one way to the other': [STEPS[1], STEPS[4]],
  };
  for (const [name, ls] of Object.entries(ways)) {
    it(`climbs to ${name} column by column, jump by jump, in both halves`, () => {
      for (const team of [0, 1]) {
        for (const double of [undefined, 12]) {
          const legs = hops(ls, double).map(l => (team ? mirror(l, ZED) : l));
          const [x, z] = ls[0];
          const s = new Sim(structuredClone(Sim.at(world).p), world).put(
            x,
            isletOf(ls[0]).top,
            team ? ZED - z : z,
          );
          s.run(1, 0);
          expect(fly(s, legs).failed, `team ${team}, double ${double}`).toBeUndefined();
        }
      }
    });
  }

  it('rises a metre at most a column: a jump clears it by a hand, and no hand catches a jump fallen short', () => {
    for (const [name, ls] of Object.entries(ways).slice(0, 2)) {
      for (const [i, b] of ls.slice(1).entries()) {
        const rise = isletOf(b).top - isletOf(ls[i]).top;
        expect(rise, name).toBeGreaterThan(0.9);
        expect(rise, name).toBeLessThanOrEqual(1);
        expect(rise, name).toBeLessThan(GRAB_MIN);
      }
    }
  });
});
