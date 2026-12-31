// The guards' and their chief's cape and tabard against his body and every plate, as they are drawn: neither goes
// through them, standing, on the move or lying dead.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { loadCavesKit } from '../caves/kit';
import { guardsKit } from './kit';
import { STRIDE, add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { GUARD_MOVES } from '../pose/report/guard';
import { load, replay } from '../pose/report/run';
import { yard } from '../pose/report/yard';
import { JOINT as J, axis, mul, turn } from '../rig';
import { palette } from '../skin/head';
import { body, skin } from '../skin/pose';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Dress, Runner } from '../soldier/types';
import { scratch } from '../verts';
import { hair } from './chief/hair';
import { away, cellsAt, flying, hang, streamOf } from './cloth';
import { CLOTHS } from './data/cloth';
import type { Hung } from './data/cloth';
import { HALBERD } from './data/halberd';
import { setChief, setGuards } from './state';

type Solved = Dress['s'];

/** Every vertex of what he wears and of his body under it, by the piece's key. */
const solids = (r: Runner, s: Solved): Map<string, number[][]> => {
  const all = new Map<string, number[][]>();
  const put = (key: string, v: ArrayLike<number>, n: number) => {
    const at: number[][] = [];
    for (let k = 0; k < n; k += STRIDE) {
      at.push([v[k], v[k + 1], v[k + 2]]);
    }
    all.set(key, at);
  };
  const rigid: Dress['rigid'] = (key, at, q, make) => {
    const v: number[] = [];
    make(v, at, q);
    put(key, v, v.length);
  };
  guardsKit.guard!.draw({ out: [], r, s, lod: 1, k: 0, rigid } as unknown as Dress, 0);
  scratch(v => {
    skin(v, body(0, 0), s, palette([1, 1, 1], undefined, undefined, true));
    put('body', v.a, v.length);
  });
  return all;
};

/** How far a vertex of `parts` comes through the cloth `H`, metres, and whose; or, `over` it as they should be, the cloth through them. */
const through = (
  H: Hung,
  r: Runner,
  s: Solved,
  floor: number,
  parts: Map<string, number[][]>,
  over = false,
) => {
  const n = cellsAt(H, 3);
  const P = Float64Array.from(hang(H, s, flying(H, r), r.t, floor, n));
  const b = away(H, s);
  const x = unit(cross(Math.abs(b[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0], b));
  const axes = [x, cross(b, x), b];
  const flat = (q: ArrayLike<number>, o = 0) =>
    axes.map(a => q[o] * a[0] + q[o + 1] * a[1] + q[o + 2] * a[2]) as Vec3;
  const g = Array.from({ length: P.length / 3 }, (_, k) => flat(P, k * 3));
  const row = n[0] + 1;
  let worst: [depth: number, key: string] = [-Infinity, ''];
  for (const [key, points] of parts) {
    for (const point of points) {
      const [u, w, d] = flat(point);
      for (let j = 0; j < n[1]; j++) {
        for (let c = 0; c < n[0]; c++) {
          const k = j * row + c;
          for (const [A, B, C] of [
            [g[k], g[k + 1], g[k + row + 1]],
            [g[k], g[k + row], g[k + row + 1]],
          ]) {
            const e = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
            if (Math.abs(e) < 1e-7) {
              continue;
            }
            const l = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (w - A[1])) / e;
            const m = ((B[0] - A[0]) * (w - A[1]) - (u - A[0]) * (B[1] - A[1])) / e;
            const deep = (d - (A[2] + l * (B[2] - A[2]) + m * (C[2] - A[2]))) * (over ? -1 : 1);
            if (l >= 0 && m >= 0 && l + m <= 1 && deep > worst[0]) {
              worst = [deep, key];
            }
          }
        }
      }
    }
  }
  return worst;
};

/** How deep an edge from `p` to `q` goes through the triangle `t`, by the end of it nearer to that: 0 for none. */
const pierced = (p: Vec3, q: Vec3, [a, b, c]: Vec3[]): number => {
  const [e, f] = [sub(b, a), sub(c, a)];
  const n = cross(e, f);
  const l = Math.hypot(...n);
  const [s, t] = [dot(n, sub(p, a)), dot(n, sub(q, a))];
  if (l < 1e-9 || s * t >= 0) {
    return 0;
  }
  const h = sub(mix(p, q, s / (s - t)), a);
  const [u, v] = [dot(cross(h, f), n) / (l * l), dot(cross(e, h), n) / (l * l)];
  return u >= 0 && v >= 0 && u + v <= 1 ? Math.min(Math.abs(s), Math.abs(t)) / l : 0;
};

