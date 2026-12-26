// What is seen of Kazehime's own states (docs/KAZEHIME.md): leaves that come round her as she takes shape, her fall, the
// rings that call to strike her when a blade reaches her, a hit on her, the light out of her cracks as she turns into the
// EYE, her end. Her body is kaze/'s.
import { SHOCK_R } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { halo, star } from '../storm/shapes';
import { drawWave } from '../storm/wave';
import { circle } from '../storm/write';
import {
  ENDS,
  ENDS_R,
  FALLS,
  FALLS_R,
  GOLD,
  HERSELF,
  ICE,
  SIDES,
  STRIKE,
  TURNS,
  WHITE,
} from './data';
import type { Motes } from './data';
import { GROUND, herPoint } from './place';
import type { Track } from './track';

const ROUND = circle(SIDES);
const { rays, struck, death, gather } = HERSELF;
/** The acts a blade may strike her in on the floor or near it. */
const OPEN: ReadonlySet<number> = new Set([ACT.FALLEN, ACT.SPENT, ACT.KNEEL]);

export const createHer = (motes: Motes) => {
  let [act, hit, beat, n] = [-1, 0, 0, 0];
  let [landed, turned, ended] = [-Infinity, -Infinity, Infinity];
  /** Whether she was off the floor when last seen. */
  let up = false;
  /** The place of her last shock. */
  const at = { x: 0, z: 0 };
  const chance: Vec3 = [0, 0, 0];

  /** Rays out of her at `p`, `k` of their length. */
  const shine = (out: Out, p: Vec3, k: number, eye: Vec3, now: number) => {
    const a = room(out, rays.n * RIBBON);
    let w = out.length;
    for (let i = 0; i < rays.n; i++) {
      const b = (i * 6.28) / rays.n + 0.5 * Math.sin(now * 0.9 + i);
      const lift = 1.1 * (hash(i, 1, 79) - 0.35);
      const long =
        rays.long * k * (0.55 + 0.45 * hash(i, 2, 79)) * (0.9 + 0.1 * Math.sin(now * 17 + i * 3));
      const d = Math.hypot(1, lift);
      const [ux, uy, uz] = [Math.cos(b) / d, lift / d, Math.sin(b) / d];
      const [x, y, z] = [p[0] + ux * 0.25, p[1] + uy * 0.25, p[2] + uz * 0.25];
      w = ribbon(
        ...([a, w, x, y, z, x + ux * long, y + uy * long, z + uz * long] as const),
        ...([rays.half * k, 0, rays.rgb, rays.tip, eye] as const),
      );
    }
    out.length = w;
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const was = act;
    act = T.act;
    const now2 = Math.floor(now / gather.every);
    const due = now2 !== beat;
    beat = now2;
    const high = T.y > GROUND + 0.25;
    const floored = act === ACT.FALLEN || act === ACT.KNEEL || act === ACT.BROKEN;
    if (act !== was && was >= 0 && floored) {
      // Struck out of the air: what bore her bursts.
      const p = herPoint('chest', T.x, T.y, T.z, 2);
      motes.burst('paper', 18, p[0], p[1], p[2], 4.5, 3.5, GROUND, now);
      motes.burst('spark', 16, p[0], p[1], p[2], 6, 4, GROUND, now);
      motes.burst('air', 12, p[0], p[1], p[2], 4, 2, GROUND, now);
    }
    if (floored && up && !high) {
      [landed, at.x, at.z] = [now, T.x, T.z];
      motes.burst('air', 22, T.x, GROUND + 0.15, T.z, 6, 2.4, GROUND, now);
      motes.burst('leaf', 12, T.x, GROUND + 0.2, T.z, 4, 4.5, GROUND, now);
    }
    up = high;
    drawWave(out, at.x, GROUND, at.z, now - landed, FALLS, FALLS_R);

    if (act === ACT.SUMMON && due) {
      // From all round, in to her and up.
      const b = now * 3 + n * 2.1;
      const r = gather.r * (0.5 + 0.5 * hash(n++, 1, 80));
      const [c, s] = [Math.cos(b), Math.sin(b)];
      const y = GROUND + 0.4 + 2.5 * hash(n, 2, 80);
      motes.add(
        n % 3 ? 'soul' : 'paper',
        T.x + c * r,
        y,
        T.z + s * r,
        -c * r * 0.9 - s * 4,
        2.6,
        -s * r * 0.9 + c * 4,
        GROUND,
        now,
      );
    }
    if (T.hit.n !== hit) {
      hit = T.hit.n;
      const p = herPoint('chest', T.x, T.y, T.z, 2);
      const d = Math.hypot(eye[0] - p[0], eye[2] - p[2]) || 1;
      const j = (k: number) => 0.7 * (hash(hit, k, 83) - 0.5);
      chance[0] = p[0] + ((eye[0] - p[0]) / d) * 0.3 + j(1);
      chance[1] = p[1] + 1.2 * j(2) - 0.2;
      chance[2] = p[2] + ((eye[2] - p[2]) / d) * 0.3 + j(3);
      motes.burst('spark', 7, chance[0], chance[1], chance[2], 3.6, 3, GROUND, now);
      motes.burst('paper', struck.leaves, chance[0], chance[1], chance[2], 2.2, 2, GROUND, now);
    }
    const age = now - T.hit.at;
    if (age >= 0 && age < struck.life) {
      const r = struck.r * (1 - (0.6 * age) / struck.life);
      star(
        out,
        chance[0],
        chance[1],
        chance[2],
        r,
        r * 0.3,
        struck.points,
        struck.rgb,
        struck.rim,
        hit * 1.3,
        eye,
        0.3,
      );
    }

    if (T.died < Infinity) {
      const t = now - T.died;
      const p = herPoint('chest', T.x, T.y, T.z, 1);
      if (t < death.rays) {
        shine(out, p, 0.25 + (1.2 * t) / death.rays, eye, now);
      } else if (ended !== T.died) {
        ended = T.died;
        motes.burst('soul', 60, p[0], p[1], p[2], 6, 5, GROUND, now);
        motes.burst('paper', 26, p[0], p[1], p[2], 6, 6, GROUND, now);
        motes.burst('spark', 34, p[0], p[1], p[2], 10, 8, GROUND, now);
      }
      const gone = t - death.rays;
      drawWave(out, T.x, GROUND, T.z, gone, ENDS, ENDS_R);
      if (gone >= 0 && gone < death.flash) {
        // Small for who struck her down, a step away.
        const close = Math.min(
          1,
          Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) / death.near,
        );
        const r = death.r * close * (1 - gone / death.flash) ** 0.6;
        star(out, p[0], p[1], p[2], r, r * 0.4, 12, WHITE, ICE, gone * 4, eye, 1.2);
      }
      if (due && gone > 0 && gone < death.rises && n++ % 2) {
        const b = 6.28 * hash(n, 1, 85);
        const r = 1.3 * hash(n, 2, 85);
        motes.add(
          'soul',
          T.x + Math.cos(b) * r,
          GROUND + 0.2,
          T.z + Math.sin(b) * r,
          Math.sin(b),
          1.4,
          -Math.cos(b),
          GROUND,
          now,
        );
      }
      return;
    }
    ended = Infinity;
    if (act === ACT.RISE) {
      if (was !== ACT.RISE) {
        [turned, at.x, at.z] = [now, T.x, T.z];
      }
      // Light in her cracks: first from her eyes, then all of her.
      const t = now - turned;
      const p = herPoint('chest', T.x, T.y, T.z, 2);
      const k = Math.min(1, t / 0.7) * (T.phase === PHASE.EYE ? 1 : 0.5);
      shine(out, p, k * (0.85 + 0.15 * Math.sin(now * 23)), eye, now);
      const e = herPoint('eyes', T.x, T.y, T.z, 2.6);
      const r = rays.eyes * k;
      star(out, e[0], e[1], e[2], r, r * 0.18, 4, WHITE, ICE, 0, eye, 0.35);
      if (due) {
        const b = 6.28 * hash(n++, 1, 86);
        const kind = n % 2 ? 'spark' : 'paper';
        motes.add(kind, p[0], p[1], p[2], Math.cos(b) * 4, 3, Math.sin(b) * 4, GROUND, now);
      }
    }
    // The shock that throws who is near.
    drawWave(out, at.x, GROUND, at.z, now - turned, TURNS, SHOCK_R);

    if (OPEN.has(act) && !high) {
      const p = herPoint('chest', T.x, T.y, T.z, 1);
      const close = Math.min(1, Math.hypot(p[0] - eye[0], p[2] - eye[2]) / STRIKE.near);
      for (let i = 0; i < 2; i++) {
        const u = (now / STRIKE.every + i / 2) % 1;
        const r = (STRIKE.r[0] + (STRIKE.r[1] - STRIKE.r[0]) * u) * close;
        halo(out, p[0], p[1], p[2], r, STRIKE.half * (0.3 + 0.7 * u), ROUND, GOLD, eye, STRIKE.off);
      }
    }
  };
};
