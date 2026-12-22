// A jeep on the open maps (the user, 2026-12-22: jeeps and planes come to the tactics later): the
// rover's own physics drives each main lane base to base, on either half of it so that two pass
// abreast, and to each point, without a bump that would stop it.
import { describe, expect, it } from 'vitest';
import { way, wide } from '../../../../test/lanes';
import type { P } from '../../../../test/lanes';
import { toward } from '../../../../test/pilot';
import { drive } from '../../rover/drive';
import { park } from '../../rover/park';
import { ROVER } from '../../rover/constants';
import { TICK_HZ } from '../../constants/core';
import { tacticsFor } from '../../tactics/buildings/site/brushes';
import { KEY } from '../../types';
import { build } from '../../world';
import type { World } from '../../world';
import { openPlan } from './index';

/** Metres each jeep keeps to its side of the way's middle; the way's clear half width for both; the metres ahead it steers at; its speed, straight on and in a bend, and the angle that makes one. */
const [ASIDE, HALF, AHEAD] = [1.35, 3, 4];
const [FAST, SLOW, BEND] = [11, 4, 0.3];

/** Drives along `line`, `aside` metres to its right: seconds taken, the worst bump, metres left to the end. */
const ride = (w: World, line: P[], aside: number, yaw: number) => {
  const [x, y, z] = [line[0][0], w.def.open!.ground, line[0][1]];
  const start = park({ ...w, def: { ...w.def, rovers: [[x, y, z, yaw]] } })[0];
  let [at, bump, t] = [0, 0, 0];
  const end = line.at(-1)!;
  const left = () => Math.hypot(end[0] - start.x, end[1] - start.z);
  for (; t < 60 * TICK_HZ && left() > 4; t++) {
    // The point of the way nearest it, a little ahead of the last one, then AHEAD cells on.
    const off = ([u, v]: P) => Math.hypot(u - start.x, v - start.z);
    for (let k = at; k < Math.min(line.length, at + 12); k++) {
      at = off(line[k]) < off(line[at]) ? k : at;
    }
    const on = Math.min(line.length - 1, at + AHEAD);
    const [p, q] = [line[Math.max(0, on - 3)], line[on]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const goal: P = [q[0] - ((q[1] - p[1]) / d) * aside, q[1] + ((q[0] - p[0]) / d) * aside];
    const speed = Math.hypot(start.vx, start.vz);
    const look = toward(start.x, start.z, ...goal);
    // A driver slows for a bend: the corners are cut at full speed otherwise, off the way tested.
    const bend = Math.abs(Math.atan2(Math.sin(look - start.yaw), Math.cos(look - start.yaw)));
    const most = bend > BEND ? SLOW : FAST;
    const brake = speed > most + 1 ? KEY.BACK : 0;
    const keys = speed < most ? KEY.FORWARD : brake;
    drive(start, { seq: 0, keys, yaw: look, pitch: 0 }, w);
    const after = Math.hypot(start.vx, start.vz);
    bump = Math.max(bump, speed - after);
  }
  return { t: t / TICK_HZ, bump, left: left() };
};

const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

describe.each(['highline', 'seraphfall', 'tranquility'].flatMap(k => SEEDS.map(s => [k, s] as const)))(
  'a jeep on the open map of %s, seed %i',
  (map, seed) => {
    const { plan, def } = openPlan(map, seed)!;
    const w = build(tacticsFor(map, def));
    const { raster: r } = plan;
    const on = wide(r, HALF);
    const front = ([x, z]: readonly number[], s: number): P => [x, z + s * 14];
    const [red, blue] = [front(plan.bases[0], -1), front(plan.bases[1], 1)];

    it('drives each main lane base to base, two abreast', () => {
      for (const share of [0.2, 0.5, 0.8]) {
        // The shortest way that crosses the middle row in the lane's third of the map. (Two halves put
        // together at a point of that row, as it was, turned back on themselves there, and the jeep
        // left its way at the turn on some seeds.)
        const row = Math.floor(plan.l / 2) * plan.w;
        const lane = on.map((v, i) =>
          i < row || i >= row + plan.w || Math.abs((i - row) / plan.w - share) <= 1 / 6 ? v : 0,
        );
        const line = way(r, lane, red, blue)!;
        expect(line, `lane ${share}: a way ${2 * HALF} m wide`).toBeDefined();
        const yaw = toward(...line[0], ...line[6]);
        for (const aside of [-ASIDE, ASIDE]) {
          const got = ride(w, line, aside, yaw);
          expect(got.left, `lane ${share}, side ${aside}: metres left`).toBeLessThanOrEqual(4);
          // A tick's loss of speed: a kerb or a wall takes several m/s at once.
          expect(got.bump, `lane ${share}, side ${aside}: bump`).toBeLessThan(1.5);
        }
      }
    });

    it('drives from its parking spot to each point', () => {
      const spot = def.open!.pools[0].cars[0];
      for (const p of plan.points) {
        const line = way(r, on, [spot[0], spot[2]], p as P)!;
        const got = ride(w, line, 0, toward(...line[0], ...line[6]));
        expect(got.left).toBeLessThanOrEqual(4);
        expect(got.bump).toBeLessThan(1.5);
        const end = line.at(-1)!;
        expect(Math.hypot(end[0] - p[0], end[1] - p[1])).toBeLessThan(11);
      }
    });

    it('parks its vehicles on level ground clear of any solid', () => {
      for (const { cars, planes } of def.open!.pools) {
        for (const [list, reach] of [
          [cars, ROVER.BODY[0] + ROVER.RB],
          [planes, 6.6],
        ] as const) {
          for (const [x, y, z] of list) {
            expect(
              def.brushes.filter(
                b =>
                  b.max[1] > y + 1e-6 &&
                  b.min[0] < x + reach &&
                  b.max[0] > x - reach &&
                  b.min[2] < z + reach &&
                  b.max[2] > z - reach,
              ),
            ).toEqual([]);
          }
        }
      }
    });
  },
);
