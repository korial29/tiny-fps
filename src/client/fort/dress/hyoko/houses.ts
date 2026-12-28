// The Hyoko's lesser buildings: plaster in timber on dark stone; flat ones under snow with a tiled skirt, those nobody
// climbs under hipped roofs; a white storehouse for the shelter. Their rooms: posts, a rail, a dado of boards.
import type { House } from '../../../../shared/fort/houses';
import { lid, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { laid, slab } from '../../../yard/kit';
import { inside, innerOf, planOf } from '../../house';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import type { Row } from '../roof';
import { bays, beam, offWest, onFace, plinth, shell, strip, upright } from '../walls';
import { snowInk } from './data';
import { palace, screen } from './palace';
import { ridge, tiled } from './roofs';

/** Posts and a rail on the rooms' side, boards under it. */
const lined = (s: Stuff, h: House) => {
  inside(s.of('render', 0.92), h);
  const timber = s.of('wood', 0.75);
  for (let i = 0; i + 1 < h.ys.length; i += 2) {
    const [y0, y1] = [h.ys[i], h.ys[i + 1]];
    for (const [side, at, a, b] of innerOf(h)) {
      const k: Ink = { ...timber, to: onFace(at) };
      const holes = h.holes[side] ?? [];
      const n = Math.max(2, Math.round((b - a) / 2));
      const off = (p: number, q: number, lo: number, hi: number) =>
        holes.some(o => o[1] > p - 0.12 && o[0] < q + 0.12 && o[3] > lo && o[2] < hi);
      for (let j = 0; j <= n; j++) {
        const u = a + 0.08 + ((b - a - 0.16) * j) / n;
        if (!off(u, u, y0, y1)) {
          upright(k, () => strip(k, [u - 0.08, y0], [u + 0.08, y1], 0.02));
        }
        const v = a + 0.08 + ((b - a - 0.16) * (j + 1)) / n;
        if (j < n && !off(u, v, y0, y0 + 0.9)) {
          strip({ ...k, w: k.w - 0.3 }, [u + 0.08, y0], [v - 0.08, y0 + 0.86], 0.012);
        }
        if (j < n && !off(u, v, y0 + 2.4, y0 + 2.6)) {
          strip(k, [u + 0.08, y0 + 2.44], [v - 0.08, y0 + 2.58], 0.016);
        }
      }
    }
  }
};

/** The loft's own floor over the roof it stands on, under the pane's splinters (weak/window.ts). */
const boards = (s: Stuff, { x0, x1, z0, z1, t, ys }: House) =>
  laid(
    s.of('room', 0.8),
    [
      [x0 + t, z0 + t],
      [x1 - t, z0 + t],
      [x1 - t, z1 - t],
      [x0 + t, z1 - t],
    ],
    ys[0] + 0.008,
  );

/** The outside: base, posts, beams at `rails`, a lit screen in some bays. */
const framed = (s: Stuff, h: House, rails: readonly number[], lit: number) => {
  const [plaster, timber] = [s.of('render', 0.95), s.of('wood', 0.8)];
  const y0 = h.ys[0];
  shell(plaster, timber, h, [
    [0, y0],
    [0, h.top],
  ]);
  if (y0 === 0) {
    plinth(s.of('bunker', 0.9), h, [
      [0.14, 0],
      [0.09, 0.45],
      [0.04, 0.8],
      [0, 0.84],
    ]);
  }
  rails.forEach(y => beam(timber, h, y, 0.09, 0.08));
  bays(h, 2).forEach(({ at, p, q, open }, i) => {
    const k: Ink = { ...timber, to: onFace(at) };
    const foot = y0 || 0.8;
    if (!open(y0, h.top, -0.1) || !open(y0, h.top, 0)) {
      upright(k, () => slab(k, [p - 0.09, foot, -0.02], [p + 0.09, h.top - 0.3, 0.09], 0.03));
    }
    if (y0 === 0 && !open(0, h.top, 0.3) && chance(i, p, 9) < lit) {
      screen(s, at, p + 0.3, q - 0.3, 1.2, 2.2, 0.5);
    }
  });
};

/** A flat roof one walks on: a tiled skirt round it, snow over it to its edge. */
const flat = (s: Stuff, h: House) => {
  const plan = planOf(h);
  const y = h.top;
  swept(s.of('wood', 0.65), plan, [
    [0, y - 0.56],
    [0.36, y - 0.5],
  ]);
  swept(s.of('iron', 1), plan, [
    [0.36, y - 0.5],
    [0.4, y - 0.46],
    [0.4, y - 0.36],
    [0.02, y - 0.06],
  ]);
  swept(s.own(...snowInk), offWest(h), [
    [0.24, y - 0.24],
    [0.22, y - 0.12],
    [0.05, y + 0.02],
    [-0.12, y + 0.05],
    [-0.3, y + 0.004],
  ]);
  lid(
    s.own(0.8, snowInk[1]),
    plan.slice(0, -1).map(([x, z, n, m]) => [x - (n < -0.99 ? 0 : 0.3) * n, z - 0.3 * m]),
    y + 0.004,
  );
};

/** A hipped roof with a ridge along x, `rise` high; `out` its overhang. */
const hipped = (s: Stuff, h: House, y: number, out: number, rise: number, lift: number) => {
  const half = (h.z1 - h.z0) / 2;
  const across = Math.min(half, (h.x1 - h.x0) / 2);
  const rows: Row[] = [
    [0.1, 0.1, y + 0.2 + rise * 0.16, lift * 0.3],
    [across * 0.45, half * 0.45, y + 0.2 + rise * 0.42],
    [across * 0.8, half - 0.02, y + 0.2 + rise],
  ];
  tiled(s, h, { y, out, lift, rows });
  const [z, top] = [(h.z0 + h.z1) / 2, y + 0.26 + rise];
  const w = h.x1 - h.x0 - 1.6 * across;
  const mid = (h.x0 + h.x1) / 2;
  const l = Math.max(w / 2, 0.3);
  ridge(s, [mid - l, top, z], [mid + l, top, z], 0.13);
};

/** The shelter's storehouse: thick white walls, battered, a band of dark tiles set in them. */
const store = (s: Stuff, h: House) => {
  const [white, dark] = [s.of('render', 1.05), s.of('bunker', 0.9)];
  shell(white, dark, h, [
    [0.06, 0],
    [0, 1.2],
    [0, h.top],
  ]);
  plinth(s.of('iron', 1.1), h, [
    [0.14, 0],
    [0.1, 0.9],
    [0.08, 1.04],
    [0, 1.06],
  ]);
  for (const y of [2.62, 3.1]) {
    beam(white, h, y, 0.08, 0.1);
  }
  inside(s.of('render', 0.9), h);
};

export const house = (_: number[], s: Stuff, h: House): boolean => {
  switch (h.name) {
    case 'hq':
      palace(s, h);
      lined(s, h);
      break;
    case 'barracks':
    case 'radio':
      framed(s, h, [2.62], h.name === 'radio' ? 0.3 : 0.55);
      lined(s, h);
      flat(s, h);
      break;
    case 'mess':
      framed(s, h, [2.62], 0.8);
      lined(s, h);
      hipped(s, h, 3.45, 0.6, 2.7, 0.5);
      break;
    case 'shelter':
      store(s, h);
      hipped(s, h, 3.45, 0.55, 2, 0.35);
      break;
    case 'lodge':
      framed(s, h, [2.5], 0);
      hipped(s, h, 2.95, 0.6, 1.7, 0.4);
      break;
    case 'loft':
      boards(s, h);
      framed(s, h, [7.42], 0);
      lined(s, h);
      hipped(s, h, 7.6, 0.42, 1.3, 0.35);
      break;
  }
  return true;
};
