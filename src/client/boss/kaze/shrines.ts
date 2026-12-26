// Kazehime's shrines (docs/KAZEHIME.md): the cords of wind and paper that bind each to her while it stands, its guard
// while its priest is up, the call to strike it once he is down; a hit on it, its break, its stones that lie a while and
// sink, its return.
import { hash } from '../../../shared/maths/hash';
import { kazeKit } from '../../kaze/kit';
import { SHRINE as LOOK } from '../../kaze/shrine';
import type { Vec3 } from '../../mesh';
import type { Pieces } from '../../render/store';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { leaf } from '../storm/leaf';
import { RIBBON, ribbon } from '../storm/ribbon';
import { halo, strip } from '../storm/shapes';
import { drawWave } from '../storm/wave';
import { POINT, circle } from '../storm/write';
import { BONDS, FALLS, GOLD, ICE, ICE_DIM, SIDES, STEP, STRIKE, WHITE } from './data';
import type { Motes } from './data';
import { FLAT, GROUND, QUAD, herPoint } from './place';
import type { Post, Track } from './track';

const ROUND = circle(SIDES);
const { ward } = BONDS;
const N = BONDS.n;
const MOST =
  BONDS.cords * N * RIBBON + BONDS.papers * 6 * POINT + 3 * SIDES * RIBBON + 2 * RIBBON + 4 * QUAD;

