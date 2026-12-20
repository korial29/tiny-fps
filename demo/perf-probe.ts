// The measuring half of the perf page (scripts/perf/, never shipped): imported first by perf.ts, it
// wraps the browser's own entry points before the game runs, so the game's code is the one measured.
//  - a pointer lock that is always granted (the pause menu stays shut: its character preview would
//    pollute the numbers; a frame drawn while the lock is off is not counted);
//  - the first WebGL2 context: draw calls and the vertices they submit, useProgram calls, the bytes
//    handed to buffers, texture uploads, and GPU time per frame with
//    EXT_disjoint_timer_query_webgl2 (read back later, the frames the GPU disturbed left out);
//  - requestAnimationFrame: each game callback is one frame, timed on the CPU and between a timer
//    query's begin and end. One query a frame (consecutive ones split the render pass on a tiled GPU):
//    on even frames it ends at a blit into the canvas (the pixel mode's final copy) when no draw
//    came first, so the wait for the display is not counted as work; a draw into the canvas (the classic
//    post pass) is work and keeps the query running to the frame's end. On odd frames it runs from the
//    first touch of the canvas (the default framebuffer) to the frame's end and gives that tail apart (docs/PERFORMANCE.md, 2026-12-16). Headless Chrome never resolves the queries: the harness runs headed.

/** The frames of one recording, a column each (index = frame). */
export interface Rec {
  /** The callback's own JavaScript time, ms. */
  cpu: number[];
  /** The GPU's time for the frame, ms; null while pending or when the GPU was disturbed. */
  gpu: (number | null)[];
  /**
   * The canvas step's GPU time, ms: from the frame's first touch of the default framebuffer (the final
   * blit or post pass) to its end. Read on the odd frames only, where `gpu` is null: queries cannot nest.
   */
  canvas: (number | null)[];
  /**
   * Frame to frame, ms, from the browser's rAF timestamps: kept for the record only. Uncapped
   * (--disable-frame-rate-limit), Chrome hands consecutive callbacks timestamps 0.1 ms apart in bursts,
   * and under back-pressure ones a display refresh apart, whatever the frames cost (2026-12-18).
   */
  dt: number[];
  /** performance.now() as each recorded frame's callback starts: the frame interval is read from these. */
  at: number[];
  draws: number[];
  verts: number[];
  /** useProgram calls. */
  programs: number[];
  /** Bytes handed to bufferData and bufferSubData (a size alone counts as its bytes). */
  bytes: number[];
  /** Texture uploads: tex(Sub)Image2D/3D and their compressed forms, an allocation with no data included. */
  textures: number[];
  /**
   * Named instants of the run: the index of the frame drawn when each happened, and for one that
   * lasts, `to`, the index of the first frame after it.
   */
  marks: { name: string; i: number; to?: number }[];
  /** Frames not counted because the lock was off. */
  paused: number;
  /** The monkey test's game second and plan step of each frame, while `probe.clock` is set (perf-monkey.ts). */
  game?: number[];
  step?: number[];
}

