// The ways up the walls (shared/revolt/climbs.ts; the user, 2027-01-01: "improve the parkour side, we can't climb on
// some scenery or buildings"): fire escapes with their rail open where one climbs, a ladder over the roof's edge
// there and a lamp, and the builders' tower under the station's broken skylight.
import { ESCAPES, LANDING, SCAFFOLD, lampOf } from '../../../shared/revolt/climbs';
import type { Escape } from '../../../shared/revolt/climbs';
import { spot } from '../../../shared/revolt/wall';
import type { Vec3 } from '../../mesh';
import { arc, tube } from '../../shape/rounded';
import { rod, slab } from '../../yard/kit';
import { LACQUER, LIGHT, dice, paint, pose } from '../kit';
import type { Rgb, Site } from '../kit';
import { crate, drape, drum } from '../props';
import { worn } from '../shops/front';
import { boards, standard, tubing } from './site';
import { rust } from './plates';

const { out, thick, rail, gap } = LANDING;
/** The paint of a wall's iron: black, a green gone dull, red lead. */
const IRONS: readonly Rgb[] = [
  [0.05, 0.052, 0.055],
  [0.05, 0.1, 0.075],
  [0.16, 0.05, 0.035],
];
const WARM: Rgb = [1.5, 0.95, 0.42];
/** The landing's corners, and the turn of its rails. */
const R = 0.14;

const escape = (s: Site, it: Escape, i: number) => {
  const { wall, a, b, y, roof, open } = it;
  const to = ([u, h, o]: Vec3): Vec3 => {
    const [x, z] = spot(wall, u, o);
    return [x, h, z];
  };
  const iron = { ...paint(s.out, worn(IRONS[i % IRONS.length], i + 3), LACQUER), to };
  const bare = { ...rust(s), to };
  const sides = s.coarse ? 5 : 8;
  const e = 0.045;
  /** Round the landing's free edge, `h` high: from `p` to `q` of its way out, along and back. */
  const rim = (h: number, r = R): Vec3[] => [
    [a + e, h, 0],
    ...arc(a + e + r, out - e - r, r, Math.PI, Math.PI / 2, 4).map(([u, o]): Vec3 => [u, h, o]),
    ...arc(b - e - r, out - e - r, r, Math.PI / 2, 0, 4).map(([u, o]): Vec3 => [u, h, o]),
    [b - e, h, 0],
  ];
  // Its frame: two tubes and the plate between, which a hand closes on.
  tube(iron, rim(y - e), e, sides);
  tube(iron, rim(y - thick + e), e, sides);
  const edge = rim(y);
  drape(iron, edge.length - 1, 1, (u, v) => {
    const t = u * (edge.length - 1);
    const j = Math.min(edge.length - 2, Math.floor(t));
    const [p, q] = [edge[j], edge[j + 1]];
    return [
      p[0] + (q[0] - p[0]) * (t - j),
      y - e - (thick - 2 * e) * v,
      p[2] + (q[2] - p[2]) * (t - j),
    ];
  });
  // Its floor: bars on edge, a hand's width of night between each two.
  if (s.coarse) {
    slab(iron, [a + e, y - 0.05, 0], [b - e, y - 0.01, out - e], 0.01);
  } else {
    for (let u = a + 0.11; u < b - 0.08; u += 0.085) {
      slab(iron, [u, y - 0.05, 0], [u + 0.016, y - 0.004, out - e], 0.004);
    }
    for (const o of [0.2, 0.55, 0.9]) {
      rod(bare, [a + e, y - 0.05, o], [b - e, y - 0.05, o], 0.014, 5);
    }
  }
  // Two brackets, bowed, a scroll at their foot.
  for (const u of [a + 0.28, b - 0.28]) {
    tube(
      iron,
      Array.from({ length: 9 }, (_, j): Vec3 => {
        const t = (j / 8) * (Math.PI / 2);
        return [u, y - thick - 0.62 * (1 - Math.sin(t)), 0.03 + (out - 0.2) * (1 - Math.cos(t))];
      }),
      0.026,
      sides - 2,
    );
    slab(bare, [u - 0.06, y - 1, 0], [u + 0.06, y - 0.72, 0.03], 0.012);
  }
  // Its rail: round the closed end, along the front, down in a curl where the way up is.
  const flip = (u: number) => (open === 'a' ? a + b - u : u);
  const stop = b - gap;
  const turned = (path: Vec3[]) => path.map(([u, h, o]): Vec3 => [flip(u), h, o]);
  const top = y + rail - 0.05;
  const along = (h: number): Vec3[] => [
    [a + e, h, 0],
    ...arc(a + e + R, out - e - R, R, Math.PI, Math.PI / 2, 4).map(([u, o]): Vec3 => [u, h, o]),
  ];
  const o = out - e;
  tube(
    iron,
    turned([
      ...along(top),
      [stop - 0.24, top, o],
      ...arc(stop - 0.24, top - 0.2, 0.2, Math.PI / 2, 0, 5).map(([u, h]): Vec3 => [u, h, o]),
      [stop - 0.04, y, o],
    ]),
    0.034,
    sides,
  );
  tube(iron, turned([...along(y + 0.16), [stop - 0.04, y + 0.16, o]]), 0.018, 5);
  // Its balusters, bellied out as old iron is.
  const bar = (u: number, q: number, bu: number, bo: number) =>
    tube(
      iron,
      turned(
        Array.from({ length: s.coarse ? 2 : 6 }, (_, j, all = s.coarse ? 1 : 5): Vec3 => {
          const t = j / all;
          const belly = 0.05 * Math.sin(Math.PI * t) * (1 - t) * 2;
          return [u + bu * belly, y + (top - y) * t, q + bo * belly];
        }),
      ),
      0.011,
      4,
    );
  const pace = s.coarse ? 0.3 : 0.125;
  for (let u = a + e + R; u < stop - 0.2; u += pace) {
    bar(u, o, 0, 1);
  }
  for (let q = 0.12; q < o - R; q += pace) {
    bar(a + e, q, -1, 0);
  }
  // The ladder from there over the roof's edge, its stringers bent over it.
  const mid = flip(stop + gap / 2 + 0.1);
  for (const u of [mid - 0.2, mid + 0.2]) {
    tube(
      iron,
      [
        [u, y, 0.07],
        [u, roof + 0.5, 0.07],
        ...arc(-0.1, roof + 0.5, 0.17, 0, Math.PI, 7).map(([q, h]): Vec3 => [u, h, q]),
        [u, roof, -0.27],
      ],
      0.02,
      sides - 2,
    );
  }
  for (let h = y + 0.3; h < roof + 0.45; h += 0.3) {
    rod(iron, [mid - 0.2, h, 0.07], [mid + 0.2, h, 0.07], 0.013, 5);
  }
  // A caged lamp by it.
  const at = lampOf(it);
  rod(iron, [at, y + 1.72, 0], [at, y + 1.72, 0.12], 0.08, 9);
  rod({ ...paint(s.out, WARM, LIGHT), to }, [at, y + 1.55, 0.12], [at, y + 1.77, 0.12], 0.06, 10);
  if (!s.coarse) {
    for (const q of [0, 1, 2, 3]) {
      const t = (q * Math.PI) / 2 + 0.4;
      const [du, dq] = [0.082 * Math.cos(t), 0.082 * Math.sin(t)];
      rod(iron, [at + du, y + 1.52, 0.12 + dq], [at + du, y + 1.8, 0.12 + dq], 0.006, 4);
    }
  }
};

