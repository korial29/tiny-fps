// The trenches behind the bunkers (trenches.ts, dig.ts, parapet.ts; the user, 2026-12-22): one network,
// walked with the real physics from the rear to the guns' doors, the nests and the summit's foot.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { PLAYER_H } from '../constants/core';
import { KITS } from '../kit';
import { canStand } from '../physics/collision';
import { KEY } from '../types';
import { build, hidden } from '../world';
import { offTrench } from './dig';
import { MID, POST } from './frame';
import { gy, surface } from './ground';
import { BEACHHEAD } from './level';
import { COMMS, FRONT, RAMPS, ROUNDS, STEPS } from './trenches';
import { PARAPETS } from './parapet';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;
type V3 = [number, number, number];
const on = (x: number, z: number): V3 => [x, gy(x, z), z];
/** The floor's points every metre along the trenches' middles, ramps left out: x, z, whether they run along x, metres to the leg's nearer end. */
const LINE = [FRONT, ...COMMS].flatMap(l =>
  l.slice(1).flatMap(([x, z], k) => {
    const [a, b] = l[k];
    const n = Math.round(Math.hypot(x - a, z - b));
    return Array.from({ length: n }, (_, i): [number, number, boolean, number] => [
      a + ((x - a) * (i + 0.5)) / n,
      b + ((z - b) * (i + 0.5)) / n,
      z === b,
      Math.min(i + 0.5, n - i - 0.5),
    ]);
  }),
);

/** The floors as a grid GRID m wide: the squares a body stands in, by key. */
const GRID = 0.5;
const key = (x: number, z: number) => `${Math.round(x / GRID)} ${Math.round(z / GRID)}`;
const FLOOR = new Map<string, V3>();
for (let x = 104; x < 160; x += GRID) {
  for (let z = 4; z < 116; z += GRID) {
    if (!offTrench(x, z) && canStand({ x, y: gy(x, z), z }, world)) {
      FLOOR.set(key(x, z), on(x, z));
    }
  }
}
/** The shortest way over the trenches' floors, never out of them. */
const inside = (from: V3, to: V3): V3[] => {
  const start = key(from[0], from[2]);
  if (!FLOOR.has(start)) {
    return [];
  }
  const back = new Map([[start, '']]);
  const todo = [start];
  for (const k of todo) {
    const p = FLOOR.get(k)!;
    if (Math.hypot(p[0] - to[0], p[2] - to[2]) < 0.8) {
      const out: V3[] = [];
      for (let q = k; q; q = back.get(q)!) {
        out.unshift(FLOOR.get(q)!);
      }
      return out;
    }
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = key(p[0] + i * GRID, p[2] + j * GRID);
      const q = FLOOR.get(n);
      if (q && !back.has(n) && Math.abs(q[1] - p[1]) < 0.5) {
        back.set(n, k);
        todo.push(n);
      }
    }
  }
  return [];
};
/** Runs that way with the real physics, no jump: '' when it gets there. */
const walk = (way: V3[]): string => {
  if (!way.length) {
    return 'no way';
  }
  const s = new Sim(Sim.at(world).p, world).put(...way[0]);
  for (const [x, , z] of way) {
    for (let k = 0; Math.hypot(s.p.x - x, s.p.z - z) > 0.4; k++) {
      s.step(KEY.FORWARD, toward(s.p.x, s.p.z, x, z));
      if (k > 200) {
        return `stuck at ${s.p.x.toFixed(1)} ${s.p.z.toFixed(1)} for ${x} ${z}`;
      }
    }
  }
  return '';
};

