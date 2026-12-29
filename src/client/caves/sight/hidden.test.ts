// What the rock hides is never something he can see (sight/index.ts): from anywhere there is air, on the way or off it, up a
// shaft, in a jump or from a scene's camera, whatever point of the scenery has only air before it is in a run that is drawn.
import { beforeAll, describe, expect, it } from 'vitest';
import { CAVES_MAP } from '../../../shared/caves/data';
import { NX, NZ, carving, hash, spanAt } from '../../../shared/caves/layout';
import { loadCaves } from '../../../shared/caves/load';
import { CELL, ROCK } from '../../../shared/caves/map.data';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { mapOf } from '../../../shared/maps';
import { build } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { STRIDE } from '../../mesh';
import { GAP, cells, seen } from '../../render/cells';
import type { Cells, Sight } from '../../render/cells';
import type { DrawSteps } from '../../render/detail/steps';
import type { Drawer } from '../../render/detail/tiles';
import { viewProj } from '../../render';
import { decor, sceneryOf } from '../../render/scenery/decor';
import type { Decor } from '../../render/scene';

const EYES = 400;
let v: ArrayLike<number>;
let land: Cells;
let d: Decor;
let [fine, end] = [0, 0];
let look: Sight;
let draws: Int32Array;
let dressing: DrawSteps;
/** What the last pass drew: first vertices and counts. */
const runs: [number, number][] = [];
beforeAll(async () => {
  await loadCaves();
  const def = mapOf(CAVES_MAP);
  d = await decor(def);
  const s = sceneryOf(build(def), d);
  v = s.v;
  end = v.length / STRIDE - (s.layers ?? []).reduce((n, l) => n + l.n, 0);
  fine = end - s.dressed!;
  land = cells(v, fine, d.run);
  draws = new Int32Array(land.n * 2);
  look = d.sight!(v, [land]);
  dressing = d.dressing!.drawer(
    { TRIANGLES: 4, drawArrays: (_, a, k) => runs.push([a, k]) } as Drawer,
    fine,
  );
}, 60_000);

/** Whether only air is between two points, looked at every 15 cm but for the last 30, where the point's own rock starts. */
const clear = (a: Vec3, b: Vec3) => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (let s = 0; s < long - 0.3; s += 0.15) {
    const [x, y, z] = a.map((c, i) => c + ((b[i] - c) * s) / long);
    if (y < ROCK.y[1] && !spanAt(x, y, z)) {
      return false;
    }
  }
  return true;
};

/** Points of the air, all over the caves: some square's, at some height in it, low most often. */
const eyes = (n: number): Vec3[] => {
  const { air } = carving();
  const out: Vec3[] = [];
  for (let i = 0; out.length < n; i++) {
    const c = Math.floor(hash(i, 1) * NX * NZ);
    const spans = air[c];
    if (!spans.length) {
      continue;
    }
    const [lo, hi] = spans[Math.floor(hash(i, 2) * spans.length)];
    const high = Math.min(hi, 43) - lo;
    out.push([
      ROCK.x[0] + ((c % NX) + hash(i, 3)) * CELL,
      lo + Math.max(0.2, hash(i, 4) ** 2 * high - 0.2),
      ROCK.z[0] + (Math.floor(c / NX) + hash(i, 5)) * CELL,
    ]);
  }
  return out;
};

/** The points of the scenery `eye` has before it with only air between and which are not drawn, of `n` tried, looking near each. */
const missed = (eye: Vec3, n: number, seed: number) => {
  const out: string[] = [];
  let tried = 0;
  for (let i = 0; i < 40 * n && tried < n; i++) {
    const k = Math.floor(hash(i, seed, 8) * end);
    const p: Vec3 = [v[k * STRIDE], v[k * STRIDE + 1], v[k * STRIDE + 2]];
    const far = Math.hypot(...p.map((c, a) => c - eye[a]));
    if (far < 1 || !clear(eye, p)) {
      continue;
    }
    // Near means drawn within its reach alone.
    tried++;
    // Up to 0.5 rad off the middle of the view.
    const [dx, dy, dz] = p.map((c, a) => c - eye[a]);
    const yaw = Math.atan2(-dx, -dz) + hash(i, seed, 9) - 0.5;
    const pitch = Math.atan2(dy, Math.hypot(dx, dz)) + 0.5 * (hash(i, seed, 10) - 0.5);
    const m = viewProj(eye, yaw, pitch, 16 / 9);
    runs.length = 0;
    if (k < fine) {
      const j = seen(land, m, draws, GAP, undefined, 0, false, Infinity, look(m, eye));
      for (let r = 0; r < j; r++) {
        runs.push([draws[r * 2], draws[r * 2 + 1]]);
      }
    } else {
      dressing(m, eye, false, 1000);
    }
    if (!runs.some(([a, c]) => k >= a && k < a + c)) {
      out.push(
        `${p.map(c => c.toFixed(1))} from ${eye.map(c => c.toFixed(1))}, ${far.toFixed(0)} m`,
      );
    }
  }
  return { out, tried };
};

describe('what the rock hides', () => {
  it('is nothing seen from any place with air', () => {
    let tried = 0;
    const late = eyes(EYES).flatMap((eye, i) => {
      const r = missed(eye, 30, i);
      tried += r.tried;
      return r.out;
    });
    expect(tried).toBeGreaterThan(EYES * 10);
    expect(late).toEqual([]);
  }, 120_000);

  it('is nothing seen from the scenes’ cameras', () => {
    const at: Vec3[] = [
      [8.7, 17.1, -47.5],
      [8.4, 4.7, 25.4],
      ...CAVES_PLACES.scenes.flatMap(s => s.path as Vec3[]),
      ...CAVES_PLACES.finds.map(({ at: [x, y, z] }): Vec3 => [x, y + 1.6, z]),
    ];
    expect(at.flatMap((eye, i) => missed(eye, 60, 1000 + i).out)).toEqual([]);
  }, 60_000);
});
