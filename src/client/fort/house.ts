// The fort's buildings as they are drawn on their boxes (shared/fort/houses.ts): walls with round corners,
// a spread foot and a coved eave, openings with rounded corners in rolled frames, and their roofs: flat behind
// a rolled eave where a player walks, a barrel, a shallow dome, or the officer's parapet and its dome.
import { CORNER_R, HOUSES, PARTITIONS, PARTITION_T } from '../../shared/fort/houses';
import type { House, Side } from '../../shared/fort/houses';
import type { Hole } from '../../shared/fort/data';
import { CUPOLA } from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Rim } from '../shape/rounded';
import { arc, barrel, dome, lid, patch, ring, roundBox, swept, tube } from '../shape/rounded';
import type { Ink } from '../yard/kit';
import { lampBox, rod } from '../yard/kit';
import { ARC, ARCHITRAVE, DOOR_R, EAVE, FOOT, PARAPET, PIER, SLIT_R } from './data';
import type { Stuff } from './stuff';

export type Profile = readonly (readonly [number, number])[];

/** A wall's face: along x or z, its plane at `f` on the other axis, facing `way`. */
export interface Face {
  x: boolean;
  f: number;
  way: 1 | -1;
}
/** The point of a face at `s` along it, `y` up, `o` off it. */
export const on = ({ x, f, way }: Face, s: number, y: number, o = 0): Vec3 =>
  x ? [s, y, f + way * o] : [f + way * o, y, s];
export const facing = ({ x, way }: Face, side = 1): Vec3 =>
  x ? [0, 0, way * side] : [way * side, 0, 0];

const within = (h: readonly number[], v: number) => v > h[0] + 1e-6 && v < h[1] - 1e-6;

/** The offset of a profile at the height `y`. */
const offAt = (p: Profile, y: number): number => {
  const i = p.findIndex(q => q[1] >= y - 1e-6);
  if (i <= 0) {
    return p[i < 0 ? p.length - 1 : 0][0];
  }
  const [[a, ya], [b, yb]] = [p[i - 1], p[i]];
  return yb - ya < 1e-9 ? b : a + ((b - a) * (y - ya)) / (yb - ya);
};

/** A wall's face from `a` to `b` up `profile`, less its openings. */
export const face = (k: Ink, at: Face, a: number, b: number, profile: Profile, holes: Hole[]) => {
  const own = holes.filter(h => h[1] > a && h[0] < b);
  const sorted = (v: number[]) => [...new Set(v)].sort((p, q) => p - q);
  const [y0, y1] = [profile[0][1], profile.at(-1)![1]];
  const across = sorted([a, b, ...own.flatMap(h => [h[0], h[1]])]);
  const up = sorted([
    ...profile.map(p => p[1]),
    ...own.flatMap(h => [h[2], h[3]].filter(y => y > y0 && y < y1)),
  ]);
  for (let i = 0; i + 1 < across.length; i++) {
    for (let j = 0; j + 1 < up.length; j++) {
      const [s0, s1, h0, h1] = [across[i], across[i + 1], up[j], up[j + 1]];
      if (own.some(h => within(h, (s0 + s1) / 2) && within(h.slice(2), (h0 + h1) / 2))) {
        continue;
      }
      const [o0, o1] = [offAt(profile, h0), offAt(profile, h1)];
      const n = facing(at);
      const l = Math.hypot(h1 - h0, o1 - o0);
      n[1] = (o0 - o1) / l;
      n[at.x ? 2 : 0] *= (h1 - h0) / l;
      patch(k, [
        [on(at, s0, h0, o0), n, s0, h0],
        [on(at, s1, h0, o0), n, s1, h0],
        [on(at, s1, h1, o1), n, s1, h1],
        [on(at, s0, h1, o1), n, s0, h1],
      ]);
    }
  }
};

