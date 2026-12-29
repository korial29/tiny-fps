import { describe, expect, it } from 'vitest';
import { brush, worldOf } from '../../../test/render';
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import { DETAIL_OF } from '../details/data';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { FLOATS, createBook } from './book';
import { BOOM_TRIS, FADE, SHAPE, SHOT_TRIS, STYLE, TIGHT_R } from './data';
import { indexed } from './faces';
import type { Run } from './faces';
import { MARK_FRAG, MARK_VERT } from './glsl';
import { STRUCK } from './types';

/** The faces of the boxes `list` as a level's vertices, two triangles each. */
const boxes = (list: Brush[]) => {
  const v: number[] = [];
  for (const { min, max } of list) {
    for (let a = 0; a < 3; a++) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3];
      for (const s of [0, 1]) {
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          const p = [0, 0, 0];
          p[a] = s ? max[a] : min[a];
          p[b] = i ? max[b] : min[b];
          p[c] = j ? max[c] : min[c];
          const n = [0, 0, 0];
          n[a] = s ? 1 : -1;
          v.push(...p, ...n, 0, 0, 0, 1);
        }
      }
    }
  }
  return new Float32Array(v);
};

/** A floor 20 m wide, its top at 0, and a wall 0.4 m thick and 4 m high on it, its near face at z 0. */
const FLOOR = brush([-10, -1, -10], [10, 0, 10]);
const WALL = brush([-3, 0, -0.4], [3, 4, 0]);
const AREA = [-12, -12, 12, 12];
const scene = (list = [FLOOR, WALL], over = {}, budget = DETAIL_OF.high.marks!) => {
  const v = boxes(list);
  const world = worldOf(list, over);
  const g = indexed(v, [[0, v.length / STRIDE]], AREA);
  let r = g.next();
  while (!r.done) {
    r = g.next();
  }
  const faces = r.value;
  return { faces, book: createBook(world, v, faces, budget) };
};
type Book = ReturnType<typeof scene>['book'];
/** The runs drawn at the book's time: [first vertex, vertices]. */
const runsOf = (book: Book) => {
  const list: number[][] = [];
  book.runs((first, n) => void list.push([first, n]));
  return list;
};
/** The corners drawn at the book's time. */
const corners = ({ v, time }: Book) => {
  const out: { p: Vec3; q: Vec3; shape: number }[] = [];
  for (let i = 0; i < v.length; i += FLOATS) {
    if (v[i + 9] > time()) {
      out.push({
        p: [v[i], v[i + 1], v[i + 2]],
        q: [v[i + 4], v[i + 5], v[i + 6]],
        shape: Math.floor(v[i + 7]),
      });
    }
  }
  return out;
};
const AHEAD: Vec3 = [0, 0, -1];

