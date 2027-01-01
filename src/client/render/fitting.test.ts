// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { RANK_MAX } from '../../shared/rank/data';
import type { Choice, PlayerState } from '../../shared/types';
import { createEffects } from '../play/effects';
import { createRenderer } from '../render';
import { ROOM, fakeGl, resize, rig as gl } from '../renderer.moon.setup';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { Verts } from '../verts';
import { createRgb } from './colour';
import * as store from './store';

describe('a roster runner, fitted at load (Renderer.wear(), soldier/rehearse.ts fitting())', () => {
  beforeEach(() => {
    gl.calls = [];
    gl.canvas = document.createElement('canvas');
    resize(320, 200);
    vi.stubGlobal('devicePixelRatio', 1);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind == 'webgl2'
        ? fakeGl(gl.calls, () => ({}))
        : {
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(4) }),
          }) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each(Object.entries(ROLE))(
    'builds none of a %s\u2019s pieces in a frame of the match, far, near or close',
    (_, role) => {
      // Seraphfall's monkey run (seed 1, 2026-12-18): the first ninja seen near built his hood,
      // armour, kote, pads and collar in a frame, 16 ms of it. Every class is fitted (the user).
      const rd = createRenderer(gl.canvas, ROOM);
      const [id, build, color] = [7 + role, 1, '#3b6be2'];
      const look = { role, tone: 2, hair: 1 };
      rd.wear(new Map([[id, build]]), new Map([[id, look]]), new Map([[id, color]]));
      // As render/fill.ts draws him, elsewhere and turned. His hands, cached by their curl
      // (hands.ts), are the same as fitting()'s here: the pieces under test are his own.
      const book = new Map<number, Runner>();
      const p: PlayerState = {
        ...STILL,
        ...{ id, x: 12, y: 3, z: -5, vy: 0, yaw: 1.2, pitch: 0.3, ground: true, ammo: 1 },
      };
      const [builds, looks] = [new Map([[id, build]]), new Map([[id, look]])];
      animate(book, [p], 1 / 60, ROOM, undefined, [], builds, looks);
      const [texels, meshes] = [store.used, store.filled];
      const rgb = createRgb()(color);
      for (const lod of [0, 1, 3]) {
        soldier(new Verts(), book.get(id)!, rgb, lod, !!ROOM.def.helmets, !!ROOM.def.armor, []);
      }
      expect([store.used, store.filled]).toEqual([texels, meshes]);
    },
  );

  it('builds nothing of a Hunter or a ninja who joins, in the roster\u2019s task nor in the next frame', () => {
    // 2026-12-27: his pieces froze the frame of everyone in the match for 0.7 s (late/wardrobe.ts).
    // The slices that would follow are left out.
    vi.stubGlobal('scheduler', { postTask: () => Promise.resolve() });
    const rd = createRenderer(gl.canvas, ROOM);
    const at = (id: number): PlayerState => ({
      ...STILL,
      ...{ id, x: 1, y: 0, z: id - 40, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
    });
    const [red, man] = ['#e23b3b', { role: ROLE.MARINE }];
    const wear = (looks: [number, Choice][]) =>
      rd.wear(
        new Map(looks.map(([id]) => [id, 0])),
        new Map(looks),
        new Map(looks.map(([id]) => [id, red])),
        { id: 31, worn: () => {} },
      );
    const draw = (...ids: number[]) =>
      expect(
        rd.frame(
          [1, 1.6, 1],
          0,
          0,
          ids.map(at),
          new Map(ids.map(id => [id, red])),
          createEffects(),
          [],
        ),
      ).toBe(true);
    wear([
      [31, man],
      [32, man],
    ]);
    draw(32);
    const before = [store.used, store.filled];
    wear([
      [31, man],
      [32, man],
      [33, { role: ROLE.HUNTER }],
      [34, { role: ROLE.NINJA }],
    ]);
    expect([store.used, store.filled]).toEqual(before);
    draw(32, 33, 34);
    expect([store.used, store.filled]).toEqual(before);
  });

  it('builds no ninja hand near at any step of its curl, cupped or not, nor close in a held grip', () => {
    const rd = createRenderer(gl.canvas, ROOM);
    const [id, build, color] = [21, 0, '#e23b3b'];
    const look = { role: ROLE.NINJA };
    rd.wear(new Map([[id, build]]), new Map([[id, look]]), new Map([[id, color]]));
    const book = new Map<number, Runner>();
    const p: PlayerState = {
      ...STILL,
      ...{ id, x: 4, y: 0, z: 2, vy: 0, yaw: 2, pitch: 0, ground: true, ammo: 1 },
    };
    animate(book, [p], 1 / 60, ROOM, undefined, [], new Map([[id, build]]), new Map([[id, look]]));
    const r = book.get(id)!;
    const meshes = store.filled;
    const rgb = createRgb()(color);
    const draw = (curls: readonly number[], rifled: boolean, lod: number) => {
      r.curls = [...curls];
      r.p = { ...r.p, rifled };
      soldier(new Verts(), r, rgb, lod, !!ROOM.def.helmets, !!ROOM.def.armor, []);
    };
    // Eased curls, between the steps: their notch() is a step fitted.
    for (const [curls, rifled, lod] of [
      [[0.337, 0.861], false, 1],
      [[0.512, 0.049], true, 1],
      [[0.973, 0.226], true, 1],
      [[0.74, 0.88], false, 3],
      [[0.93, 0.71], false, 3],
    ] as const) {
      draw(curls, rifled, lod);
    }
    expect(store.filled).toBe(meshes);
    // Close and limp: left to its first sight, a close hand is some 350 KB (rehearse.ts NINJA_GRIPS).
    draw([0.3, 0.3], false, 3);
    expect(store.filled).toBeGreaterThan(meshes);
  });
});

