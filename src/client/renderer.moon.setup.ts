import { afterEach, beforeEach, vi } from 'vitest';
import { TEX } from '../shared/types';
import { build } from '../shared/world';
import type { Brush, WorldDef } from '../shared/world';
import { STRIDE } from './mesh';
import { scenery } from './render';
import { duo } from '../../test/teams';
import { record } from '../../test/draws';

export type Call = [name: string, ...args: unknown[]];

// A GL that records its calls. Each constant answers with a number of its own (K says which), an
// extension with `ext`, the drawing buffer's size with the canvas's, and everything else with a new object.
const consts = new Map<string, number>();
export const K = (name: string) => {
  if (!consts.has(name)) {
    consts.set(name, 1e6 + consts.size);
  }
  return consts.get(name)!;
};
export const fakeGl = (calls: Call[], ext: () => unknown) =>
  new Proxy({} as Record<string, unknown>, {
    get: (_, name: string) =>
      /^[A-Z_\d]+$/.test(name)
        ? K(name)
        : name == 'drawingBufferWidth' || name == 'drawingBufferHeight'
          ? rig.canvas[name == 'drawingBufferWidth' ? 'width' : 'height']
          : (...args: unknown[]) => {
              record(calls, [name, ...args], FLOOR_VERTS);
              return name == 'getExtension'
                ? ext()
                : name == 'getUniformLocation'
                  ? { u: args[1] }
                  : {};
            },
  });

export const SUN = {
  dir: [0.6, 0.6, 0.53] as [number, number, number],
  color: [2.5, 2.3, 2] as [number, number, number],
};
export const SKY: WorldDef['sky'] = [
  [0.2, 0.4, 0.9],
  [0.7, 0.8, 0.9],
];
export const brush = (over: Partial<Brush> = {}): Brush => ({
  min: [0, -10, 0],
  max: [4, 0, 4],
  top: TEX.TILE,
  side: TEX.BRICK,
  ...over,
});
export const worldOf = (over: Partial<WorldDef> = {}) =>
  build({
    brushes: [brush()],
    teams: duo([[1, 0, 1, 0]]),
    floor: -20,
    sun: SUN,
    sky: SKY,
    ...over,
  });
export const ROOM = worldOf();
/** The brush and the zones: everything the renderer draws of the map without Highline's chunk (no skyline, street nor trees). */
export const FLOOR_VERTS = scenery(ROOM).length / STRIDE;

/** What each test of the renderer works with: the calls the fake GL recorded, the canvas and the float-texture extension. */
export const rig = {
  calls: [] as Call[],
  canvas: undefined as unknown as HTMLCanvasElement,
  float: {} as unknown,
};

export const resize = (w: number, h: number) => {
  Object.defineProperty(rig.canvas, 'clientWidth', { value: w, configurable: true });
  Object.defineProperty(rig.canvas, 'clientHeight', { value: h, configurable: true });
};

/** Registers the hooks that give each test a fresh canvas and a fake GL (call it inside the describe). */
export const hooks = () => {
  beforeEach(() => {
    rig.calls = [];
    rig.float = {};
    rig.canvas = document.createElement('canvas');
    resize(320, 200);
    vi.stubGlobal('devicePixelRatio', 1);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind == 'webgl2' ? fakeGl(rig.calls, () => rig.float) : {}) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
};

// The scene's draws: the post passes each draw a bare triangle.
/**
 * The draws of the frame's own vertices, or with `kept` the others (store.ts's pieces): those are
 * drawn with a turn or a place in R, or posed by the shader (Sm).
 */
export const draws = (kept = false) => {
  const out: [number, number][] = [];
  let [still, posed, next] = [true, false, false];
  for (const c of rig.calls) {
    const at = (c[1] as { u?: string } | undefined)?.u;
    if (c[0] == 'uniform4fv' && at == 'R') {
      still = (c[2] as number[]).join() == '0,0,0,1,0,0,0,1';
    } else if (c[0] == 'uniform1i' && at == 'Sm') {
      posed = c[2] != 0;
    } else if (c[0] == 'drawArrays' && c[3] != 3 && (still && !posed) != kept) {
      // The map and what moves on it are two programs (fragOf()): a range drawn on with nothing
      // drawn or cleared between is the same range.
      const last = out[out.length - 1];
      if (next && last[0] + last[1] == c[2]) {
        last[1] += c[3] as number;
      } else {
        out.push([c[2], c[3]] as [number, number]);
      }
      next = true;
    } else if (c[0] == 'drawArrays' || c[0] == 'clear') {
      next = false;
    }
  }
  return out;
};

/** The calls that set the uniform `name`. */
export const set = (name: string) =>
  rig.calls.filter(c => (c[1] as { u?: string } | undefined)?.u == name && /^uniform/.test(c[0]));

export const fogs = () => set('F').map(c => c[2] as number[]);
export const clear = () =>
  rig.calls
    .filter(c => c[0] == 'clearColor')
    .at(-1)!
    .slice(1);