/** How deep the shaft of his halberd is through the cloth `H`, metres: 0 on either side of it, as a weapon swung behind a cape is. */
const run = (H: Hung, r: Runner, s: Solved, floor: number): [number, string] => {
  const { at, q, loose } = r.bearing!;
  if (loose) {
    return [0, 'shaft'];
  }
  const n = cellsAt(H, 3);
  const P = hang(H, s, flying(H, r), r.t, floor, n);
  const g = Array.from({ length: P.length / 3 }, (_, k) => [...P.slice(k * 3, k * 3 + 3)] as Vec3);
  const tip = add(at, turn(q, [0, HALBERD.point.at(-1)![0], 0]));
  const row = n[0] + 1;
  let worst = 0;
  for (let j = 0; j < n[1]; j++) {
    for (let i = 0; i < n[0]; i++) {
      const k = j * row + i;
      for (const t of [
        [g[k], g[k + row], g[k + row + 1]],
        [g[k], g[k + row + 1], g[k + 1]],
      ]) {
        worst = Math.max(worst, pierced(at, tip, t));
      }
    }
  }
  return [worst, 'shaft'];
};

/** What the cape comes out from under: the scarf, and the pauldrons; it lies on or in their lames, and cuts none. */
const OVER = /pauldron|lame|scarf/;
/** How deep the cloth `H` cuts one of those `parts`, metres, and which. */
const cuts = (H: Hung, r: Runner, s: Solved, floor: number, parts: Map<string, number[][]>) => {
  const n = cellsAt(H, 3);
  const P = hang(H, s, flying(H, r), r.t, floor, n);
  const g = Array.from({ length: P.length / 3 }, (_, k) => [...P.slice(k * 3, k * 3 + 3)] as Vec3);
  const row = n[0] + 1;
  const sheet: Vec3[][] = [];
  // Its upper half alone: no plate of a shoulder comes lower.
  for (let j = 0; j < n[1] / 2; j++) {
    for (let i = 0; i < n[0]; i++) {
      const k = j * row + i;
      sheet.push([g[k], g[k + row], g[k + row + 1]], [g[k], g[k + row + 1], g[k + 1]]);
    }
  }
  const sides = (t: Vec3[]) => t.map((p, k) => [p, t[(k + 1) % 3]] as const);
  let worst: [depth: number, key: string] = [0, ''];
  for (const [key, points] of parts) {
    for (let k = 0; /lame/.test(key) && k < points.length; k += 3) {
      const plate = points.slice(k, k + 3) as Vec3[];
      for (const c of sheet) {
        if (
          [0, 1, 2].some(
            d =>
              Math.min(...plate.map(p => p[d])) > Math.max(...c.map(p => p[d])) ||
              Math.max(...plate.map(p => p[d])) < Math.min(...c.map(p => p[d])),
          )
        ) {
          continue;
        }
        const deep = Math.max(
          ...sides(c).map(([p, q]) => pierced(p, q, plate)),
          ...sides(plate).map(([p, q]) => pierced(p, q, c)),
        );
        if (deep > worst[0]) {
          worst = [deep, key];
        }
      }
    }
  }
  return worst;
};

