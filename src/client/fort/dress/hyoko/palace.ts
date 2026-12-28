// The officer's building as the Hyoko's: two tiers of swept roofs, a plaster and timber hall on a stone base,
// screens lit from inside, a small roof over its door.
import { HQ } from '../../../../shared/fort/data';
import type { House } from '../../../../shared/fort/houses';
import { TEX } from '../../../../shared/types';
import { roundBox, swept, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { slab } from '../../../yard/kit';
import { inside } from '../../house';
import type { Face } from '../../house';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import type { Row } from '../roof';
import { bays, beam, glowing, onFace, plinth, shell, strip, upright } from '../walls';
import { PAPER } from './data';
import { ridge, tiled } from './roofs';

/** The upper tier: how far in from the walls, its foot, its eave, its ridge. */
const TIER = { in: 6, y0: 9.4, eave: 11.3, ridge: 14.1 } as const;

/** A sliding screen on a face, its paper lit from behind and its lattice. */
const screen = (s: Stuff, at: Face, a: number, b: number, y0: number, y1: number, k = 1) => {
  const to = onFace(at);
  const timber: Ink = { ...s.of('wood', 0.75), to };
  glowing(
    timber,
    PAPER.map(c => c * k),
    ink => strip(ink, [a, y0], [b, y1], 0.02),
  );
  const n = Math.max(2, Math.round((b - a) / 0.45));
  for (let i = 1; i < n; i++) {
    const x = a + ((b - a) * i) / n;
    strip(timber, [x - 0.025, y0], [x + 0.025, y1], 0.035);
  }
  for (const y of [(2 * y0 + y1) / 3, (y0 + 2 * y1) / 3]) {
    strip(timber, [a, y - 0.025], [b, y + 0.025], 0.04);
  }
  // Its frame, that stands out.
  for (const y of [y0, y1]) {
    slab(timber, [a - 0.05, y - 0.05, 0], [b + 0.05, y + 0.05, 0.08], 0.02);
  }
  for (const x of [a, b]) {
    slab(timber, [x - 0.05, y0, 0], [x + 0.05, y1, 0.08], 0.02);
  }
};

export const palace = (s: Stuff, h: House): true => {
  const [plaster, timber] = [s.of('render', 1), s.of('wood', 0.8)];
  shell(plaster, timber, h, [
    [0, 0],
    [0, HQ.top],
  ]);
  inside(s.of('render', 0.92), h);
  plinth(s.of('bunker', 0.9), h, [
    [0.14, 0],
    [0.1, 0.5],
    [0.05, 1],
    [0, 1.05],
  ]);
  for (const [y, t] of [
    [2.66, 0.1],
    [3.45, 0.13],
    [6.2, 0.12],
  ]) {
    beam(timber, h, y, t, 0.09);
  }
  bays(h, 2.1).forEach(({ at, p, q, open }, i) => {
    const k: Ink = { ...timber, to: onFace(at) };
    for (const [y0, y1] of [
      [1.02, 3.4],
      [3.5, 6.6],
    ]) {
      if (!open(y0, y1, -0.1) || !open(y0, y1, 0)) {
        upright(k, () => slab(k, [p - 0.11, y0, -0.02], [p + 0.11, y1, 0.1], 0.03));
      }
      if (!open(y0, y1, 0.25) && chance(i, y0) < 0.62) {
        const up = y0 > 3;
        screen(
          s,
          at,
          p + 0.28,
          q - 0.28,
          up ? 4 : 1.35,
          up ? 5.75 : 2.4,
          0.6 + 0.5 * chance(i, 5, y0),
        );
      }
    }
  });
  // The great roof, up to the upper tier's foot.
  const great: Row[] = [
    [0, 0, 7.25, 0.3],
    [2.2, 2.2, 7.85, 0.1],
    [4.4, 4.4, 8.7],
    [TIER.in, TIER.in, TIER.y0 + 0.12],
  ];
  tiled(s, h, { y: 6.55, out: 1.5, lift: 0.75, rows: great });
  // The tier: a lit storey under a gabled roof.
  const t = {
    x0: h.x0 + TIER.in,
    x1: h.x1 - TIER.in,
    z0: h.z0 + TIER.in,
    z1: h.z1 - TIER.in,
  };
  swept(plaster, roundBox(t.x0, t.x1, t.z0, t.z1, 0), [
    [0, TIER.y0],
    [0, TIER.eave + 0.2],
  ]);
  const faces: [Face, number, number][] = [
    [{ x: true, f: t.z1, way: 1 }, t.x0, t.x1],
    [{ x: true, f: t.z0, way: -1 }, t.x0, t.x1],
    [{ x: false, f: t.x0, way: -1 }, t.z0, t.z1],
    [{ x: false, f: t.x1, way: 1 }, t.z0, t.z1],
  ];
  for (const [at, a, b] of faces) {
    const n = Math.round((b - a) / 2);
    const k: Ink = { ...timber, to: onFace(at) };
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      slab(k, [x - 0.12, TIER.y0, -0.02], [x + 0.12, TIER.eave + 0.2, 0.1], 0.03);
      if (i < n) {
        screen(s, at, x + 0.3, x + (b - a) / n - 0.3, TIER.y0 + 0.6, TIER.eave - 0.2, 0.8);
      }
    }
    slab(k, [a, TIER.y0 + 0.28, -0.02], [b, TIER.y0 + 0.46, 0.14], 0.03);
  }
  const half = (t.z1 - t.z0) / 2;
  tiled(s, t, {
    y: TIER.eave,
    out: 1.35,
    lift: 0.7,
    rows: [
      [0.2, 0.2, 12.05, 0.25],
      [1, 1.2, 12.7],
      [1.05, 2.2, 13.4],
      [1.1, half - 0.02, TIER.ridge],
    ],
  });
  const mid = (t.z0 + t.z1) / 2;
  ridge(s, [t.x0 + 1, TIER.ridge + 0.1, mid], [t.x1 - 1, TIER.ridge + 0.1, mid], 0.2);
  // The roof over the door, on two brackets.
  const porch = { x0: 17.2, x1: 20.8, z0: h.z1 - 0.6, z1: h.z1 + 0.9 };
  tiled(s, porch, {
    y: 3.75,
    out: 0.4,
    lift: 0.3,
    rows: [
      [0.5, 0.35, 4.25, 0.1],
      [0.7, 0.74, 4.7],
    ],
    step: 0.4,
  });
  ridge(s, [18, 4.75, (porch.z0 + porch.z1) / 2], [20, 4.75, (porch.z0 + porch.z1) / 2], 0.1);
  for (const x of [17.4, 20.6]) {
    tube(
      s.of('wood', 0.8, TEX.WOOD),
      [
        [x, 2.95, h.z1],
        [x, 3.35, h.z1 + 0.35],
        [x, 3.78, h.z1 + 0.85],
      ],
      0.09,
      6,
    );
  }
  return true;
};
