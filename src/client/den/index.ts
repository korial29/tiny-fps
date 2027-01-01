// The Jarl's den (docs/JARL.md; the user, 2026-12-25), a chunk of its own that Landfall's scenery
// loads on the map with WorldDef.den, in the place of blue's camp: the fence, the great fire behind
// him, the totems, boulders and bulwarks of the covers, skulls, hides, the Krigare's banners and their
// horned helm over it all. Everything is static, built once with the land. The wreck's two pieces among
// the covers are drawn as the beach's others (hulk/parts.ts). Its places are shared/den/data.ts's.
import { blockOf, walked } from '../../shared/beach';
import { BOULDERS, CORNERS, FLOOR, GATE, JARL_AT, PYRE } from '../../shared/den/data';
import { ROLE } from '../../shared/kit';
import { hash } from '../../shared/maths/hash';
import { rockMid } from '../../shared/moon';
import { banner } from '../emblem/banner';
import { statue } from '../emblem/statue';
import { face, ink, setGy, setO } from '../hulk/common';
import { rock } from '../jungle/rocks';
import {
  BANNERS,
  CLOTH,
  EMBER,
  FIRES,
  GATE_BANNERS,
  GREAT,
  HEAPS,
  HELM,
  LITTER,
  RING,
  TROPHIES,
} from './data';
import { bulwarks } from './bulwark';
import { fence } from './fence';
import { CHAR, IVORY, bark, beast, man, trunk } from './shapes';
import { totems } from './totem';
export { createRaid } from '../boss/jarl/raid';
export { lasers } from '../jarl/blades';

/** The den's fires (landfall/smoke.ts plumes()' form), drawn only: they stand on the fence, where nobody goes. */
export const flames = (): number[][] => [
  ...FIRES.map(([x, z, up, ...rest]) => [x, walked(x, z) + up, z, ...rest]),
  ...GREAT.flames.map(([dx, dz, up, ...rest]) => [
    PYRE.x + dx,
    walked(PYRE.x, PYRE.z) + up,
    PYRE.z + dz,
    ...rest,
  ]),
];

/** The great fire: a ring of stones, trunks leant together over the embers, burnt from their heads down. */
const pyre = (out: number[]) => {
  const { x, z, r } = PYRE;
  const g = walked(x, z);
  for (let i = 0; i < GREAT.stones; i++) {
    const h = (k: number) => hash(i, k, 337);
    const a = (2 * Math.PI * (i + 0.3 * h(0))) / GREAT.stones;
    const d = r - 0.5;
    const size = 0.52 + 0.2 * h(1);
    rock(out, walked, [x + d * Math.cos(a), z + d * Math.sin(a), size, size * 1.5, 400 + i], 2);
  }
  for (let i = 0; i < GREAT.trunks; i++) {
    const h = (k: number) => hash(i, k, 341);
    const a = (2 * Math.PI * (i + 0.5 * h(0))) / GREAT.trunks;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const d = GREAT.lean * (0.85 + 0.3 * h(1));
    const foot = [x + d * c, g + 0.1, z + d * s];
    const head = [x - 0.35 * c, g + GREAT.high * (0.85 + 0.3 * h(2)), z - 0.35 * s];
    const knee = foot.map((v, k) => v + 0.38 * (head[k] - v));
    trunk(foot, knee, 0.19, 0.175, bark(0.5), { n: 7, s: 120 + i, k: [0.9, 0.35] });
    trunk(knee, head, 0.175, 0.12, CHAR, { n: 7, tip: 0.2, end: CHAR, s: 120 + i, k: [1, 0.8] });
  }
  const ember = ink(EMBER, 1, -2);
  for (let i = 0; i < 26; i++) {
    const h = (k: number) => hash(i, k, 343);
    const [a, d] = [2 * Math.PI * h(0), 1.75 * Math.sqrt(h(1))];
    const [ex, ez, w] = [x + d * Math.cos(a), z + d * Math.sin(a), 0.1 + 0.16 * h(2)];
    const y = g + 0.16 + 0.1 * h(3);
    face(
      [0, 1, 2, 3, 4].map(k => {
        const t = a + (2 * Math.PI * k) / 5;
        return [ex + w * Math.cos(t), y + 0.05 * hash(k, i, 345), ez + w * Math.sin(t)];
      }),
      ember,
      [ex, y - 9, ez],
      0.55 + 0.6 * h(4),
    );
  }
};