export const newRec = (): Rec => ({
  cpu: [],
  gpu: [],
  canvas: [],
  dt: [],
  at: [],
  draws: [],
  verts: [],
  programs: [],
  bytes: [],
  textures: [],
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
  /** The monkey test's game clock, seconds, and its plan step: each recorded frame gets them (Rec.game, Rec.step). */
  clock: undefined as (() => number) | undefined,
  step: -1,
  /**
   * Draw calls are counted but not sent to the GPU: the counters mode's settling frames (perf.ts), on
   * SwiftShader, where a frame of Landfall costs a second. The game reads no pixel back.
   */
  dry: false,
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

/**
 * The browser's own pointer lock, kept before the fake below: the tactics page (demo/rts/) takes
 * it for its own cursor while the game sees the fake one (2026-12-20).
 */
export const realLock = {
  request: Element.prototype.requestPointerLock,
  exit: document.exitPointerLock.bind(document),
  element: Object.getOwnPropertyDescriptor(Document.prototype, 'pointerLockElement')!.get!.bind(
    document,
  ) as () => Element | null,
};
const lockPair = [Document.prototype, ShadowRoot.prototype];
const fakeRequest = function (this: Element) {
  probe.lock = this;
  queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
  return Promise.resolve();
};
const fakeExit = () => {
  probe.lock = null;
  document.dispatchEvent(new Event('pointerlockchange'));
};

let draws = 0;
let verts = 0;
let programs = 0;
let bytes = 0;
let textures = 0;
let gl: WebGL2RenderingContext | undefined;
let ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;

/** The frame's query while one runs (the main one on even frames, the canvas step's on odd ones). */
let active: WebGLQuery | undefined;
let touched = false;
let onTouch: (() => void) | undefined;
/** The default framebuffer is bound and nothing drew into it yet: a blit ends the main query, a draw cancels that. */
let bare = false;
let onBlit: (() => void) | undefined;

const wrap = (g: WebGL2RenderingContext) => {
  gl = g;
  const bind = g.bindFramebuffer.bind(g);
  g.bindFramebuffer = (target: number, f: WebGLFramebuffer | null) => {
    if (!f && target !== g.READ_FRAMEBUFFER) {
      bare = true;
      if (!touched) {
        touched = true;
        onTouch?.();
      }
    } else if (f && target !== g.READ_FRAMEBUFFER) {
      bare = false;
    }
    bind(target, f);
  };
  const blit = g.blitFramebuffer.bind(g);
  g.blitFramebuffer = (...a: Parameters<typeof blit>) => {
    if (bare) {
      bare = false;
      onBlit?.();
    }
    blit(...a);
  };
  const use = g.useProgram.bind(g);
  g.useProgram = (p: WebGLProgram | null) => {
    programs++;
    use(p);
  };
  // bufferData(target, size | data, usage, srcOffset?, length?); bufferSubData(target, dstOffset, data, srcOffset?, length?).
  const sent = (data: unknown, srcOffset = 0, length = 0) => {
    if (typeof data === 'number') {
      return data;
    }
    if (ArrayBuffer.isView(data)) {
      const per = 'BYTES_PER_ELEMENT' in data ? (data.BYTES_PER_ELEMENT as number) : 1;
      return length ? length * per : data.byteLength - srcOffset * per;
    }
    return (data as ArrayBuffer | null)?.byteLength ?? 0;
  };
  const bufferData = g.bufferData.bind(g) as (...a: unknown[]) => void;
  (g as unknown as Record<string, unknown>).bufferData = (...a: unknown[]) => {
    bytes += sent(a[1], a[3] as number, a[4] as number);
    bufferData(...a);
  };
  const bufferSubData = g.bufferSubData.bind(g) as (...a: unknown[]) => void;
  (g as unknown as Record<string, unknown>).bufferSubData = (...a: unknown[]) => {
    bytes += sent(a[2], a[3] as number, a[4] as number);
    bufferSubData(...a);
  };
  for (const name of [
    'texImage2D',
    'texSubImage2D',
    'texImage3D',
    'texSubImage3D',
    'compressedTexImage2D',
    'compressedTexSubImage2D',
    'compressedTexImage3D',
    'compressedTexSubImage3D',
  ] as const) {
    const original = (g[name] as (...a: unknown[]) => void).bind(g);
    (g as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
      textures++;
      original(...a);
    };
  }
  ext = g.getExtension('EXT_disjoint_timer_query_webgl2');
  probe.timer = !!ext;
  const count = (name: 'drawArrays' | 'drawElements', instanced: boolean) => {
    const key = (name + (instanced ? 'Instanced' : '')) as keyof WebGL2RenderingContext;
    const original = (g[key] as (...a: number[]) => void).bind(g);
    (g as unknown as Record<string, unknown>)[key] = (...a: number[]) => {
      draws++;
      const canvas = bare;
      bare = false;
      // drawArrays(mode, first, count), drawElements(mode, count, type, offset); then, instanced, the copies.
      verts +=
        (name === 'drawArrays' ? a[2] : a[1]) * (instanced ? a[name === 'drawArrays' ? 3 : 4] : 1);
      if (!probe.dry) {
        original(...a);
      }
      if (canvas) {
        // The classic post pass is real work: the query ends after it, not at the frame's end.
        onBlit?.();
      }
    };
  };
  count('drawArrays', false);
  count('drawElements', false);
  count('drawArrays', true);
  count('drawElements', true);
};

const getContext = HTMLCanvasElement.prototype.getContext;
const probedContext = function (this: HTMLCanvasElement, type: string, ...a: unknown[]) {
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
  canvas: boolean;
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
    const ms = disturbed ? null : (gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6;
    (p.canvas ? p.rec.canvas : p.rec.gpu)[p.i] = ms;
    spare.push(p.q);
  }
};

/** The monkey's columns of a recorded frame. */
const tag = (rec: Rec) => {
  if (probe.clock) {
    (rec.game ??= []).push(probe.clock());
    (rec.step ??= []).push(probe.step);
  }
};

const raf = window.requestAnimationFrame.bind(window);
let last = 0;
let frame = 0;
const probedRaf = (cb: FrameRequestCallback) =>
  raf(t => {
    const now = performance.now();
    const rec = probe.rec;
    const d0 = draws;
    const v0 = verts;
    const c0 = [programs, bytes, textures];
    let q: WebGLQuery | undefined;
    const odd = (frame++ & 1) === 1;
    touched = false;
    onTouch = undefined;
    onBlit = undefined;
    bare = false;
    if (gl && ext && rec) {
      q = spare.pop() ?? gl.createQuery()!;
      active = q;
      if (odd) {
        // The canvas step: the query opens at the first touch of the canvas.
        active = undefined;
        onTouch = () => {
          active = q;
          gl!.beginQuery(ext!.TIME_ELAPSED_EXT, q!);
        };
      } else {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        onBlit = () => {
          if (active) {
            gl!.endQuery(ext!.TIME_ELAPSED_EXT);
            active = undefined;
          }
        };
      }
    }
    const t0 = performance.now();
    cb(t);
    const cpu = performance.now() - t0;
    if (active) {
      gl!.endQuery(ext!.TIME_ELAPSED_EXT);
    }
    const ran = !!active || (q !== undefined && !odd);
    active = undefined;
    onTouch = undefined;
    onBlit = undefined;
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
        rec.canvas.push(null);
        rec.dt.push(dt);
        rec.at.push(now);
        rec.draws.push(drew);
        rec.verts.push(verts - v0);
        tag(rec);
        rec.programs.push(programs - c0[0]);
        rec.bytes.push(bytes - c0[1]);
        rec.textures.push(textures - c0[2]);
        if (ran) {
          pending.push({ q, rec, i, canvas: odd });
        } else {
          spare.push(q);
        }
      } else {
        rec.paused++;
        spare.push(q);
      }
    } else if (rec) {
      // No timer queries here: the CPU columns are still kept.
      if (probe.lock && drew) {
        rec.cpu.push(cpu);
        rec.gpu.push(null);
        rec.canvas.push(null);
        rec.dt.push(dt);
        rec.at.push(now);
        rec.draws.push(drew);
        rec.verts.push(verts - v0);
        tag(rec);
        rec.programs.push(programs - c0[0]);
        rec.bytes.push(bytes - c0[1]);
        rec.textures.push(textures - c0[2]);
      } else {
        rec.paused++;
      }
    }
    collect();
  });

