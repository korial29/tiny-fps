// The throne on the tower (shared/palace/data.ts TOWER, SCREEN; the user, 2026-12-19: it must
// dominate the hall in phase 1, seen from the whole floor): a gold seat scaled THRONE.k on a stepped
// dais behind the Dictator's place, a red canopy on four gold posts over it, two standards, and the
// steel backdrop behind with his great sun on a red field under a crown of gold spikes. Drawn only:
// the backdrop's brush and the tower carry it, out of reach.
import { BUNKER, SCREEN, SPOTS, TOWER } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GILT, basis } from '../mesh';
import { vertex } from '../shape/emit';
import { lathe, ring, rod } from '../shape/lathe';
import { box, disc } from '../shape/solid';
import { texLevel, texWall } from '../shape/textured';
import { C, THRONE } from './data';

const UP = basis(0, Math.PI / 2);
const [X, Y, Z] = SPOTS.throne;

/** The seat, its dais and the carpet before it; `k` scales a man's throne. */
const seat = (out: number[], red: number) => {
  const k = THRONE.k;
  texLevel(out, X - 1.4, Z - 1, X + 1.4, BUNKER.back - 0.1, Y + 0.02, TEX.FABRIC, red, false, 0.5);
  // The seat's front stands 1 m behind his place, the dais two steps under it.
  const f = Z - 1;
  box(out, [X - 1.9 * k, Y, f - 2 * k], [X + 1.9 * k, Y + 0.15 * k, f + 0.2], C.iron);
  box(out, [X - 1.6 * k, Y + 0.15 * k, f - 1.9 * k], [X + 1.6 * k, Y + 0.3 * k, f], C.gold);
  const y = Y + 0.3 * k;
  box(out, [X - 0.75 * k, y, f - 0.95 * k], [X + 0.75 * k, y + 0.5 * k, f - 0.15 * k], C.gold);
  box(
    out,
    [X - 0.62 * k, y + 0.5 * k, f - 0.9 * k],
    [X + 0.62 * k, y + 0.62 * k, f - 0.2 * k],
    C.red,
  );
  for (const s of [1, -1]) {
    const x = X + s * 0.75 * k;
    box(out, [x - 0.12 * k, y, f - 1.05 * k], [x + 0.12 * k, y + 0.85 * k, f - 0.1 * k], C.gold);
    lathe(
      out,
      [
        [0, 0],
        [0.16 * k, 0],
        [0.16 * k, 0.1 * k],
        [0, 0.22 * k],
      ],
      1,
      [x, y + 0.85 * k, f - 0.2 * k],
      C.gold,
      GILT,
      UP,
      1,
      4,
    );
  }
  // The back, tall, red within a gold frame, a crown of points over it.
  box(out, [X - 0.85 * k, y, f - 1.3 * k], [X + 0.85 * k, y + 2.9 * k, f - 0.95 * k], C.gold);
  box(
    out,
    [X - 0.6 * k, y + 0.65 * k, f - 0.96 * k],
    [X + 0.6 * k, y + 2.6 * k, f - 0.92 * k],
    C.red,
  );
  for (let i = -2; i <= 2; i++) {
    const x = X + i * 0.36 * k;
    const tip: Vec3 = [x, y + (2.9 + (i % 2 ? 0.35 : 0.7) - Math.abs(i) * 0.08) * k, f - 1.12 * k];
    rod(out, 1, [x, y + 2.8 * k, f - 1.12 * k], tip, [1, 0, 0], 0.08 * k, C.gold, GILT, [1, 0.2]);
  }
};

