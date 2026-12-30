// The fauna in the renderer: which maps have it, that the others fetch nothing, and its shaders and meshes.
import { describe, expect, it, vi } from 'vitest';
import type { World } from '../../shared/world';
import { DETAIL_OF } from '../details/data';
import { FLAT_PIECES } from '../render/shader/flat';
import { twin } from '../render/pixel/gbuffer';
import { createWild, hasFauna } from '../render/wild';
import { FAUNA_CAST, FAUNA_VERT, faunaFrag } from './glsl';
import { butterfly } from './shape/butterfly';
import { crab } from './shape/crab';
import { gull } from './shape/gull';
import { FLOATS } from './shape/tube';

const made = vi.hoisted(() => vi.fn());
vi.mock('./index', () => ({ createFauna: made }));

const def = (d: object) => d as World['def'];

describe('the fauna in the renderer (2026-12-30)', () => {
  it("is Landfall's as made by hand", () => {
    const on = [undefined, 'moon', 'beach', 'seraph', 'palace', 'fort', 'caves'].filter(scenery =>
      hasFauna(def({ scenery })),
    );
    expect(on).toEqual(['beach']);
    for (const other of ['open', 'cove', 'den', 'assault']) {
      expect(hasFauna(def({ scenery: 'beach', [other]: {} }))).toBe(false);
    }
  });

  it('makes nothing on another map or at Low, and one lot asked for twice', async () => {
    const gl = { bindVertexArray: () => {}, bindBuffer: () => {} };
    const free = vi.fn();
    made.mockReturnValue({ life: { fauna: 'told' }, setup: () => {}, free });
    const wild = (scenery: string) =>
      createWild(gl as never, { def: def({ scenery }) } as World, {} as never, {} as never, 0);
    expect(await wild('moon').set(DETAIL_OF.high.fauna)).toBeUndefined();
    const w = wild('beach');
    expect(await w.set(DETAIL_OF.low.fauna)).toBeUndefined();
    expect(made).not.toHaveBeenCalled();
    void w.set(DETAIL_OF.high.fauna);
    expect(await w.set(DETAIL_OF.high.fauna)).toBe('told');
    expect(made).toHaveBeenCalledOnce();
    // Low again: gone.
    expect(await w.set(undefined)).toBeUndefined();
    expect(free).toHaveBeenCalledOnce();
  });

  it("writes pixel art's G-buffer, has no loop of its own, and throws its shadow from over itself", () => {
    for (const sight of [false, true]) {
      expect(twin(faunaFrag(FLAT_PIECES, sight))).toContain('o1=vec4(oc(pn)');
    }
    expect(FAUNA_VERT).not.toContain('for(');
    expect(FAUNA_CAST).toContain('P.y+=');
    expect(FAUNA_VERT).not.toContain('P.y+=');
  });

  it('is built of few vertices, all finite, their normals one long', () => {
    for (const [mesh, most] of [
      [gull(), 1200],
      [crab(), 1400],
      [butterfly(), 300],
    ] as const) {
      expect(mesh.length % FLOATS).toBe(0);
      expect(mesh.length / FLOATS).toBeLessThanOrEqual(most);
      expect(mesh.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < mesh.length; i += FLOATS) {
        expect(Math.hypot(mesh[i + 4], mesh[i + 5], mesh[i + 6])).toBeCloseTo(1, 3);
        expect(Math.hypot(mesh[i + 11], mesh[i + 12], mesh[i + 13])).toBeCloseTo(1, 3);
      }
    }
  });
});
