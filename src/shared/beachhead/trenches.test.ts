// The trenches behind the bunkers (trenches.ts, dig.ts, parapet.ts; the user, 2026-12-22): one network,
// walked with the real physics from the rear to the guns' doors, the nests and the summit's foot.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { KITS } from '../kit';
import { canStand } from '../physics/collision';
import { KEY } from '../types';
import { navOf, path } from '../nav';
import { build, hidden } from '../world';
import { offTrench } from './dig';
import { MID, POST } from './frame';
import { GEAR, GEAR_BOXES, gearBoxes } from './gear';
import { wireAt, wireHigh, wireSquares } from '../assault/wire';
import { gy, surface } from './ground';
import { BEACHHEAD } from './level';
import { COMMS, DIG, FRONT, RAMPS, ROUNDS, SAP, STEPS } from './trenches';
import { BANKS, STAIRS, stepRects } from './parapet';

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
    expect(bad).toEqual([]);
  });

  // The user, 2027-01-01: "make the trenches wider and deeper" (2 m wide, 1.5 m deep and 1.9 m of wall before).
  it('is 3 m wide and 2 m deep between walls of 2.4 m, 2.6 m wide where the wire leaves no more', () => {
    const bad: string[] = [];
    const top = (x: number, z: number) =>
      Math.max(
        ...BANKS.filter(
          ({ min, max }) => x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2],
        ).map(b => b.max[1]),
      );
    for (const [x, z, alongX, end] of LINE) {
      const half = !alongX && Math.abs(x - SAP.x) < 0.01 ? SAP.half : DIG.half;
      // A round's floor is near level: the relief runs on from it a node (2 m) past its edge.
      const round = ROUNDS.some(({ at, r }) => Math.hypot(at[0] - x, at[1] - z) <= r + half + 2);
      if (!round && surface(x, z) - gy(x, z) < DIG.deep - 0.01) {
        bad.push(`shallow ${x} ${z} ${(surface(x, z) - gy(x, z)).toFixed(2)}`);
      }
      for (const s of [-1, 1]) {
        const at = (d: number): [number, number] => (alongX ? [x, z + s * d] : [x + s * d, z]);
        if (offTrench(...at(half - 0.01)) > 0) {
          bad.push(`narrow ${x} ${z}`);
        }
        // Past the corners and the mouths, where no fire step is cut in it.
        const wall = at(half + 0.3);
        const stair = stepRects.some(
          ([x0, z0, x1, z1]) => wall[0] > x0 && wall[0] < x1 && wall[1] > z0 && wall[1] < z1,
        );
        if (
          end > 2 &&
          !round &&
          !stair &&
          offTrench(...wall) > 0.25 &&
          top(...wall) - gy(...at(half - 0.05)) < DIG.cover - 0.01
        ) {
          bad.push(`low ${x} ${z} ${s} ${(top(...wall) - gy(...at(half - 0.05))).toFixed(2)}`);
        }
      }
    }
    expect([DIG.half, DIG.deep, DIG.cover, SAP.half]).toEqual([1.5, 2, 2.4, 1.3]);
    expect(bad).toEqual([]);
  });

  it('has fire steps from which a standing marine sees over the bank, no tread too high to step or jump on', () => {
    for (const { top, foot, q, way } of STAIRS) {
      // A hop, as the one step there was.
      expect(top - foot).toBeLessThan(0.8);
      expect(
        canStand({ x: (way > 0 ? q[2] : q[0]) - way * 0.45, y: top, z: (q[1] + q[3]) / 2 }, world),
      ).toBe(true);
      // The upper treads: the eye over every box of the bank before them.
      if (Math.abs(q[2] - q[0] - DIG.ledge[1]) < 1e-6) {
        const [x, z] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
        const bank = BANKS.filter(
          ({ min, max }) =>
            min[2] < z && max[2] > z && min[0] < x + 2.2 * way + 1 && max[0] > x + 2.2 * way - 1,
        );
        for (const b of bank.filter(b =>
          way > 0 ? b.min[0] > x && b.min[0] < x + 1 : b.max[0] < x && b.max[0] > x - 1,
        )) {
          expect(top + 1.6 - b.max[1], `${x} ${z}`).toBeGreaterThan(0.1);
        }
      }
    }
  });

  it('joins the rear, both back doors, both nests, the rounds and the foot of the summit, walked in the trench', () => {
    // A round's middle, or beside what stands there.
    const hubs = ROUNDS.map(({ at: [x, z] }) =>
      [...FLOOR.values()].reduce((a, b) =>
        Math.hypot(b[0] - x, b[2] - z) < Math.hypot(a[0] - x, a[2] - z) ? b : a,
      ),
    );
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
      if (!near) {
        bad.push(`far ${x} ${z}`);
      }
    }
    for (const [i, kit] of KITS.entries()) {
      for (const { x, way, z } of STEPS) {
        const m = (z[0] + z[1]) / 2;
        const s = new Sim(Sim.at(world).p, world).put(...on(x - way * 0.8, m));
        s.kit = kit;
        for (let k = 0; k < 240 && (s.p.x - x) * way < 2.6; k++) {
          s.step(KEY.FORWARD | (k % 40 > 20 ? KEY.JUMP : 0), (-Math.PI / 2) * way);
        }
        if ((s.p.x - x) * way < 2.6) {
          bad.push(`class ${i} step ${x} ${m}: ${s.p.x.toFixed(2)}`);
        }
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
        if (l > 16 && !hidden(world, p, q)) {
          bad.push(`${p[0]} ${p[2]} - ${q[0]} ${q[2]}`);
        }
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

  /** Where the trenches and the ramps come into a round: the middle of each mouth. */
  const mouths = ROUNDS.map(({ at: [cx, cz], r }) =>
    [FRONT, ...COMMS, ...RAMPS]
      .flatMap(l => l.slice(1).map((b, k): [number[], number[]] => [l[k], b]))
      .flatMap(([a, b]) => {
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 20);
        const far = Array.from({ length: n + 1 }, (_, i): [number, number] => [
          a[0] + ((b[0] - a[0]) * i) / n,
          a[1] + ((b[1] - a[1]) * i) / n,
        ]);
        return far.filter(
          ([x, z], i) =>
            i > 0 &&
            Math.hypot(x - cx, z - cz) > r !==
              Math.hypot(far[i - 1][0] - cx, far[i - 1][1] - cz) > r,
        );
      }),
  );

  it("keeps a way 2 m wide past a round's equipment between any two of its mouths", () => {
    const EACH = 0.1;
    /** Metres from (x, z) to the nearest of the equipment a man's height or less over the floor. */
    const clear = (x: number, z: number) =>
      Math.min(
        ...GEAR_BOXES.filter(b => b.min[1] < gy(x, z) + PLAYER_H).map(({ min, max }) =>
          Math.hypot(Math.max(min[0] - x, 0, x - max[0]), Math.max(min[2] - z, 0, z - max[2])),
        ),
      );
    // The middle of a way 2 m wide: 1 m clear of the equipment and of the walls all round (their drawn line).
    const wide = (x: number, z: number) =>
      clear(x, z) > 0.99 &&
      Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).every(
        a => offTrench(x + 0.97 * Math.cos(a), z + 0.97 * Math.sin(a)) === 0,
      );
    expect(mouths.map(m => m.length)).toEqual([3, 3, 3, 3, 3]);
    ROUNDS.forEach(({ at: [cx, cz], r, kind }, k) => {
      const key = (i: number, j: number) => i * 1000 + j;
      const [first, ...rest] = mouths[k].map(([x, z]): [number, number] => [
        Math.round((x - cx) / EACH),
        Math.round((z - cz) / EACH),
      ]);
      const seen = new Set([key(...first)]);
      const todo = [first];
      for (const [i, j] of todo) {
        for (const [a, b] of [
          [i + 1, j],
          [i - 1, j],
          [i, j + 1],
          [i, j - 1],
        ]) {
          const [x, z] = [cx + a * EACH, cz + b * EACH];
          if (!seen.has(key(a, b)) && Math.hypot(a, b) * EACH < r + 0.5 && wide(x, z)) {
            seen.add(key(a, b));
            todo.push([a, b]);
          }
        }
      }
      for (const [i, j] of rest) {
        const near = [-1, 0, 1].some(a => [-1, 0, 1].some(b => seen.has(key(i + a, j + b))));
        expect(near, `${kind} ${mouths[k][0]} to ${cx + i * EACH} ${cz + j * EACH}`).toBe(true);
      }
    });
  });

  it('lets a bot through every round, on its graph and with the real physics, between any two mouths', () => {
    const nav = navOf(world);
    const bad: string[] = [];
    for (const m of mouths) {
      for (const a of m) {
        for (const b of m) {
          if (a === b) {
            continue;
          }
          const way = path(nav, world, on(...a), on(...b));
          const e = walk([on(...a), ...way.map(({ to }): V3 => [to[0], to[1], to[2]]), on(...b)]);
          if (!way.length || e) {
            bad.push(`${a} to ${b}: ${e || 'no way'}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });

  // A bot stood stuck on such a top, caught by a wire its mesh did not see (2027-01-01).
  it("leaves no bank where the wire it buries catches a bot on its top and the bots' mesh has a floor", () => {
    const seen = wireSquares(world, PLAYER_R + 0.1);
    const bad = BANKS.flatMap(({ min, max }) =>
      [0.05, 0.5, 0.95].flatMap(s =>
        [0.05, 0.5, 0.95].map((t): [number, number, number] => [
          min[0] + (max[0] - min[0]) * s,
          max[1],
          min[2] + (max[2] - min[2]) * t,
        ]),
      ),
    ).filter(
      ([x, y, z]) =>
        wireAt(world, { x, y, z }) &&
        !seen.some(
          ({ q, r, g }) => x > q[0] && x < q[2] && z > q[1] && z < q[3] && wireHigh(r, y, g),
        ),
    );
    expect(bad).toEqual([]);
  });

  it('hides no pickup in a bank', () => {
    const bad = [...(BEACHHEAD.packs ?? []), ...(BEACHHEAD.ammo ?? [])].filter(([x, , z]) =>
      BANKS.some(
        ({ min, max }) =>
          x > min[0] - 0.3 && x < max[0] + 0.3 && z > min[2] - 0.3 && z < max[2] + 0.3,
      ),
    );
    expect(bad).toEqual([]);
  });

  it('stands every piece of the equipment in its round, off the packs, and lets nobody be put in one', () => {
    const things = [
      ...(BEACHHEAD.packs ?? []),
      ...(BEACHHEAD.ammo ?? []),
      ...(BEACHHEAD.cells ?? []),
      ...(BEACHHEAD.vests ?? []),
      ...BEACHHEAD.teams.flatMap(t => [t.flak, t.rocket].filter(p => !!p)),
    ];
    for (const [name, g] of Object.entries(GEAR)) {
      const round = ROUNDS.find(({ at, r }) => Math.hypot(at[0] - g.at[0], at[1] - g.at[1]) < r);
      expect(round, name).toBeDefined();
      for (const { min, max } of gearBoxes(g)) {
        for (const [x, z] of [
          [min[0], min[2]],
          [max[0], min[2]],
          [min[0], max[2]],
          [max[0], max[2]],
        ]) {
          expect(offTrench(x, z), `${name} ${x} ${z}`).toBeLessThan(0.05);
        }
        for (const [x, , z] of things) {
          const d = Math.hypot(
            Math.max(min[0] - x, 0, x - max[0]),
            Math.max(min[2] - z, 0, z - max[2]),
          );
          expect(d, `${name} by ${x} ${z}`).toBeGreaterThan(1.2);
        }
      }
    }
  });
});