/** How deep his hair goes through a piece round his neck or his cape, metres, and which: the edges of either through the other. */
const combed = (H: Hung, r: Runner, s: Solved, floor: number, parts: Map<string, number[][]>) => {
  const n = cellsAt(H, 3);
  const P = hang(H, s, flying(H, r), r.t, floor, n);
  const at = (j: number, i: number) => {
    const k = (j * (n[0] + 1) + i) * 3;
    return [P[k], P[k + 1], P[k + 2]];
  };
  const sheet: number[][] = [];
  for (let j = 0; j < n[1] / 3; j++) {
    for (let i = 0; i < n[0]; i++) {
      sheet.push(
        at(j, i),
        at(j + 1, i),
        at(j + 1, i + 1),
        at(j, i),
        at(j + 1, i + 1),
        at(j, i + 1),
      );
    }
  }
  const lies = [...parts].filter(([k]) => /scarf|cuirass/.test(k));
  const drawn: number[] = [];
  hair(drawn, 3, s);
  const locks = Array.from({ length: drawn.length / STRIDE }, (_, k) =>
    drawn.slice(k * STRIDE, k * STRIDE + 3),
  );
  const low = [0, 1, 2].map(d => Math.min(...locks.map(p => p[d])));
  const high = [0, 1, 2].map(d => Math.max(...locks.map(p => p[d])));
  const apart = (a: number[][], b: number[][]) =>
    [0, 1, 2].some(
      d =>
        Math.min(...a.map(p => p[d])) > Math.max(...b.map(p => p[d])) ||
        Math.max(...a.map(p => p[d])) < Math.min(...b.map(p => p[d])),
    );
  const sides = (t: Vec3[]) => t.map((p, k) => [p, t[(k + 1) % 3]] as const);
  let worst: [depth: number, key: string] = [0, ''];
  for (const [key, points] of [...lies, ['cape', sheet] as const]) {
    for (let k = 0; k < points.length; k += 3) {
      const t = points.slice(k, k + 3) as Vec3[];
      if (apart(t, [low, high])) {
        continue;
      }
      for (let h = 0; h < locks.length; h += 3) {
        const c = locks.slice(h, h + 3) as Vec3[];
        if (!apart(t, c)) {
          const deep = Math.max(
            ...sides(c).map(([p, q]) => pierced(p, q, t)),
            ...sides(t).map(([p, q]) => pierced(p, q, c)),
          );
          worst = deep > worst[0] ? [deep, key] : worst;
        }
      }
    }
  }
  return worst;
};

/** Low on a shaft, they go before the tabard as his legs never do. */
const HANDS = [J.HAND_L, J.HAND_R];
const MOVES = 'idle walk run sprint crouch crawl back strafe shoot runshoot'.split(' ');

