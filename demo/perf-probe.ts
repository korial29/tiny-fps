// The measuring half of the perf page (scripts/perf/, never shipped): imported first by perf.ts, it
// wraps the browser's own entry points before the game runs, so the game's code is the one measured.
//  - a pointer lock that is always granted (the pause menu stays shut: its character preview would
//    pollute the numbers; a frame drawn while the lock is off is not counted);
//  - the first WebGL2 context: draw calls and the vertices they submit, and GPU time per frame with
//    EXT_disjoint_timer_query_webgl2 (read back later, the frames the GPU disturbed left out);
//  - requestAnimationFrame: each game callback is one frame, timed on the CPU and between a timer
//    query's begin and end. Headless Chrome never resolves the queries: the harness runs headed.

/** The frames of one recording, a column each (index = frame). */
export interface Rec {
  /** The callback's own JavaScript time, ms. */
  cpu: number[];
  /** The GPU's time for the frame, ms; null while pending or when the GPU was disturbed. */
  gpu: (number | null)[];
  /** Frame to frame, ms (the browser's rAF timestamps). */
  dt: number[];
  draws: number[];
  verts: number[];
  /**
   * Named instants of the run: the index of the frame drawn when each happened, and for one that
   * lasts, `to`, the index of the first frame after it.
   */
  marks: { name: string; i: number; to?: number }[];
  /** Frames not counted because the lock was off. */
  paused: number;
}

export const newRec = (): Rec => ({
  cpu: [],
  gpu: [],
  dt: [],
  draws: [],
  verts: [],
  marks: [],
  paused: 0,
});

export const probe = {
  rec: undefined as Rec | undefined,
  /** The fake lock: the element holding it. */
  lock: null as Element | null,
  /** Frames the game has drawn (at least one draw call) since the lock was taken. */
  drawn: 0,
  /** performance.now() of the first frame with some draws after the lock: set by perf.ts's begin(). */
  firstDraw: 0,
  timer: false,
  /** Marks the frame being drawn, or the `ms` milliseconds from it on. */
  mark(name: string, ms?: number) {
    const rec = this.rec;
    if (rec) {
      const m: Rec['marks'][number] = { name, i: rec.cpu.length };
      rec.marks.push(m);
      if (ms) {
        setTimeout(() => (m.to = rec.cpu.length), ms);
      }
    }
  },
};

const lockPair = [Document.prototype, ShadowRoot.prototype];
for (const proto of lockPair) {
  Object.defineProperty(proto, 'pointerLockElement', { get: () => probe.lock, configurable: true });
}
Element.prototype.requestPointerLock = function (this: Element) {
  probe.lock = this;
  queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
  return Promise.resolve();
};
document.exitPointerLock = () => {
  probe.lock = null;
  document.dispatchEvent(new Event('pointerlockchange'));
};

let draws = 0;
let verts = 0;
let gl: WebGL2RenderingContext | undefined;
let ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;

const wrap = (g: WebGL2RenderingContext) => {
  gl = g;
  ext = g.getExtension('EXT_disjoint_timer_query_webgl2');
  probe.timer = !!ext;
  const count = (name: 'drawArrays' | 'drawElements', instanced: boolean) => {
    const key = (name + (instanced ? 'Instanced' : '')) as keyof WebGL2RenderingContext;
    const original = (g[key] as (...a: number[]) => void).bind(g);
    (g as unknown as Record<string, unknown>)[key] = (...a: number[]) => {
      draws++;
      // drawArrays(mode, first, count), drawElements(mode, count, type, offset); then, instanced, the copies.
      verts +=
        (name === 'drawArrays' ? a[2] : a[1]) * (instanced ? a[name === 'drawArrays' ? 3 : 4] : 1);
      return original(...a);
    };
  };
  count('drawArrays', false);
  count('drawElements', false);
  count('drawArrays', true);
  count('drawElements', true);
};

const getContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (
  this: HTMLCanvasElement,
  type: string,
  ...a: unknown[]
) {
  const c = (getContext as (...x: unknown[]) => unknown).call(this, type, ...a);
  if (type === 'webgl2' && c && !gl) {
    wrap(c as WebGL2RenderingContext);
  }
  return c;
} as typeof getContext;

interface Pending {
  q: WebGLQuery;
  rec: Rec;
  i: number;
}
const pending: Pending[] = [];
const spare: WebGLQuery[] = [];

/** Reads back every query the GPU has finished, in order. */
const collect = () => {
  while (gl && ext && pending.length) {
    const p = pending[0];
    if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) {
      return;
    }
    pending.shift();
    const disturbed = gl.getParameter(ext.GPU_DISJOINT_EXT);
    p.rec.gpu[p.i] = disturbed
      ? null
      : (gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6;
    spare.push(p.q);
  }
};

const raf = window.requestAnimationFrame.bind(window);
let last = 0;
window.requestAnimationFrame = cb =>
  raf(t => {
    const rec = probe.rec;
    const d0 = draws;
    const v0 = verts;
    let q: WebGLQuery | undefined;
    if (gl && ext && rec) {
      q = spare.pop() ?? gl.createQuery()!;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    }
    const t0 = performance.now();
    cb(t);
    const cpu = performance.now() - t0;
    if (q) {
      gl!.endQuery(ext!.TIME_ELAPSED_EXT);
    }
    const dt = last ? t - last : 0;
    last = t;
    const drew = draws - d0;
    if (probe.lock && drew) {
      if (!probe.drawn++) {
        probe.firstDraw = performance.now();
      }
    }
    if (rec && q) {
      if (probe.lock && drew) {
        const i = rec.cpu.push(cpu) - 1;
        rec.gpu.push(null);
        rec.dt.push(dt);
        rec.draws.push(drew);
        rec.verts.push(verts - v0);
        pending.push({ q, rec, i });
      } else {
        rec.paused++;
        spare.push(q);
      }
    } else if (rec) {
      // No timer queries here: the CPU columns are still kept.
      if (probe.lock && drew) {
        rec.cpu.push(cpu);
        rec.gpu.push(null);
        rec.dt.push(dt);
        rec.draws.push(drew);
        rec.verts.push(verts - v0);
      } else {
        rec.paused++;
      }
    }
    collect();
  });

/** Waits until the queries of `rec` are all read back (or `ms` passed): the GPU runs some frames behind. */
export const settled = async (ms = 1500) => {
  const end = performance.now() + ms;
  while (pending.length && performance.now() < end) {
    await new Promise(r => setTimeout(r, 50));
    collect();
  }
};