describe("the landing's trenches", () => {
  it('has a floor a man stands on all along, hidden to the top of his head from a man 15 m off on the ground', () => {
    const bad: string[] = [];
    for (const [x, z, alongX, end] of LINE) {
      const [a, y, b] = on(x, z);
      if (!canStand({ x: a, y, z: b }, world)) {
        bad.push(`no room ${x} ${z}`);
      }
      // From either side: along a leg, or a passage that opens into it, a man looks down it.
      const opens = A.bunkers.some(b => Math.abs(z - b.door[2]) < 2);
      for (const d of end > 2.5 && !opens ? [-15, 15] : []) {
        const [dx, dz] = alongX ? [0, d] : [d, 0];
        const from: V3 = [x + dx, surface(x + dx, z + dz) + 1.6, z + dz];
        if (offTrench(from[0], from[2]) > 3 && !hidden(world, from, [x, y + PLAYER_H - 0.05, z])) {
          bad.push(`seen ${x} ${z} from ${dx} ${dz}`);
        }
      }
    }
    console.log('BOXES', PARAPETS.length, BEACHHEAD.brushes.length);
    expect(bad).toEqual([]);
  });

  it('joins the rear, both back doors, both nests, the rounds and the foot of the summit, walked in the trench', () => {
    const hubs = ROUNDS.map(r => on(...r.at));
    const bad: string[] = [];
    const ends = [...A.bunkers.map(b => b.door as V3), ...RAMPS.map(([, [x, z]]) => on(x, z))];
    for (const to of [...hubs.slice(1), ...ends]) {
      const way = inside(hubs[0], to);
      for (const e of [walk(way), walk([...way].reverse())].filter(e => e)) {
        bad.push(`${to}: ${e}`);
      }
    }
    // The nests' ramps come up beside their back.
    for (const n of A.nests!) {
      expect(offTrench(n.door[0], n.door[2])).toBeLessThan(5);
    }
    expect(bad).toEqual([]);
  });

  it('has a way out within 15 m of anywhere: a ramp, or a fire step every class leaves by', () => {
    const outs = [
      ...RAMPS.map(r => r[0]),
      ...STEPS.map(({ x, z }): [number, number] => [x, (z[0] + z[1]) / 2]),
    ];
    const bad: string[] = [];
    for (const [x, z] of LINE) {
      const near = outs
        .filter(o => Math.hypot(o[0] - x, o[1] - z) < 15)
        .some(o => {
          const l = inside(on(x, z), on(...o)).length * GRID;
          return l > 0 && l <= 16;
        });
      if (!near) bad.push(`far ${x} ${z}`);
    }
    for (const [i, kit] of KITS.entries()) {
      for (const { x, way, z } of STEPS) {
        const m = (z[0] + z[1]) / 2;
        const s = new Sim(Sim.at(world).p, world).put(...on(x - way * 0.8, m));
        s.kit = kit;
        for (let k = 0; k < 240 && (s.p.x - x) * way < 2.6; k++) {
          s.step(KEY.FORWARD | (k % 40 > 20 ? KEY.JUMP : 0), (-Math.PI / 2) * way);
        }
        if ((s.p.x - x) * way < 2.6) bad.push(`class ${i} step ${x} ${m}: ${s.p.x.toFixed(2)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('has no straight view over 16 m along a trench at eye height', () => {
    const bad: string[] = [];
    const pts = LINE.map(([x, z]): V3 => [x, gy(x, z) + 1.5, z]);
    pts.forEach((p, i) =>
      pts.slice(i).forEach(q => {
        const l = Math.hypot(p[0] - q[0], p[2] - q[2]);
        if (l > 16 && !hidden(world, p, q)) bad.push(`${p[0]} ${p[2]} - ${q[0]} ${q[2]}`);
      }),
    );
    expect(bad).toEqual([]);
  });

  it('stops 10 m short of the summit zone and leaves every rear seat clear', () => {
    let near = Infinity;
    for (let a = 0; a < 720; a++) {
      const r = A.summit.r + 10;
      near = Math.min(
        near,
        offTrench(
          POST[0] + r * Math.cos((a * Math.PI) / 360),
          MID + r * Math.sin((a * Math.PI) / 360),
        ),
      );
    }
    expect(near).toBeGreaterThan(0);
    for (const [x, , z] of A.rear) {
      expect(offTrench(x, z), `${x} ${z}`).toBeGreaterThan(2.5);
    }
  });
});
