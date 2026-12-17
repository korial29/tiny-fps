// The checks a map's brushes and points are held to, as numbers: brushes overlapping, cracks a
// body could fall in and not get out of, how far each half is from the mirror image of the other,
// and how much room a body has where it stands. The map tests (highline.test.ts) and the map
// report (src/client/maps/report/, `npm run map-report`) both read them. No DOM, no Node API.
import { PLAYER_H, PLAYER_R } from '../constants/core';
import type { Brush, WorldDef } from '../world';

type Vec3 = [number, number, number];

/** Two brushes by their index in the map's list, and a length in metres between them. */
export interface Pair {
  i: number;
  j: number;
  m: number;
  /** For a crack, the slot between the two: its corners, where they face each other. */
  slot?: [Vec3, Vec3];
}

/**
 * Which pairs a check looks at: `all` (default), `solid` (a ghost brush is collision only, under a
 * drawn mesh: overlaps keep the pairs with no ghost, cracks those with at least one non-ghost
 * brush) or `ghost` (cracks only: both brushes ghost).
 */
export type Kind = 'all' | 'solid' | 'ghost';

const keeps = (kind: Kind, a: Brush, b: Brush, overlap: boolean): boolean =>
  kind === 'all' ||
  (kind === 'ghost'
    ? !!a.ghost && !!b.ghost
    : overlap
      ? !a.ghost && !b.ghost
      : !a.ghost || !b.ghost);

/**
 * The pairs of brushes that overlap, with the depth of each (the least it would take on one axis
 * to part them). Touching is fine: only overlaps over 1e-9 m count. `kind` `solid` keeps the pairs
 * where neither brush is ghost.
 */
export const overlaps = (brushes: Brush[], kind: Kind = 'all'): Pair[] => {
  const out: Pair[] = [];
  for (const [i, a] of brushes.entries()) {
    for (let j = i + 1; j < brushes.length; j++) {
      const b = brushes[j];
      if (!keeps(kind, a, b, true)) {
        continue;
      }
      const depth = Math.min(
        ...[0, 1, 2].map(k => Math.min(a.max[k] - b.min[k], b.max[k] - a.min[k])),
      );
      if (depth > 1e-9) {
        out.push({ i, j, m: depth });
      }
    }
  }
  return out;
};

/**
 * The cracks a player could stand in and not get out of: two brushes side by side on x or z,
 * overlapping on the other horizontal axis and in height by more than a step (0.5 m), with less than
 * a body's width (2 PLAYER_R + 0.1 m) of nothing between them and no brush standing in the slot
 * (the next step of a stair fills it). `m` is the crack's width. `kind` picks the pairs (see Kind)
 * and `least` is the narrowest width kept (0.01 m drops the float noise between ramp strips).
 */
export const cracks = (brushes: Brush[], kind: Kind = 'all', least = 1e-9): Pair[] => {
  const out: Pair[] = [];
  for (const [i, a] of brushes.entries()) {
    for (let j = i + 1; j < brushes.length; j++) {
      const b = brushes[j];
      if (!keeps(kind, a, b, false)) {
        continue;
      }
      const [y0, y1] = [Math.max(a.min[1], b.min[1]), Math.min(a.max[1], b.max[1])];
      if (y1 - y0 < 0.5) {
        continue;
      }
      for (const [x, y] of [
        [0, 2],
        [2, 0],
      ]) {
        const gap = Math.max(a.min[x] - b.max[x], b.min[x] - a.max[x]);
        const [lo, hi] = [Math.max(a.min[y], b.min[y]), Math.min(a.max[y], b.max[y])];
        if (gap < least || gap > 2 * PLAYER_R + 0.1 || hi - lo < 1e-9) {
          continue;
        }
        const from = Math.min(a.max[x], b.max[x]);
        const filled = brushes.some(
          (c, k) =>
            k !== i &&
            k !== j &&
            c.min[x] < from + gap &&
            c.max[x] > from &&
            c.min[y] < hi &&
            c.max[y] > lo &&
            c.min[1] < y1 &&
            c.max[1] > y0,
        );
        if (!filled) {
          const [min, max]: Vec3[] = [
            [0, 0, 0],
            [0, 0, 0],
          ];
          [min[x], max[x], min[y], max[y], min[1], max[1]] = [from, from + gap, lo, hi, y0, y1];
          out.push({ i, j, m: gap, slot: [min, max] });
        }
      }
    }
  }
  return out;
};

/**
 * Ghost boxes that fill the cracks between two ghost brushes (cracks() `ghost`), made as the first
 * brush of a pair: a map adds them so no body-height seam is left between two collision boxes drawn
 * as one mass (Landfall's rocks, 2026-12-17). The slots less than a body apart (a seam's strips,
 * 0.08 m between them) are joined into one box round them all, which stays in the groove: a slot
 * each left cracks between the slots.
 */