describe('a ranked marine\u2019s combat helmet, fitted at load (armor/rank/helmet.ts; the user, 2026-12-19)', () => {
  beforeEach(() => {
    gl.calls = [];
    gl.canvas = document.createElement('canvas');
    resize(320, 200);
    vi.stubGlobal('devicePixelRatio', 1);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind == 'webgl2'
        ? fakeGl(gl.calls, () => ({}))
        : {
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(4) }),
          }) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** The meshes the store gains when `id` is drawn far, near and close, as a match frame does. */
  const drawn = (id: number, build: number, look: Choice, color: string) => {
    const book = new Map<number, Runner>();
    const p: PlayerState = {
      ...STILL,
      ...{ id, x: 4, y: 0, z: 2, vy: 0, yaw: 2, pitch: 0, ground: true, ammo: 1 },
    };
    animate(book, [p], 1 / 60, ROOM, undefined, [], new Map([[id, build]]), new Map([[id, look]]));
    const before = store.filled;
    const rgb = createRgb()(color);
    for (const lod of [0, 1, 3]) {
      soldier(new Verts(), book.get(id)!, rgb, lod, !!ROOM.def.helmets, !!ROOM.def.armor, []);
    }
    return store.filled - before;
  };

  it('builds no helmet in a match frame, for either build and either team\u2019s colour', () => {
    const rd = createRenderer(gl.canvas, ROOM);
    const [red, blue] = ['#e23b3b', '#3b6be2'];
    const look = { role: ROLE.MARINE, tone: 2, hair: 1, rank: 5 };
    rd.wear(
      new Map([
        [1, 0],
        [2, 1],
        [3, 0],
        [4, 1],
      ]),
      new Map([1, 2, 3, 4].map(id => [id, look])),
      new Map([
        [1, red],
        [2, red],
        [3, blue],
        [4, blue],
      ]),
    );
    expect(drawn(1, 0, look, red)).toBe(0);
    expect(drawn(2, 1, look, red)).toBe(0);
    expect(drawn(3, 0, look, blue)).toBe(0);
    expect(drawn(4, 1, look, blue)).toBe(0);
  });

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'builds no piece of an uprising\u2019s leader in gold in a match frame (uprising/gold/gold.ts), class %i',
    role => {
      const rd = createRenderer(gl.canvas, ROOM);
      const [id, color, look] = [6, '#3b6be2', { role, rank: RANK_MAX, gold: true }];
      rd.wear(new Map([[id, 0]]), new Map([[id, look]]), new Map([[id, color]]));
      expect(drawn(id, 0, look, color)).toBe(0);
    },
  );

  it('warms nothing in an unranked room: the helmet is built when a rank wears it', () => {
    const rd = createRenderer(gl.canvas, ROOM);
    const color = '#3b8e5a';
    const bare = { role: ROLE.MARINE, tone: 2, hair: 1 };
    rd.wear(new Map([[5, 0]]), new Map([[5, bare]]), new Map([[5, color]]));
    expect(drawn(5, 0, bare, color)).toBe(0);
    expect(drawn(5, 0, { ...bare, rank: 2 }, color)).toBeGreaterThan(0);
  });
});
