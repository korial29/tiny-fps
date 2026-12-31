// What is drawn of the caves and of their shadow map, by the fixed cameras of `npm run shots -- --target caves`.
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error a script of the harness, with no types
import target from '../../../../scripts/shots/cameras/caves.mjs';
import { CAVES_MAP } from '../../../shared/caves/data';
import { CAVES } from '../../../shared/caves/level';
import { carving } from '../../../shared/caves/layout';
import { loadCaves } from '../../../shared/caves/load';
import { mapOf } from '../../../shared/maps';
import { build } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { STRIDE, unit } from '../../mesh';
import { viewProj } from '../../render';
import { sunAt, sunProj } from '../../render/camera';
import { GAP, cells, seen } from '../../render/cells';
import type { Cells } from '../../render/cells';
import type { Drawer } from '../../render/detail/tiles';
import type { Decor } from '../../render/scene';
import { decor, sceneryOf } from '../../render/scenery/decor';
import { PLACES } from './sun';

let d: Decor;
let land: Cells;
let v: ArrayLike<number>;
beforeAll(async () => {
  await loadCaves();
  carving();
  const def = mapOf(CAVES_MAP);
  d = await decor(def);
  const s = sceneryOf(build(def), d);
  v = s.v;
  const last = v.length / STRIDE - (s.layers ?? []).reduce((n, l) => n + l.n, 0);
  land = cells(v, last - s.dressed!, d.run);
}, 60_000);

const views = Object.entries(target.cams as Record<string, { eye: Vec3; at: Vec3 }>)
  // From over the rock everything is drawn.
  .filter(([, { eye }]) => eye[1] < 43)
  .map(([name, { eye, at }]) => {
    const [x, y, z] = at.map((c, i) => c - eye[i]);
    const yaw = Math.atan2(-x, -z);
    return { name, eye, yaw, m: viewProj(eye, yaw, Math.atan2(y, Math.hypot(x, z)), 16 / 9) };
  });
const draws = new Int32Array(4000);
const sum = (n: number) => {
  let all = 0;
  for (let i = 0; i < n; i++) {
    all += draws[i * 2 + 1];
  }
  return all;
};

describe('the caves in view', () => {
  it('are under 875 000 vertices from anywhere, and under 415 000 in the tunnels', () => {
    const look = d.sight!(v, [land]);
    let dressed = 0;
    const gl = { TRIANGLES: 4, drawArrays: (_: number, __: number, n: number) => (dressed += n) };
    const dressing = d.dressing!.drawer(gl as unknown as Drawer, 0);
    const got = views.map(({ name, eye, m }) => {
      dressed = 0;
      dressing(m, eye);
      const rock = sum(seen(land, m, draws, GAP, undefined, 0, false, Infinity, look(m, eye)));
      return { name, n: rock + dressed };
    });
    // 800 000 until the clearing's rocks were made tall (the user, 2026-12-31): 873 000 from `evac-back`, 789 000 before.
    expect(got.filter(g => g.n > 875_000)).toEqual([]);
    // What grows is thrown by the skin's own count: a change of the rock anywhere throws it again, 397 000 -> 409 000 here with
    // the gorge (2026-12-29), which none of it is of.
    expect(got.filter(g => g.name.startsWith('tun-') && g.n > 415_000)).toEqual([]);
  });

  it('cast no shadow where no place in the sun shows, and half the rock over them at most', () => {
    const casts = d.sunlit!.casts(land);
    const sun = unit([...CAVES.sun.dir] as Vec3);
    const got = Object.fromEntries(
      views.map(({ name, eye, yaw, m }) => [
        name,
        d.sunlit!.seen(m, eye) ? sum(seen(casts, sunProj(sun, sunAt(eye, yaw)), draws)) : 0,
      ]),
    );
    // 303 000 with the clearing's tall rocks (2026-12-31), 279 000 before.
    // Under the open sky the map has the gorge's cliffs too, on both sides of him; in the caves it is as it was (2026-12-29).
    expect(Math.max(...Object.values(got))).toBeLessThan(310_000);
    for (const [name, n] of Object.entries(got)) {
      if (!/^(day|evac|land|gorge|stage|way-shaft|way-ledge|ascent|shaft-up)/.test(name)) {
        // 180 000 before those rocks, 181 000 from `lawn-last`.
        expect(n, name).toBeLessThan(182_000);
      }
    }
    for (const name of ['pit', 'river', 'nest', 'fifth', 'sixth', 'webs']) {
      expect(got[name]).toBe(0);
    }
    for (const name of ['ascent', 'ledge', 'shaft-up', 'day', 'day-back', 'evac-bay']) {
      expect(got[name]).toBeGreaterThan(100_000);
    }
  });

  it('leave out no rock that stands between the sun and a place in it', () => {
    const casts = d.sunlit!.casts(land);
    const kept = new Set(casts.first);
    const { dir } = CAVES.sun;
    const bad: number[] = [];
    for (let r = 0; r < land.n; r++) {
      for (let k = 0; !kept.has(land.first[r]) && k < land.count[r]; k += 7) {
        const o = (land.first[r] + k) * STRIDE;
        for (let t = 0; t < 45; t += 0.5) {
          const p = [0, 1, 2].map(i => v[o + i] - t * dir[i]);
          if (PLACES.some(b => p.every((c, i) => c > b[i] && c < b[i + 3]))) {
            bad.push(r);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