describe.each(['guard', 'chief'] as const)('the cloths of the %s hang clear of his plates', key => {
  beforeAll(async () => {
    await load();
    await loadCavesKit();
    setGuards([1]);
    setChief(1, key === 'chief');
  }, 60000);
  afterAll(() => {
    setGuards();
    setChief(1, false);
  });
  const [cape, tabard] = CLOTHS[key];
  const measure = (
    r: Runner,
    s: Solved,
    floor: number,
    worst: Record<string, [number, string]>,
  ) => {
    const parts = solids(r, s);
    // What hangs beside or under it: the belt and its buckle lie over its top edge, his hands go before it.
    const legs = new Map([...parts].filter(([k]) => /fauld|tasset|knee|greave|heel|toe/.test(k)));
    legs.set(
      'legs',
      parts
        .get('body')!
        .filter(
          p =>
            p[1] < s.pos[0][1] - 0.05 &&
            HANDS.every(j => Math.hypot(...p.slice(0, 3).map((q, c) => q - s.pos[j][c])) > 0.25),
        ),
    );
    for (const [name, H, of] of [
      [
        'cape',
        cape,
        new Map([...parts].filter(([k]) => !OVER.test(k) && !(r.bearing && /halberd/.test(k)))),
      ],
      ['tabard', tabard, legs],
    ] as const) {
      const got = through(H, r, s, floor, of);
      worst[name] = !worst[name] || got[0] > worst[name][0] ? got : worst[name];
    }
    if (r.bearing) {
      for (const [name, H] of [
        ['cape and shaft', cape],
        ['tabard and shaft', tabard],
      ] as const) {
        const got = run(H, r, s, floor);
        worst[name] = !worst[name] || got[0] > worst[name][0] ? got : worst[name];
      }
    }
    const b = away(cape, s);
    // The back of each pauldron, which the cape must not come over: well behind its shoulder.
    const backs = new Map(
      [...parts]
        .filter(([k]) => /pauldron/.test(k))
        .map(([k, v]) => {
          const o = s.pos[/R /.test(k) ? J.ARM_R : J.ARM_L];
          return [k, v.filter(q => dot(sub(q as Vec3, o), b) > 0.09)];
        }),
    );
    for (const [name, got] of [
      ['tucked', through(cape, r, s, floor, backs, true)],
      ['lames', cuts(cape, r, s, floor, parts)],
    ] as const) {
      worst[name] = !worst[name] || got[0] > worst[name][0] ? got : worst[name];
    }
  };
  const judge = (worst: Record<string, [number, string]>, most = 0.015) => {
    if (process.env.CLEAR) {
      console.log(expect.getState().currentTestName, JSON.stringify(worst));
    }
    for (const [name, [deep, by]] of Object.entries(worst)) {
      // Under a pauldron's rim in a crouch, by its collar's lip: 16 mm.
      expect(deep, `${name}: ${by}`).toBeLessThan(name === 'tucked' ? Math.max(most, 0.02) : most);
    }
  };

  it.each(MOVES)(
    '%s',
    move => {
      const worst = {};
      replay({ role: 'marine', move, weapon: 'rifle' }, ({ i, p, r, s }) => {
        streamOf(r);
        if (i % 6 === 0) {
          measure(r, s, p.y, worst);
        }
      });
      // On all fours a knee comes up level with the belt, beside the tabard's top: no guard of the caves crawls.
      judge(worst, move === 'crawl' ? 0.11 : undefined);
    },
    60000,
  );

  // The specials are the chief's alone.
  it.each(Object.keys(GUARD_MOVES).filter(m => key === 'chief' || !m.startsWith('chief')))(
    'with his halberd: %s',
    move => {
      const worst: Record<string, [number, string]> = {};
      replay({ role: 'guard', move }, ({ i, p, r, s }) => {
        streamOf(r);
        if (i % (move === 'poleidle' ? 24 : 4) === 0) {
          setChief(1, key === 'chief');
          const now: Record<string, [number, string]> = {};
          measure(r, s, p.y, now);
          for (const [k, v] of Object.entries(now)) {
            worst[k] = !worst[k] || v[0] > worst[k][0] ? v : worst[k];
          }
        }
      });
      judge(worst);
    },
    60000,
  );

  it.runIf(key === 'chief').each(Object.keys(GUARD_MOVES))(
    'his hair clear of his scarf, his gorget and his cape: %s',
    move => {
      let worst: [number, string] = [0, ''];
      replay({ role: 'guard', move }, ({ i, p, r, s }) => {
        streamOf(r);
        if (i % (move === 'poleidle' ? 60 : 12) !== 0) {
          return;
        }
        setChief(1);
        const parts = solids(r, s);
        // As the blow has it, then looking round, up and down as far as a head goes (soldier/draw.ts WATCH).
        for (const [yaw, pitch] of [
          [0, 0],
          [1.4, 0],
          [-1.4, 0],
          [0, -0.5],
          [0, 0.5],
        ]) {
          const rot = [...s.rot];
          rot[J.HEAD] = mul(rot[J.HEAD], mul(axis([0, 1, 0], yaw), axis([1, 0, 0], pitch)));
          const got = combed(cape, r, { ...s, rot }, p.y, parts);
          worst = got[0] > worst[0] ? got : worst;
        }
      });
      if (process.env.CLEAR) {
        console.log(expect.getState().currentTestName, JSON.stringify({ hair: worst }));
      }
      expect(worst[0], worst[1]).toBeLessThan(0.006);
    },
    60000,
  );

  it('lying dead', () => {
    const book = new Map<number, Runner>();
    const worst = {};
    let p!: PlayerState;
    replay({ role: 'marine', move: 'idle', weapon: 'rifle', frames: 1 }, f => (p = f.p));
    const looks = new Map([[1, { role: 0, body: 0 }]]);
    for (let i = 0; i < 240; i++) {
      const down = i < 20 ? 0 : DOWN_TICKS - (i - 20);
      const now = { ...p, down: Math.max(down, i < 20 ? 0 : 1), hp: down ? 0 : 100 };
      animate(book, [now], 1 / 60, yard, undefined, [], undefined, looks);
      const r = book.get(1)!;
      const s = soldier([], r, [1, 1, 1], 1, false, true);
      if (i > 20 && i % 20 === 0) {
        // He sinks into the floor for his last half second (soldier/stance.ts), his cloth's floor with him.
        measure(r, s as Solved, p.y - 0.5 * Math.max(0, 1 - now.down / 30), worst);
      }
    }
    judge(worst);
  }, 60000);
});
