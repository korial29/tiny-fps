// The sanctuary's floor, drawn: each surface of the plan (OpenDef.floors) in flags of its own size and
// colour, every flag a tone of its own, laid on the world's grid so that two rectangles of one
// surface meet without a seam; iron plates on the bridges; bare basalt where the flags are gone. Its
// lines and inlays; the motor pools' wheels and bays (gen/open/pools.ts).
import type { OpenDef } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { GILT } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { basalt, BLOCKY } from '../matter';
import { noise, put, rnd, tone } from '../mesh';
import { ASH_HEAT, BAY, CHEQUER, FLAGS, INLAY, JOINT, KERB, LIFT, PAD } from './data';
import { flat } from '../../open/kit';

/** The layer of the flag (i, j) of a surface: basalt, weathered stone, or plain. */
export const flagLayer = (surf: number, i: number, j: number) =>
  surf === SURF.GARDEN
    ? basalt(ASH_HEAT)
    : rnd(i + 311 * surf, j + 0.5) < FLAGS[surf].old
      ? BLOCKY
      : -1;

/** The tone of the flag (i, j) of a surface at `p`: its own, and the floor's wear over many metres. */
export const flagTone = (surf: number, i: number, j: number, p: Vec3) => {
  const { stray } = FLAGS[surf];
  const own = 1 + stray * (2 * rnd(i + 977 * surf, j) - 1);
  const dark = surf === SURF.PLAZA && (i + j) % 2 ? CHEQUER : 1;
  return own * dark * (0.82 + 0.36 * noise(p, 0.045));
};

/** The floors into `o`. */
export const floors = (o: number[], open: OpenDef) => {
  for (const { q, h, tint, surf = 0 } of open.floors) {
    const [x0, z0, x1, z1] = q;
    const y = open.ground + h;
    const { long, wide, joint } = FLAGS[surf];
    const g = joint ? JOINT : 0;
    for (let j = Math.floor(z0 / wide); j * wide < z1; j++) {
      const [a, b] = [Math.max(z0, j * wide), Math.min(z1, (j + 1) * wide)];
      // Each course set off from the last by a share of a flag of its own.
      const off = surf === SURF.PLAZA ? 0 : long * rnd(j, 31 + surf);
      if (g) {
        flat(o, [x0, a, x1, Math.min(b, a + g)], y, tone(tint, joint), -1);
      }
      const from = Math.min(b, a + g);
      for (let i = Math.floor((x0 - off) / long); i * long + off < x1; i++) {
        const [c, e] = [Math.max(x0, i * long + off), Math.min(x1, (i + 1) * long + off)];
        const k = flagTone(surf, i, j, [(c + e) / 2, y, (a + b) / 2]);
        const s = g && c === i * long + off ? Math.min(e, c + g) : c;
        if (s > c) {
          flat(o, [c, from, s, b], y, tone(tint, joint), -1);
        }
        flat(o, [s, from, e, b], y, tone(tint, k), flagLayer(surf, i, j));
      }
    }
  }
};

/** A flat ring round (x, z), its radius `r`, `w` wide. */
const ring = (o: number[], x: number, y: number, z: number, r: number, w: number) => {
  const p = (i: number, s: number): Vec3 => {
    const a = (i / PAD.sides) * 2 * Math.PI;
    return [x + Math.cos(a) * s, y + LIFT, z + Math.sin(a) * s];
  };
  for (let i = 0; i < PAD.sides; i++) {
    const c = [p(i, r - w), p(i + 1, r - w), p(i + 1, r), p(i, r)];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      put(o, [c[k], [0, 1, 0], INLAY], GILT);
    }
  }
};

/** The lines and inlays into `o`: a kerb along each processional way, a gilt frame in each court, the pools' marks. */
export const marks = (o: number[], open: OpenDef) => {
  for (const { q, h, k } of open.marks) {
    // The dashes are a road's, not a sanctuary's.
    if (k !== 'dash') {
      flat(o, q, open.ground + h + LIFT, k === 'edge' ? KERB : INLAY, k === 'edge' ? BLOCKY : GILT);
    }
  }
  for (const { planes, cars } of open.pools) {
    for (const [x, y, z] of planes) {
      for (const r of PAD.rings) {
        ring(o, x, y, z, r, PAD.w);
      }
      const [r1, r0] = PAD.rings;
      for (let i = 0; i < PAD.spokes; i++) {
        const a = ((i + 0.5) / PAD.spokes) * 2 * Math.PI;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const t = PAD.w / 2;
        const at = (r: number, u: number): Vec3 => [x + c * r - s * u, y + LIFT, z + s * r + c * u];
        const p = [at(r0, -t), at(r1 - PAD.w, -t), at(r1 - PAD.w, t), at(r0, t)];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          put(o, [p[k], [0, 1, 0], INLAY], GILT);
        }
      }
    }
    for (const [x, y, z] of cars) {
      const { w, l, t } = BAY;
      for (const q of [
        [x - w, z - l, x - w + t, z + l],
        [x + w - t, z - l, x + w, z + l],
        [x - w + t, z - l, x + w - t, z - l + t],
        [x - w + t, z + l - t, x + w - t, z + l],
      ]) {
        flat(o, q, y + LIFT, KERB, BLOCKY);
      }
    }
  }
};
