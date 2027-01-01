// The Jarl's den (docs/JARL.md; the user, 2026-12-25; of steel since 2027-01-01), a chunk of its own that Landfall's
// scenery loads on the map with WorldDef.den, in the place of blue's camp: the wall, the gate, the reactor behind him, the
// pylons, boulders and bulwarks of the covers, the Krigare's banners and their horned helm over it all. Everything is
// static, built once with the land. The wreck's two pieces among the covers are drawn as the beach's others
// (hulk/parts.ts). Its places are shared/den/data.ts's.
import { blockOf, walked } from '../../shared/beach';
import { BOULDERS, CORNERS, FLOOR, GATE, JARL_AT, PYRE } from '../../shared/den/data';
import { ROLE } from '../../shared/kit';
import { hash } from '../../shared/maths/hash';
import { rockMid } from '../../shared/moon';
import { banner } from '../emblem/banner';
import { statue } from '../emblem/statue';
import { ink, setGy, setO } from '../hulk/common';
import { rod } from '../hulk/shapes';
import { rock } from '../jungle/rocks';
import {
  BANNERS,
  CLOTH,
  FIRES,
  GATE_BANNERS,
  HELM,
  LITTER,
  REACTOR,
  RING,
  TROPHIES,
  WALL,
} from './data';
import { bulwarks } from './bulwark';
import { fence } from './fence';
import { gate } from './gate';
import { pylons } from './pylon';
import { reactor } from './reactor';
import { beast } from './skull';
import {
  DARK,
  STEEL,
  bolt,
  cutRect,
  facing,
  flat,
  lamp,
  plate,
  plating,
  rect,
  spear,
  standing,
} from './steel';
import type { To } from './steel';
export { createRaid } from '../boss/jarl/raid';
export { lasers } from '../jarl/blades';

/** The den's fires (landfall/smoke.ts plumes()' form), drawn only: they stand on the fence, where nobody goes. */
export const flames = (): number[][] => [
  ...FIRES.map(([x, z, up, ...rest]) => [x, walked(x, z) + up, z, ...rest]),
  ...REACTOR.flames.map(([dx, dz, up, ...rest]) => [
    PYRE.x + dx,
    walked(PYRE.x, PYRE.z) + up,
    PYRE.z + dz,
    ...rest,
  ]),
];

/** Where the strewn scrap lies: off the ring, and off the spot where he stands. */
export const strewn = (): { i: number; x: number; z: number }[] =>
  Array.from({ length: LITTER.n }, (_, i) => {
    const [a, d] = [2.4 * i, LITTER.from + LITTER.over * hash(i, 0, 351)];
    return { i, x: 61 + d * Math.cos(a), z: 36 + d * Math.sin(a) };
  }).filter(({ x, z }) => Math.hypot(x - JARL_AT[0], z - JARL_AT[1]) >= LITTER.clear);

/** Scrap half in the sand, off the ring: a nut, a bent plate, a spent cell. */
const litter = () => {
  for (const { i, x, z } of strewn()) {
    const h = (k: number) => hash(i, k, 351);
    const to = standing(x, z, 6.3 * h(1));
    // Lying: the frame's z up.
    const down: To = ([u, v, w]) => to([u, w + 0.25 * v * (h(2) - 0.3), v]);
    if (i % 3 === 0) {
      bolt(down, [0, 0], -0.005, 0.1 + 0.05 * h(3));
    } else if (i % 3 === 1) {
      const [a, b] = [0.16 + 0.16 * h(3), 0.1 + 0.12 * h(4)];
      plate(
        down,
        [
          [-a, -b],
          [a * 0.8, -b * 0.9],
          [a, b * 0.3],
          [0.2 * a, b],
          [-a * 0.9, b * 0.6],
        ],
        { z: -0.05, deep: 0.085, cut: 0.02, m: plating(0.45 + 0.3 * h(5)) },
      );
    } else {
      const l = 0.12 + 0.08 * h(3);
      rod(to([-l, 0.035, 0]), to([l, 0.045, 0]), 0.1, STEEL, 8);
      rod(to([-0.3 * l, 0.038, 0]), to([0.3 * l, 0.042, 0]), 0.11, DARK, 8);
    }
  }
};