/** Skulls heaped at a foot: the lower ones half in the sand, one or two on them. */
const heaps = () =>
  HEAPS.forEach(([x, z, n], k) => {
    for (let i = 0; i < n; i++) {
      const h = (j: number) => hash(i, k * 16 + j, 347);
      const on = i >= n - 1;
      const a = 2.4 * i + h(0);
      const d = on ? 0.05 : 0.22 + 0.32 * h(1);
      const [px, pz] = [x + d * Math.cos(a), z + d * Math.sin(a)];
      const at = [px, walked(px, pz) + (on ? 0.2 : -0.05), pz];
      const yaw = Math.atan2(-(61 - x), -(36 - z)) + 1.6 * (h(2) - 0.5);
      if (i === 0) {
        beast(at, yaw, 0.1, 0.62, 0.3 * (h(3) - 0.5));
      } else {
        man(at, yaw, 0.35 * (h(4) - 0.4), 1.15 + 0.3 * h(5), 0.9 * (h(3) - 0.5));
      }
    }
  });

/** Where the strewn bones lie: off the ring, and off the spot where he stands. */
export const strewn = (): { i: number; x: number; z: number }[] =>
  Array.from({ length: LITTER.n }, (_, i) => {
    const [a, d] = [2.4 * i, LITTER.from + LITTER.over * hash(i, 0, 351)];
    return { i, x: 61 + d * Math.cos(a), z: 36 + d * Math.sin(a) };
  }).filter(({ x, z }) => Math.hypot(x - JARL_AT[0], z - JARL_AT[1]) >= LITTER.clear);

/** Bones half in the sand, off the ring: a long bone each, a skull now and then, ribs. */
const litter = () => {
  for (const { i, x, z } of strewn()) {
    const h = (k: number) => hash(i, k, 351);
    const y = walked(x, z);
    const t = 6.3 * h(1);
    const [c, s] = [Math.cos(t), Math.sin(t)];
    if (i % 6 === 0) {
      man([x, y - 0.04, z], t, 0.5 * (h(2) - 0.3), 1.2, 1.2 * (h(3) - 0.5));
    } else if (i % 6 === 3) {
      // Three ribs, bent out of the sand.
      for (let k = 0; k < 3; k++) {
        const [px, pz] = [x + 0.16 * k * c, z + 0.16 * k * s];
        const tall = 0.2 - 0.04 * k;
        const knee = [px - 0.05 * s, y + tall, pz + 0.05 * c];
        trunk([px - 0.16 * s, y - 0.05, pz + 0.16 * c], knee, 0.024, 0.021, IVORY, { n: 5 });
        trunk(knee, [px + 0.12 * s, y + tall + 0.05, pz - 0.12 * c], 0.021, 0.01, IVORY, { n: 5 });
      }
    } else {
      const l = 0.16 + 0.12 * h(2);
      const [p, q] = [-1, 1].map(e => [x + e * l * c, y + 0.015 + 0.02 * e * h(3), z + e * l * s]);
      trunk(p, q, 0.028, 0.024, IVORY, { n: 5 });
      for (const [e, o] of [
        [p, -1],
        [q, 1],
      ] as const) {
        trunk(e, [e[0] + 0.05 * o * c, e[1], e[2] + 0.05 * o * s], 0.045, 0.038, IVORY, { n: 6 });
      }
    }
  }
};

/** The banners on their masts behind the north fence, and the gate's: the Krigare's, whoever holds the match's other base. */
const banners = (out: number[]) => {
  const role = ROLE.HUNTER;
  for (const x of BANNERS.x) {
    const { z, top, width, height, reach } = BANNERS;
    const g = walked(x, z);
    trunk([x, g - 0.4, z - 0.15], [x, top + 0.9, z - 0.15], 0.15, 0.11, bark(0.6), {
      n: 8,
      tip: 0.4,
      s: 140 + x,
    });
    trunk(
      [x - width / 2 - 0.35, top + 0.12, z - 0.02],
      [x + width / 2 + 0.35, top + 0.06, z - 0.02],
      0.08,
      0.07,
      bark(0.8),
      { n: 6, s: 150 },
    );
    beast([x, top + 1.05, z - 0.15], Math.PI, -0.1, 0.7);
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
  pyre(out);
  [...CORNERS, ...BOULDERS].forEach(b => rock(out, walked, [...b], 5));
  totems();
  bulwarks();
  litter();
  heaps();
  TROPHIES.forEach(([at, yaw, k]) => beast(at, yaw, -0.2, k));
  banners(out);
  // The duel's ring: stones sunk to their tops in the sand.
  for (let i = 0; i < RING.n; i++) {
    const h = (k: number) => hash(i, k, 349);
    const a = (2 * Math.PI * (i + 0.3 * h(0))) / RING.n;
    const r = RING.r + 0.35 * (h(1) - 0.5);
    const size = RING.size * (0.75 + 0.5 * h(2));
    const at = [61 + r * Math.cos(a), 36 + r * Math.sin(a), size, 0.4];
    rock(out, walked, [...at, 420 + i, -0.33], 1);
  }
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
