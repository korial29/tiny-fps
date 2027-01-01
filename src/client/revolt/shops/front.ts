// A looted shop's front: piers, a riser, joinery round what was its glass, teeth of glass left in it, its bars,
// its shutter or its boards, its sign and its cloth. The room behind is inside.ts's.
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, DULL, LACQUER, NOTHING, dice, mottle, paint, scale, within } from '../kit';
import type { Dice, Dye, Rgb, Site } from '../kit';
import { burnt } from '../cars/car';
import { CLOTH } from '../../../shared/revolt/solids';
import { H, TRADES, shaded } from './data';
import type { Bay, Front } from './data';
import { frontOf, mirrored } from './frame';
import { inside } from './inside';
import { icon } from './signs';

/** Paint worn and grimed: darker low down and in patches. */
export const worn =
  (rgb: Rgb, seed: number): Dye =>
  ([x, y, z]) => {
    const k = 0.72 + 0.42 * mottle([x, y, z], 0.9, seed) + 0.1 * mottle([x, y, z], 0.16, seed + 2);
    return scale(rgb, k * Math.min(1, 0.55 + y * 0.35));
  };

/** What is left of a pane: teeth round its frame, longer in the corners. */
const teeth = (k: Ink, a: number, b: number, y0: number, y1: number, o: number, d: Dice) => {
  const go = (p: (t: number, e: number) => Vec3, l: number) => {
    for (let t = 0; t < l;) {
      const w = d(0.08, 0.26);
      const end = Math.min(l, t + w);
      const corner = Math.min(t, l - end) < 0.35 ? 2.1 : 1;
      if (d() > 0.16) {
        const tip = p(t + w * d(0.1, 0.9), corner * d(0.05, 0.34));
        const [q, r] = [p(t, 0), p(end, 0)];
        for (const e of [-9, 9]) {
          facet(k, [q, r, tip], [q[0], q[1] + 0.01, o + e]);
        }
      }
      t = end;
    }
  };
  go((t, e) => [a + t, y0 + e, o], b - a);
  go((t, e) => [a + t, y1 - e, o], b - a);
  go((t, e) => [a + e, y0 + t, o], y1 - y0);
  go((t, e) => [b - e, y0 + t, o], y1 - y0);
};

/** Upright bars and two rails, a few bent aside by whatever they pulled on. */
const bars = (k: Ink, a: number, b: number, y0: number, y1: number, d: Dice, coarse = false) => {
  const n = Math.round((b - a) / (coarse ? 0.24 : 0.16));
  const at = a + (b - a) * d(0.3, 0.7);
  for (let i = 1; i < n; i++) {
    const x = a + ((b - a) * i) / n;
    const pull = Math.exp(-(((x - at) / 0.32) ** 2)) * 0.14 * (x < at ? -1 : 1);
    tube(
      k,
      Array.from({ length: coarse ? 3 : 7 }, (_, j): Vec3 => {
        const t = j / (coarse ? 2 : 6);
        const s = Math.sin(Math.PI * t);
        return [x + pull * s, y0 + (y1 - y0) * t, 0.03 + Math.abs(pull) * 0.5 * s];
      }),
      0.014,
      coarse ? 3 : 5,
    );
  }
  for (const y of [y0 + 0.14, y1 - 0.14]) {
    rod(k, [a, y, 0.03], [b, y, 0.03], 0.02, 6);
  }
};

/** A roll shutter's slats from the head down to `low`, its foot torn up in the middle and curled out. */
const shutter = (
  k: Ink,
  a: number,
  b: number,
  low: number,
  head: number,
  torn: number,
  flip: boolean,
  at: number,
  coarse = false,
) => {
  const m = coarse ? 6 : Math.max(8, Math.round((head - low) / 0.05));
  sheet(
    k,
    14,
    m,
    (i, j) => {
      const x = a + ((b - a) * i) / 14;
      const t = 1 - j / m;
      const lift = torn * Math.exp(-(((x - at) / 0.75) ** 2));
      const y = head - (head - low - lift) * t;
      return [x, y, 0.035 + (j % 2 && !coarse ? 0.016 : 0) + lift * 0.4 * t ** 5];
    },
    { flip },
  );
};