/** The canopy: four gold posts, a red box of cloth over them, gold edges, a scalloped valance. */
const canopy = (out: number[], red: number) => {
  const { x, z, top, deep } = THRONE.canopy;
  for (const px of [-x, x]) {
    for (const pz of z) {
      lathe(
        out,
        [
          [0, 0],
          [0.42, 0],
          [0.42, 0.35],
          [0.24, 0.5],
          [0.2, top - Y - 0.5],
          [0.34, top - Y - 0.2],
          [0.34, top - Y],
          [0, top - Y],
        ],
        1,
        [px, Y, pz],
        C.gold,
        GILT,
        UP,
        1,
        6,
      );
    }
  }
  const [x0, x1, z0, z1] = [-x - 0.5, x + 0.5, z[1] - 0.2, z[0] + 0.5];
  const [y0, y1] = [top, top + deep];
  texWall(out, [x0, z1], [x1, z1], y0, y1, [0, 0, 1], TEX.FABRIC, red, 0.5);
  texWall(out, [x0, z0], [x1, z0], y0, y1, [0, 0, -1], TEX.FABRIC, red, 0.5);
  for (const s of [1, -1]) {
    texWall(out, [s * x1, z0], [s * x1, z1], y0, y1, [s, 0, 0], TEX.FABRIC, red, 0.5);
  }
  texLevel(out, x0, z0, x1, z1, y0, TEX.FABRIC, red, true, 0.5);
  // A stepped gold roof over the cloth, and a gold edge along its foot.
  box(out, [x0 - 0.15, y1, z0 - 0.15], [x1 + 0.15, y1 + 0.25, z1 + 0.15], C.gold);
  box(out, [x0 + 0.6, y1 + 0.25, z0 + 0.6], [x1 - 0.6, y1 + 0.6, z1 - 0.6], C.gold);
  box(out, [x0 - 0.06, y0 - 0.08, z1], [x1 + 0.06, y0 + 0.06, z1 + 0.06], C.gold);
  // The valance: red points under the front's edge, both sides drawn.
  for (let px = x0; px < x1 - 0.1; px += 0.8) {
    const p: Vec3[] = [
      [px, y0, z1 + 0.02],
      [px + 0.4, y0 - 0.45, z1 + 0.02],
      [px + 0.8, y0, z1 + 0.02],
    ];
    for (const q of [...p, ...p.slice().reverse()]) {
      vertex(out, q, [0, 0, 1], C.red, -1);
    }
  }
  // A gold crown on the roof's top.
  for (let i = -3; i <= 3; i++) {
    const at: Vec3 = [i * 1.1, y1 + 0.6, (z0 + z1) / 2];
    rod(
      out,
      1,
      at,
      [at[0], at[1] + (i % 2 ? 0.6 : 1.1), at[2]],
      [1, 0, 0],
      0.14,
      C.gold,
      GILT,
      [1, 0.15],
    );
  }
};

/** The backdrop: a red field framed in gold, his great sun, a crown of gold spikes on its top. */
const backdrop = (out: number[], red: number) => {
  const { half, z1, top } = SCREEN;
  const z = z1 + 0.02;
  const [y0, y1] = [TOWER.top + 0.9, top - 0.9];
  texWall(out, [-half + 0.7, z], [half - 0.7, z], y0, y1, [0, 0, 1], TEX.PAINT, red);
  for (const [a, b] of [
    [y0 - 0.2, y0],
    [y1, y1 + 0.2],
  ]) {
    box(out, [-half + 0.5, a, z1], [half - 0.5, b, z1 + 0.08], C.gold);
  }
  for (const s of [1, -1]) {
    const x = s * (half - 0.6);
    box(out, [x - 0.1, y0, z1], [x + 0.1, y1, z1 + 0.08], C.gold);
  }
  // The sun: a red disc in a gold ring, a gold heart, 24 rays.
  const { r, y } = THRONE.sun;
  const sun: Vec3 = [0, y, z1 + 0.12];
  disc(out, sun, [0, 0, 1], [1, 0, 0], r, 32, C.red);
  ring(out, r, 0.22, 2, sun, basis(0, 0), C.gold, GILT);
  ring(out, r * 0.5, 0.14, 2, [0, y, sun[2] + 0.05], basis(0, 0), C.gold, GILT);
  disc(out, [0, y, sun[2] + 0.04], [0, 0, 1], [1, 0, 0], r * 0.42, 24, C.gold, GILT);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const out1 = i % 2 ? r + 0.9 : r + 1.6;
    rod(
      out,
      0,
      [c * (r + 0.2), y + s * (r + 0.2), sun[2]],
      [c * out1, y + s * out1, sun[2]],
      [0, 0, 1],
      0.18,
      C.gold,
      GILT,
      [1, 0.2],
    );
  }
  // The crown of spikes along the backdrop's top, and a gold lip under it.
  box(out, [-half - 0.1, top - 0.25, SCREEN.z0 - 0.1], [half + 0.1, top, z1 + 0.1], C.gold);
  for (let i = -4; i <= 4; i++) {
    const at: Vec3 = [i * 1.35, top, (SCREEN.z0 + z1) / 2];
    const h = i == 0 ? 3.2 : i % 2 ? 1.4 : 2.2;
    rod(out, 1, at, [at[0], top + h, at[2]], [1, 0, 0], 0.22, C.gold, GILT, [1, 0.1]);
  }
};

/** Two standards before the throne, a red flag on each. */
const standards = (out: number[], red: number) => {
  const z = Z + 0.6;
  for (const s of [1, -1]) {
    const px = X + s * 5.2;
    rod(out, 1, [px, Y, z], [px, Y + 7, z], [1, 0, 0], 0.08, C.gold, GILT);
    texWall(out, [px, z], [px - s * 1.8, z], Y + 4.6, Y + 6.8, [0, 0, 1], TEX.FABRIC, red, 0.5);
    texWall(
      out,
      [px - s * 1.8, z - 0.01],
      [px, z - 0.01],
      Y + 4.6,
      Y + 6.8,
      [0, 0, -1],
      TEX.FABRIC,
      red,
      0.5,
    );
  }
};

/** The throne and all round it, `red` the light of the red cloth (shape/textured.ts lightOf()). */
export const throne = (out: number[], red: number) => {
  seat(out, red);
  canopy(out, red);
  backdrop(out, red);
  standards(out, red);
};
