import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { spawn } from '../../shared/physics';
import { ROVER } from '../../shared/rover/constants';
import { seat } from '../../shared/rover/seats';
import { NOBODY, TEX } from '../../shared/types';
import type { Rover } from '../../shared/types';
import { build } from '../../shared/world';
import type { Brush, World } from '../../shared/world';
import { GLOW } from '../flag/flag';
import { STRIDE, TWILL } from '../mesh';
import type { Vec3 } from '../mesh';
import { MOON_LOOK, contacts, rover } from '../rover/draw';
import { BUGGY } from '.';
import { STATIONS, half, rings } from './hull';
import { HALF } from './wheel';

const { B, WR, L0, CMAX } = ROVER;
const slab = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.STONE, side: TEX.STONE });
const flat: World = build({
  brushes: [slab([-100, -5, -100], [100, 0, 100])],
  teams: duo([[0, 0, 0, 0]]),
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const TEAM = [0.9, 0.2, 0.1];
const over = (c: number) => WR + L0 - c;
const REST = over(0.08);
const state = (o: Partial<Rover> = {}): Rover => ({
  x: 0,
  y: REST,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  wy: 0,
  wp: 0,
  wr: 0,
  steer: 0,
  driver: NOBODY,
  rider: NOBODY,
  ...o,
});
const make = (o: Partial<Rover> = {}, lod = 2, spin = 0, rgb = TEAM, look = BUGGY) => {
  const out: number[] = [];
  rover(out, state(o), flat, spin, rgb, lod, 0, look);
  return out;
};
const count = (v: number[]) => v.length / STRIDE;
const at = (v: number[], i: number): Vec3 => [v[i * STRIDE], v[i * STRIDE + 1], v[i * STRIDE + 2]];
const all = (v: number[]) => Array.from({ length: count(v) }, (_, i) => i);
const colour = (v: number[], i: number) => [
  v[i * STRIDE + 6],
  v[i * STRIDE + 7],
  v[i * STRIDE + 9],
];
const layer = (v: number[], i: number) => v[i * STRIDE + 8];
const is = (v: number[], i: number, rgb: number[], k = 1) =>
  colour(v, i).every((c, j) => Math.abs(c - rgb[j] * k) < 1e-9);
const mean = (ps: Vec3[]): Vec3 =>
  ps
    .reduce((m, p) => [m[0] + p[0], m[1] + p[1], m[2] + p[2]], [0, 0, 0])
    .map(x => x / ps.length) as Vec3;
const dist = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
/** The vertices a turn of the wheels moves: the wheels'. */
const rolling = (lod = 2) => {
  const [a, b] = [make({}, lod, 0), make({}, lod, 1)];
  return new Set(all(a).filter(i => dist(at(a, i), at(b, i)) > 1e-9));
};
/** The team's vertices: those another team's colour changes. */
const dyed = (lod = 2) => {
  const [a, b] = [make({}, lod), make({}, lod, 0, [0.1, 0.3, 0.9])];
  return all(a).filter(i => colour(a, i).some((c, j) => c !== colour(b, i)[j]));
};

describe("Landfall's buggy", () => {
  for (const lod of [0, 1, 2]) {
    it(`is whole triangles of finite numbers with unit normals at level ${lod}, at rest and thrown about`, () => {
      for (const v of [
        make({}, lod),
        make({ yaw: 2.3, pitch: 0.4, roll: -0.3, steer: 0.5, y: 0.7 }, lod, 1.3),
        make({ y: 9, pitch: -0.8, roll: 0.9, steer: -0.55 }, lod, -40),
      ]) {
        expect(v.length % (3 * STRIDE)).toBe(0);
        expect(v.every(Number.isFinite)).toBe(true);
        for (const i of all(v)) {
          const n = Math.hypot(v[i * STRIDE + 3], v[i * STRIDE + 4], v[i * STRIDE + 5]);
          expect(n).toBeCloseTo(1, 4);
        }
      }
    });
  }

  it('stays within 1,000 vertices far, 4,500 mid and 9,000 near (rounded, 2026-12-19), and any level past 2 is the near one', () => {
    const [far, mid, near] = [0, 1, 2].map(lod => count(make({}, lod)));
    expect(far).toBeLessThanOrEqual(1000);
    expect(mid).toBeLessThanOrEqual(4500);
    expect(near).toBeLessThanOrEqual(9000);
    expect(far).toBeLessThan(mid);
    expect(mid).toBeLessThan(near);
    expect(make({}, 5)).toEqual(make({}, 2));
  });

  it("is a look of its own and leaves the moon's rover as it was", () => {
    for (const lod of [0, 1, 2]) {
      const moon: number[] = [];
      rover(moon, state(), flat, 0, TEAM, lod, 0, MOON_LOOK);
      const plain: number[] = [];
      rover(plain, state(), flat, 0, TEAM, lod);
      expect(plain).toEqual(moon);
      expect(make({}, lod)).not.toEqual(moon);
    }
  });

  it('keeps its belly off the ground: at rest nothing but the wheels goes below the bottom of the hubs, and on the stops nothing else touches', () => {
    for (const lod of [0, 1, 2]) {
      const wheels = rolling(lod);
      const rest = make({}, lod);
      const hub = contacts(state(), flat)[0][1] + WR;
      for (const i of all(rest)) {
        if (!wheels.has(i)) {
          expect(at(rest, i)[1]).toBeGreaterThan(hub - 0.25);
        }
      }
      const sunk = make({ y: over(CMAX) }, lod);
      for (const i of all(sunk)) {
        if (!wheels.has(i)) {
          expect(at(sunk, i)[1]).toBeGreaterThan(0.08);
        }
      }
    }
  });

  it('leaves the seats’ space empty: the room of a seated body where the simulation puts the players', () => {
    const p = spawn(1, flat, 0);
    for (const lod of [1, 2]) {
      const v = make({}, lod);
      const tried: Vec3[] = [];
      for (let i = 0; i < count(v); i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => at(v, i + k));
        tried.push(a, b, c, mean([a, b]), mean([b, c]), mean([c, a]), mean([a, b, c]));
      }
      for (const s of [0, 1] as const) {
        seat(p, state(), s);
        const rel = tried.map(([x, y, z]): Vec3 => [x - p.x, y - p.y, p.z - z]);
        const inside = (w: number, y0: number, y1: number, a0: number, a1: number) =>
          rel.filter(([x, y, a]) => Math.abs(x) < w && y > y0 && y < y1 && a > a0 && a < a1).length;
        // The trunk and the head, then the legs out to the pedals; a cushion under, a back behind.
        expect(inside(0.2, 0.17, 1.3, -0.2, 0.25)).toBe(0);
        expect(inside(0.15, -0.02, 0.4, 0.25, 0.7)).toBe(0);
        expect(inside(0.2, 0.05, 0.17, -0.2, 0.15)).toBeGreaterThan(0);
        expect(inside(0.2, 0.3, 0.9, -0.55, -0.25)).toBeGreaterThan(0);
      }
    }
  });

  it('wears the team’s colour on its bonnet, its doors and the gun’s shield, and keeps its wheels bare (the user, 2026-11-28)', () => {
    for (const lod of [0, 1, 2]) {
      const v = make({}, lod);
      const team = dyed(lod);
      // The bonnet ahead, low; the doors down the sides, from the engine deck to the windscreen
      // (the hull's stations there, 1.3 m behind and 1.1 m ahead).
      expect(team.some(i => Math.abs(at(v, i)[0]) < 0.5 && at(v, i)[2] < -1.5)).toBe(true);
      for (const z of [1.3, -1.1]) {
        expect(
          team.some(i => Math.abs(at(v, i)[0]) > 0.7 && Math.abs(at(v, i)[2] - z) < 0.01),
        ).toBe(true);
      }
      // No mudguard over the wheels.
      expect(BUGGY.fender(lod + 1)).toEqual([]);
      if (lod) {
        expect(team.some(i => at(v, i)[1] - REST > 1.2)).toBe(true);
      }
    }
    const near = make();
    expect(all(near).some(i => is(near, i, [1, 0.95, 0.8], GLOW))).toBe(true);
  });

  it('is narrower than its track below the tyres’ tops, and its bonnet slopes down to the grille', () => {
    const v = make();
    // Between the axles, clear of the springs (the team's colour too).
    const hull = dyed().filter(i => at(v, i)[1] - REST < -0.15 && Math.abs(at(v, i)[2]) < 1.1);
    expect(Math.max(...hull.map(i => Math.abs(at(v, i)[0])))).toBeLessThan(B - HALF);
    const top = (z0: number, z1: number) =>
      Math.max(
        ...dyed()
          .filter(i => Math.abs(at(v, i)[0]) < 0.3 && at(v, i)[2] < z0 && at(v, i)[2] > z1)
          .map(i => at(v, i)[1] - REST),
      );
    expect(top(-1.0, -1.15) - top(-1.95, -2.05)).toBeGreaterThan(0.25);
  });

  it('has a rounded bumper of brushed steel and nothing sharp ahead of it (the user, 2026-11-28: no spikes)', () => {
    for (const lod of [0, 1, 2]) {
      const v = make({}, lod);
      const wheels = rolling(lod);
      const body = all(v).filter(i => !wheels.has(i));
      expect(Math.min(...body.map(i => at(v, i)[2]))).toBeGreaterThan(-2.25);
      expect(body.some(i => layer(v, i) === TWILL && at(v, i)[2] < -2.1)).toBe(true);
      // Brushed steel is matte on the big panels: TWILL is the bumper's alone.
      expect(body.every(i => layer(v, i) !== TWILL || at(v, i)[2] < -1.7)).toBe(true);
    }
  });

  it('is open: no windscreen ahead of the crew (the user, 2026-11-28) and no roof over them', () => {
    const v = make();
    // Between the front hoop's posts, from the dash up to its top, nothing.
    const screen = all(v).filter(i => {
      const [x, y, z] = at(v, i);
      return Math.abs(x) < 0.55 && y - REST > 0.45 && y - REST < 1.0 && z > -0.9 && z < -0.5;
    });
    expect(screen).toEqual([]);
    // Over the seats, between the cage's rails, nothing but the gun's barrel down the middle.
    const roof = all(v).filter(i => {
      const [x, y, z] = at(v, i);
      return Math.abs(x) > 0.1 && Math.abs(x) < 0.4 && y - REST > 0.95 && z > -0.2 && z < 0.3;
    });
    expect(roof).toEqual([]);
  });

  it('has no square surface on its hull (the user, 2026-12-19): rounded sections, ends rolled in', () => {
    for (const s of STATIONS) {
      const [pts] = half(s, 2);
      // A dozen points a side near by, from the belly's edge to the top's middle...
      expect(pts.length).toBeGreaterThanOrEqual(12);
      // ... no stretch turning more than 45° from the one before it: no square edge round the section.
      const turn = pts.slice(2).map((p, i) => {
        const [a, b] = [pts[i], pts[i + 1]];
        const d = (x: number[], y: number[]) => Math.atan2(y[1] - x[1], y[0] - x[0]);
        const t = Math.abs(d(b, p) - d(a, b));
        return Math.min(t, 2 * Math.PI - t);
      });
      expect(Math.max(...turn)).toBeLessThan(Math.PI / 4);
      // The bonnet and the deck crown over their edges.
      expect(pts[pts.length - 1][1]).toBeGreaterThan(s[6] + 0.02);
    }
    // Seen from above, the hull's corners are rounded: over its last rings each end narrows in
    // steps (a curve, not one straight cut), 12 cm or more at the tail, 8 cm or more at the nose.
    const rs = rings(2);
    const width = (r: Vec3[]) => Math.max(...r.map(p => Math.abs(p[0])));
    const tail = rs.slice(0, 5).map(width);
    const nose = rs.slice(-5).map(width).reverse();
    for (const [w, least] of [
      [tail, 0.12],
      [nose, 0.08],
    ] as [number[], number][]) {
      expect(w[4] - w[0]).toBeGreaterThan(least);
      for (let k = 0; k < 4; k++) {
        expect(w[k + 1]).toBeGreaterThan(w[k]);
      }
      // A quarter round: the narrowing quickens toward the end.
      expect(w[1] - w[0]).toBeGreaterThan(w[4] - w[3]);
    }
  });
});
