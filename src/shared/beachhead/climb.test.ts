// The landing's cliffs (climb.ts, wires.ts; the user, 2026-12-22): every leg of the three climbs
// flown by the marine, the weakest jumper, with room to spare; the bots' mesh goes up each; nowhere
// else does he get up the rock; a slip lands on the ledge below; and the wire leaves one way in.
import { describe, expect, it } from 'vitest';
import { hidden } from '../world';
import { Sim } from '../../../test/pilot';
import { fly, type Leg } from '../../../test/routes';
import { navOf, path } from '../nav';
import { locate } from '../nav/locate';
import { canStand } from '../physics/collision';
import { KITS } from '../kit';
import { KEY } from '../types';
import { build } from '../world';
import { outOf } from '../bot/assault';
import { wireAt } from '../assault/wire';
import { BAY, HORN_X, LIP_Y, lipX, topOf, face, stands, WALLS } from './cliff';
import { CLIMBS, WAYS_OFF } from './climb';
import { BUNKERS, FRAME } from './frame';
import { gy } from './ground';
import { BEACHHEAD } from './level';
import { FALLEN } from './scree';
import { inWire } from './wires';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;
const at = (x: number, y: number, z: number) => new Sim(Sim.at(world).p, world).put(x, y, z);
/** The legs moved by dx, dz: a player who aims that much off. */
const off = (legs: Leg[], dx: number, dz: number): Leg[] =>
  legs.map(l => {
    const f = ([x, z]: [number, number]): [number, number] => [x + dx, z + dz];
    return l.k === 'leap'
      ? { ...l, at: f(l.at), to: f(l.to) }
      : l.k === 'go'
        ? { ...l, to: f(l.to) }
        : l;
  });

describe('the climbs', () => {
  for (const [i, c] of CLIMBS.entries()) {
    for (const way of ['easy', 'hard'] as const) {
      it(`climb ${i} goes up its ${way} way, and 0.4 m off along the rock`, () => {
        for (const dz of [0, -0.4, 0.4]) {
          const f = fly(at(...c.foot), off(c[way], 0, dz));
          expect(f.ok, `${dz}: ${JSON.stringify(f.failed)}`).toBe(true);
          expect(f.seconds).toBeLessThan(20);
        }
      });
    }

    it(`the bots' mesh goes up climb ${i} and on to both bunkers' doors`, () => {
      const nav = navOf(world);
      const from: [number, number, number] = [74, gy(74, c.foot[2]), c.foot[2]];
      const way = path(nav, world, from, c.top);
      const end = way[way.length - 1].to;
      expect(Math.hypot(end[0] - c.top[0], end[1] - c.top[1], end[2] - c.top[2])).toBeLessThan(0.6);
      // By this climb, not along the ledges from another.
      expect(way.every(s => Math.abs(s.to[2] - c.foot[2]) < 16)).toBe(true);
      for (const b of A.bunkers) {
        const door = path(nav, world, from, b.door).at(-1)!.to;
        expect(Math.hypot(door[0] - b.door[0], door[2] - b.door[2])).toBeLessThan(0.6);
      }
    });

    it(`climb ${i}'s ledges are out of both guns' sight, a slip off a column lands on them`, () => {
      for (const k of c.columns) {
        const ledge = k.wall ? BAY.tops[i][k.wall - 1] : gy(k.x0 - 0.6, (k.z0 + k.z1) / 2);
        const [x, z] = [k.x0 - 0.7, (k.z0 + k.z1) / 2];
        for (const { gun } of A.bunkers) {
          expect(hidden(world, [gun[0], gun[1], gun[2]], [x, ledge + 1.6, z])).toBe(true);
        }
        // Walked off either side of the column with no jump, or a step back off its front.
        for (const [yaw, n] of [
          [0, 18],
          [Math.PI, 18],
          [Math.PI / 2, 5],
        ]) {
          const s = at(yaw === Math.PI / 2 ? k.x0 - 0.2 : x + 2, k.top, z);
          s.run(n, KEY.FORWARD, yaw);
          // Off its front, he steers back to the rock as he falls.
          s.until(p => p.ground, yaw === Math.PI / 2 ? KEY.FORWARD : 0, -Math.PI / 2, 240);
          expect(s.low, `column at ${k.top}, ${yaw}`).toBeGreaterThan(ledge - 0.3);
        }
      }
    });
  }
});

