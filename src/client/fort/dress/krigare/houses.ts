// The Krigare's lesser buildings: walls of logs on field stone; flat ones under turf behind a log's edge, those nobody
// climbs under steep shingles and turf. Their rooms: posts, a wainscot of split logs.
import { TEX } from '../../../../shared/types';
import type { House } from '../../../../shared/fort/houses';
import type { Vec3 } from '../../../mesh';
import { lid, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { frame, laid } from '../../../yard/kit';
import { cornersOf, inside, innerOf, planOf } from '../../house';
import { LOGS, STONE, log } from './wall';
import type { Stuff } from '../../stuff';
import { hip } from '../roof';
import type { Row } from '../roof';
import { beam, offWest, onFace, plinth, shell, strip, upright } from '../walls';
import { hall, laidUp, logOf } from './hall';
import { band, laidBark, prow, skull, pole } from './logs';

/** The rooms' side: planks, posts, a rail. */
const lined = (s: Stuff, h: House) => {
  // Broad boards, long.
  const wall = s.of('render', 0.62);
  laidBark(wall, 0, 0.42, () => inside(wall, h));
  const timber = s.of('wood', 0.75);
  for (let i = 0; i + 1 < h.ys.length; i += 2) {
    const [y0, y1] = [h.ys[i], h.ys[i + 1]];
    for (const [side, at, a, b] of innerOf(h)) {
      const k: Ink = { ...timber, to: onFace(at) };
      const holes = h.holes[side] ?? [];
      const n = Math.max(2, Math.round((b - a) / 2.4));
      const off = (p: number, q: number, lo: number, hi: number) =>
        holes.some(o => o[1] > p - 0.14 && o[0] < q + 0.14 && o[3] > lo && o[2] < hi);
      for (let j = 0; j <= n; j++) {
        const u = a + 0.1 + ((b - a - 0.2) * j) / n;
        if (!off(u, u, y0, y1)) {
          upright(k, () => strip(k, [u - 0.1, y0], [u + 0.1, y1], 0.02));
        }
        const v = a + 0.1 + ((b - a - 0.2) * (j + 1)) / n;
        if (j < n && !off(u, v, y0, y0 + 1.1)) {
          strip({ ...k, w: k.w - 0.3 }, [u + 0.1, y0], [v - 0.1, y0 + 0.5], 0.014);
          strip({ ...k, w: k.w - 0.12 }, [u + 0.1, y0 + 0.53], [v - 0.1, y0 + 1.05], 0.014);
        }
      }
    }
  }
};

/** Walls of logs up to `y`, their corners' posts banded, a base of stone under those on the ground. */
const logged = (s: Stuff, h: House, y: number) => {
  const [wall, timber] = [s.of('render', 0.95), s.of('wood', 0.8)];
  const y0 = h.ys[0];
  laidBark(wall, y0, logOf(y0, y), () => shell(wall, timber, h, laidUp(y0, y)));
  if (y0 === 0) {
    plinth(s.of('bunker', 0.95), h, [
      [0.15, 0],
      [0.15, 0.45],
      [0.12, 0.72],
      [0, 0.8],
    ]);
  }
  for (const c of cornersOf(h)) {
    const [x, z, n, m] = c[Math.floor(c.length / 2)];
    const g = Math.hypot(n, m) || 1;
    const at = (q: number): Vec3 => [x - (0.2 * n) / g, q, z - (0.2 * m) / g];
    pole(timber, [at(y0), at(y)], 0.3, 9);
    for (const q of [y0 + 0.5, y - 0.7]) {
      pole(s.of('iron', 0.9, TEX.METAL), [at(q - 0.08), at(q + 0.08)], 0.325, 9);
    }
  }
};

/** A flat roof one walks on: a log round its edge, turf inside it, all level. */
const flat = (s: Stuff, h: House) => {
  const [plan, y] = [planOf(h), h.top];
  beam(s.of('wood', 0.95), h, y - 0.16, 0.16, 0.17);
  beam(s.of('wood', 0.7), h, y - 0.5, 0.12, 0.1);
  swept(s.own(0.95, TEX.STONE), offWest(h), [
    [0.1, y - 0.03],
    [0.02, y + 0.03],
    [-0.2, y + 0.04],
    [-0.4, y + 0.004],
  ]);
  lid(
    s.own(0.9, TEX.STONE),
    plan.slice(0, -1).map(([x, z, n, m]) => [x - (n < -0.99 ? 0 : 0.4) * n, z - 0.4 * m]),
    y + 0.004,
  );
};

/** A steep roof, its ridge along x, `rise` high, `out` its overhang; prows at the ridge's ends, a skull on each hip. */
const steep = (s: Stuff, h: House, y: number, out: number, rise: number) => {
  const half = (h.z1 - h.z0) / 2;
  const in_ = Math.min(half * 0.85, (h.x1 - h.x0) / 2 - 0.4);
  const timber = s.of('wood', 0.85);
  const rows: Row[] = [
    [0.1, 0.1, y + 0.3],
    [-out + 0.05, -out + 0.05, y - 0.1],
    [-out, -out, y + 0.06],
    [in_ * 0.12, half * 0.15, y + 0.24 + rise * 0.24],
    [in_ * 0.55, half * 0.58, y + 0.24 + rise * 0.6],
    [in_, half - 0.02, y + 0.24 + rise],
  ];
  hip(
    h,
    rows,
    (_, r) => (r < 2 ? timber : r === 2 ? s.of('wood', 0.75) : s.own(0.95, TEX.STONE)),
    4,
  );
  const mid = (h.z0 + h.z1) / 2;
  const top = y + 0.3 + rise;
  const [a, b] = [h.x0 + in_ - 0.3, h.x1 - in_ + 0.3];
  pole(
    timber,
    [
      [a, top, mid],
      [b, top, mid],
    ],
    0.16,
    7,
  );
  for (const [x, e] of [
    [a, -1],
    [b, 1],
  ]) {
    prow(
      timber,
      [
        [x, top, mid],
        [x + e * 0.5, top + 0.25, mid],
        [x + e * 0.8, top + 0.75, mid],
        [x + e * 0.7, top + 1.15, mid],
      ],
      0.17,
    );
  }
  // Poles that hold the turf.
  for (const w of [-1, 1]) {
    const z = mid + w * half * 0.62;
    const u = y + 0.34 + rise * 0.42;
    pole(
      timber,
      [
        [h.x0 + in_ * 0.2, u, z],
        [h.x1 - in_ * 0.2, u, z],
      ],
      0.09,
      5,
    );
  }
};

/** A skull over a door: on the face at `at`, turned by `yaw`. */
const over = (s: Stuff, at: Vec3, yaw: number, k: number) => {
  const f = frame(at, yaw);
  skull(s, ([a, b, c]) => f([a, b, -c]), k);
};

export const house = (_: number[], s: Stuff, h: House): boolean => {
  switch (h.name) {
    case 'hq':
      hall(s, h);
      lined(s, h);
      break;
    case 'barracks':
      logged(s, h, h.top);
      lined(s, h);
      flat(s, h);
      over(s, [h.x1 + 0.12, 3.05, 12.2], -Math.PI / 2, 0.9);
      break;
    case 'radio':
      logged(s, h, h.top);
      lined(s, h);
      flat(s, h);
      break;
    case 'mess':
      logged(s, h, h.top);
      lined(s, h);
      steep(s, h, 3.55, 0.6, 3);
      break;
    case 'shelter':
      // Stone to the eaves, iron round it: the strong room.
      shell(s.of('bunker', 1.05), s.of('wood', 0.8), h, [
        [0.12, 0],
        [0.06, 1.4],
        [0, 2.6],
        [0, h.top],
      ]);
      band(s, planOf(h), 2.85, 0.02, 0.1);
      inside(s.of('bunker', 0.9), h);
      steep(s, h, 3.35, 0.5, 2.4);
      break;
    case 'lodge':
      logged(s, h, h.top);
      steep(s, h, 2.95, 0.5, 2);
      over(s, [h.x0 - 0.12, 2.55, h.z1 - 1.5], Math.PI / 2, 0.75);
      break;
    case 'loft':
      logged(s, h, h.top);
      lined(s, h);
      steep(s, h, 7.65, 0.35, 1.4);
      laid(
        s.of('room', 0.9),
        [
          [h.x0 + h.t, h.z0 + h.t],
          [h.x1 - h.t, h.z0 + h.t],
          [h.x1 - h.t, h.z1 - h.t],
          [h.x0 + h.t, h.z1 - h.t],
        ],
        h.ys[0] + 0.008,
      );
      // The wall under it, between the curtain's stretches.
      for (let i = 0, n = Math.round((h.z1 - h.z0) / LOGS.step); i < n; i++) {
        const z = h.z0 + ((h.z1 - h.z0) * (i + 0.5)) / n;
        log(s, h.x0, z, Math.PI, STONE - 0.12, h.ys[0]);
      }
      break;
  }
  return true;
};