export const shut = (brushes: Brush[], least = 0.01): Brush[] => {
  const body = 2 * PLAYER_R + 0.1;
  const near = (a: [Vec3, Vec3], b: [Vec3, Vec3]) =>
    [0, 1, 2].every(k => Math.max(a[0][k] - b[1][k], b[0][k] - a[1][k]) < body);
  const groups: { i: number; box: [Vec3, Vec3] }[] = [];
  for (const { i, slot } of cracks(brushes, 'ghost', least)) {
    let box: [Vec3, Vec3] = [[...slot![0]], [...slot![1]]];
    let k = groups.findIndex(g => near(g.box, box));
    let first = i;
    // Join every group the slot reaches, and what the joined box reaches in turn.
    while (k >= 0) {
      const g = groups.splice(k, 1)[0];
      first = Math.min(first, g.i);
      box = [
        box[0].map((v, n) => Math.min(v, g.box[0][n])) as Vec3,
        box[1].map((v, n) => Math.max(v, g.box[1][n])) as Vec3,
      ];
      k = groups.findIndex(h => near(h.box, box));
    }
    groups.push({ i: first, box });
  }
  return groups.map(({ i, box }) => ({ ...brushes[i], min: box[0], max: box[1], ghost: true }));
};

/** The z of the line a map's two halves mirror each other across: halfway between the flags. */
export const mirrorLine = (def: Pick<WorldDef, 'teams'>): number =>
  (def.teams[0].base[2] + def.teams[1].base[2]) / 2;

/** The mirror image of a brush across the line z = zed / 2 (its corners' z go to zed - z). */
export const mirrorBrush = (b: Brush, zed: number): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], zed - b.max[2]],
  max: [b.max[0], b.max[1], zed - b.min[2]],
});

/** The farthest any corner of `a` is from the same corner of `b`, along one axis (m). */
export const cornerGap = (a: Brush, b: Brush): number =>
  Math.max(
    ...[0, 1, 2].map(k => Math.max(Math.abs(a.min[k] - b.min[k]), Math.abs(a.max[k] - b.max[k]))),
  );

/**
 * For each brush, how far the mirror image of it across z = zed / 2 is from the nearest brush of
 * the map (cornerGap()): 0 when it has an exact twin.
 */
export const brushGaps = (brushes: Brush[], zed: number): number[] => {
  const key = (b: Pick<Brush, 'min' | 'max'>) =>
    [...b.min, ...b.max].map(v => Math.round(v * 1e6)).join();
  const exact = new Set(brushes.map(key));
  return brushes.map(b => {
    const t = mirrorBrush(b, zed);
    return exact.has(key(t)) ? 0 : Math.min(...brushes.map(c => cornerGap(t, c)));
  });
};

/**
 * How far the mirror images of the points `a` across z = zed / 2 are from the points `b`, the worst
 * of them: each matched with the nearest (m). 0 for two empty lists, Infinity when one only is empty.
 */
export const pointGap = (a: readonly Vec3[], b: readonly Vec3[], zed: number): number => {
  if (!a.length || !b.length) {
    return a.length || b.length ? Infinity : 0;
  }
  const near = (p: Vec3, q: readonly Vec3[]) =>
    Math.min(...q.map(r => Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2])));
  const mirrored = a.map(([x, y, z]): Vec3 => [x, y, zed - z]);
  return Math.max(...mirrored.map(p => near(p, b)), ...b.map(p => near(p, mirrored)));
};

/**
 * The room a standing body has at (x, y, z): the least distance on the ground's plane from the
 * cylinder of its sides (PLAYER_R) to a brush in its height (from the feet, the floor excluded, to
 * PLAYER_H), negative when one is inside it. Infinity when no brush is in its height.
 */
export const room = (brushes: Brush[], [x, y, z]: Vec3): number => {
  let least = Infinity;
  for (const b of brushes) {
    if (b.min[1] >= y + PLAYER_H || b.max[1] <= y + 1e-6) {
      continue;
    }
    const dx = Math.max(b.min[0] - x, 0, x - b.max[0]);
    const dz = Math.max(b.min[2] - z, 0, z - b.max[2]);
    // Inside the brush on the plane: how deep, negative.
    const d =
      dx || dz
        ? Math.hypot(dx, dz)
        : -Math.min(x - b.min[0], b.max[0] - x, z - b.min[2], b.max[2] - z);
    least = Math.min(least, d - PLAYER_R);
  }
  return least;
};