describe('the cliffs', () => {
  it('let a body caught in the wire at the lip walk out of it the way the bots take', () => {
    let n = 0;
    for (const [, bz] of BUNKERS) {
      for (const dz of [-11.6, -10, -8.4, 8.4, 10, 11.6]) {
        for (let x = HORN_X + 0.5; x < 106; x += 0.5) {
          const s = at(x, 31.5, bz + dz);
          for (let t = 0; t < 60; t++) {
            s.step(0, 0);
          }
          const run = wireAt(world, s.p);
          if (!run || s.p.y < 28) {
            continue;
          }
          n++;
          const [ox, , oz] = outOf(world, run, s.p);
          for (let t = 0; t < 240 && wireAt(world, s.p); t++) {
            s.step(KEY.FORWARD, Math.atan2(s.p.x - ox, s.p.z - oz));
          }
          expect(wireAt(world, s.p), `${x} ${bz + dz}`).toBeUndefined();
        }
      }
    }
    expect(n).toBeGreaterThan(30);
  });

  it('let a bot out of the corner where two runs of wire meet', () => {
    for (const [x, z] of [
      [106.5, 48],
      [106.6, 47.9],
      [106.4, 47.9],
      [106.6, 48.1],
    ]) {
      const s = at(x, gy(x, z), z);
      let run = wireAt(world, s.p);
      for (let t = 0; t < 180 && run; t++) {
        const [ox, , oz] = outOf(world, run, s.p);
        s.step(KEY.FORWARD, Math.atan2(s.p.x - ox, s.p.z - oz));
        run = wireAt(world, s.p);
      }
      expect(run, `${x} ${z}`).toBeUndefined();
    }
  });

  it('have a way off each shoulder for whoever falls on it, which the bots take', () => {
    const nav = navOf(world);
    for (const { from, legs } of WAYS_OFF) {
      const f = fly(at(...from), legs);
      expect(f.ok, JSON.stringify(f.failed)).toBe(true);
      const end = path(nav, world, from, A.bunkers[0].door).at(-1)!.to;
      expect(Math.hypot(end[0] - A.bunkers[0].door[0], end[2] - A.bunkers[0].door[2])).toBeLessThan(
        1,
      );
    }
  });

  it('keep every class off the horns by the bunkers from the clifftop, and let down whoever gets on one', () => {
    const nav = navOf(world);
    for (const [, bz] of BUNKERS) {
      for (const s of [-1, 1]) {
        // From the clifftop outside it, a double jump and a grab at it, again and again.
        for (const kit of KITS) {
          const b = at(100.6, LIP_Y + 0.6, bz + s * 11);
          b.kit = kit;
          for (let n = 0; n < 240; n++) {
            const jump = n % 60 === 10 || n % 60 === 30;
            b.step(KEY.FORWARD | (jump ? KEY.JUMP : 0), s > 0 ? 0 : Math.PI);
            expect(b.p.ground && b.p.y > LIP_Y + 2.5, `${bz} ${s}`).toBe(false);
          }
        }
        // Put down on it, a bot walks off it to the bunker's door, never stuck.
        for (const dz of [7, 8, 9, 10]) {
          const b = at(99.5, LIP_Y + 5, bz + s * dz);
          b.until(p => p.ground, 0, 0, 200);
          const [door] = A.bunkers.filter(q => Math.abs(q.door[2] - bz) < 9).map(q => q.door);
          for (let n = 0; n < 600 && b.p.y > LIP_Y + 2; n++) {
            const p = b.p;
            const next =
              path(nav, world, [p.x, p.y, p.z], door).find(
                q => Math.hypot(q.to[0] - p.x, q.to[2] - p.z) > 0.5,
              )?.to ?? door;
            b.step(KEY.FORWARD, Math.atan2(p.x - next[0], p.z - next[2]));
          }
          expect(b.p.y, `put down ${s * dz} off ${bz}`).toBeLessThan(LIP_Y + 2);
        }
      }
    }
  });

  it("have no floor of the bots' that runs into a casemate's wall", () => {
    const nav = navOf(world);
    for (const [bx, bz] of BUNKERS) {
      for (const s of [-1, 1]) {
        // Beside the door, on the passage's flank: round the jamb, not through it.
        const way = path(nav, world, [bx + 9.9, 31.4, bz + s * 2.2], [bx - 0.3, 30, bz]);
        expect(way.length).toBeGreaterThan(1);
        expect(Math.abs(way[0].to[2] - bz)).toBeLessThan(1);
      }
    }
  });

  it('have no ledge the bots cannot leave: a defender fell on one and stood there', () => {
    const nav = navOf(world);
    const [door] = locate(nav, world, A.bunkers[0].door);
    const into = nav.polys.map((): number[] => []);
    nav.out.forEach((es, i) => es.forEach(e => into[e.to].push(i)));
    const out = new Set([door]);
    const todo = [door];
    while (todo.length) {
      for (const i of into[todo.pop()!]) {
        if (!out.has(i)) {
          out.add(i);
          todo.push(i);
        }
      }
    }
    for (const [i, { q, y, r }] of nav.polys.entries()) {
      const [w, d] = [q[2] - q[0], q[3] - q[1]];
      if (!r && y > 6 && q[0] > 84 && q[2] < 104 && w * d > 0.5) {
        expect(out.has(i), `${q} at ${y}`).toBe(true);
      }
    }
  });

  it('stand 60° or steeper under the bunkers, their walls out of reach', () => {
    for (const [, bz] of BUNKERS) {
      for (const z of [bz - 4, bz, bz + 4]) {
        const rise = LIP_Y - gy(face(z, 0) - 0.5, z);
        expect(rise / (face(z, WALLS - 1) - face(z, 0))).toBeGreaterThan(Math.sqrt(3));
      }
    }
    for (let z = 0; z <= FRAME.wide; z += 0.5) {
      let under = gy(face(z, 0) - 0.5, z);
      for (let k = 0; k < WALLS; k++) {
        if (stands(z, k)) {
          expect(topOf(z, k) - under, `wall ${k} at z ${z}`).toBeGreaterThan(4.7);
          under = topOf(z, k);
        }
      }
    }
  });

  it('let nobody walk nor jump up them off the climbs', () => {
    const near = (z: number, k: number) =>
      CLIMBS.some(c => c.columns.some(q => q.wall === k && z > q.z0 - 1.5 && z < q.z1 + 1.5));
    for (let k = 0; k < WALLS; k++) {
      for (let z = 0; z <= FRAME.wide; z += 1.5) {
        // Before a slit the upper rock is a bound: no place for a body (beachhead.test.ts).
        const slit = k > 0 && BUNKERS.some(([, bz]) => Math.abs(z - bz) < 9);
        if (near(z, k) || slit || !stands(z, k)) {
          continue;
        }
        const under = [2, 1, 0].find(j => j < k && stands(z, j));
        const from = under === undefined ? gy(face(z, 0) - 2, z) : topOf(z, under);
        const s = at(face(z, k) - (under === undefined ? 2 : 0.6), from + 0.3, z);
        // Forward into the rock, a double jump and a grab, again and again.
        let high = -Infinity;
        for (let n = 0; n < 240; n++) {
          s.step(KEY.FORWARD | (n % 60 === 10 || n % 60 === 30 ? KEY.JUMP : 0), -Math.PI / 2);
          high = Math.max(high, s.p.ground ? s.p.y : -Infinity);
        }
        expect(high, `wall ${k} at z ${z}`).toBeLessThan(topOf(z, k) - 0.5);
      }
    }
  });

  it('are out of reach from the fallen boulders at their foot', () => {
    for (const [x, z, , H] of FALLEN) {
      for (const dz of [-1.5, 0, 1.5]) {
        const s = at(x, gy(x, z) + H + 0.3, z);
        let high = -Infinity;
        for (let n = 0; n < 200; n++) {
          s.step(
            KEY.FORWARD | (n % 50 === 10 || n % 50 === 24 ? KEY.JUMP : 0),
            -Math.PI / 2 + dz / 3,
          );
          high = Math.max(high, s.p.ground ? s.p.y : -Infinity);
        }
        expect(high, `boulder ${x} ${z}`).toBeLessThan(10);
      }
    }
  });

  it('leave no steep ground bare: a body walks up any slope of the relief', () => {
    for (let z = -1.5; z <= FRAME.wide + 1.5; z += 0.5) {
      for (let x = 72; x < 112; x += 0.25) {
        if (Math.abs(gy(x + 0.25, z) - gy(x, z)) > 0.55) {
          const y = gy(x, z) - 0.3;
          const under = BEACHHEAD.brushes.some(
            b => b.min[0] <= x && b.max[0] >= x && b.min[2] <= z && b.max[2] >= z && b.max[1] > y,
          );
          expect(under, `${x} ${z}`).toBe(true);
        }
      }
    }
  });
});

