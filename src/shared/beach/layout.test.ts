import { describe, expect, it } from 'vitest';
import { palette, MAX_TINTS } from '../../client/render';
import { BEACH, BUNKER, FOOT, HULL, LAYOUT, PROPS, HEARTH, ROCKS, ZED } from '../beach';
import { TEAM_TINT } from '../map';
import { MAPS } from '../maps';
import { ground } from '../relief';
import { TEX } from '../types';
import type { Brush } from '../world';
import { world, brushes, solid, MID, same, pieces, teams } from '../../../test/beach';

const twin = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
});
const tinted = (a: Brush, b: Brush) =>
  a.tint === b.tint ||
  (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
  (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]);
const flipped = ([x, y, z]: number[]) => [x, y, ZED - z];

describe('LANDFALL', () => {
  it("is the beach level: full gravity, the beach scenery, Highline's armour and no helmet, a high warm sun, a light haze", () => {
    expect(MAPS.landfall).toBe(BEACH);
    expect(BEACH.name).toBe('Landfall');
    expect(BEACH.gravity ?? 1).toBe(1);
    expect(BEACH.scenery).toBe('beach');
    expect(BEACH.helmets ?? false).toBe(false);
    expect(BEACH.armor).toBe(true);
    expect(BEACH.rovers ?? []).toHaveLength(2);
    expect(Math.hypot(...BEACH.sun.dir)).toBeCloseTo(1, 2);
    expect(BEACH.sun.dir[1]).toBeGreaterThan(0.7);
    expect(BEACH.fog![3]).toBeLessThan(0.003);
  });

  it('has brushes with min below max, known textures and tints, under 3,000 of them, six in ten the ghosts of rocks, islets and trunks', () => {
    expect(brushes.length).toBeGreaterThan(300);
    // (The user, 2026-12-11: the rocks' hitbox: 1,607 boxes became 2,782, a body no longer gets into a rock.)
    // Some 290 are the forest's solid, cut so that its tops follow the trees (the user, 2026-12-07).
    expect(brushes.length).toBeLessThan(3000);
    expect(solid.length).toBeLessThan(600);
    expect(brushes.filter(b => b.ghost).length).toBeGreaterThan(0.55 * brushes.length);
    const tex: number[] = Object.values(TEX);
    for (const [i, b] of brushes.entries()) {
      for (let a = 0; a < 3; a++) {
        expect(b.min[a], `brush ${i}, axis ${a}`).toBeLessThan(b.max[a]);
      }
      expect(tex).toContain(b.top);
      expect(tex).toContain(b.side);
      expect(b.tint?.every(c => c >= 0 && c <= 1) ?? true).toBe(true);
    }
    expect(palette(world).length).toBeLessThanOrEqual(MAX_TINTS);
  });

  it('keeps the drawn brushes out of each other: touching is fine, overlapping is not', () => {
    for (const [i, a] of solid.entries()) {
      for (const [j, b] of solid.entries()) {
        const overlap = [0, 1, 2].every(
          k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9,
        );
        expect(i === j || !overlap, `brushes ${a.min}..${a.max} and ${b.min}..${b.max}`).toBe(true);
      }
    }
  });

  it('floats nothing but the hull over its floors, the wings, the tarpaulins and what is on the water: every other brush has its foot in the ground', () => {
    const up = [
      'skin',
      'deck',
      'fairing',
      'crate',
      'wingpiece',
      'rail',
      'shelter',
      'float',
      'raft',
      'jam',
    ];
    let stood = 0;
    for (const [i, b] of solid.entries()) {
      const [x, z] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
      const kind = LAYOUT.pieces.find(p =>
        p.min.every((v, k) => v === b.min[k] && p.max[k] === b.max[k]),
      )!.kind;
      const onHull = Math.abs(z - MID) < HULL.r && HULL.sections.some(s => x > s[0] && x < s[1]);
      if (!up.includes(kind) && !(kind === 'crate' && onHull)) {
        expect(b.min[1], `brush ${i} at ${x}, ${z}`).toBeLessThan(ground(world, x, z));
        expect(b.max[1], `brush ${i} at ${x}, ${z}`).toBeGreaterThan(ground(world, x, z));
        stood++;
      }
    }
    expect(stood).toBeGreaterThan(40);
    // Each section's keel is in the ground or under the water.
    for (const [n, [x0, x1]] of HULL.sections.entries()) {
      expect(HULL.axis[n] - HULL.r).toBeLessThan(Math.max(ground(world, (x0 + x1) / 2, MID), 0));
    }
  });
});

