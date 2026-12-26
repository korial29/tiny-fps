// Kazehime's updrafts (docs/KAZEHIME.md): a column of wind that says "ride me", as wide and as high as the rule's
// (shared/boss/kaze/wind.ts): its foot fills as it is told, ribbons climb it and chevrons rise in it while it lifts,
// and it leaves from the floor up.
import { DRAFT } from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { POINT, band, circle } from '../storm/write';
import { COLUMNS, JADE_DIM, SIDES, STEP } from './data';
import type { Motes } from './data';
import { FLAT, GROUND } from './place';
import type { Track } from './track';

const ROUND = circle(SIDES);
const { coils, n: PARTS, ups } = COLUMNS;
const MOST = 2 * SIDES * 6 * POINT + (coils * PARTS * 2 + ups * 4) * RIBBON;
const rgb = [0, 0, 0];

export const createDrafts = (motes: Motes) => {
  let last = 0;
  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const beat = Math.floor(now / COLUMNS.leaf);
    const due = beat !== last;
    last = beat;
    for (const c of T.columns) {
      if (!c.on) {
        continue;
      }
      const t = (now - c.at) * TICK_HZ;
      const told = Math.min(1, Math.max(0, t / DRAFT.wind));
      const dies = Math.max(0, (t - DRAFT.wind - DRAFT.up) / DRAFT.fade);
      if (dies >= 1) {
        continue;
      }
      const high = DRAFT.top + COLUMNS.over;
      // Up from the floor as it is told, off the floor as it dies.
      const [low, top] = [high * dies, high * (told < 1 ? told * told * 0.75 : 1)];
      // Who rides it sees out.
      const slim = Math.min(1, 0.25 + Math.hypot(eye[0] - c.x, eye[2] - c.z) / 6);
      const a = room(out, MOST);
      let w = out.length;
      if (!dies) {
        const { x, z } = c;
        const r = DRAFT.r;
        w = band(a, w, ROUND, x, FLAT + 2 * STEP, z, r - COLUMNS.rim, r, COLUMNS.rgb, COLUMNS.rgb);
        // It fills: full, it lifts.
        const q = told < 1 ? told * (r - COLUMNS.rim) : 0.35 + 0.12 * Math.sin(now * 6);
        w = band(a, w, ROUND, x, FLAT + STEP, z, told < 1 ? 0 : q - 0.12, q, JADE_DIM, COLUMNS.rgb);
      }
      for (let i = 0; i < coils; i++) {
        const wide = DRAFT.r * (i % 2 ? 0.72 : 0.98);
        const from = (i * 2 * Math.PI) / coils + now * (i % 2 ? 5.4 : 4.2);
        for (let j = 0; j < PARTS; j++) {
          // Its pieces climb, and each coil has a gap that climbs with them.
          const gap = (((j / PARTS - now * COLUMNS.pace + i * 0.37) % 1) + 1) % 1;
          if (gap < 0.22) {
            continue;
          }
          const [u, v] = [j / PARTS, (j + 1) / PARTS];
          const [y0, y1] = [low + (top - low) * u, low + (top - low) * v];
          const [p, q] = [from - u * COLUMNS.turns * 6.28, from - v * COLUMNS.turns * 6.28];
          const [k0, k1] = [1 - 0.12 * u, 1 - 0.12 * v];
          const half = COLUMNS.half * slim * Math.sin(((gap - 0.22) / 0.78) * Math.PI) ** 0.5;
          for (let m = 0; m < 3; m++) {
            rgb[m] = COLUMNS.low[m] + (COLUMNS.rgb[m] - COLUMNS.low[m]) * gap;
          }
          w = ribbon(
            ...([
              a,
              w,
              c.x + Math.cos(p) * wide * k0,
              GROUND + y0,
              c.z + Math.sin(p) * wide * k0,
            ] as const),
            ...([
              c.x + Math.cos(q) * wide * k1,
              GROUND + y1,
              c.z + Math.sin(q) * wide * k1,
            ] as const),
            ...([half, half, rgb, rgb, eye] as const),
          );
        }
      }
      if (told >= 1 && !dies) {
        // Up: chevrons turned to the eye, one over another.
        const d = Math.hypot(eye[0] - c.x, eye[2] - c.z) || 1;
        const [sx, sz] = [(eye[2] - c.z) / d, -(eye[0] - c.x) / d];
        for (let i = 0; i < ups; i++) {
          const u = (i / ups + (now * COLUMNS.rise) / high) % 1;
          const y = GROUND + 0.3 + u * (high - 0.6);
          const k = Math.min(1, 5 * u, 4 * (1 - u)) * Math.min(1, d / 2.5);
          const [e, drop] = [COLUMNS.wide * k, 0.34 * k];
          for (let s = -1; s <= 1; s += 2) {
            const [ex, ez] = [c.x + sx * e * s, c.z + sz * e * s];
            const t2 = COLUMNS.thick * k * slim;
            w = ribbon(
              a,
              w,
              c.x,
              y + drop,
              c.z,
              ex,
              y,
              ez,
              t2,
              t2 * 0.6,
              COLUMNS.pale,
              COLUMNS.rgb,
              eye,
              0.3,
            );
          }
        }
      }
      out.length = w;
      if (due && told > 0.3 && dies < 0.6) {
        const b = 6.28 * hash(beat, c.x, 74);
        const r = DRAFT.r * Math.sqrt(hash(beat, c.z, 75));
        const y = dies ? GROUND + 1 + 4 * hash(beat, 2, 76) : GROUND + 0.1;
        const up = dies ? -0.5 : 5.5;
        const [u, v] = [-Math.sin(b) * 1.6, Math.cos(b) * 1.6];
        motes.add(
          beat % 3 ? 'leaf' : 'soul',
          c.x + Math.cos(b) * r,
          y,
          c.z + Math.sin(b) * r,
          u,
          up,
          v,
          GROUND,
          now,
        );
      }
    }
  };
};