describe('the barbed wire', () => {
  it('lies on the clifftop, never down the face where it would catch a climber on a ledge', () => {
    for (const { a, b } of A.wires!) {
      expect(Math.min(a[1], b[1])).toBeGreaterThanOrEqual(LIP_Y);
    }
  });

  /** Metres between two points of the search, and what a way 2 m wide keeps off the wire. */
  const [GRID, HALF] = [0.5, 1];
  /** The floor there: the rock's lip, then the clifftop's ground. */
  const high = (x: number, z: number) =>
    x < lipX(z) + 2.8 ? Math.max(gy(x, z), LIP_Y + 0.35) : gy(x, z);
  /**
   * The points of the clifftop walked to from (x, z), a step at a time, never nearer the wire than
   * HALF, nor through `shut`.
   */
  const reach = (x0: number, z0: number, shut: (x: number, z: number) => boolean = () => false) => {
    const seen = new Set<string>();
    const todo: [number, number][] = [[Math.round(x0 / GRID), Math.round(z0 / GRID)]];
    const free = (i: number, j: number) => {
      const [x, z] = [i * GRID, j * GRID];
      return (
        x < 135 &&
        z > 0 &&
        z < FRAME.wide &&
        x > lipX(z) + 0.3 &&
        !inWire(x, z, HALF) &&
        !shut(x, z) &&
        canStand({ x, y: high(x, z), z }, world)
      );
    };
    while (todo.length) {
      const [i, j] = todo.pop()!;
      if (seen.has(`${i},${j}`) || !free(i, j)) {
        continue;
      }
      seen.add(`${i},${j}`);
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const up = high((i + a) * GRID, (j + b) * GRID) - high(i * GRID, j * GRID);
        if (Math.abs(up) < 1) {
          todo.push([i + a, j + b]);
        }
      }
    }
    return (x: number, z: number) => seen.has(`${Math.round(x / GRID)},${Math.round(z / GRID)}`);
  };

  it('leaves a way in 2 m wide from each climb to each bunker, by the mouth behind it only', () => {
    for (const c of CLIMBS) {
      const open = reach(c.top[0] - 1, c.top[2]);
      for (const [k, b] of A.bunkers.entries()) {
        expect(open(b.door[0], b.door[2]), `bunker ${k}`).toBe(true);
        const bz = BUNKERS[k][1];
        const shut = reach(
          c.top[0],
          c.top[2],
          (x, z) => Math.abs(x - 117.5) < 1 && Math.abs(z - bz) < 7,
        );
        expect(shut(b.door[0], b.door[2]), `bunker ${k} shut`).toBe(false);
      }
    }
  });

  it("is off the defenders' way from the crest to each gun", () => {
    for (const [, bz] of BUNKERS) {
      for (let x = 104; x < 150; x += 0.5) {
        for (const dz of [-1, 0, 1]) {
          expect(inWire(x, bz + dz, HALF)).toBe(false);
        }
      }
    }
  });
});