export const createShrines = (motes: Motes) => {
  const hits = new Int32Array(8);
  const broke = new Float64Array(8).fill(-Infinity);
  const raised = new Float64Array(8).fill(-Infinity);

  /** The bond of the shrine `i`, from `from` of its way to her on; loose, it whips. */
  const bond = (out: Out, p: Post, i: number, to: Vec3, from: number, eye: Vec3, now: number) => {
    const a = room(out, MOST);
    let w = out.length;
    const [ax, ay, az] = [p.x, GROUND + BONDS.up, p.z];
    const [dx, dy, dz] = [to[0] - ax, to[1] - ay, to[2] - az];
    const flat = Math.hypot(dx, dz) || 1;
    const [sx, sz] = [-dz / flat, dx / flat];
    const loose = from > 0 ? 2.5 : 1;
    // It hangs a little, and thins to nothing at her.
    const at = (u: number, c: number, o: number[]) => {
      const b = (u * BONDS.waves + c / BONDS.cords) * 6.28 - now * BONDS.pace * 3;
      const r = BONDS.turn * loose * Math.min(1, 6 * u, 5 * (1 - u)) * (c ? 1 : 0.35);
      const sway = 0.12 * Math.sin(now * 1.7 + u * 5 + i) * Math.sin(u * Math.PI);
      const across = r * Math.cos(b) + sway;
      o[0] = ax + dx * u + sx * across;
      o[1] = ay + dy * u - BONDS.sag * 4 * u * (1 - u) + r * Math.sin(b);
      o[2] = az + dz * u + sz * across;
    };
    for (let c = 0; c < BONDS.cords; c++) {
      at(from, c, P);
      for (let j = 0; j < N; j++) {
        const u = from + ((1 - from) * (j + 1)) / N;
        at(u, c, Q);
        // A pulse of light goes up to her.
        const beat = (((u * 2 - now * 1.1 + i * 0.3) % 1) + 1) % 1 > 0.82;
        const rgb = beat && !c ? WHITE : BONDS.rgb[c];
        // One that passes by whoever looks thins.
        const near = Math.min(1, Math.hypot(Q[0] - eye[0], Q[1] - eye[1], Q[2] - eye[2]) / 9);
        const half = BONDS.half[c] * (beat && !c ? 1.6 : 1) * near;
        w = ribbon(a, w, P[0], P[1], P[2], Q[0], Q[1], Q[2], half, half, rgb, rgb, eye);
        [P[0], P[1], P[2]] = [Q[0], Q[1], Q[2]];
      }
    }
    for (let j = 0; j < BONDS.papers; j++) {
      const u = (j / BONDS.papers + now * BONDS.climbs + i * 0.21) % 1;
      if (u > from) {
        at(u, 0, P);
        const own = hash(i, j, 78);
        w = leaf(
          a,
          w,
          P[0],
          P[1] - 0.16,
          P[2],
          BONDS.paper,
          1.2 * Math.sin(now * 3 + j * 2),
          own,
          BONDS.ofPaper,
          0.65,
        );
      }
    }
    out.length = w;
  };

  /** A priest still up: rings of wind keep every hit off his shrine. */
  const guard = (out: Out, p: Post, eye: Vec3, now: number) => {
    const a = room(out, 3 * SIDES * RIBBON);
    let w = out.length;
    ward.y.forEach((h, k) => {
      const r = ward.r * (k === 1 ? 1.08 : 0.94);
      const spin = now * ward.pace * (k % 2 ? -1 : 1);
      const [c, s] = [Math.cos(spin), Math.sin(spin)];
      for (let j = 0; j < SIDES; j++) {
        if (j % (SIDES / ward.gaps) < 2) {
          continue;
        }
        const [ax, az, bx, bz] = [
          ROUND[2 * j],
          ROUND[2 * j + 1],
          ROUND[2 * j + 2],
          ROUND[2 * j + 3],
        ];
        w = ribbon(
          ...([
            a,
            w,
            p.x + (ax * c - az * s) * r,
            GROUND + h,
            p.z + (ax * s + az * c) * r,
          ] as const),
          ...([p.x + (bx * c - bz * s) * r, GROUND + h, p.z + (bx * s + bz * c) * r] as const),
          ...([
            ward.half,
            ward.half,
            k === 1 ? ICE : ICE_DIM,
            k === 1 ? ICE : ICE_DIM,
            eye,
          ] as const),
        );
      }
    });
    out.length = w;
  };

  return (out: Out, pieces: Pieces | undefined, T: Track, eye: Vec3, now: number): void => {
    let her: Vec3 | undefined;
    for (let i = 0; i < T.posts.length; i++) {
      const p = T.posts[i];
      if (p.on || now - p.broke < BONDS.snaps) {
        her ??= herPoint('chest', T.x, T.y, T.z, 2);
        bond(out, p, i, her, p.on ? 0 : Math.max(0.02, (now - p.broke) / BONDS.snaps), eye, now);
      }
      if (p.on) {
        if (p.kept) {
          guard(out, p, eye, now);
        } else {
          // There to be struck: rings that close on it, ticks on the floor.
          const [x, y, z] = [p.x, GROUND + BONDS.strike.y, p.z];
          const close = Math.min(1, Math.hypot(x - eye[0], z - eye[2]) / 4);
          const [r1, r0] = BONDS.strike.r;
          for (let j = 0; j < 2; j++) {
            const u = (now / STRIKE.every + j / 2) % 1;
            const r = (r1 + (r0 - r1) * u) * close;
            halo(out, x, y, z, r, STRIKE.half * (0.3 + 0.7 * u), ROUND, GOLD, eye, 0.75);
          }
          const a = room(out, 4 * QUAD);
          let w = out.length;
          for (let j = 0; j < 4; j++) {
            const b = (j * Math.PI) / 2 + Math.PI / 4;
            const [c, s] = [Math.cos(b), Math.sin(b)];
            const [f, g] = [0.85, 1.35];
            w = strip(
              a,
              w,
              x + c * f,
              FLAT + STEP,
              z + s * f,
              x + c * g,
              z + s * g,
              0.07,
              GOLD,
              eye,
            );
          }
          out.length = w;
        }
      }
      if (hits[i] !== p.hits) {
        hits[i] = p.hits;
        const [x, y, z] = [
          p.x + (eye[0] > p.x ? 0.4 : -0.4),
          GROUND + 1.3,
          p.z + (eye[2] > p.z ? 0.4 : -0.4),
        ];
        motes.burst('chip', 4, x, y, z, 2.6, 3, GROUND, now);
        motes.burst('spark', 5, x, y, z, 3.4, 3.4, GROUND, now);
        motes.burst('paper', 1, x, y + 0.6, z, 1.5, 2, GROUND, now);
      }
      if (broke[i] !== p.broke) {
        broke[i] = p.broke;
        if (now - p.broke < 0.2) {
          const y = GROUND + 1.2;
          motes.burst('chip', 18, p.x, y, p.z, 5, 5.5, GROUND, now);
          motes.burst('paper', 14, p.x, y + 0.8, p.z, 4, 5, GROUND, now);
          motes.burst('spark', 16, p.x, y, p.z, 6, 6, GROUND, now);
          motes.burst('air', 16, p.x, GROUND + 0.4, p.z, 5, 2.5, GROUND, now);
        }
      }
      const gone = now - p.broke;
      drawWave(out, p.x, GROUND, p.z, gone, FALLS, 3);
      if (!p.on && gone >= 0 && gone < BONDS.lies && pieces && kazeKit.wreck) {
        const sunk = Math.max(0, 1 - (BONDS.lies - gone) / BONDS.sinks);
        const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
        const y = GROUND - BONDS.deep * sunk * sunk;
        kazeKit.wreck(pieces, LOOK.BROKEN, [p.x, y, p.z], p.yaw, d < 9 ? 3 : +(d < 24));
      }
      // Back out of the floor.
      const up = now - p.raised;
      if (raised[i] !== p.raised) {
        raised[i] = p.raised;
        if (p.on && up < 0.2) {
          motes.burst('air', 18, p.x, GROUND + 0.2, p.z, 4, 3, GROUND, now);
          motes.burst('paper', 8, p.x, GROUND + 1, p.z, 2.5, 5, GROUND, now);
        }
      }
      const { life, high, half } = BONDS.rises;
      if (p.on && up < life) {
        const k = 1 - up / life;
        const a = room(out, 2 * RIBBON);
        let w = out.length;
        w = ribbon(a, w, p.x, GROUND, p.z, p.x, GROUND + high, p.z, half * k, 0, ICE, ICE_DIM, eye);
        w = ribbon(
          a,
          w,
          p.x,
          GROUND,
          p.z,
          p.x,
          GROUND + high * 0.8,
          p.z,
          half * 0.4 * k,
          0,
          WHITE,
          ICE,
          eye,
          0.2,
        );
        out.length = w;
        drawWave(out, p.x, GROUND, p.z, up, FALLS, 3);
      }
    }
  };
};
const [P, Q] = [
  [0, 0, 0],
  [0, 0, 0],
];