/** Planks nailed across, each its own slant. */
const boards = (
  s: Site,
  f: (ink: Ink) => Ink,
  a: number,
  b: number,
  y0: number,
  y1: number,
  d: Dice,
) => {
  for (let y = y0 + 0.14; y < y1; y += d(0.24, 0.36)) {
    const [p, q] = [d(-0.09, 0.09), d(-0.09, 0.09)];
    const k = f(paint(s.out, worn(scale([0.3, 0.2, 0.1], d(0.7, 1.15)), 3 + y)));
    const [u, v] = [a - d(0, 0.1), b + d(0, 0.1)];
    const h = 0.1;
    const o = d(0.05, 0.08);
    const at = (x: number, dy: number, e: number): Vec3 => [
      x,
      y + (x < (a + b) / 2 ? p : q) + dy,
      e,
    ];
    facet(k, [at(u, -h, o), at(v, -h, o), at(v, h, o), at(u, h, o)], [(a + b) / 2, y, 0]);
    facet(k, [at(u, h, o), at(v, h, o), at(v, h, 0.02), at(u, h, 0.02)], [(a + b) / 2, y, 0.03]);
    facet(
      k,
      [at(u, -h, o), at(v, -h, o), at(v, -h, 0.02), at(u, -h, 0.02)],
      [(a + b) / 2, y, 0.03],
    );
    for (const x of s.coarse ? [] : [u + 0.1, v - 0.1]) {
      rod(f(paint(s.out, [0.2, 0.2, 0.2], CHROME)), at(x, 0, o), at(x, 0, o + 0.01), 0.018, 6);
    }
  }
};

/** A cloth awning on hoops: bowed, its valance scalloped, a tear hanging where it was pulled. */
const awning = (
  s: Site,
  f: (ink: Ink) => Ink,
  a: number,
  b: number,
  y: number,
  rgb: Rgb,
  flip: boolean,
  d: Dice,
) => {
  const pale: Rgb = [0.5, 0.46, 0.38];
  const n = Math.round((b - a) / (s.coarse ? 0.4 : 0.16));
  const m = s.coarse ? 4 : 8;
  const [deep, drop] = [1.05, 0.62];
  const rip = d(0.25, 0.75);
  const at = (i: number, t: number): Vec3 => {
    const u = i / n;
    const x = a + (b - a) * u;
    const c = (t * Math.PI) / 2;
    const sag = 0.05 * Math.sin(u * Math.PI * 3) ** 2 * Math.sin(Math.PI * t);
    return [x, y - drop * (1 - Math.cos(c)) - sag, 0.04 + deep * Math.sin(c)];
  };
  const inks = [paint(s.out, worn(rgb, 8)), paint(s.out, worn(pale, 9))].map(f);
  for (const over of [flip, !flip]) {
    sheet(
      (i, j) =>
        Math.abs(i / n - rip) < 0.05 && j > m / 2 - 1
          ? { ...inks[0], out: [] }
          : inks[Math.floor(i / 2) % 2],
      n,
      m,
      (i, j) => at(i, j / m),
      { flip: over },
    );
    sheet(
      (i: number) => inks[Math.floor(i / 2) % 2],
      n,
      3,
      (i, j) => {
        const [x, y0, o] = at(i, 1);
        const scallop = 0.13 + 0.05 * Math.abs(Math.sin((i * Math.PI) / 2));
        return [x, y0 - (scallop * j) / 3, o + 0.01 * j];
      },
      { flip: over },
    );
  }
  const iron = f(paint(s.out, [0.05, 0.05, 0.05]));
  for (const u of [0, 0.5, 1]) {
    tube(
      iron,
      Array.from({ length: 7 }, (_, j): Vec3 => {
        const [x, h, o] = at(Math.round(u * n), j / 6);
        return [x, h - 0.03, o];
      }),
      0.018,
      5,
    );
    const [x, h, o] = at(Math.round(u * n), 1);
    rod(iron, [x, h - 0.03, o], [x, h - 0.1, 0.03], 0.014, 5);
  }
};

