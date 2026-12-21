// The squads' formations (lot 1d, 2026-12-20, after Ground Control): a wedge, a line, a column, a
// spread order, a circle or a block (the last two the user's, 2026-12-21), its places laid from the order's facing and snapped to the nav's floor, never off a
// roof's edge. Pure, no DOM (formation.test.ts).
import { ashore, navOf } from '../nav';
import type { Vec3 } from '../nav';
import type { World } from '../world';
import { FALLBACK_STEP, FORMATION_GAP, LEVEL, SPREAD_GAP } from './data';

export const FORMATIONS = ['wedge', 'line', 'column', 'spread', 'circle', 'block'] as const;
export type Formation = (typeof FORMATIONS)[number];

/** The next formation in FORMATIONS (key F). */
export const nextFormation = (f: Formation): Formation =>
  FORMATIONS[(FORMATIONS.indexOf(f) + 1) % FORMATIONS.length];

/** The k-th place two abreast, `gap` metres each way. */
const abreast = (k: number, gap: number): [number, number] => [
  ((k % 2) - 0.5) * gap,
  Math.floor(k / 2) * gap,
];

/**
 * The k-th of n places in formation `f`, metres to the right of the leader's and behind it (the
 * leader, k 0, at the front and in the middle).
 */
export const offsetOf = (f: Formation, k: number, n: number): [right: number, back: number] => {
  const g = FORMATION_GAP;
  switch (f) {
    case 'wedge': {
      // Its arms open back from the point: left, right, then a row further.
      const row = Math.ceil(k / 2);
      return [(k % 2 ? -1 : 1) * row * g, row * g];
    }
    case 'line':
      return [(k - (n - 1) / 2) * g, 0];
    case 'column':
      return [0, k * g];
    case 'spread':
      // SPREAD_GAP apart each way: one grenade, one fighter.
      return abreast(k, SPREAD_GAP);
    case 'block':
      return abreast(k, g);
    case 'circle': {
      // Round the spot, a neighbour at least FORMATION_GAP away, the leader ahead of it.
      const r = Math.max(g, g / (2 * Math.sin(Math.PI / Math.max(2, n))));
      const a = (2 * Math.PI * k) / n;
      return [Math.sin(a) * r, -Math.cos(a) * r];
    }
  }
};

/** Facing `yaw` (0 faces -z), the unit vectors ahead and to the right, flat. */
const axes = (yaw: number) => {
  const ahead: [number, number] = [-Math.sin(yaw), -Math.cos(yaw)];
  const right: [number, number] = [Math.cos(yaw), -Math.sin(yaw)];
  return { ahead, right };
};

/**
 * A walkable place for `v` on the floor of `at` (within LEVEL of its height): `v` itself snapped
 * to the nav's floor, else the nearest such place back along the line to `at`, else `at`.
 */
export const floorNear = (w: World, at: Vec3, v: Vec3): Vec3 => {
  const nav = navOf(w);
  const d = Math.hypot(v[0] - at[0], v[2] - at[2]);
  const steps = Math.max(1, Math.ceil(d / FALLBACK_STEP));
  for (let i = 0; i < steps; i++) {
    const t = 1 - i / steps;
    const p: Vec3 = [at[0] + (v[0] - at[0]) * t, at[1], at[2] + (v[2] - at[2]) * t];
    const on = ashore(nav, w, p);
    if (on && Math.abs(on[1] - at[1]) < LEVEL && Math.hypot(on[0] - p[0], on[2] - p[2]) < 1) {
      return on;
    }
  }
  return at;
};

/** The n places of formation `f` at `at`, facing `yaw`, each on walkable floor (floorNear()). */
export const formationSlots = (
  w: World,
  at: Vec3,
  yaw: number,
  f: Formation,
  n: number,
): Vec3[] => {
  const { ahead, right } = axes(yaw);
  return Array.from({ length: n }, (_, k) => {
    const [r, b] = offsetOf(f, k, n);
    const v: Vec3 = [
      at[0] + right[0] * r - ahead[0] * b,
      at[1],
      at[2] + right[1] * r - ahead[1] * b,
    ];
    return r === 0 && b === 0 ? at : floorNear(w, at, v);
  });
};
