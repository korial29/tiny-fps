// @ts-expect-error: a script without types.
import { SRC, readGraph } from '../../../scripts/graph.mjs';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PlayerState } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { cavesKit, loadCavesKit } from '../caves/kit';
import { STRIDE, cross, unit } from '../mesh';
import { load, replay } from '../pose/report/run';
import { filled, mesh } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { palette } from '../skin/head';
import { body, skin } from '../skin/pose';
import { scratch } from '../verts';
import { away, cellsAt, hang, streamOf } from './cloth';
import { CAPE, TABARD } from './data';
import type { Hung } from './data';
import { LODS, counted } from './draw';
import { setGuards } from './state';

const up: PlayerState = {
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 30 },
};
/** Runner 1 in `look`, drawn close. */
const drawn = (look: { role: number; body?: number }, lod = 3) => {
  const book = new Map<number, Runner>();
  const build = look.body ?? 0;
  animate(
    book,
    [up],
    1 / 60,
    undefined,
    undefined,
    [],
    new Map([[1, build]]),
    new Map([[1, look]]),
  );
  const out: number[] = [];
  soldier(out, book.get(1)!, [1, 1, 1], lod, false, true);
  return out;
};
const MARINE = { role: ROLE.MARINE };

afterEach(() => setGuards());

describe('the outfit of the Dictator’s guards', () => {
  let bare: number[];
  beforeAll(async () => {
    // Before its chunk is in: the marine as every other map draws him.
    expect(cavesKit.guard).toBeUndefined();
    bare = drawn(MARINE);
    setGuards([1]);
    expect(drawn(MARINE)).toEqual(bare);
    await load();
    await loadCavesKit();
  }, 60000);

  it('changes nothing of a marine who is not told a guard, nor of another class or a woman', () => {
    setGuards([2]);
    expect(drawn(MARINE)).toEqual(bare);
    for (const look of [{ role: ROLE.NINJA }, { role: ROLE.HUNTER }, { role: 0, body: 1 }]) {
      setGuards();
      const own = drawn(look);
      setGuards([1]);
      expect(drawn(look)).toEqual(own);
    }
  }, 60000);

  it('stays in its budget at every level', () => {
    const plain = Object.fromEntries(LODS.map(lod => [lod, drawn(MARINE, lod).length]));
    const n = LODS.map(lod => counted(lod).reduce((sum, [, k]) => sum + k, 0));
    setGuards([1]);
    // Drawn, not less what it takes the place of.
    const more = LODS.map(lod => (drawn(MARINE, lod).length - plain[lod]) / STRIDE);
    expect(n[2]).toBeLessThan(13000);
    expect(more[2]).toBeLessThan(6500);
    expect(n[1]).toBeLessThan(n[2] * 0.7);
    expect(n[0]).toBeLessThan(n[2] * 0.4);
    for (const lod of LODS) {
      setGuards([1]);
      expect(drawn(MARINE, lod).every(Number.isFinite)).toBe(true);
    }
  });

  it('is in the store before a frame shows it', () => {
    cavesKit.guard!.steps(false, true).forEach(step => {
      while (step()) {}
    });
    const had = filled;
    for (const lod of LODS) {
      for (const [key] of counted(lod).slice(0, -2)) {
        mesh(`guard ${key} ${lod}`, () => expect.unreachable(key));
      }
    }
    expect(filled).toBe(had);
  }, 60000);

  // The cape behind him and the tabard ahead lie outside his legs, as they are drawn, by 2 cm at most.
  it.each([
    'idle',
    'walk',
    'run',
    'sprint',
    'crouch',
    'crawl',
    'back',
    'strafe',
    'shoot',
    'runshoot',
  ])(
    'hangs clear of the legs: %s',
    move => {
      const sk = body(0, 0);
      const colors = palette([1, 1, 1], undefined, undefined, true);
      const worst = { cape: 0, tabard: 0 };
      replay({ role: 'marine', move, weapon: 'rifle' }, ({ i, p, r, s }) => {
        const stream = streamOf(r);
        if (i % 3) {
          return;
        }
        const legs: number[][] = [];
        scratch(v => {
          skin(v, sk, s, colors);
          for (let k = 0; k < v.length; k += STRIDE) {
            // Under the hips' joints: the legs and the seat.
            if (v.a[k + 1] < s.pos[0][1] - 0.05) {
              legs.push([v.a[k], v.a[k + 1], v.a[k + 2]]);
            }
          }
        });
        const through = (H: Hung) => {
          const n = cellsAt(H, 3);
          const P = Float64Array.from(hang(H, s, stream, r.t, p.y, n));
          const b = away(H, s);
          const x = unit(cross([0, 1, 0], b));
          const y = cross(b, x);
          const flat = (q: ArrayLike<number>, o = 0) =>
            [x, y, b].map(a => q[o] * a[0] + q[o + 1] * a[1] + q[o + 2] * a[2]);
          const g = Array.from({ length: P.length / 3 }, (_, k) => flat(P, k * 3));
          let most = 0;
          for (const leg of legs) {
            const [u, w, d] = flat(leg);
            for (let j = 0; j < n[1]; j++) {
              for (let c = 0; c < n[0]; c++) {
                const k = j * (n[0] + 1) + c;
                for (const [A, B, C] of [
                  [g[k], g[k + 1], g[k + n[0] + 2]],
                  [g[k], g[k + n[0] + 1], g[k + n[0] + 2]],
                ]) {
                  const e = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
                  if (Math.abs(e) < 1e-7) {
                    continue;
                  }
                  const l = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (w - A[1])) / e;
                  const m = ((B[0] - A[0]) * (w - A[1]) - (u - A[0]) * (B[1] - A[1])) / e;
                  if (l >= 0 && m >= 0 && l + m <= 1) {
                    most = Math.max(most, d - (A[2] + l * (B[2] - A[2]) + m * (C[2] - A[2])));
                  }
                }
              }
            }
          }
          return most;
        };
        worst.cape = Math.max(worst.cape, through(CAPE));
        worst.tabard = Math.max(worst.tabard, through(TABARD));
      });
      expect(worst.cape, 'cape').toBeLessThan(0.02);
      expect(worst.tabard, 'tabard').toBeLessThan(0.02);
    },
    60000,
  );

  it('is out of the entries, but for who wears it', () => {
    const { graph } = readGraph() as { graph: Map<string, Iterable<string>> };
    const seen = new Set(['client/index.ts', 'local/index.ts'].map(e => `${SRC}/${e}`));
    for (const file of seen) {
      for (const dep of graph.get(file)!) {
        seen.add(dep);
      }
    }
    expect(seen.size).toBeGreaterThan(100);
    // Its flag alone may be: who sets it is.
    const own = [...seen].filter(f => f.includes('/client/guards/') && !f.endsWith('/state.ts'));
    expect(own).toEqual([]);
  });
});