/** An opening's outline, up one side, over and down the other, its corners round: [along, up, way in to its middle]. */
const outline = ([a, b, lo, hi]: Hole, sill: boolean): Rim[] => {
  const r = sill ? SLIT_R : DOOR_R;
  const n = 4;
  const turn = (s: number, y: number, a0: number): Rim[] => arc(s, y, r, a0, a0 - Math.PI / 2, n);
  const over = [...turn(a + r, hi - r, Math.PI), ...turn(b - r, hi - r, Math.PI / 2)];
  if (!sill) {
    return [[a, lo, -1, 0], ...over, [b, lo, 1, 0]];
  }
  const under = [...turn(b - r, lo + r, 0), ...turn(a + r, lo + r, -Math.PI / 2)];
  return [...over, ...under, over[0]];
};

/** An opening through a wall `t` thick: its reveal, its corners filled round, a rolled frame outside, a slit's bars; `kept`: a window, over a sill. */
export const opening = (wall: Ink, trim: Ink, at: Face, hole: Hole, t: number, kept = false) => {
  const [a, b, lo, hi] = hole;
  const slit = hi - lo < 1;
  const sill = slit || kept;
  const path = outline(hole, sill);
  let u = 0;
  path.slice(1).forEach((q, i) => {
    const p = path[i];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6) {
      return;
    }
    const n = (e: Rim): Vec3 => (at.x ? [-e[2], -e[3], 0] : [0, -e[3], -e[2]]);
    patch(wall, [
      [on(at, p[0], p[1]), n(p), 0, u],
      [on(at, q[0], q[1]), n(q), 0, u + l],
      [on(at, q[0], q[1], -t), n(q), t, u + l],
      [on(at, p[0], p[1], -t), n(p), t, u],
    ]);
    u += l;
    // The corner behind an arc, on both faces of the wall.
    if (Math.abs(p[2] * p[3]) + Math.abs(q[2] * q[3]) > 1e-6) {
      const c = [
        (p[0] + q[0]) / 2 < (a + b) / 2 ? a : b,
        (p[1] + q[1]) / 2 < (lo + hi) / 2 ? lo : hi,
      ];
      for (const [o, side] of [
        [0, 1],
        [-t, -1],
      ]) {
        const v = (e: readonly number[]) =>
          [on(at, e[0], e[1], o), facing(at, side), e[0], e[1]] as const;
        patch(wall, [v(c), v(p), v(q), v(q)]);
      }
    }
  });
  // The frame: ARCHITRAVE carried along the outline.
  path.slice(1).forEach((q, i) => {
    const p = path[i];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6) {
      return;
    }
    ARCHITRAVE.slice(1).forEach(([e1, o1], j) => {
      const [e0, o0] = ARCHITRAVE[j];
      const l = Math.hypot(e1 - e0, o1 - o0);
      const [ne, no] = [(o0 - o1) / l, (e1 - e0) / l];
      const vert = (r: Rim, e: number, o: number) => {
        const m = facing(at).map(c => c * no) as Vec3;
        m[at.x ? 0 : 2] += r[2] * ne;
        m[1] += r[3] * ne;
        const w = [r[0] + r[2] * e, r[1] + r[3] * e];
        return [on(at, w[0], Math.max(w[1], lo), o), m, w[0], w[1]] as const;
      };
      patch(trim, [vert(p, e0, o0), vert(q, e0, o0), vert(q, e1, o1), vert(p, e1, o1)]);
    });
  });
  if (slit) {
    // Bars: a look passes, a man does not.
    const n = Math.max(1, Math.round((b - a) / 0.5));
    for (let i = 1; i < n; i++) {
      const s = a + ((b - a) * i) / n;
      tube(trim, [on(at, s, lo, -0.08), on(at, s, hi, -0.08)], 0.025, 5);
    }
  }
};

