// The shopping street dressed: every piece at its place, along the avenue, the south street and the garrison's
// forecourt. `land` is drawn at every distance with its shadow; `bare` by the tile, near or far; `near` close by.
import {
  BASIN,
  CANOPY,
  CRATES,
  FLIGHTS,
  HALL,
  MARKET_POSTS,
  ROADS,
  ROAD_LOW,
  STALLS,
} from '../../../shared/revolt/data';
import {
  DECKS,
  MACHINES,
  RAILS,
  RISERS,
  SITE_POSTS,
  SLABS,
  UPPER,
} from '../../../shared/revolt/site';
import { steps } from '../../../shared/revolt/layout';
import { slab } from '../../yard/kit';
import type { Site } from '../kit';
import { LACQUER, dice, paint, pose } from '../kit';
import type { Rgb, To } from '../kit';
import { LOW, SHOPFRONTS } from '../shops/data';
import type { Front } from '../shops/data';
import { frontOf } from '../shops/frame';
import { bayOf } from '../shops/front';
import { houses } from '../shops/house';
import { blade } from '../shops/signs';
import { cloth, glass, mannequin, papers, sacks, trolley, carton } from '../shops/stuff';
import { through } from '../shops/through';
import { bridges } from './bridges';
import { BINS, HYDRANTS, POSTS, SIGNALS, SIGNS, SKIPS, TREES } from '../../../shared/revolt/street';
import { BLADES, OUTSIDE, SACKS, TIPPED_TROLLEY, TROLLEYS } from '../../../shared/revolt/solids';
import { bin, cables, hydrant, post, skip, tree } from './furniture';
import { camp } from './camp';
import { escapes, leavings, tower } from './escapes';
import { feet } from './feet';
import { gables } from './gables';
import { garrison, lobby } from './gate';
import { hall } from './hall';
import { statue } from '../statue/statue';
import { plaza } from './plaza';
import { graffiti, hung } from './marks';
import { barricades, stones } from './riot';
import { sign, signal } from './signs';
import { stack, stalls } from './stalls';
import { back } from './ends';
import { station } from './station';
import { crane, hoist } from './crane';
import { machines } from './machines';
import { site } from './site';
import { walls } from './walls';

/** The height of the ground at (x, z). */
export const floorOf = (x: number, z: number) =>
  ROADS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ? ROAD_LOW : 0;

export interface Places {
  land: Site;
  bare: (x: number, z: number) => Site;
  near: (x: number, z: number) => Site;
  /** In its stead from afar, in few pieces (Site.coarse). */
  far: (x: number, z: number) => Site;
  /** In the shadow maps alone. */
  cast: (x: number, z: number) => Site;
}

const RED: Rgb = [0.38, 0.03, 0.03];
const BLACK: Rgb = [0.02, 0.02, 0.022];
const CREAM: Rgb = [0.44, 0.4, 0.32];
const SPRAY: Rgb = [0.55, 0.05, 0.05];