/** The duel's ring: segments of steel flush in the sand, a thread of dim light in some. */
const ring = () => {
  const { r, n, share, wide, lamp: each, glow } = RING;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const [x, z] = [61 + r * Math.sin(a), 36 + r * Math.cos(a)];
    const half = (Math.PI * r * share) / n;
    const to = standing(x, z, a + Math.PI + 0.05 * (hash(i, 1, 349) - 0.5));
    const down: To = ([u, v, w]) => to([u, w, v]);
    plate(down, cutRect(-half, -wide / 2, half, wide / 2, 0.07), { z: -0.2, deep: 0.235 });
    if (i % each === 0) {
      const l = half * 0.6;
      flat(down, rect(-l - 0.05, -0.04, l + 0.05, 0.04), 0.037, DARK);
      for (const e of [-0.5, 0.5]) {
        const c = e * l;
        flat(down, rect(c - 0.3 * l, -0.013, c + 0.3 * l, 0.013), 0.041, ink([...glow], 1, -2));
      }
    }
  }
};

/** The skulls left: each on a plate clamped to its boulder, a lamp under it. */
const trophies = () =>
  TROPHIES.forEach(([at, yaw, k]) => {
    const to = facing(at, [-Math.sin(yaw), 0, -Math.cos(yaw)]);
    plate(
      to,
      [
        [-0.5, -0.6],
        [0.5, -0.6],
        [0.85, 0.2],
        [0.6, 1],
        [-0.6, 1],
        [-0.85, 0.2],
      ],
      { z: -1.7, deep: 1.52, cut: 0.06, m: plating(WALL.light) },
    );
    for (const e of [-1, 1]) {
      bolt(to, [e * 0.55, 0.75], -0.18, 0.07);
      bolt(to, [e * 0.42, -0.42], -0.18, 0.07);
    }
    lamp(to, [-0.25, -0.4], [0.25, -0.4], -0.174, 0.06);
    beast(at, yaw, -0.2, k);
  });

/** The banners on their masts behind the north fence, and the gate's: the Krigare's, whoever holds the match's other base. */
const banners = (out: number[]) => {
  const role = ROLE.HUNTER;
  for (const x of BANNERS.x) {
    const { z, top, width, height, reach } = BANNERS;
    // The mast: a beam of steel, its yard, a spear's head over it.
    const to = facing([x, walked(x, z), z - 0.15], [0, 0, 1]);
    const h = top - walked(x, z);
    plate(to, rect(-0.15, -0.4, 0.15, h + 0.8), { z: -0.15, deep: 0.26, back: true });
    plate(to, cutRect(-width / 2 - 0.35, h + 0.02, width / 2 + 0.35, h + 0.2, 0.05), {
      z: -0.05,
      deep: 0.2,
      back: true,
    });
    spear(to, 0, h + 0.75, 1, 0.22, 0);
    for (const e of [-1, 1]) {
      lamp(to, [e * 0.9, h + 0.11], [e * 1.3, h + 0.11], 0.155, 0.06);
    }
    banner(out, {
      role,
      cloth: CLOTH,
      top: [x, top, z + reach],
      yaw: Math.PI,
      width,
      height,
      reach,
      lamp: 0.7,
    });
  }
  for (const s of [-1, 1]) {
    const { off, top, width, height, reach } = GATE_BANNERS;
    const [x, z] = [GATE.x + s * off, FLOOR[3] + 0.6];
    const y = walked(GATE.x, z) + top;
    banner(out, {
      role,
      cloth: CLOTH,
      top: [x, y, z - reach],
      yaw: 0,
      width,
      height,
      reach,
      lamp: 0.7,
    });
  }
};

/** The den's vertices, in the renderer's format. */
export const den = (): number[] => {
  const out: number[] = [];
  setO(out);
  setGy(walked);
  fence();
  gate();
  reactor();
  [...CORNERS, ...BOULDERS].forEach(b => rock(out, walked, [...b], 5));
  pylons();
  bulwarks();
  litter();
  trophies();
  banners(out);
  ring();
  // The great helm on its outcrop.
  const [hx, hz, R, H, seed] = HELM.rock;
  rock(out, walked, [...HELM.rock], 4);
  const top = walked(hx, hz) + rockMid(H) + blockOf(seed, R, H).reach([0, 1, 0]);
  statue(out, {
    role: ROLE.HUNTER,
    foot: [hx, top - HELM.sunk, hz],
    yaw: Math.PI,
    scale: HELM.scale,
  });
  return out;
};