/** A shallow half-round pier up a face, its head rounded. */
export const pier = (k: Ink, at: Face, s: number, y0: number, y1: number, w: number = PIER.w) => {
  const n = 6;
  const { out } = PIER;
  // Its section: a circle's segment `w` wide and `out` deep.
  const R = (w * w) / 8 / out + out / 2;
  const half = Math.asin(w / 2 / R);
  const pt = (i: number) => {
    const a = -half + (2 * half * i) / n;
    return [R * Math.sin(a), R * Math.cos(a) - R + out, Math.sin(a), Math.cos(a)];
  };
  const rows = [
    [y0, 1],
    [y1 - 0.5, 1],
    [y1 - 0.15, 0.72],
    [y1, 0],
  ];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const v = (c: number, r: number) => {
        const [d, o, ns, no] = pt(c);
        const [y, g] = rows[r];
        const m = facing(at).map(q => q * no) as Vec3;
        m[at.x ? 0 : 2] += ns;
        m[1] = r > 1 ? 0.5 : 0;
        return [on(at, s + d, y, o * g), m, s + d, y] as const;
      };
      patch(k, [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]);
    }
  }
};

/** The whole outline of a building, its free corners round. */
export const planOf = (h: House): Rim[] => {
  const r = (c: House['round'][number]) => (h.round.includes(c) ? CORNER_R : 0);
  return roundBox(h.x0, h.x1, h.z0, h.z1, [r('se'), r('sw'), r('nw'), r('ne')], ARC);
};

/** The walls' profile: the foot's, then the eave's at the roof's top. */
const profileOf = (h: House): Profile => {
  const lift = h.name === 'hq' ? 1 : 0.8;
  return [
    // One on a roof stands on it without a foot.
    ...(h.ys[0] ? [[0, h.ys[0]] as const] : FOOT.map(([o, y]) => [o, y * lift] as const)),
    ...(h.name === 'hq' ? PARAPET : EAVE).map(([o, y]) => [o, h.top + y] as const),
  ];
};

/** A building's straight faces, between its round corners. */
export const sidesOf = ({ x0, x1, z0, z1, round }: House): [Side, Face, number, number][] => {
  const r = (c: House['round'][number]) => (round.includes(c) ? CORNER_R : 0);
  return [
    ['n', { x: true, f: z0, way: -1 }, x0 + r('nw'), x1 - r('ne')],
    ['s', { x: true, f: z1, way: 1 }, x0 + r('sw'), x1 - r('se')],
    ['w', { x: false, f: x0, way: -1 }, z0 + r('nw'), z1 - r('sw')],
    ['e', { x: false, f: x1, way: 1 }, z0 + r('ne'), z1 - r('se')],
  ];
};
/** Its round corners' outlines. */
export const cornersOf = ({ x0, x1, z0, z1, round }: House): Rim[][] =>
  round.map(c => {
    const [w, n] = [c[1] === 'w', c[0] === 'n'];
    const a0 = w ? (n ? Math.PI : Math.PI / 2) : n ? 1.5 * Math.PI : 0;
    const [x, z] = [w ? x0 + CORNER_R : x1 - CORNER_R, n ? z0 + CORNER_R : z1 - CORNER_R];
    return arc(x, z, CORNER_R, a0, a0 + Math.PI / 2, ARC);
  });

/** A side never seen: against the curtain wall. */
export const buried = (side: Side, { x0, z0 }: House) =>
  (side === 'w' && x0 === -34) || (side === 'n' && z0 <= -34);
/** Whether an opening is a window over a sill, not a door. */
export const sills = (h: House, q: Hole) =>
  q[2] > h.ys[0] && q[3] - q[2] > 1 && !h.ys.includes(q[2]);

