// Kazehime's gust (docs/KAZEHIME.md): leaves, streaks and torn cloth its way, slow while it is told and driven while it
// pushes, over the whole nave; none behind a cover, whose lee is hatched on the floor as long as the rule's shelter.
import { COVERS, FLOOR } from '../../../shared/altar/data';
import { GUST } from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { leaf } from '../storm/leaf';
import { RIBBON, ribbon } from '../storm/ribbon';
import { chevron, strip } from '../storm/shapes';
import { POINT } from '../storm/write';
import { GUSTS, JADE, JADE_DIM, STEP } from './data';
import { FLAT, GROUND, QUAD, clear, within } from './place';
import type { Track } from './track';

const { cloth, arrows, lee } = GUSTS;
const MOST =
  GUSTS.streaks * RIBBON +
  GUSTS.leaves * 6 * POINT +
  GUSTS.cloths * cloth.n * RIBBON +
  arrows.n * 12 * POINT +
  COVERS.length * (lee.lines + 1) * QUAD;
const [X0, Z0, X1, Z1] = FLOOR;
const [WIDE, DEEP] = [Math.ceil(X1 - X0), Math.ceil(Z1 - Z0)];
const TOLD = GUST.wind / TICK_HZ;
const BLOWS = GUST.ticks / TICK_HZ;