describe('LANDFALL, symmetry', () => {
  it('has a mirror twin for every brush across the line z = 125, the blue accents for the red, but the bunker under the ground', () => {
    const red = brushes.filter(b => b.tint === TEAM_TINT[0]);
    const blue = brushes.filter(b => b.tint === TEAM_TINT[1]);
    expect(red.length).toBeGreaterThanOrEqual(3);
    expect(red.length).toBe(blue.length);
    expect(red.every(b => b.min[2] > MID + 15)).toBe(true);
    // The bunker goes down from the centre line into red's half (the user, 2026-11-30): its
    // brushes, in the relief's hole and under the ground, have no twin. The forest's solid over
    // it has.
    const sunk = (b: (typeof brushes)[number]) =>
      b.min[0] >= FOOT[0] &&
      b.max[0] <= FOOT[2] &&
      b.min[2] >= FOOT[1] &&
      b.max[2] <= FOOT[3] &&
      b.max[1] <= BUNKER.ROOF;
    expect(brushes.filter(sunk).length).toBeGreaterThan(20);
    for (const [i, b] of brushes.entries()) {
      if (sunk(b)) {
        continue;
      }
      const t = twin(b);
      expect(
        brushes.some(o => same(o, t) && tinted(o, b)),
        `brush ${i}`,
      ).toBe(true);
    }
  });

  it('mirrors the bases, the spawns, the racks and the packs, the blue spawns facing back', () => {
    const [r, b] = teams;
    for (const k of ['base', 'rack', 'blade', 'rifle', 'rail', 'rocket'] as const) {
      expect(b[k]).toEqual(flipped(r[k]!));
    }
    expect(b.spawns).toEqual(r.spawns.map(([x, y, z]) => [x, y, ZED - z, Math.PI]));
    expect(r.spawns.every(s => s[3] === 0 && s[2] > HEARTH[1])).toBe(true);
    for (const l of [BEACH.packs!, BEACH.ammo!, BEACH.cells!, BEACH.vests!]) {
      for (const p of l) {
        expect(l).toContainEqual(flipped(p));
      }
    }
  });

  it('lists what the scenery draws on the boxes: every piece a brush but the props, both halves, each kind there', () => {
    for (const kind of [
      'skin',
      'deck',
      'fairing',
      'wingpiece',
      'rail',
      'fallen',
      'heap',
      'frame',
      'raft',
      'engine',
      'float',
      'dais',
      'crate',
      'shelter',
      'panel',
      'container',
      'gear',
    ]) {
      expect(pieces(kind, false).length, kind).toBeGreaterThan(0);
    }
    for (const p of LAYOUT.pieces.filter(q => !PROPS.includes(q.kind))) {
      expect(
        solid.some(b => same(b, { ...b, min: p.min, max: p.max })),
        `${p.kind} at ${p.min}`,
      ).toBe(true);
      expect(
        LAYOUT.pieces.some(
          q =>
            q.kind === p.kind && same({ ...solid[0], ...q }, twin({ ...solid[0], ...p } as Brush)),
        ),
      ).toBe(true);
    }
    // Every box of the wreck is a piece, and a ghost: hulk.ts draws the ship on them.
    expect(solid.every(b => b.ghost)).toBe(true);
    expect(LAYOUT.pieces.filter(q => !PROPS.includes(q.kind))).toHaveLength(solid.length);
    expect(LAYOUT.hull).toEqual(HULL.sections.map(([x0, x1], n) => [x0, x1, HULL.axis[n]]));
    expect(LAYOUT.crags).toHaveLength(2 * ROCKS.length);
  });
});