const outside = (k: Ink, trim: Ink, h: House) => {
  const all = profileOf(h);
  // The straight faces go up to the eave's top; over the roof it turns in, on the whole outline.
  const turn = all.findIndex(([, y]) => y > h.top - 0.7);
  const [low, high] = [all.slice(0, turn + 1), all.slice(turn)];
  for (const [side, at, a, b] of sidesOf(h)) {
    if (buried(side, h)) {
      continue;
    }
    const holes = h.holes[side] ?? [];
    face(k, at, a, b, low, holes);
    holes.forEach(q => opening(k, trim, at, q, h.t, sills(h, q)));
    // Piers between the openings of a long side.
    const n = Math.round((b - a) / (PIER.every * 0.66));
    for (let i = 0; i <= n; i++) {
      const s = a + 0.7 + ((b - a - 1.4) * i) / n;
      if (!holes.some(q => s > q[0] - 0.9 && s < q[1] + 0.9)) {
        pier(k, at, s, h.ys[0], h.top - 0.55, 0.8);
      }
    }
  }
  cornersOf(h).forEach(c => swept(k, c, low));
  swept(trim, planOf(h), high);
  if (h.name === 'hq') {
    // A rolled band between its two floors.
    const [c, f] = [h.ys[1], h.ys[2]];
    swept(trim, planOf(h), [
      [0, c - 0.16],
      [0.09, c - 0.08],
      [0.13, c + 0.08],
      [0.09, f - 0.06],
      [0, f - 0.01],
    ]);
  }
};

/** The rooms' side of a building's four walls: their faces, from, to. */
export const innerOf = ({ x0, x1, z0, z1, t }: House): [Side, Face, number, number][] => [
  ['n', { x: true, f: z0 + t, way: 1 }, x0 + t, x1 - t],
  ['s', { x: true, f: z1 - t, way: -1 }, x0 + t, x1 - t],
  ['w', { x: false, f: x0 + t, way: 1 }, z0 + t, z1 - t],
  ['e', { x: false, f: x1 - t, way: -1 }, z0 + t, z1 - t],
];

/** The rooms' side of the walls, a storey at a time. */
export const inside = (k: Ink, h: House) => {
  const { ys } = h;
  for (let i = 0; i + 1 < ys.length; i += 2) {
    const profile: Profile = [
      [0, ys[i]],
      [0, ys[i + 1]],
    ];
    for (const [side, at, a, b] of innerOf(h)) {
      face(k, at, a, b, profile, h.holes[side] ?? []);
    }
  }
};

/** The officer's dome, the landmark: a drum pierced all round, a ribbed dome, a lantern and a mast. */
const cupola = (out: number[], s: Stuff) => {
  const { x, z, r, drum, top } = CUPOLA;
  const y0 = HOUSES.find(h => h.name === 'hq')!.top;
  const plan = ring(x, z, r, 32);
  const [stone, trim, sheet] = [
    s.of('render', 0.95),
    s.of('bunker', 1.05),
    s.of('iron', 1, TEX.STEEL),
  ];
  swept(stone, plan, [
    [0.2, y0],
    [0.18, y0 + 0.2],
    [0, y0 + 0.32],
    [0, drum - 0.3],
  ]);
  swept(trim, plan, [
    [0, drum - 0.3],
    [0.12, drum - 0.2],
    [0.22, drum - 0.08],
    [0.22, drum + 0.04],
    [0.1, drum + 0.14],
    [-0.1, drum + 0.16],
  ]);
  dome(
    sheet,
    plan.map(([a, b, n, m]) => [a - 0.1 * n, b - 0.1 * m, n, m] as const),
    drum + 0.12,
    top - drum - 0.1,
    6,
  );
  // Its ribs, and round windows in the drum.
  for (let i = 0; i < 20; i++) {
    const a = (i * 2 * Math.PI) / 20;
    const [c, q] = [Math.cos(a), Math.sin(a)];
    if (i % 2) {
      tube(
        sheet,
        [0, 1, 2, 3, 4, 5].map((j): Vec3 => {
          const e = (j / 5) * 1.45;
          const d = (r - 0.08) * Math.cos(e);
          return [x + d * c, drum + 0.14 + (top - drum - 0.08) * Math.sin(e), z + d * q];
        }),
        0.07,
        5,
      );
      continue;
    }
    const at = (d: number): Vec3 => [x + d * c, (y0 + drum) / 2 + 0.06, z + d * q];
    rod(trim, at(r - 0.1), at(r + 0.08), 0.5, 14);
    rod(s.of('soot', 0.9, TEX.PAINT), at(r), at(r + 0.095), 0.36, 14);
  }
  swept(
    trim,
    ring(x, z, 0.75, 14),
    [
      [0.14, top - 0.14],
      [0, top + 0.05],
      [0, top + 0.55],
      [0.14, top + 0.66],
      [-0.1, top + 0.86],
    ],
    true,
  );
  rod(sheet, [x, top + 0.8, z], [x, top + 3.4, z], 0.06, 6, 0.03);
  lampBox(out, [x - 0.07, top + 3.4, z - 0.07], [x + 0.07, top + 3.54, z + 0.07], [2, 0.18, 0.1]);
};

