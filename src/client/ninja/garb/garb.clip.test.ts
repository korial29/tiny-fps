import { beforeAll, describe, expect, it } from 'vitest';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { posed, signed, spheresOf } from '../../pose/report/clearance';
import type { Patch } from '../../pose/report/clearance';
import { load, replay } from '../../pose/report/run';
import { LIMB } from '../../../shared/types';
import { JOINT as J, turn } from '../../rig';
import type { Quat } from '../../rig';
import { drape } from '../sash';
import { garb } from './garb';

/** His trousers, belt to knee, as the surface the cloth over them must stay out of. */
const legs = (build: number): Patch => {
  const s = garb(1, build);
  const tris: number[] = [];
  s.l!.forEach((l, i) => {
    const t = [0, 1, 2].map(e => s.t[i * 3 + e]);
    if (l >= LIMB.LEG_L && t.every(k => s.v[k * 6 + 1] > 0.5)) {
      tris.push(...t);
    }
  });
  const edges = new Map<string, number>();
  for (let t = 0; t < tris.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const key = [tris[t + k], tris[t + ((k + 1) % 3)]].sort((a, b) => a - b).join(' ');
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  const rimEdges = new Set([...edges].filter(([, n]) => n == 1).map(([k]) => k));
  const rimVerts = new Set([...rimEdges].flatMap(k => k.split(' ').map(Number)));
  return { verts: [], tris, rimVerts, rimEdges };
};

/** How far a corner of the hanging cloth may sink in, metres: under the thickness of the cloth. */
const SINK = 0.004;

// Not the slide: folded double, a corner of a side panel is caught between the thigh and the hip.
describe("the ninja's cloth over his trousers", () => {
  beforeAll(load);
  for (const build of [0, 1]) {
    for (const move of ['idle', 'run', 'sprint', 'crouch', 'climb']) {
      it(`stays out of them: ${move}, ${build ? 'her' : 'him'}`, () => {
        const s = garb(1, build);
        const B = legs(build);
        let least = Infinity;
        replay({ role: 'ninja', move, build, weapon: 'fists' }, ({ i, s: pose }) => {
          if (i % 6) {
            return;
          }
          const v: number[] = [];
          drape(v, pose, build, i / 60, 0, undefined, 1);
          const skin = posed(s, pose);
          const P = new Float64Array(skin.length + (v.length / STRIDE) * 6);
          P.set(skin);
          const spheres = spheresOf(P, B);
          const last: { t: number; rim?: boolean } = { t: 0 };
          const [hip, q] = [pose.pos[J.PELVIS], pose.rot[J.PELVIS]];
          const back: Quat = [-q[0], -q[1], -q[2], q[3]];
          for (let k = 0; k < v.length / STRIDE; k++) {
            const o = v.slice(k * STRIDE, k * STRIDE + 3).map((x, j) => x - hip[j]) as Vec3;
            // Under the belt and the top of the thighs' skin: what is over it is tucked in.
            if (turn(back, o)[1] > -0.06) {
              continue;
            }
            P.set(v.slice(k * STRIDE, k * STRIDE + 6), skin.length + k * 6);
            const d = signed(P, skin.length / 6 + k, B, spheres, last);
            // Off the end of the trousers (the waist, the knee) the nearest is their edge: not theirs to tell.
            if (!last.rim && d < least) {
              least = d;
            }
          }
        });
        expect(least).toBeGreaterThan(-SINK);
      });
    }
  }
});
