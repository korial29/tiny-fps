// Kazehime's dive (docs/KAZEHIME.md): her lane on the floor from the tell on, as wide and as long as it hurts, what is
// left of it before her as she comes, and the wind torn behind her.
import { ACT } from '../../../shared/boss/data';
import { DIVE } from '../../../shared/boss/kaze/data';
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { chevron, strip } from '../storm/shapes';
import { POINT } from '../storm/write';
import { ICE, LANE, ROSE, ROSE_DIM, STEP, WHITE } from './data';
import type { Motes } from './data';
import { FLAT, GROUND, QUAD, bar } from './place';
import type { Track } from './track';

const { trail } = LANE;
const MOST = 3 * QUAD + LANE.most * 12 * POINT;

export const createDive = (motes: Motes) => {
  /** Where she was, a place each `every` seconds as she dives: when, x, y, z. */
  const past = new Float64Array(trail.n * 4).fill(-Infinity);
  let [n, beat, act] = [0, 0, -1];

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const was = act;
    act = T.act;
    const lane = T.lane;
    if (lane && (act === ACT.DIVE_WIND || act === ACT.DIVE)) {
      const [fx, fz] = [-Math.sin(lane.yaw), -Math.cos(lane.yaw)];
      const dives = act === ACT.DIVE;
      const at = (d: number, s: number) =>
        [lane.x + fx * d - fz * s, lane.z + fz * d + fx * s] as const;
      const gone = dives ? Math.max(0, (T.x - lane.x) * fx + (T.z - lane.z) * fz) : 0;
      const to = lane.run * (dives ? 1 : Math.min(1, (now - T.since) / LANE.runs));
      const y = FLAT + 7 * STEP;
      if (to - gone > 0.3) {
        const a = room(out, MOST);
        let w = out.length;
        const [p, q] = [at(gone, 0), at(to, 0)];
        w = bar(a, w, p[0], p[1], q[0], q[1], y, DIVE.r, LANE.base);
        for (let s = -1; s <= 1; s += 2) {
          const [u, v] = [at(gone, s * (DIVE.r - LANE.rail)), at(to, s * (DIVE.r - LANE.rail))];
          w = strip(a, w, u[0], y + STEP, u[1], v[0], v[1], LANE.rail, ROSE, eye);
        }
        const rgb = dives ? ROSE_DIM : ROSE;
        for (let i = 0; i < LANE.most; i++) {
          const d = ((now * LANE.pace) % LANE.gap) + i * LANE.gap;
          if (d > gone + 0.6 && d < to - 0.4) {
            const [x, z] = at(d, 0);
            const [c, e] = [LANE.thick * 1.6, LANE.chevron];
            w = chevron(a, w, x, y + STEP, z, fx * c, fz * c, -fz * e, fx * e, rgb);
          }
        }
        out.length = w;
      }
    }
    if (act === ACT.DIVE) {
      const now2 = Math.floor(now / trail.every);
      if (now2 !== beat) {
        beat = now2;
        const o = (n++ % trail.n) * 4;
        [past[o], past[o + 1], past[o + 2], past[o + 3]] = [now, T.x, T.y, T.z];
        if (was !== ACT.DIVE) {
          motes.burst('air', 12, T.x, T.y + 1.4, T.z, 4, 2.5, GROUND, now);
          motes.burst('paper', 8, T.x, T.y + 1.6, T.z, 3.5, 3, GROUND, now);
        }
        const b = 6.28 * hash(n, 1, 77);
        const kind = n % 3 ? 'air' : 'leaf';
        motes.add(
          kind,
          T.x,
          T.y + 0.3 + 1.6 * hash(n, 2, 77),
          T.z,
          Math.cos(b) * 1.6,
          1.2,
          Math.sin(b) * 1.6,
          GROUND,
          now,
        );
        if (T.y < GROUND + 1.6) {
          motes.add(
            'air',
            T.x,
            GROUND + 0.1,
            T.z,
            Math.cos(b) * 3,
            1.6,
            Math.sin(b) * 3,
            GROUND,
            now,
          );
        }
      }
    }
    // Her wake: five streaks through the places she was at.
    const a = room(out, trail.n * 10 * RIBBON);
    let w = out.length;
    for (let i = Math.max(1, n - trail.n + 1); i < n; i++) {
      const [o, q] = [(i % trail.n) * 4, ((i - 1) % trail.n) * 4];
      const [k, m] = [1 - (now - past[o]) / trail.life, 1 - (now - past[q]) / trail.life];
      if (!(k > 0) || past[o] - past[q] > 0.2) {
        continue;
      }
      for (let j = 0; j < 5; j++) {
        const b = j * 1.26 + 0.5;
        const [s, up] = [0.62 * Math.cos(b), 1.45 + 0.85 * Math.sin(b)];
        const dx = past[o + 1] - past[q + 1];
        const dz = past[o + 3] - past[q + 3];
        const d = Math.hypot(dx, dz) || 1;
        const [sx, sz] = [(-dz / d) * s, (dx / d) * s];
        const [h0, h1] = [trail.half * Math.max(0, m), trail.half * k];
        const [y0, y1] = [past[q + 2] + up, past[o + 2] + up];
        w = ribbon(
          ...([a, w, past[q + 1] + sx, y0, past[q + 3] + sz] as const),
          ...([past[o + 1] + sx, y1, past[o + 3] + sz] as const),
          ...([
            h0 * (j ? 0.5 : 1),
            h1 * (j ? 0.5 : 1),
            j % 2 ? WHITE : ICE,
            j % 2 ? WHITE : ICE,
            eye,
          ] as const),
        );
      }
    }
    out.length = w;
  };
};