/** What closes a building over its walls. */
const roof = (out: number[], s: Stuff, h: House) => {
  const sheet = s.of(h.tint === 'bunker' ? 'bunker' : 'iron', 0.95);
  const plan = planOf(h);
  const drawn = h.name === 'hq' ? 0.3 : 0.2;
  const flat = plan.slice(0, -1).map(([x, z, n, m]) => [x - n * drawn, z - m * drawn]);
  if (h.barrel) {
    const e = 0.16;
    const rect = { x0: h.x0 + e, x1: h.x1 - e, z0: h.z0 + e, z1: h.z1 - e };
    barrel(s.of('iron', 0.9, TEX.METAL), s.of(h.tint, 0.95), rect, h.top, h.barrel, 12);
    // The arches it hangs on, proud of the sheet.
    const n = Math.round((h.x1 - h.x0) / 2);
    for (let i = 0; i <= n; i++) {
      const x = rect.x0 + ((rect.x1 - rect.x0) * i) / n;
      const half = (rect.z1 - rect.z0) / 2;
      tube(
        s.of('iron', 1.1, TEX.STEEL),
        Array.from({ length: 11 }, (_, j): Vec3 => {
          const a = (Math.PI * j) / 10;
          return [x, h.top + h.barrel! * Math.sin(a), (h.z0 + h.z1) / 2 - half * Math.cos(a)];
        }),
        i % n ? 0.08 : 0.14,
        6,
      );
    }
    lid(s.of('bunker', 0.9), flat, h.top);
  } else if (h.dome) {
    dome(
      s.of(h.tint === 'bunker' ? 'bunker' : 'iron', 0.85),
      plan.map(([x, z, n, m]) => [x - n * 0.18, z - m * 0.18, n, m] as const),
      h.top,
      h.dome,
      5,
    );
  } else {
    lid(sheet, flat, h.top);
  }
  if (h.name === 'hq') {
    cupola(out, s);
  }
};

export const houses = (out: number[], s: Stuff) => {
  for (const h of HOUSES) {
    if (s.dress.house?.(out, s, h)) {
      continue;
    }
    const wall = s.of(h.tint, 1);
    outside(wall, s.of('bunker', h.tint === 'bunker' ? 1.15 : 0.95), h);
    if (h.name !== 'lodge') {
      inside(s.of(h.tint, 0.92), h);
    }
    roof(out, s, h);
  }
  // The doors between rooms: their corners round, framed on both sides.
  for (const { along, c, tint, doors } of PARTITIONS) {
    for (const way of [1, -1] as const) {
      const at: Face = { x: along === 'x', f: c + (way * PARTITION_T) / 2, way };
      doors.forEach(d => opening(s.of(tint, 1), s.of('bunker', 0.95), at, d, PARTITION_T / 2));
    }
  }
};