const [x0, x1, , y1, z0, z1] = SCAFFOLD.deck;
/** The tower under the skylight: crates, a deck of boards on tubes and castors, its braces, what the builders left. */
export const tower = (s: Site) => {
  const [c0, c1, , h, d0, d1] = SCAFFOLD.crates;
  const [w, l] = [(c1 - c0) / 2, (d1 - d0) / 4];
  for (const i of [0, 1]) {
    crate(
      s,
      pose([c0 + w, 0, d0 + l * (1 + 2 * i)], 0),
      w - 0.006,
      h,
      l - 0.006,
      71 + i,
      i ? [0.3, 0.2, 0.1] : [0.13, 0.17, 0.12],
    );
  }
  boards(s, SCAFFOLD.deck, 2, 41);
  const k = tubing(s);
  for (const x of [x0 + 0.05, x1 - 0.05]) {
    for (const z of [z0 + 0.05, z1 - 0.05]) {
      standard(s, x, z, 0, y1 - 0.05);
    }
    rod(k, [x, 0.45, z0 + 0.05], [x, y1 - 0.35, z1 - 0.05], 0.02, 6);
    rod(k, [x, 1.9, z0 + 0.05], [x, 1.9, z1 - 0.05], 0.024, 6);
    rod(k, [x, y1 - 0.22, z0], [x, y1 - 0.22, z1], 0.03, 6);
  }
  for (const z of [z0 + 0.05, z1 - 0.05]) {
    rod(k, [x0 + 0.05, 1.9, z], [x1 - 0.05, 1.9, z], 0.024, 6);
    rod(k, [x0 + 0.05, y1 - 0.4, z], [x1 - 0.05, 2, z], 0.018, 6);
  }
};
/** What hangs over and lies by it: a dust sheet off its far side. */
export const leavings = (s: Site) => {
  if (s.coarse) {
    return;
  }
  const d = dice(97);
  const sheet = paint(s.out, worn([0.42, 0.4, 0.35], 6));
  drape(sheet, 12, 9, (u, v) => [
    x1 + 0.03 + 0.05 * Math.sin(u * 9 + v * 3) * v,
    y1 + 0.01 - (0.9 + 0.35 * Math.sin(u * 5 + 1)) * v,
    z0 + 0.3 + 1.1 * u,
  ]);
  for (const [z, rgb] of [
    [-31.8, [0.5, 0.1, 0.05]],
    [-31.45, [0.1, 0.25, 0.4]],
  ] as [number, Rgb][]) {
    drum(s, pose([x1 + 0.35, 0, z], d(0, 6)), rgb, Math.round(d(0, 90)), 0.1, 0.22);
  }
};

export const escapes = (on: (x: number, z: number) => Site) =>
  ESCAPES.forEach((it, i) => {
    const [x, z] = spot(it.wall, (it.a + it.b) / 2, out / 2);
    escape(on(x, z), it, i);
  });