/** What install() replaces, to put back (remove()). */
const own = {
  lock: lockPair.map(p => Object.getOwnPropertyDescriptor(p, 'pointerLockElement')),
  request: Element.prototype.requestPointerLock,
  exit: Object.getOwnPropertyDescriptor(document, 'exitPointerLock'),
  getContext,
  raf: window.requestAnimationFrame,
};
let installed = false;

/**
 * Wraps the browser's entry points (done once at import, for the perf pages). A page that mounts
 * the tactics among others (the conquest's offensive, 2026-12-20) calls it again after remove():
 * the next WebGL2 context made is the one counted.
 */
export const installProbe = () => {
  if (installed) {
    return;
  }
  installed = true;
  for (const proto of lockPair) {
    Object.defineProperty(proto, 'pointerLockElement', {
      get: () => probe.lock,
      configurable: true,
    });
  }
  Element.prototype.requestPointerLock = fakeRequest;
  document.exitPointerLock = fakeExit;
  HTMLCanvasElement.prototype.getContext = probedContext;
  window.requestAnimationFrame = probedRaf;
};

/**
 * Puts the browser's own entry points back, so that the rest of a page (the conquest's other
 * matches, whose pause menu opens when the lock is let go) runs as without the probe.
 */
export const removeProbe = () => {
  if (!installed) {
    return;
  }
  installed = false;
  lockPair.forEach((proto, i) => {
    const d = own.lock[i];
    if (d) {
      Object.defineProperty(proto, 'pointerLockElement', d);
    } else {
      delete (proto as unknown as Record<string, unknown>).pointerLockElement;
    }
  });
  Element.prototype.requestPointerLock = own.request;
  if (own.exit) {
    Object.defineProperty(document, 'exitPointerLock', own.exit);
  } else {
    delete (document as unknown as Record<string, unknown>).exitPointerLock;
  }
  HTMLCanvasElement.prototype.getContext = own.getContext;
  window.requestAnimationFrame = own.raf;
  probe.lock = null;
  probe.drawn = 0;
  gl = undefined;
  ext = null;
};

installProbe();

/** Waits until the queries of `rec` are all read back (or `ms` passed): the GPU runs some frames behind. */
export const settled = async (ms = 1500) => {
  const end = performance.now() + ms;
  while (pending.length && performance.now() < end) {
    await new Promise(r => setTimeout(r, 50));
    collect();
  }
};
