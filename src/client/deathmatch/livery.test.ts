import { afterEach, describe, expect, it } from 'vitest';
import { pose } from '../../../test/flesh';
import { plainly } from '../../../test/plain';
import { ROLE } from '../../shared/kit';
import { MAPS } from '../../shared/maps';
import { spawn } from '../../shared/physics';
import { build } from '../../shared/world';
import { hunter } from '../hunter/model';
import { PAINTED } from '../hunter/paint';
import { STRIDE } from '../mesh';
import { REGION, palette } from '../skin/head';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { hunterPieces } from '../soldier/hunter';
import type { Runner } from '../soldier/types';
import type { Pieces } from '../render/store';
import { setLook } from '../survival/look';
import { KHAKI, KHAKI_JACKET, clothOf, lighten, liveryOf } from './livery';

const world = build(MAPS.highline);
const BLUE = [0.1, 0.2, 0.9];

/** What a runner of `role` standing at the origin draws in BLUE, on a map of space suits with `helmets`. */
const drawn = (role: number, lod: number, helmets = false): { list: Pieces; out: number[] } => {
  const p = { ...spawn(1, world, 1, 0), x: 0, y: 0, z: 0, yaw: 0 };
  const book = new Map<number, Runner>();
  // The plain guard: the armour's place is read on the old upright stand, not the combat-ready stance.
  plainly(book, [p], new Map([[1, { role }]]));
  animate(book, [p], 1 / 60, world, undefined, [], new Map([[1, 0]]), new Map([[1, { role }]]));
  const list: Pieces = [];
  const out: number[] = [];
  soldier(out, book.get(1)!, BLUE, lod, helmets, true, list);
  return { list, out };
};

/** The vertices of the armour in BLUE or in its walls' shade of it. */
const blue = (list: Pieces) => {
  const v: number[] = [];
  list.filter(d => d.f?.kind == 2).forEach(d => pose(v, d));
  const at: number[][] = [];
  for (let i = 0; i < v.length; i += STRIDE) {
    const k = v[i + 9] / BLUE[2];
    if (k > 0.7 && Math.abs(v[i + 6] - k * BLUE[0]) + Math.abs(v[i + 7] - k * BLUE[1]) < 1e-3) {
      at.push(v.slice(i, i + 3));
    }
  }
  return at;
};

afterEach(() => setLook('ctf'));

describe("a player's colour on his armour in deathmatch (the user, 2026-12-03)", () => {
  it("paints the ninja's straps, front and back, and his belly plates, and no other plate of his", () => {
    for (const lod of [0, 1, 3]) {
      expect(blue(drawn(ROLE.NINJA, lod).list)).toEqual([]);
      setLook('deathmatch');
      const at = blue(drawn(ROLE.NINJA, lod).list);
      setLook('ctf');
      expect(at.some(p => p[2] < -0.05) && at.some(p => p[2] > 0.05)).toBe(true);
      // Over the belt and under the neck: not the shin guards.
      expect(at.every(p => p[1] > 0.85 && p[1] < 1.6)).toBe(true);
    }
  });

  it("paints the Hunter's shoulder plates and chest armour alone, at both levels, with no mesh more", () => {
    for (const lod of [0, 1] as const) {
      const plain = drawn(ROLE.HUNTER, lod);
      expect(plain.list.some(d => d.c)).toBe(false);
      setLook('deathmatch');
      const { list, out } = drawn(ROLE.HUNTER, lod);
      setLook('ctf');
      expect(list.map(d => d.m)).toEqual(plain.list.map(d => d.m));
      expect(out.length).toBe(plain.out.length);
      const runs = [
        ...list.flatMap(d => (d.c ? [d.c.run] : [])),
        ...hunterPieces(lod).bands.flatMap(b => (b.painted ? [b.painted] : [])),
      ];
      const parts = [...PAINTED].reduce((n, name) => n + hunter(lod)[name].length / STRIDE, 0);
      expect(runs.reduce((n, [from, to]) => n + to - from, 0)).toBe(parts);
      // The bands' vertices are painted in the frame's own.
      const changed = out.filter((x, i) => i % STRIDE == 9 && x !== plain.out[i]).length;
      const banded = hunterPieces(lod).bands.reduce(
        (n, { painted: r }) => n + (r ? r[1] - r[0] : 0),
        0,
      );
      expect(changed).toBe(banded);
      // Each painted piece is drawn in three at most.
      const more = list.reduce(
        (n, { m, c }) => n + (c ? +(c.run[0] > 0) + +(c.run[1] < m.count) : 0),
        0,
      );
      expect(more).toBeLessThanOrEqual(6);
    }
  });

  it("paints the astronaut's white plates, his details on them in another colour", () => {
    expect(drawn(ROLE.ASTRONAUT, 3, true).list.find(d => d.f?.kind == 2)!.f!.plate).toBeUndefined();
    setLook('deathmatch');
    const { plate, accent } = drawn(ROLE.ASTRONAUT, 3, true).list.find(d => d.f?.kind == 2)!.f!;
    expect(plate).toEqual(BLUE);
    expect(accent).not.toEqual(BLUE);
  });

  it('leaves the skin of a xeno without it', () => {
    setLook('deathmatch');
    const skin = drawn(ROLE.XENO, 3).list.find(d => d.f?.kind == 1)!.f!;
    for (let i = 0; i < skin.pal.length; i += 3) {
      expect(skin.pal[i + 2]).not.toBeCloseTo(BLUE[2], 3);
    }
  });

  it('leaves the ninja black where the neutral modes would paint him white (the user, 2026-12-26)', () => {
    const white = [1, 1, 1];
    for (const mode of ['survival', 'deathmatch'] as const) {
      setLook(mode);
      const { accent, sign, breast } = liveryOf(white, ROLE.NINJA, false);
      expect(breast).toBe(false);
      expect(Math.max(...accent, ...sign)).toBeLessThan(0.1);
      expect(liveryOf(white, ROLE.MARINE, false).plate).toEqual(white);
    }
    // Another player's colour stays on his armour.
    expect(liveryOf(BLUE, ROLE.NINJA, false)).toMatchObject({ plate: BLUE, breast: true });
    setLook('ctf');
    expect(liveryOf(BLUE, ROLE.NINJA, false).sign).toEqual(BLUE);
  });

  it('dresses nobody in white: dark khaki, the ninja black, the Hunter in his metal (the user, 2026-12-29)', () => {
    const white = [1, 1, 1];
    for (const role of [undefined, ROLE.MARINE]) {
      expect(clothOf(white, role)).toEqual(KHAKI);
      expect(clothOf(BLUE, role)).toEqual(BLUE);
    }
    for (const role of [ROLE.NINJA, ROLE.HUNTER, ROLE.XENO]) {
      expect(clothOf(white, role)).toEqual(white);
    }
    setLook('deathmatch');
    expect(liveryOf(white, ROLE.HUNTER, false).hunter).toBeUndefined();
    expect(liveryOf(BLUE, ROLE.HUNTER, false).hunter).toEqual(BLUE);
  });

  it('lightens the khaki jacket alone, not the trousers nor a team colour (the user, 2026-12-29)', () => {
    const [khaki, blue] = [palette(KHAKI), palette(BLUE)];
    lighten(khaki, KHAKI);
    lighten(blue, BLUE);
    expect(khaki[REGION.JACKET]).toEqual(KHAKI_JACKET);
    expect(khaki[REGION.PANTS]).toEqual(palette(KHAKI)[REGION.PANTS]);
    expect(blue).toEqual(palette(BLUE));
  });
});
