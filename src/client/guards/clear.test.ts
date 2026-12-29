// The guards' and their chief's cape and tabard against his body and every plate, as they are drawn: neither goes
// through them, standing, on the move or lying dead.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { cavesKit, loadCavesKit } from '../caves/kit';
import { STRIDE, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { GUARD_MOVES } from '../pose/report/guard';
import { load, replay } from '../pose/report/run';
import { yard } from '../pose/report/yard';
import { JOINT as J } from '../rig';
import { palette } from '../skin/head';
import { body, skin } from '../skin/pose';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Dress, Runner } from '../soldier/types';
import { scratch } from '../verts';
import { away, cellsAt, hang, streamOf } from './cloth';
import { CLOTHS } from './data/cloth';
import type { Hung } from './data/cloth';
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
  cavesKit.guard!.draw({ out: [], r, s, lod: 1, k: 0, rigid } as unknown as Dress, 0);
  scratch(v => {
    skin(v, body(0, 0), s, palette([1, 1, 1], undefined, undefined, true));
    put('body', v.a, v.length);
  });
  return all;
};

/** How far a vertex of `parts` comes through the cloth `H`, metres, and whose. */
const through = (H: Hung, r: Runner, s: Solved, floor: number, parts: Map<string, number[][]>) => {
  const n = cellsAt(H, 3);
  const P = Float64Array.from(hang(H, s, streamOf(r), r.t, floor, n));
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
            const deep = d - (A[2] + l * (B[2] - A[2]) + m * (C[2] - A[2]));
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
      ['cape', cape, parts],
      ['tabard', tabard, legs],
    ] as const) {
      const got = through(H, r, s, floor, of);
      worst[name] = !worst[name] || got[0] > worst[name][0] ? got : worst[name];
    }
  };
  const judge = (worst: Record<string, [number, string]>, most = 0.015) => {
    if (process.env.CLEAR) {
      console.log(expect.getState().currentTestName, JSON.stringify(worst));
    }
    for (const [name, [deep, by]] of Object.entries(worst)) {
      expect(deep, `${name}: ${by}`).toBeLessThan(most);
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

  it.each(Object.keys(GUARD_MOVES))(
    'with his halberd: %s',
    move => {
      const worst = {};
      replay({ role: 'guard', move }, ({ i, p, r, s }) => {
        streamOf(r);
        if (i % (move === 'poleidle' ? 24 : 4) === 0) {
          setChief(1, key === 'chief');
          measure(r, s, p.y, worst);
        }
      });
      judge(worst);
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
