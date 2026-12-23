// What grows round the open Landfall's clearing (gen/open/beach/): the jungle's palms past its edge,
// by instance (../../palms/), those of its groves and its islets, the ferns and the marram on its banks,
// the bushes under the trees. None over the open ground, whose fighters are seen from above.
import {
  GROVE,
  GROVE_BANK,
  GROVE_SIDE,
  TRUNKS,
  along,
} from '../../../shared/gen/open/beach/clumps';
import { STACK } from '../../../shared/gen/open/types';
import type { OpenDef } from '../../../shared/gen/open/types';
import { hash } from '../../../shared/maths/hash';
import { bush } from '../../beachhead/bush';
import { marram } from '../../beachhead/marram';
import { LEAF, MASS } from '../../foliage/layers';
import { flowers } from '../../foliage/flower';
import { fern } from '../../jungle/models';
import { mound } from '../../jungle/mound';
import { STRIDE } from '../../mesh';
import { beyond } from '../../open/rings';
import type { Field } from '../../open/field';
import { planter } from '../../palms/build';
import { tiled } from '../../render/detail/tiles';
import { lerp } from '../../shape/vec';
import { GRASS_TILE } from '../constants';
import { BUSHES, CROWNS, EDGES, FOOT, PALMS } from './data';
import { inland, under } from './ground';
import type { Foot } from '../../open/feet';

const TAU = 2 * Math.PI;

/**
 * A tree's crown at (x, y, z) into `o`, `r` half its width, `tall` its height: a rough dome, dark at its
 * skirt; a `fine` one, by the clearing, rounder, with leaves out of its outline.
 */
const crown = (
  o: number[],
  [x, y, z]: number[],
  r: number,
  tall: number,
  s: number,
  fine: boolean,
) => {
  const { skirt, mid, top, leaves } = CROWNS;
  const sides = fine ? 10 : 7;
  const turn = TAU * hash(s, 1, 161);
  const tone = 0.72 + 0.5 * hash(s, 2, 161);
  const [wide, up, flat, rgb] = fine
    ? [
        [0.86, 1, 0.66, 0],
        [-0.3, 0.42, 0.84, 1],
        [0.95, 0.85, 0.5, 0],
        [skirt, mid, top, top],
      ]
    : [
        [0.92, 0.72, 0],
        [-0.3, 0.74, 1],
        [0.9, 0.66, 0],
        [skirt, mid, top],
      ];
  const last = wide.length - 1;
  /** Ring `j`, 0 its skirt to its last, a point, at the step `i`; `d` out of it, `c` its shade. */
  const at = (i: number, j: number, d = 0, c = tone, layer = MASS): number[] => {
    const k = i % sides;
    const a = turn + (TAU * (i + 0.5 * j)) / sides;
    const q = r * (0.8 + 0.4 * hash(s, k + 10 * j, 163)) * wide[j] + d;
    const h = (up[j] + (j && j < last ? 0.2 * (hash(s, k + 10 * j, 165) - 0.5) : 0)) * tall;
    const [u, v, f] = [Math.cos(a), Math.sin(a), flat[j]];
    const [cr, cg, cb] = rgb[j].map(e => e * c);
    return [
      x + u * q,
      y + h + 0.6 * d,
      z + v * q,
      u * f,
      Math.sqrt(1 - f * f),
      v * f,
      cr,
      cg,
      layer,
      cb,
    ];
  };
  for (let i = 0; i < sides; i++) {
    for (let j = 0; j < last; j++) {
      const [a, b, c] = [at(i, j), at(i + 1, j), at(i, j + 1)];
      o.push(...a, ...b, ...c);
      if (j + 1 < last) {
        o.push(...b, ...at(i + 1, j + 1), ...c);
      }
    }
  }
  if (fine) {
    for (let n = 0; n < leaves; n++) {
      const h = (k: number) => hash(s, n * 7 + k, 169);
      const [i, j] = [Math.floor(h(1) * sides), h(2) < 0.4 ? 1 : 2];
      const c = tone * (0.75 + 0.6 * h(3));
      o.push(...at(i + 0.3 * h(4), j, -0.15, 0.7 * c, LEAF));
      o.push(...at(i + 0.55 + 0.35 * h(5), j, -0.15, 0.7 * c, LEAF));
      o.push(...at(i + 0.5 + 0.4 * (h(6) - 0.5), j, 0.8 + 0.7 * h(0), 1.5 * c, LEAF));
    }
  }
};