export const bayOf = (s: Site, it: Front, b: Bay, seed: number) => {
  const d = dice(seed);
  const to = frontOf(it);
  const flip = mirrored(it);
  const f = (k: Ink): Ink => ({ ...k, to: k.to ? within(to, k.to) : to });
  const { wood, cloth } = TRADES[b.trade];
  const black = b.state === 'burnt';
  const joinery = f(paint(s.out, black ? burnt(seed) : worn(wood, seed), black ? DULL : LACQUER));
  const stone = f(s.of(ARCH.PODIUM, 'far', black ? 0.5 : 1));
  const { riser, head, fascia } = H;
  const [a, c] = [b.a, b.b];
  const mid = (a + c) / 2;
  inside(s, it, b, seed);
  // The riser, its piers, the head over the glass.
  slab(stone, [a, 0, -0.16], [c, riser - 0.06, 0.05], 0.03);
  slab(joinery, [a, riser - 0.06, -0.14], [c, riser, 0.1], 0.025);
  for (const x of [a, c]) {
    const e = x === a ? 1 : -1;
    slab(
      joinery,
      [Math.min(x, x + e * 0.14), 0, -0.14],
      [Math.max(x, x + e * 0.14), head, 0.07],
      0.03,
    );
  }
  slab(joinery, [a, head, -0.2], [c, head + 0.1, 0.1], 0.03);
  // The sign's board: bowed out, a cornice over it.
  const board = f(
    paint(s.out, black ? burnt(seed + 1) : worn(wood, seed + 1), black ? DULL : LACQUER),
  );
  const face = (y: number) => {
    const t = (y - head - 0.1) / (fascia - head - 0.1);
    return 0.06 + 0.07 * Math.sin(Math.PI * t) + 0.02;
  };
  sheet(
    board,
    1,
    6,
    (i, j) => {
      const y = head + 0.1 + ((fascia - head - 0.1) * j) / 6;
      return [i ? c : a, y, face(y)];
    },
    { flip },
  );
  for (const x of [a, c]) {
    facet(
      board,
      Array.from({ length: 7 }, (_, j): Vec3 => {
        const y = head + 0.1 + ((fascia - head - 0.1) * j) / 6;
        return [x, y, face(y)];
      }).concat([
        [x, fascia, 0],
        [x, head + 0.1, 0],
      ]),
      [mid, head + 0.3, 0],
    );
  }
  slab(stone, [a - 0.05, fascia, -0.05], [c + 0.05, fascia + 0.12, 0.2], 0.04);
  icon(s, f, b, mid, (head + 0.1 + fascia) / 2, 0.16, seed);

  // The window's posts: a door bay at one end.
  const doorAt = d() > 0.5 ? a + 0.14 : c - 0.14 - 0.95;
  const posts = [doorAt, doorAt + 0.95, ...(c - a > 4 ? [mid] : [])].filter(
    x => x > a + 0.2 && x < c - 0.2,
  );
  for (const x of posts) {
    slab(joinery, [x - 0.04, riser, -0.1], [x + 0.04, head, 0.03], 0.02);
  }
  rod(joinery, [a + 0.14, head - 0.5, -0.03], [c - 0.14, head - 0.5, -0.03], 0.03, 6);
  const stops = [a + 0.14, ...[...posts].sort((p, q) => p - q), c - 0.14];
  const pane = s.coarse ? NOTHING : f(paint(s.out, [0.12, 0.16, 0.17], LACQUER));
  if (b.state !== 'shut') {
    for (let i = 0; i + 1 < stops.length; i++) {
      teeth(pane, stops[i] + 0.03, stops[i + 1] - 0.03, riser, head - 0.52, -0.05, d);
      teeth(pane, stops[i] + 0.03, stops[i + 1] - 0.03, head - 0.47, head, -0.05, d);
    }
  }
  const iron = f(
    paint(s.out, black ? burnt(seed + 4) : ([0.1, 0.1, 0.105] as Rgb), black ? DULL : CHROME),
  );
  // A slat's groove is darker than its swell, which a far lamp does not show.
  const steel = worn([0.27, 0.28, 0.29], seed + 6);
  const slats = f(
    paint(s.out, (p, n) =>
      scale(
        typeof steel === 'function' ? steel(p, n) : steel,
        s.coarse ? 0.85 : 0.8 + 0.3 * Math.cos(((H.head - p[1]) * Math.PI) / 0.05),
      ),
    ),
  );
  if (b.state === 'bars' || b.state === 'burnt') {
    bars(iron, a + 0.14, c - 0.14, riser, head, d, s.coarse);
  } else if (b.state === 'torn') {
    bars(iron, a + 0.14, c - 0.14, riser, head, d, s.coarse);
    shutter(slats, a + 0.1, c - 0.1, 1.55, head, 0.6, flip, a + (c - a) * d(0.3, 0.7), s.coarse);
  } else if (b.state === 'shut') {
    shutter(
      slats,
      a + 0.1,
      c - 0.1,
      riser,
      head,
      d(0.1, 0.24),
      flip,
      a + (c - a) * d(0.2, 0.8),
      s.coarse,
    );
  } else {
    boards(s, f, a + 0.1, c - 0.1, riser, head, d);
  }
  if (shaded(it, b)) {
    awning(s, f, a + 0.05, c - 0.05, CLOTH.top + 0.04, cloth, flip, d);
  }
};