/** `faction`: whose statue the revolt pulled down (statue/data.ts). */
export function* west(
  { land, bare, near, far, cast }: Places,
  faction?: number,
): Generator<undefined, void, undefined> {
  houses(land);
  yield;
  through(land);
  bridges(land);
  yield;
  garrison(land);
  gables(land);
  for (const on of [near, far]) {
    camp(on(0, 36));
  }
  lobby(land);
  yield;
  for (const on of [near, far]) {
    plaza(on(BASIN.x, BASIN.z));
    hall(on(0, (HALL.z0 + HALL.z1) / 2));
    yield;
    yield* statue(on(BASIN.x, BASIN.z), faction);
    yield;
  }
  yield* statue(cast(BASIN.x, BASIN.z), faction, 'shade');
  for (const on of [near, far]) {
    escapes(on);
    tower(on(1, -31.4));
    station(on(0, -33));
    stalls(on(0, -33));
    // Apart, so that the leader's tower hides the hall from the south though these reach out past it.
    back(on(0, -41));
    stack(on(15.7, -25));
    yield;
  }
  leavings(near(1, -31.4));
  for (const on of [near, far]) {
    site(on(31, -3));
    yield;
    crane(on(40.8, -16.2));
    hoist(on(39, -12));
    machines(on(31, 1));
    yield;
  }
  crane({ ...cast(40.8, -16.2), coarse: true });
  for (const [x0, x1, y0, y1, z0, z1] of [
    ...SLABS,
    ...SITE_POSTS,
    ...RISERS,
    ...UPPER,
    ...DECKS,
    ...RAILS,
    ...FLIGHTS.slice(1).flatMap(steps),
    ...Object.values(MACHINES),
  ]) {
    slab(paint(cast(31, -3).out, [0, 0, 0]), [x0, y0, z0], [x1, y1, z1]);
  }
  for (const [x0, x1, y0, y1, z0, z1] of [...CANOPY, ...MARKET_POSTS, ...STALLS, ...CRATES]) {
    slab(paint(cast(0, -33).out, [0, 0, 0]), [x0, y0, z0], [x1, y1, z1]);
  }
  barricades(near, far, cast);
  yield;
  for (const [i, it] of SHOPFRONTS.entries()) {
    for (const [j, b] of it.bays.entries()) {
      const at = frontOf(it)([(b.a + b.b) / 2, 0, 0.4]);
      for (const on of [near, far]) {
        bayOf(on(at[0], at[2]), it, b, i * 17 + j * 5 + 3);
      }
      // The glass of its window over the pavement, and what was dropped on the way out.
      if (b.state !== 'shut') {
        const [p, q] = [frontOf(it)([b.a, 0, 0.12]), frontOf(it)([b.b, 0, 1.5])];
        glass(near(at[0], at[2]), [p[0], p[2]], [q[0], q[2]], 46, i * 7 + j, 0);
      }
    }
    yield;
  }
  // Blades over the pavements.
  const front = (n: number): Front => SHOPFRONTS[n];
  const fronts: readonly (readonly [number, Front['bays'][number]['trade'], boolean])[] = [
    [0, 'chemist', true],
    [0, 'radio', true],
    [1, 'bar', true],
    [1, 'noodles', true],
    [2, 'jewels', true],
    [3, 'grocer', true],
    [4, 'radio', false],
    [5, 'bakery', true],
    [6, 'bar', true],
    [7, 'noodles', true],
    [8, 'shoes', true],
  ];
  fronts.forEach(([n, trade, lit], i) => {
    const to = frontOf(front(n));
    const [, a, y, big] = BLADES[i];
    const [x, , z] = to([a, 0, 0.5]);
    blade(bare(x, z), to, a, y, trade, lit, big);
  });
  yield;
  for (const p of POSTS) {
    post(land, p);
  }
  TREES.forEach((t, i) => tree(land, t, i));
  for (const h of HYDRANTS) {
    hydrant(bare(h[0], h[1]), h);
  }
  BINS.forEach((b, i) => bin(bare(b[0], b[1]), b, i));
  for (const k of SKIPS) {
    skip(bare(k[0], k[1]), k);
  }
  SACKS.forEach((k, i) => sacks(bare(k[0], k[1]), k, i + 5));
  for (const k of SIGNALS) {
    signal(bare(k[0], k[1]), k);
  }
  for (const k of SIGNS) {
    sign(bare(k[0], k[1]), k);
  }
  cables(land);
  yield;
  // The revolt's drawings and its cloths.
  const draw = (
    n: number,
    face: Front['face'],
    a: number,
    y: number,
    r: number,
    mark: Parameters<typeof graffiti>[2],
    rgb = SPRAY,
  ) => {
    const to = frontOf({ box: LOW[n].box, face, bays: [] });
    const [x, , z] = to([a, 0, 0.5]);
    graffiti(bare(x, z), to, mark, a, y, r, rgb, n * 3 + a);
  };
  draw(1, [2, -1], -39.6, 1.7, 0.7, 'fist');
  draw(0, [2, 1], -39.4, 1.7, 0.75, 'crown', CREAM);
  draw(2, [2, -1], -18, 1.8, 0.85, 'fist');
  draw(2, [2, 1], -21, 1.7, 0.7, 'eye', CREAM);
  draw(4, [2, 1], -19, 1.9, 0.9, 'flame', [0.5, 0.2, 0.03]);
  draw(3, [2, 1], -22, 1.8, 0.8, 'crown');
  draw(5, [2, -1], -8, 1.8, 0.8, 'eye');
  draw(7, [0, -1], 16.4, 1.9, 0.75, 'fist');
  draw(5, [0, 1], 18.6, 1.8, 0.7, 'flame', CREAM);
  const cloths: readonly (readonly [
    number,
    Front['face'],
    number,
    number,
    number,
    number,
    Rgb,
    Parameters<typeof graffiti>[2],
  ])[] = [
    [1, [0, 1], 15.1, 5, 1.9, 1.45, RED, 'fist'],
    [4, [0, -1], -13.5, 4.5, 2, 1.1, BLACK, 'flame'],
    [0, [0, 1], -17.6, 5, 0, 0, RED, 'eye'],
    [5, [2, 1], -11.9, 3.85, 1.4, 1.5, RED, 'fist'],
    [8, [2, 1], 19.1, 5, 1.7, 2.2, BLACK, 'crown'],
  ];
  walls(near);
  walls(far);
  feet(near, far);
  yield;
  cloths.forEach(([n, face, a, top, w, h, rgb, mark], i) => {
    if (w) {
      const to = frontOf({ box: LOW[n].box, face, bays: [] });
      const [x, , z] = to([a, 0, 0.5]);
      hung(bare(x, z), to, a, top, w, h, rgb, mark, i);
    }
  });
  yield;
  // On the ground: papers, stones, goods, a trolley, two figures out of a window.
  const d = dice(910);
  const patches: readonly (readonly [number, number, number, number])[] = [
    [-37.6, -27, -19, -7],
    [-37.6, -25.4, -7, 5],
    [-37.6, -25.4, 5, 15],
    [-37.6, -25.4, 15, 26],
    [-25, -13, 20.5, 27],
    [-13, 0, 20.5, 28],
    [0, 14, 20.5, 28],
    [-12, 0, 0, 13],
    [0, 12, 0, 13],
  ];
  patches.forEach(([x0, x1, z0, z1], i) => {
    const s = near((x0 + x1) / 2, (z0 + z1) / 2);
    papers(s, [x0, z0], [x1, z1], 15, i + 31, floorOf);
    stones(s, x0, x1, z0, z1, 26, i + 51, floorOf);
  });
  {
    const [x, y, z, yaw] = TROLLEYS[1];
    trolley(bare(x, z), pose([x, y, z], yaw));
  }
  const [tx, tz, lean] = TIPPED_TROLLEY;
  const over = pose([tx, 0.28, tz], lean);
  trolley(bare(tx, tz), ([x, y, z]) => over([y - 0.5, x, z]));
  const figure = ([x, z]: readonly number[]) => {
    const site = bare(x, z);
    return paint(site.out, [0.44, 0.38, 0.32], LACQUER);
  };
  const lying = (x: number, z: number, yaw: number): To => {
    const at = pose([x, 0.13, z], yaw);
    return ([p, q, r]) => at([p, r, q]);
  };
  mannequin(figure([-26.4, -5.9]), lying(-26.6, -6.4, 0.5), 0);
  mannequin(figure([-36.9, 8]), lying(-36.8, 7.3, -0.3), 0, false);
  mannequin(figure(OUTSIDE), pose([OUTSIDE[0], 0, OUTSIDE[1]], OUTSIDE[2]), 0);
  for (let i = 0; i < 9; i++) {
    const [x, z] = [d(-26.8, -25.3), d(-6.5, 0.6)];
    cloth(near(x, z), [x, 0, z], [d(0.06, 0.4), d(0.05, 0.2), d(0.05, 0.3)], d);
  }
  for (let i = 0; i < 7; i++) {
    const [x, z] = [-37.3 + d(0, 1.2), d(-9, 14)];
    carton(
      near(x, z),
      pose([x, 0, z], d(0, 6), d() > 0.7 ? 1.57 : 0),
      d(0.16, 0.28),
      d(0.2, 0.36),
      d(0.16, 0.28),
      d,
    );
  }
}
