import { describe, expect, it } from 'vitest';
import { ground } from '../../relief';
import { ROVER } from '../../rover/constants';
import { drive } from '../../rover/drive';
import { park } from '../../rover/park';
import { KEY } from '../../types';
import { RIDE, Valet, roadOf } from '../../valet';
import { build } from '../../world';
import { generated } from '..';

// A buggy a camp on a plain generated Landfall, in every mode; none on a forest seed (the user,
// 2026-12-19). The seeds of the route tests.
const SEEDS = Array.from({ length: 30 }, (_, k) => 1 + k * 7919);
const ZED = 250;
const { A, B, RB, BODY, BODY_H } = ROVER;
const maps = SEEDS.map(s => [s, generated('landfall', s)!] as const);
const plain = maps.filter(([, d]) => !d.cove!.walked);
/** How far the point (x, z) is from the box's footprint, 0 inside. */
const off = (x: number, z: number, min: number[], max: number[]) =>
  Math.hypot(Math.max(min[0] - x, 0, x - max[0]), Math.max(min[2] - z, 0, z - max[2]));

describe("a generated Landfall's buggies", () => {
  it('parks none on a forest seed, and on every plain seed of the thirty two with their roads', () => {
    expect(plain.length).toBeGreaterThan(3);
    for (const [s, d] of maps.filter(([, d]) => d.cove!.walked)) {
      expect(d.rovers ?? [], `seed ${s}`).toEqual([]);
      expect(d.drives, `seed ${s}`).toBeUndefined();
    }
    // Every plain seed finds a clear road, one a lane it keeps (two to four a team), blue's red's
    // mirrors: none of the thirty parks no buggy.
    for (const [s, d] of plain) {
      const n = d.drives!.length / 2;
      expect(n, `seed ${s}`).toBeGreaterThanOrEqual(1);
      expect(n, `seed ${s}`).toBeLessThanOrEqual(d.routes!.length);
      for (const [k, road] of d.drives!.slice(0, n).entries()) {
        expect(d.drives![n + k]).toEqual(road.map(([x, y, z]) => [x, y, ZED - z]));
      }
      expect(d.rovers, `seed ${s}`).toHaveLength(2);
    }
  });

  it("drives each team's buggy along each of its roads to the other camp's flag, as a bot does", () => {
    for (const [s, d] of plain) {
      const w = build(d);
      for (const [r, drives] of d.drives!.entries()) {
        const team = +(r >= d.drives!.length / 2);
        const cars = park(w);
        const car = cars[team];
        const goal = d.teams[1 - team].base;
        // That road alone, as roadOf() takes it from the car.
        const road = roadOf({ ...w, def: { ...d, drives: [drives] } }, car, goal);
        expect(road, `seed ${s}, road ${r}`).toBeDefined();
        const valet = new Valet();
        valet.start(0, road);
        let out = -1;
        let low = Infinity;
        for (let t = 0; t < 20 * 60 && out < 0; t++) {
          const i = valet.drive(car, [goal], w, t);
          if (i.keys & KEY.USE) {
            out = t;
          } else {
            drive(car, { seq: 0, keys: i.keys, yaw: i.yaw, pitch: i.pitch }, w, cars);
            low = Math.min(low, car.y - ground(w, car.x, car.z));
          }
        }
        // Out by the flag before the ride's time is up, whole, its wheels on the sand all the way.
        expect(out, `seed ${s}, road ${r}`).toBeGreaterThan(0);
        expect(out, `seed ${s}, road ${r}`).toBeLessThan(RIDE.DRIVE * 0.9);
        expect(Math.hypot(car.x - goal[0], car.z - goal[2]), `seed ${s}, road ${r}`).toBeLessThan(
          10,
        );
        expect(car.hp, `seed ${s}, road ${r}`).toBe(10);
        expect(low, `seed ${s}, road ${r}`).toBeGreaterThan(0.3);
      }
    }
  });

  it('parks two on a plain seed, mirrored across the centre line, each nose toward the other camp', () => {
    for (const [s, d] of plain) {
      const [red, blue] = d.rovers!;
      expect(d.rovers, `seed ${s}`).toHaveLength(2);
      expect([blue[0], blue[1]]).toEqual([red[0], red[1]]);
      expect(blue[2]).toBeCloseTo(ZED - red[2], 9);
      expect(red[2]).toBeGreaterThan(ZED / 2);
      expect(red[3]).toBe(0);
      expect(blue[3]).toBeCloseTo(Math.PI, 9);
    }
  });

  it('stands with its four wheels on the ground, its body clear of every brush and pick-up', () => {
    for (const [s, d] of plain) {
      const w = build(d);
      const pts = [
        ...(d.packs ?? []),
        ...(d.ammo ?? []),
        ...(d.cells ?? []),
        ...(d.vests ?? []),
        ...d.teams.flatMap(t => [t.base, t.rack, t.blade, t.flak, t.rocket, ...t.spawns]),
      ].filter(p => p !== undefined);
      for (const [x, y, z] of d.rovers!) {
        for (const [dx, dz] of [
          [-B, -A],
          [B, -A],
          [-B, A],
          [B, A],
        ]) {
          expect(Math.abs(ground(w, x + dx, z + dz) - y), `seed ${s}`).toBeLessThan(0.03);
        }
        // The body's circles along the nose, with half a metre to spare, meet no brush standing
        // above the sand under it.
        for (const b of d.brushes.filter(b => b.max[1] > y + 0.05 && b.min[1] < y + BODY_H + 1)) {
          for (const a of BODY) {
            expect(off(x, z + a, b.min, b.max), `seed ${s}, ${b.min}..${b.max}`).toBeGreaterThan(
              RB + 0.5,
            );
          }
        }
        for (const p of pts) {
          expect(Math.hypot(p[0] - x, p[2] - z), `seed ${s}`).toBeGreaterThan(5);
        }
      }
    }
  });

  it('settles where it is parked when nobody drives it', () => {
    for (const [s, d] of plain.slice(0, 4)) {
      const w = build(d);
      const cars = park(w);
      for (const r of cars) {
        const [x, z] = [r.x, r.z];
        for (let t = 0; t < 300; t++) {
          drive(r, undefined, w, cars);
        }
        expect(Math.hypot(r.x - x, r.z - z), `seed ${s}`).toBeLessThan(0.05);
        expect(Math.abs(r.pitch), `seed ${s}`).toBeLessThan(0.02);
        expect(Math.abs(r.roll), `seed ${s}`).toBeLessThan(0.02);
        expect(Math.abs(r.vy), `seed ${s}`).toBeLessThan(0.01);
      }
    }
  });

  it('lets a bot draw one of the roads from its camp: another for other dice, the same for the same', () => {
    const [s, d] = plain.find(([, d]) => d.drives!.length >= 4)!;
    const w = build(d);
    const [car] = park(w);
    const goal = d.teams[1].base;
    const n = d.drives!.length / 2;
    const picked = (u: number) => roadOf(w, car, goal, () => u);
    const seen = new Set(Array.from({ length: n }, (_, k) => picked((k + 0.5) / n)![2][0]));
    expect(seen.size, `seed ${s}`).toBe(n);
    expect(picked(0.3)).toEqual(picked(0.3));
    // A single road draws no dice: the hand-made map's bots keep their draws.
    let draws = 0;
    roadOf({ ...w, def: { ...d, drives: d.drives!.slice(0, 1) } }, car, goal, () => (draws++, 0.5));
    expect(draws).toBe(0);
  });
});