describe('the marks of shots (the user, 2026-12-28)', () => {
  it('lays a mark on the face a shot struck, flat on it', () => {
    const { book } = scene();
    book.hit(STRUCK.PLASMA, [0, 2, 0.02], AHEAD);
    const c = corners(book);
    expect(c.length).toBeGreaterThan(0);
    for (const { p, shape } of c) {
      expect(p[2]).toBeCloseTo(0, 5);
      expect(Math.hypot(p[0], p[1] - 2)).toBeLessThan(0.3);
      expect(shape).toBe(SHAPE.SCORCH);
    }
  });

  it('ends where the face ends: none past the edge, none in the air', () => {
    const { book } = scene();
    book.hit(STRUCK.PLASMA, [2.98, 3.98, 0.02], AHEAD);
    const c = corners(book);
    expect(c.length).toBeGreaterThan(0);
    for (const { p } of c) {
      expect(p[0]).toBeLessThanOrEqual(3 + 1e-5);
      expect(p[1]).toBeLessThanOrEqual(4 + 1e-5);
      expect(p[2]).toBeCloseTo(0, 5);
    }
  });

  it('leaves none where nothing is: a ball burst on a body, a solid box not drawn, a door, the sea', () => {
    const { book } = scene();
    book.hit(STRUCK.PLASMA, [0, 2, 3], AHEAD);
    expect(corners(book)).toEqual([]);
    const door = { min: [-1, 0, -0.1], max: [1, 3, 0.1] };
    const shut = scene([FLOOR, WALL], { doors: [door] }).book;
    shut.hit(STRUCK.PLASMA, [0, 2, 0.12], AHEAD);
    expect(corners(shut)).toEqual([]);
    const sea = scene([FLOOR, WALL], { water: 3 }).book;
    sea.hit(STRUCK.PLASMA, [0, 2, 0.02], AHEAD);
    sea.boom([0, 2, 0.02], 2);
    expect(corners(sea)).toEqual([]);
  });

  it('marks each material its own way: chipped stone, dented metal, starred glass', () => {
    for (const [tex, shape] of [
      [TEX.BRICK, SHAPE.CHIP],
      [TEX.STEEL, SHAPE.DENT],
      [TEX.GLASS, SHAPE.STAR],
    ]) {
      const { book } = scene([FLOOR, { ...WALL, side: tex } as Brush]);
      book.hit(STRUCK.PELLET, [0, 2, 0.02], AHEAD);
      expect(corners(book)[0].shape).toBe(shape);
    }
  });

  it('spreads soot over the floor and the wall it burst by, not behind the wall', () => {
    const { book } = scene();
    book.boom([0, 0.02, 0.3], 2);
    const c = corners(book);
    expect(c.some(({ p }) => Math.abs(p[1]) < 1e-5 && p[2] > 1)).toBe(true);
    expect(c.some(({ p }) => Math.abs(p[2]) < 1e-5 && p[1] > 1)).toBe(true);
    expect(Math.min(...c.map(({ p }) => p[2]))).toBeGreaterThan(-0.8);
    // Never on the wall's far side.
    expect(c.some(({ p }) => Math.abs(p[2] + 0.4) < 1e-5 && p[1] > 0.01)).toBe(false);
  });

  it('keeps no more than its cap standing, the oldest fading first, and forgets them all in time', () => {
    const cap = { shots: 8, booms: 2, shotLife: 20, boomLife: 30 };
    const { book } = scene([FLOOR], {}, cap);
    const at = (i: number): Vec3 => [(i % 6) * 3 - 7, 0.02, Math.floor(i / 6) * 3 - 7];
    for (let i = 0; i < 9; i++) {
      book.hit(STRUCK.PLASMA, at(i), [0, -1, 0]);
    }
    const gone = (i: number) => {
      for (let k = 0; k < book.v.length; k += FLOATS) {
        const [x, , z] = at(i);
        if (book.v[k + 9] && Math.hypot(book.v[k] - x, book.v[k + 2] - z) < 0.5) {
          return book.v[k + 9];
        }
      }
      return undefined;
    };
    expect(gone(0)).toBeCloseTo(FADE, 5);
    expect(gone(1)).toBe(20);
    expect(gone(8)).toBe(20);
    expect(runsOf(book)).toEqual([[0, 9 * SHOT_TRIS * 3]]);
    book.update(21);
    expect(corners(book)).toEqual([]);
    expect(runsOf(book)).toEqual([]);
  });

  it('draws the places in use alone, in the order they are kept, and none the shader would show is left out', () => {
    const { book } = scene();
    book.hit(STRUCK.PLASMA, [0, 2, 0.02], AHEAD);
    // One mark drew the whole reserve, 64,704 vertices, until 2026-12-29.
    expect(runsOf(book)).toEqual([[0, SHOT_TRIS * 3]]);
    const cap = { shots: 8, booms: 2, shotLife: 20, boomLife: 30 };
    const full = scene([FLOOR], {}, cap).book;
    for (let i = 0; i < 60; i++) {
      full.hit(STRUCK.PLASMA, [(i % 6) * 3 - 7, 0.02, (Math.floor(i / 6) % 5) * 3 - 7], [0, -1, 0]);
      if (i % 9 === 0) {
        full.boom([(i % 5) * 3 - 7, 0.02, 0], 2);
      }
      full.update(i % 7 === 6 ? 9 : 0.7);
      const drawn = new Set<number>();
      let end = 0;
      for (const [first, n] of runsOf(full)) {
        expect(first).toBeGreaterThanOrEqual(end);
        end = first + n;
        for (let k = first; k < end; k++) {
          drawn.add(k);
        }
      }
      for (let k = 0; k < full.v.length / FLOATS; k++) {
        // The shader's own test (glsl.ts): gone from T.x >= c.y on.
        if (full.v[k * FLOATS + 9] > full.time()) {
          expect(drawn.has(k)).toBe(true);
        }
      }
      expect(end).toBeLessThanOrEqual(full.v.length / FLOATS);
    }
  });

  it('writes a mark once: the GPU is sent its place alone, then nothing', () => {
    const { book } = scene();
    const sent: number[][] = [];
    const send = (a: number, n: number) => void sent.push([a, n]);
    book.hit(STRUCK.LASER, [0, 2, 0.02], AHEAD);
    book.sent(send);
    expect(sent).toEqual([[0, SHOT_TRIS * 3 * FLOATS]]);
    book.update(1);
    book.sent(send);
    expect(sent.length).toBe(1);
    book.boom([0, 0.02, 2], 2);
    book.sent(send);
    expect(sent[1][1]).toBe(BOOM_TRIS * 3 * FLOATS);
  });

  it('leaves no black hole where many shots land on one spot', () => {
    const { book } = scene();
    for (let i = 0; i < 40; i++) {
      book.hit(STRUCK.PLASMA, [0, 2, 0.02], AHEAD);
    }
    const n = new Set(corners(book).map(c => c.p.join())).size;
    expect(n).toBeGreaterThan(4);
    expect(corners(book).length).toBeLessThan(10 * 3 * SHOT_TRIS);
  });

  it('takes the fine pieces of the detail in a mark, but stops no shot on them', () => {
    // A slat 2 cm off the wall, drawn near the eye only.
    const slat = brush([-1, 1.9, 0], [1, 2.1, 0.02]);
    const v = boxes([FLOOR, WALL, slat]);
    const n = v.length / STRIDE;
    const runs: Run[] = [
      [0, n - 36],
      [n - 36, 36, true],
    ];
    const g = indexed(v, runs, AREA);
    let r = g.next();
    while (!r.done) {
      r = g.next();
    }
    const way: Vec3 = [0, 0, 0];
    expect(r.value.ray([0, 2, 1], AHEAD, 3, way)).toBeCloseTo(1, 5);
    expect(way.map(Math.round)).toEqual([0, 0, 1]);
    const book = createBook(worldOf([FLOOR, WALL]), v, r.value, DETAIL_OF.high.marks!);
    book.hit(STRUCK.PLASMA, [0, 2, 0.02], AHEAD);
    const z = corners(book).map(c => +c.p[2].toFixed(3));
    expect(z).toContain(0.02);
    expect(z).toContain(0);
  });

  it('bares pale stone on the walls of Seraphfall, not on its floors nor on another map', () => {
    const shapes = (over: object, at: Vec3, way: Vec3) => {
      const { book } = scene(undefined, over);
      book.hit(STRUCK.PLASMA, at, way);
      return new Set(corners(book).map(c => c.shape));
    };
    const [wall, floor]: Vec3[] = [
      [0, 2, 0.02],
      [0, 0.02, 4],
    ];
    const hell = { scenery: 'seraph' };
    expect(shapes(hell, wall, AHEAD)).toEqual(new Set([SHAPE.SCORCH + STYLE.PALE]));
    expect(shapes(hell, floor, [0, -1, 0])).toEqual(new Set([SHAPE.SCORCH]));
    expect(shapes({}, wall, AHEAD)).toEqual(new Set([SHAPE.SCORCH]));
  });

  it('keeps soot tight on the hull of Tranquility, plain on its ground', () => {
    const soot = (over: object, at: Vec3) => {
      const { book } = scene(undefined, over);
      book.boom(at, 2);
      const all = corners(book);
      return { shape: all[0].shape, wide: Math.max(...all.map(c => Math.abs(c.p[0]))) };
    };
    const moon = { scenery: 'moon' };
    const [hull, plain] = [soot(moon, [0, 2, 0.05]), soot({}, [0, 2, 0.05])];
    expect(hull.shape).toBe(SHAPE.SOOT + STYLE.TIGHT);
    expect(hull.wide).toBeCloseTo(plain.wide * TIGHT_R, 3);
    expect(soot(moon, [0, 0.05, 5])).toEqual(soot({}, [0, 0.05, 5]));
  });

  it('draws with no loop and no sampler', () => {
    for (const src of [MARK_VERT, MARK_FRAG]) {
      expect(src).not.toMatch(/\bfor\s*\(|\bwhile\s*\(|sampler/);
    }
  });
});