/** The jungle's roof into `land`: crowns side by side past the edge, wider with the distance, none on the strand. */
export const canopy = (land: number[], open: OpenDef, f: Field) => {
  const { tries, from, to, half, grow, tall, apart } = CROWNS;
  const water = open.ground - open.water!;
  const stood: number[][] = [];
  for (let i = 0; i < tries; i++) {
    const h = (k: number) => hash(i, k, 167);
    const [x, z] = [-to + h(1) * (f.w + 2 * to), -to + h(2) * (f.l + 2 * to)];
    const b = beyond(f, x, z);
    const r =
      lerp(half[0], half[1], h(3)) * (1 + grow * Math.max(0, b - from)) * (b < 12 ? 0.8 : 1);
    const wild = inland(x, z);
    if (b < from + r || b > to || wild < 0.45 + 0.35 * h(4)) {
      continue;
    }
    if (stood.some(([u, v, s]) => Math.hypot(u - x, v - z) < apart * (s + r))) {
      continue;
    }
    stood.push([x, z, r]);
    const y = open.ground + under(f, x, z, water);
    crown(land, [x, y, z], r, Math.min(7.5, r * lerp(tall[0], tall[1], h(5))), i, b < CROWNS.near);
  }
};

/** The palms, and what grows low: near the eye, far, and past it (Decor.grass and its two far shapes). */
export const growth = (open: OpenDef, f: Field, lines: Foot[][]) => {
  const p = planter();
  const [brush, low, stand]: number[][] = [[], [], []];
  const water = open.ground - open.water!;
  const y = (x: number, z: number) => open.ground + under(f, x, z, water);
  /** A fern of the seed `s`, or a banana plant when `big`, seen from the clearing's middle. */
  const plant = (x: number, h: number, z: number, s: number, big: number, k = 1) => {
    const [u, v] = [f.w / 2 - x, f.l / 2 - z];
    const m = Math.hypot(u, v) || 1;
    mound(low, x, h, z, s, [u / m, v / m], big ? 1.25 : 1);
    bush(stand, x, h, z, s, (big ? 1.3 : 1) * k, FOOT);
    fern(brush, x, h, z, s, big, big ? 5 : 6, big ? 6 : 4, low);
    if (hash(s, 5, 139) < 0.2) {
      flowers(brush, x + 0.4, h, z + 0.4, s + 1, low);
    }
  };

  // The jungle past the edge: denser inland, a few palms on the strand.
  const stood: number[][] = [];
  const free = (x: number, z: number, r: number) =>
    stood.every(([a, b]) => Math.hypot(a - x, b - z) > r);
  for (let i = 0; i < PALMS.tries && stood.length < PALMS.most; i++) {
    const h = (k: number) => hash(i, k, 131);
    const { from, to, apart, size } = PALMS;
    const [x, z] = [-to + h(1) * (f.w + 2 * to), -to + h(2) * (f.l + 2 * to)];
    const b = beyond(f, x, z);
    const wild = inland(x, z);
    const strand = wild < 0.4;
    const [k, lean] = [size[0] + (size[1] - size[0]) * h(3), 0.6 + 1.8 * h(4)];
    // Dry ground only, and none so near that its crown hangs over the clearing.
    if (b < from || b > to || h(5) > (strand ? 0.12 : 1 - (0.5 * b) / to) || !free(x, z, apart)) {
      continue;
    }
    const g = y(x, z);
    if (g < open.water! + 0.7) {
      continue;
    }
    stood.push([x, z]);
    const [u, v] = f.way(x, z);
    p.add(
      x,
      g - 0.15,
      z,
      0.26,
      4000 + i,
      b < 14 ? 1 : 0,
      u * lean + h(6) - 0.5,
      v * lean + h(7) - 0.5,
      k,
    );
  }

  // The groves' palms on their trunks' boxes, and an islet's two or three, leaning over the water.
  open.clumps.forEach((c, i) => {
    const { k, q, h } = c;
    const base = open.ground + h;
    if (k === GROVE) {
      const flip = along(c);
      TRUNKS.forEach(([a, b, r], n) => {
        const [x, z] = [q[0] + (flip ? a : b), q[1] + (flip ? b : a)];
        const t = (n / 3) * TAU + hash(i, n, 133);
        const s = 6000 + 7 * i + n;
        p.add(
          x,
          base + 0.2,
          z,
          r,
          s,
          2,
          0.7 * Math.cos(t),
          0.7 * Math.sin(t),
          0.66 + 0.12 * hash(s, 2, 133),
        );
      });
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * TAU + hash(i, n, 135);
        const m = GROVE_SIDE / 2;
        const [x, z] = [q[0] + m + 1.05 * Math.cos(a), q[1] + m + 1.05 * Math.sin(a)];
        plant(x, base + GROVE_BANK - 0.2, z, 600 + 11 * i + n, 0, 0.6);
      }
    } else if (k === STACK) {
      const [x, z] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
      const n = q[2] - q[0] > 6 ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + hash(i, j, 137);
        const s = 7000 + 7 * i + j;
        const [u, v] = [Math.cos(a), Math.sin(a)];
        p.add(
          x + 0.9 * u,
          base + 1,
          z + 0.9 * v,
          0.24,
          s,
          2,
          1.7 * u,
          1.7 * v,
          0.55 + 0.15 * hash(s, 2, 137),
        );
        plant(x + 1.5 * v, base + 0.95, z - 1.5 * u, s, 0, 0.7);
      }
    }
  });

  // Along the banks: ferns on their backs toward the jungle, marram by the sea.
  lines.forEach((line, n) => {
    line.forEach(({ x, z, u, v, on }, i) => {
      const h = (k: number) => hash(i, k, 141 + n);
      const wild = inland(x, z);
      if (!on || h(1) > (wild > 0.5 ? EDGES.fern : EDGES.marram)) {
        return;
      }
      const d = 1 + 1.1 * h(2);
      const [px, pz] = [x + u * d, z + v * d];
      const top = open.ground + (d < 1.2 ? 0.95 : 0.95 - 0.8 * (d - 1.2));
      if (wild > 0.5 && h(4) < 0.9) {
        plant(px, top, pz, 900 + 40 * n + i, h(3) < 0.2 ? 1 : 0, 0.85);
      } else {
        marram(brush, low, px, top - 0.05, pz, 900 + 40 * n + i);
      }
    });
  });

  // Under the trees.
  for (let i = 0; i < BUSHES.tries; i++) {
    const h = (k: number) => hash(i, k, 151);
    const { from, to, big } = BUSHES;
    const [x, z] = [-to + h(1) * (f.w + 2 * to), -to + h(2) * (f.l + 2 * to)];
    const b = beyond(f, x, z);
    if (b < from || b > to || h(3) > inland(x, z) * (1 - (0.6 * b) / to)) {
      continue;
    }
    plant(x, y(x, z), z, 2000 + i, h(4) < big ? 1 : 0);
  }

  const [far, distant] = [tiled(low, GRASS_TILE), tiled(stand, GRASS_TILE)];
  return {
    instances: p.done(),
    grass: distant.concat(far, tiled(brush, GRASS_TILE)),
    grassFar: far.length / STRIDE,
    grassDistant: distant.length / STRIDE,
  };
};