export const createGust = (world: World) => {
  /** Which square metres of the floor a cover shelters: 0 not asked yet, 1 open, 2 sheltered; of the gust `of`. */
  const cells = new Uint8Array(WIDE * DEEP);
  let of = 0;
  /** How far the wind has gone, metres, and when it was last moved on. */
  let [run, was] = [0, 0];

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const g = T.gust;
    const dt = Math.min(0.1, Math.max(0, now - was));
    was = now;
    if (!g.on) {
      return;
    }
    if (of !== g.n) {
      of = g.n;
      cells.fill(0);
    }
    const [fx, fz] = [-Math.sin(g.yaw), -Math.cos(g.yaw)];
    const age = now - g.at;
    // Told it rises, then it blows; the last tenths it drops.
    const told = Math.min(1, Math.max(0, age / TOLD));
    const k = age < TOLD ? 0.45 * told : Math.min(1, 0.45 + (age - TOLD) * 6);
    const ends = Math.min(1, Math.max(0, (TOLD + BLOWS - age) / 0.25));
    const u = age < TOLD ? 0.3 * told : 1;
    run += (GUSTS.pace[0] + (GUSTS.pace[1] - GUSTS.pace[0]) * u) * dt;
    const long = GUSTS.long[0] + (GUSTS.long[1] - GUSTS.long[0]) * u;
    /** Whether the rule's shelter is over the square metre of (x, z). */
    const sheltered = (x: number, z: number): boolean => {
      if (!within(x, z)) {
        return false;
      }
      const c = Math.floor(z - Z0) * WIDE + Math.floor(x - X0);
      cells[c] ||= clear(world, x, z, -fx, -fz, 1, GUST.lee) < GUST.lee - 1e-3 ? 2 : 1;
      return cells[c] === 2;
    };
    const a = room(out, MOST);
    let w = out.length;
    const box = GUSTS.box;
    const fold = (q: number) => (((q % 1) + 1) % 1) - 0.5;
    // Each keeps its place in the world while the box goes with the eye.
    const [ahead, aside] = [eye[0] * fx + eye[2] * fz, -eye[0] * fz + eye[2] * fx];
    /** A place in the box: along the wind and across it, in the world. */
    const [P, M] = [
      [0, 0],
      [0, 0],
    ];
    const place = (i: number, seed: number, pace: number): void => {
      M[0] = fold(hash(i, 1, seed) + (run * pace - ahead) / box) * box;
      M[1] = fold(hash(i, 2, seed) - aside / box) * box;
      P[0] = eye[0] + fx * M[0] - fz * M[1];
      P[1] = eye[2] + fz * M[0] + fx * M[1];
    };
    const n = Math.ceil(GUSTS.streaks * k * ends);
    for (let i = 0; i < n; i++) {
      place(i, 61, 1);
      const up = GROUND + 0.15 + GUSTS.high * hash(i, 3, 61) ** 1.4;
      const d = Math.hypot(M[0], M[1], up - eye[1]);
      if (d < 1.5 || sheltered(P[0], P[1])) {
        continue;
      }
      const half = GUSTS.half * (1 + 1.4 * u) * Math.min(1, d / 6);
      const [qx, qz] = [P[0] - fx * long, P[1] - fz * long];
      const rgb = i % 3 ? GUSTS.dim : GUSTS.rgb;
      w = ribbon(a, w, P[0], up, P[1], qx, up + 0.12 * Math.sin(i), qz, half, 0, rgb, rgb, eye);
    }
    const m = Math.ceil(GUSTS.leaves * Math.min(1, 0.35 + k) * ends);
    for (let i = 0; i < m; i++) {
      const own = hash(i, 4, 62);
      place(i, 62, 0.55 + 0.35 * own);
      if (sheltered(P[0], P[1])) {
        continue;
      }
      const up = 0.12 + 3 * own * u + 0.4 * own + 0.18 * Math.sin(now * 5 + i * 1.7);
      const d = Math.hypot(M[0], M[1]);
      w = leaf(
        a,
        w,
        P[0],
        GROUND + Math.max(0.06, up),
        P[1],
        0.14 * Math.min(1, d / 3),
        now * (4 + 9 * u) + i,
        own,
        GUSTS.leaf[i % 3],
        0.5,
      );
    }
    const s = Math.ceil(GUSTS.cloths * k * ends);
    for (let i = 0; i < s; i++) {
      place(i, 63, 0.8);
      const up = GROUND + 1 + 2.4 * hash(i, 3, 63);
      if (Math.hypot(M[0], M[1]) < 2.5 || sheltered(P[0], P[1])) {
        continue;
      }
      let [px, py, pz] = [P[0], up, P[1]];
      for (let j = 0; j < cloth.n; j++) {
        const b = now * 13 - j * 1.1 + i;
        const [side, rise] = [0.1 * Math.sin(b), 0.09 * Math.cos(b * 0.8)];
        const [qx, qy, qz] = [
          px - fx * cloth.long - fz * side,
          py + rise,
          pz - fz * cloth.long + fx * side,
        ];
        const half = cloth.half * (1 - (0.75 * j) / cloth.n);
        const rgb = Math.sin(b) > 0 ? cloth.rgb : cloth.back;
        w = ribbon(a, w, px, py, pz, qx, qy, qz, half, half * 0.85, rgb, rgb, eye);
        [px, py, pz] = [qx, qy, qz];
      }
    }
    // Which way, on the floor round who looks.
    const y = FLAT + 3 * STEP;
    for (let i = 0; i < arrows.n; i++) {
      const [row, col] = [Math.floor(i / 5) - 1, (i % 5) - 2];
      const step = arrows.gap;
      const go = (now * arrows.pace * (0.5 + 0.5 * u)) % step;
      const base = Math.floor(ahead / step) * step + go + row * step + (col & 1) * step * 0.5;
      const across = (Math.round(aside / step) + col) * step;
      const [px, pz] = [fx * base - fz * across, fz * base + fx * across];
      if (within(px, pz) && !sheltered(px, pz)) {
        const e = arrows.size * told * ends;
        w = chevron(a, w, px, y, pz, fx * e, fz * e, -fz * e, fx * e, arrows.rgb);
      }
    }
    // The lee of each cover: as wide as it is across the wind, as long as the rule's.
    for (const [x0, z0, x1, z1] of COVERS) {
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      const [hx, hz] = [(x1 - x0) / 2, (z1 - z0) / 2];
      const half = Math.abs(fz) * hx + Math.abs(fx) * hz;
      for (let i = 0; i < lee.lines; i++) {
        const q = half * 0.96 * ((2 * i) / (lee.lines - 1) - 1);
        // Out of the box along the wind from its middle's line, `q` aside.
        const [ox, oz] = [-fz * q, fx * q];
        const tx = fx ? (Math.sign(fx) * hx - ox) / fx : Infinity;
        const tz = fz ? (Math.sign(fz) * hz - oz) / fz : Infinity;
        const from = Math.min(tx, tz);
        const edge = i === 0 || i === lee.lines - 1;
        const [ax, az] = [cx + ox + fx * from, cz + oz + fz * from];
        const reach = GUST.lee * Math.min(1, told * 2);
        const [bx, bz] = [ax + fx * reach, az + fz * reach];
        w = strip(
          a,
          w,
          ax,
          y,
          az,
          bx,
          bz,
          lee.half * (edge ? 1.3 : 0.7) * ends,
          edge ? JADE : JADE_DIM,
          eye,
        );
      }
    }
    out.length = w;
  };
};
